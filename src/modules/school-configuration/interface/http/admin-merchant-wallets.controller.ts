import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateIf } from 'class-validator';
import { Pool, PoolClient } from 'pg';
import { POSTGRES_POOL } from '../../auth.tokens';
import { AdminRoleGuard, AuthenticatedAdminRequest } from './admin-role.guard';
import { StaffSessionGuard } from './staff-session.guard';

class WithdrawMerchantWalletDto {
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsOptional()
  @IsIn(['CASH', 'BANK_TRANSFER'])
  payoutMethod?: 'CASH' | 'BANK_TRANSFER';

  @IsOptional()
  @IsString()
  note?: string;
}

class UpdateMerchantPayoutAccountDto {
  @IsOptional()
  @IsString()
  payoutBankName?: string | null;

  @IsOptional()
  @IsString()
  payoutAccountNumber?: string | null;

  @IsOptional()
  @IsString()
  payoutAccountName?: string | null;
}

class UpdateWalletSettingsDto {
  @IsNumber()
  @Min(0)
  defaultMonthlyRent!: number;

  @IsInt()
  @Min(1)
  @Max(31)
  withdrawStartDay!: number;

  @IsInt()
  @Min(1)
  @Max(31)
  withdrawEndDay!: number;

  @IsOptional()
  @IsBoolean()
  enforceWithdrawWindow?: boolean;
}

class UpdateMerchantRentDto {
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsNumber()
  @Min(0)
  monthlyRentAmount!: number | null;
}

class DeductMonthlyRentDto {
  @IsOptional()
  @IsString()
  billingMonth?: string;
}

interface SettingsRow {
  default_monthly_rent: string;
  withdraw_start_day: number;
  withdraw_end_day: number;
  enforce_withdraw_window: boolean;
  updated_by: string | null;
  updated_at: Date;
}

interface MerchantWalletSummaryRow {
  id: number;
  merchant_code: string;
  name: string;
  status: 'active' | 'suspended' | 'inactive';
  stall_code: string | null;
  custom_monthly_rent: string | null;
  payout_bank_name: string | null;
  payout_account_number: string | null;
  payout_account_name: string | null;
  total_sales: string;
  total_rent_deducted: string;
  total_withdrawn: string;
  rent_deducted_this_month: boolean;
}

interface WalletLedgerRow {
  id: string;
  entry_type: 'SALE' | 'WITHDRAW' | 'DEDUCT_RENT';
  payout_method: 'CASH' | 'BANK_TRANSFER' | null;
  amount: string;
  billing_month: string | null;
  note: string | null;
  created_by: string | null;
  created_at: Date;
}

interface DailySummaryLedgerRow {
  id: string;
  entry_type: 'DAILY_SALE' | 'WITHDRAW' | 'DEDUCT_RENT';
  payout_method: 'CASH' | 'BANK_TRANSFER' | null;
  amount: string;
  tx_count: number;
  online_count: number;
  offline_count: number;
  billing_month: string | null;
  note: string | null;
  created_at: Date;
}

function getBangkokDateParts(now = new Date()): {
  year: number;
  month: number;
  day: number;
  billingMonth: string;
  isLastDayOfMonth: boolean;
} {
  const bangkok = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const year = bangkok.getUTCFullYear();
  const month = bangkok.getUTCMonth() + 1;
  const day = bangkok.getUTCDate();
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const billingMonth = `${year}-${String(month).padStart(2, '0')}`;
  return {
    year,
    month,
    day,
    billingMonth,
    isLastDayOfMonth: day === lastDay,
  };
}

function isWithinWithdrawWindow(day: number, startDay: number, endDay: number): boolean {
  if (startDay <= endDay) {
    return day >= startDay && day <= endDay;
  }
  return day >= startDay || day <= endDay;
}

@Controller('admin/merchant-wallets')
export class AdminMerchantWalletsController {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  private async getSettings(client: Pool | PoolClient = this.pool): Promise<{
    defaultMonthlyRent: number;
    withdrawStartDay: number;
    withdrawEndDay: number;
    enforceWithdrawWindow: boolean;
    updatedBy: string | null;
    updatedAt: string;
  }> {
    const res = await client.query<SettingsRow>(
      `SELECT default_monthly_rent, withdraw_start_day, withdraw_end_day, enforce_withdraw_window, updated_by, updated_at
       FROM school_wallet_settings
       WHERE id = 1`,
    );
    const row = res.rows[0];
    if (!row) {
      return {
        defaultMonthlyRent: 1500,
        withdrawStartDay: 1,
        withdrawEndDay: 10,
        enforceWithdrawWindow: false,
        updatedBy: null,
        updatedAt: new Date().toISOString(),
      };
    }
    return {
      defaultMonthlyRent: Number(row.default_monthly_rent),
      withdrawStartDay: row.withdraw_start_day,
      withdrawEndDay: row.withdraw_end_day,
      enforceWithdrawWindow: row.enforce_withdraw_window,
      updatedBy: row.updated_by,
      updatedAt: row.updated_at.toISOString(),
    };
  }

  private async runRentDeductionForMonth(
    billingMonth: string,
    actor: string,
  ): Promise<{
    billingMonth: string;
    deductedCount: number;
    skippedCount: number;
    totalDeductedAmount: number;
  }> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const settings = await this.getSettings(client);

      const merchantsRes = await client.query<{
        id: number;
        monthly_rent_amount: string | null;
      }>(
        `SELECT id, monthly_rent_amount
         FROM merchants
         WHERE status = 'active'
         ORDER BY id ASC`,
      );

      let deductedCount = 0;
      let skippedCount = 0;
      let totalDeductedAmount = 0;

      for (const merchant of merchantsRes.rows) {
        const rent =
          merchant.monthly_rent_amount !== null
            ? Number(merchant.monthly_rent_amount)
            : settings.defaultMonthlyRent;

        if (rent <= 0) {
          skippedCount += 1;
          continue;
        }

        const insertRes = await client.query(
          `INSERT INTO merchant_wallet_transactions
             (merchant_id, entry_type, amount, billing_month, note, created_by)
           VALUES ($1, 'DEDUCT_RENT', $2, $3, $4, $5)
           ON CONFLICT (merchant_id, billing_month) WHERE entry_type = 'DEDUCT_RENT'
           DO NOTHING`,
          [
            merchant.id,
            rent.toFixed(2),
            billingMonth,
            `หักค่าที่ประจำเดือน ${billingMonth}`,
            actor,
          ],
        );

        if ((insertRes.rowCount ?? 0) > 0) {
          deductedCount += 1;
          totalDeductedAmount += rent;
        } else {
          skippedCount += 1;
        }
      }

      await client.query('COMMIT');
      return {
        billingMonth,
        deductedCount,
        skippedCount,
        totalDeductedAmount: Number(totalDeductedAmount.toFixed(2)),
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  @Get()
  @UseGuards(StaffSessionGuard)
  async listWallets() {
    const dateInfo = getBangkokDateParts();
    if (dateInfo.isLastDayOfMonth) {
      await this.runRentDeductionForMonth(dateInfo.billingMonth, 'system-auto-eom');
    }

    const settings = await this.getSettings();
    const isWithdrawOpen =
      !settings.enforceWithdrawWindow ||
      isWithinWithdrawWindow(
        dateInfo.day,
        settings.withdrawStartDay,
        settings.withdrawEndDay,
      );

    const rowsRes = await this.pool.query<MerchantWalletSummaryRow>(
      `SELECT
         m.id,
         m.merchant_code,
         m.name,
         m.status,
         s.stall_code,
         m.monthly_rent_amount AS custom_monthly_rent,
         m.payout_bank_name,
         m.payout_account_number,
         m.payout_account_name,
         COALESCE(p.total_sales, 0) AS total_sales,
         COALESCE(w.total_rent_deducted, 0) AS total_rent_deducted,
         COALESCE(w.total_withdrawn, 0) AS total_withdrawn,
         COALESCE(r.deducted_this_month, false) AS rent_deducted_this_month
       FROM merchants AS m
       LEFT JOIN canteen_stalls AS s ON s.merchant_id = m.id
       LEFT JOIN (
         SELECT merchant_id, SUM(amount) AS total_sales
         FROM payments
         WHERE status = 'COMPLETED'
         GROUP BY merchant_id
       ) AS p ON p.merchant_id = m.id
       LEFT JOIN (
         SELECT
           merchant_id,
           SUM(amount) FILTER (WHERE entry_type = 'DEDUCT_RENT') AS total_rent_deducted,
           SUM(amount) FILTER (WHERE entry_type = 'WITHDRAW') AS total_withdrawn
         FROM merchant_wallet_transactions
         GROUP BY merchant_id
       ) AS w ON w.merchant_id = m.id
       LEFT JOIN (
         SELECT merchant_id, true AS deducted_this_month
         FROM merchant_wallet_transactions
         WHERE entry_type = 'DEDUCT_RENT' AND billing_month = $1
       ) AS r ON r.merchant_id = m.id
       ORDER BY m.id ASC`,
      [dateInfo.billingMonth],
    );

    const payoutSummaryRes = await this.pool.query<{
      today_cash: string;
      today_bank: string;
      total_cash: string;
      total_bank: string;
    }>(
      `SELECT
         COALESCE(SUM(amount) FILTER (
           WHERE entry_type = 'WITHDRAW'
             AND COALESCE(payout_method, 'CASH') = 'CASH'
             AND (created_at AT TIME ZONE 'Asia/Bangkok')::date = (now() AT TIME ZONE 'Asia/Bangkok')::date
         ), 0) AS today_cash,
         COALESCE(SUM(amount) FILTER (
           WHERE entry_type = 'WITHDRAW'
             AND payout_method = 'BANK_TRANSFER'
             AND (created_at AT TIME ZONE 'Asia/Bangkok')::date = (now() AT TIME ZONE 'Asia/Bangkok')::date
         ), 0) AS today_bank,
         COALESCE(SUM(amount) FILTER (
           WHERE entry_type = 'WITHDRAW'
             AND COALESCE(payout_method, 'CASH') = 'CASH'
         ), 0) AS total_cash,
         COALESCE(SUM(amount) FILTER (
           WHERE entry_type = 'WITHDRAW'
             AND payout_method = 'BANK_TRANSFER'
         ), 0) AS total_bank
       FROM merchant_wallet_transactions`,
    );
    const ps = payoutSummaryRes.rows[0];

    const items = rowsRes.rows.map((row) => {
      const totalSales = Number(row.total_sales);
      const totalRentDeducted = Number(row.total_rent_deducted);
      const totalWithdrawn = Number(row.total_withdrawn);
      const availableBalance = Number((totalSales - totalRentDeducted - totalWithdrawn).toFixed(2));
      const customMonthlyRent =
        row.custom_monthly_rent !== null ? Number(row.custom_monthly_rent) : null;
      const effectiveMonthlyRent =
        customMonthlyRent !== null ? customMonthlyRent : settings.defaultMonthlyRent;

      return {
        merchantId: row.id,
        merchantCode: row.merchant_code,
        name: row.name,
        status: row.status,
        stallCode: row.stall_code,
        payoutBankName: row.payout_bank_name,
        payoutAccountNumber: row.payout_account_number,
        payoutAccountName: row.payout_account_name,
        totalSales,
        totalRentDeducted,
        totalWithdrawn,
        availableBalance,
        customMonthlyRent,
        effectiveMonthlyRent,
        rentDeductedThisMonth: row.rent_deducted_this_month,
      };
    });

    return {
      settings,
      schedule: {
        currentBillingMonth: dateInfo.billingMonth,
        todayDayOfMonth: dateInfo.day,
        isLastDayOfMonth: dateInfo.isLastDayOfMonth,
        isWithdrawWindowOpen: isWithdrawOpen,
      },
      payoutSummary: {
        todayCashWithdrawn: Number(ps?.today_cash ?? 0),
        todayBankWithdrawn: Number(ps?.today_bank ?? 0),
        totalCashWithdrawn: Number(ps?.total_cash ?? 0),
        totalBankWithdrawn: Number(ps?.total_bank ?? 0),
      },
      items,
    };
  }

  @Get(':merchantId/transactions')
  @UseGuards(StaffSessionGuard)
  async getMerchantTransactions(
    @Param('merchantId', ParseIntPipe) merchantId: number,
    @Query('month') month?: string,
  ) {
    if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      throw new BadRequestException({
        code: 'INVALID_BILLING_MONTH',
        message: 'รูปแบบเดือนต้องเป็น YYYY-MM เช่น 2026-12',
      });
    }

    const merchantRes = await this.pool.query<{ id: number; name: string; merchant_code: string }>(
      'SELECT id, name, merchant_code FROM merchants WHERE id = $1',
      [merchantId],
    );
    const merchant = merchantRes.rows[0];
    if (!merchant) {
      throw new NotFoundException({
        code: 'MERCHANT_NOT_FOUND',
        message: 'ไม่พบร้านค้าที่ระบุ',
      });
    }

    const params: Array<number | string> = [merchantId];
    let salesMonthClause = '';
    let walletMonthClause = '';
    if (month) {
      params.push(month);
      salesMonthClause = `AND to_char(p.created_at AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM') = $2`;
      walletMonthClause = `AND COALESCE(t.billing_month, to_char(t.created_at AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM')) = $2`;
    }

    const ledgerRes = await this.pool.query<WalletLedgerRow>(
      `SELECT * FROM (
         SELECT
           p.id::text AS id,
           'SALE'::varchar AS entry_type,
           NULL::varchar AS payout_method,
           p.amount,
           to_char(p.created_at AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM') AS billing_month,
           CASE
             WHEN p.item_summary IS NOT NULL AND TRIM(p.item_summary) <> ''
             THEN (p.item_summary || ' (' || p.payment_mode || ')')::varchar
             ELSE ('ยอดขาย (' || p.payment_mode || ')')::varchar
           END AS note,
           NULL::varchar AS created_by,
           p.created_at
         FROM payments AS p
         WHERE p.merchant_id = $1 AND p.status = 'COMPLETED' ${salesMonthClause}
         UNION ALL
         SELECT
           ('wt-' || t.id)::text AS id,
           t.entry_type,
           t.payout_method,
           t.amount,
           t.billing_month,
           t.note,
           t.created_by,
           t.created_at
         FROM merchant_wallet_transactions AS t
         WHERE t.merchant_id = $1 ${walletMonthClause}
       ) AS combined
       ORDER BY created_at DESC
       LIMIT 200`,
      params,
    );

    const dailyRes = await this.pool.query<DailySummaryLedgerRow>(
      `SELECT * FROM (
         SELECT
           ('day-' || to_char(p.created_at AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD'))::text AS id,
           'DAILY_SALE'::varchar AS entry_type,
           NULL::varchar AS payout_method,
           SUM(p.amount) AS amount,
           COUNT(*)::int AS tx_count,
           COUNT(*) FILTER (WHERE p.payment_mode = 'ONLINE')::int AS online_count,
           COUNT(*) FILTER (WHERE p.payment_mode = 'OFFLINE')::int AS offline_count,
           to_char(p.created_at AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM') AS billing_month,
           ('ยอดขายรวมประจำวัน (' || COUNT(*) || ' รายการ)')::varchar AS note,
           MAX(p.created_at) AS created_at
         FROM payments AS p
         WHERE p.merchant_id = $1 AND p.status = 'COMPLETED' ${salesMonthClause}
         GROUP BY to_char(p.created_at AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD'),
                  to_char(p.created_at AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM')
         UNION ALL
         SELECT
           ('wt-' || t.id)::text AS id,
           t.entry_type,
           t.payout_method,
           t.amount,
           1::int AS tx_count,
           0::int AS online_count,
           0::int AS offline_count,
           t.billing_month,
           t.note,
           t.created_at
         FROM merchant_wallet_transactions AS t
         WHERE t.merchant_id = $1 ${walletMonthClause}
       ) AS daily_combined
       ORDER BY created_at DESC
       LIMIT 200`,
      params,
    );

    return {
      merchant: {
        id: merchant.id,
        merchantCode: merchant.merchant_code,
        name: merchant.name,
      },
      dailyItems: dailyRes.rows.map((row) => ({
        id: row.id,
        entryType: row.entry_type,
        payoutMethod: row.payout_method,
        amount: Number(row.amount),
        txCount: row.tx_count,
        onlineCount: row.online_count,
        offlineCount: row.offline_count,
        billingMonth: row.billing_month,
        note: row.note,
        createdAt: row.created_at.toISOString(),
      })),
      items: ledgerRes.rows.map((row) => ({
        id: row.id,
        entryType: row.entry_type,
        payoutMethod: row.payout_method,
        amount: Number(row.amount),
        billingMonth: row.billing_month,
        note: row.note,
        createdBy: row.created_by,
        createdAt: row.created_at.toISOString(),
      })),
    };
  }

  @Post(':merchantId/withdraw')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(StaffSessionGuard)
  async withdraw(
    @Param('merchantId', ParseIntPipe) merchantId: number,
    @Body() dto: WithdrawMerchantWalletDto,
  ) {
    const amount = Number(dto.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException({
        code: 'INVALID_AMOUNT',
        message: 'จำนวนเงินที่เบิกต้องมากกว่า 0',
      });
    }

    const dateInfo = getBangkokDateParts();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1)', [merchantId]);

      const settings = await this.getSettings(client);
      if (
        settings.enforceWithdrawWindow &&
        !isWithinWithdrawWindow(
          dateInfo.day,
          settings.withdrawStartDay,
          settings.withdrawEndDay,
        )
      ) {
        throw new BadRequestException({
          code: 'OUTSIDE_WITHDRAW_WINDOW',
          message: `ไม่อยู่ในช่วงเวลาที่เบิกเงินได้ (เปิดเบิกวันที่ ${settings.withdrawStartDay}–${settings.withdrawEndDay} ของทุกเดือน)`,
        });
      }

      const merchantCheck = await client.query<{ id: number; payout_account_number: string | null }>(
        'SELECT id, payout_account_number FROM merchants WHERE id = $1',
        [merchantId],
      );
      const merchantRow = merchantCheck.rows[0];
      if (!merchantRow) {
        throw new NotFoundException({
          code: 'MERCHANT_NOT_FOUND',
          message: 'ไม่พบร้านค้าที่ระบุ',
        });
      }

      const payoutMethod: 'CASH' | 'BANK_TRANSFER' = dto.payoutMethod ?? 'CASH';
      if (payoutMethod === 'BANK_TRANSFER' && !merchantRow.payout_account_number?.trim()) {
        throw new BadRequestException({
          code: 'PAYOUT_ACCOUNT_REQUIRED',
          message: 'ร้านค้านี้ยังไม่ได้ระบุเลขที่บัญชีธนาคารหรือพร้อมเพย์ จึงไม่สามารถเบิกแบบโอนธนาคารได้',
        });
      }

      const balRes = await client.query<{ available_balance: string }>(
        `SELECT (
           COALESCE((SELECT SUM(amount) FROM payments WHERE merchant_id = $1 AND status = 'COMPLETED'), 0)
           - COALESCE((SELECT SUM(amount) FROM merchant_wallet_transactions WHERE merchant_id = $1 AND entry_type IN ('DEDUCT_RENT', 'WITHDRAW')), 0)
         ) AS available_balance`,
        [merchantId],
      );
      const availableBalance = Number(balRes.rows[0]?.available_balance ?? 0);
      if (amount > availableBalance) {
        throw new BadRequestException({
          code: 'INSUFFICIENT_WALLET_BALANCE',
          message: `ยอดเงินคงเหลือไม่พอ (คงเหลือ ${availableBalance.toFixed(2)} บาท)`,
        });
      }

      const defaultNote =
        payoutMethod === 'BANK_TRANSFER'
          ? `โอนเข้าบัญชีร้านค้า (${dateInfo.billingMonth})`
          : `เบิกเงินสดหน้าเคาน์เตอร์ (${dateInfo.billingMonth})`;
      const note = dto.note?.trim() || defaultNote;
      const insertRes = await client.query<{ id: number; created_at: Date }>(
        `INSERT INTO merchant_wallet_transactions
           (merchant_id, entry_type, payout_method, amount, billing_month, note, created_by)
         VALUES ($1, 'WITHDRAW', $2, $3, $4, $5, 'staff-portal')
         RETURNING id, created_at`,
        [merchantId, payoutMethod, amount.toFixed(2), dateInfo.billingMonth, note],
      );

      await client.query('COMMIT');
      return {
        id: insertRes.rows[0].id,
        merchantId,
        payoutMethod,
        amount: Number(amount.toFixed(2)),
        availableBalanceAfter: Number((availableBalance - amount).toFixed(2)),
        billingMonth: dateInfo.billingMonth,
        note,
        createdAt: insertRes.rows[0].created_at.toISOString(),
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  @Patch('settings')
  @UseGuards(AdminRoleGuard)
  async updateSettings(
    @Body() dto: UpdateWalletSettingsDto,
    @Req() req: AuthenticatedAdminRequest,
  ) {
    if (dto.withdrawStartDay > dto.withdrawEndDay) {
      throw new BadRequestException({
        code: 'INVALID_WITHDRAW_WINDOW',
        message: 'วันเริ่มเบิกต้องไม่มากกว่าวันสิ้นสุดการเบิก',
      });
    }

    const updatedBy = req.adminUser?.username ?? 'admin';
    const enforceWithdrawWindow = dto.enforceWithdrawWindow ?? false;
    await this.pool.query(
      `UPDATE school_wallet_settings
       SET default_monthly_rent = $1,
           withdraw_start_day = $2,
           withdraw_end_day = $3,
           enforce_withdraw_window = $4,
           updated_by = $5,
           updated_at = now()
       WHERE id = 1`,
      [
        Number(dto.defaultMonthlyRent).toFixed(2),
        dto.withdrawStartDay,
        dto.withdrawEndDay,
        enforceWithdrawWindow,
        updatedBy,
      ],
    );

    return { settings: await this.getSettings() };
  }

  @Patch(':merchantId/rent')
  @UseGuards(AdminRoleGuard)
  async updateMerchantRent(
    @Param('merchantId', ParseIntPipe) merchantId: number,
    @Body() dto: UpdateMerchantRentDto,
  ) {
    const rentValue =
      dto.monthlyRentAmount !== null && dto.monthlyRentAmount !== undefined
        ? Number(dto.monthlyRentAmount).toFixed(2)
        : null;

    const res = await this.pool.query(
      `UPDATE merchants
       SET monthly_rent_amount = $1
       WHERE id = $2
       RETURNING id`,
      [rentValue, merchantId],
    );

    if (res.rowCount === 0) {
      throw new NotFoundException({
        code: 'MERCHANT_NOT_FOUND',
        message: 'ไม่พบร้านค้าที่ระบุ',
      });
    }

    return {
      merchantId,
      customMonthlyRent: rentValue !== null ? Number(rentValue) : null,
    };
  }

  @Patch(':merchantId/payout-account')
  @UseGuards(AdminRoleGuard)
  async updateMerchantPayoutAccount(
    @Param('merchantId', ParseIntPipe) merchantId: number,
    @Body() dto: UpdateMerchantPayoutAccountDto,
  ) {
    const bankName = dto.payoutBankName?.trim() || null;
    const accountNumber = dto.payoutAccountNumber?.trim() || null;
    const accountName = dto.payoutAccountName?.trim() || null;

    const res = await this.pool.query(
      `UPDATE merchants
       SET payout_bank_name = $1,
           payout_account_number = $2,
           payout_account_name = $3
       WHERE id = $4
       RETURNING id`,
      [bankName, accountNumber, accountName, merchantId],
    );

    if (res.rowCount === 0) {
      throw new NotFoundException({
        code: 'MERCHANT_NOT_FOUND',
        message: 'ไม่พบร้านค้าที่ระบุ',
      });
    }

    return {
      merchantId,
      payoutBankName: bankName,
      payoutAccountNumber: accountNumber,
      payoutAccountName: accountName,
    };
  }

  @Post('deduct-rent')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminRoleGuard)
  async deductMonthlyRent(
    @Body() dto: DeductMonthlyRentDto,
    @Req() req: AuthenticatedAdminRequest,
  ) {
    const dateInfo = getBangkokDateParts();
    const billingMonth = dto.billingMonth?.trim() || dateInfo.billingMonth;
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(billingMonth)) {
      throw new BadRequestException({
        code: 'INVALID_BILLING_MONTH',
        message: 'รูปแบบเดือนต้องเป็น YYYY-MM เช่น 2026-12',
      });
    }

    const actor = req.adminUser?.username ?? 'admin';
    return this.runRentDeductionForMonth(billingMonth, actor);
  }
}
