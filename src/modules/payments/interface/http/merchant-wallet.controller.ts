import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Put,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { verifyMobileToken } from '../../../../shared/mobile-auth';
import { PostgresDatabase } from '../../../../shared/postgres-database';

interface SettingsRow {
  default_monthly_rent: string;
  withdraw_start_day: number;
  withdraw_end_day: number;
  enforce_withdraw_window: boolean;
}

interface MerchantWalletOverviewRow {
  id: number;
  merchant_code: string;
  name: string;
  status: 'active' | 'suspended' | 'inactive';
  stall_code: string | null;
  monthly_rent_amount: string | null;
  payout_bank_name: string | null;
  payout_account_number: string | null;
  payout_account_name: string | null;
  today_sales: string;
  today_tx_count: number;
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

function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

@Controller('merchant/wallet')
export class MerchantWalletController {
  constructor(
    @Inject(PostgresDatabase)
    private readonly db: PostgresDatabase,
  ) {}

  private authenticateMerchant(authHeader: string | undefined): number {
    const token = extractBearerToken(authHeader);
    const payload = token ? verifyMobileToken(token) : null;
    const merchantId = payload && payload.role === 'merchant' ? Number(payload.sub) : NaN;
    if (!Number.isInteger(merchantId) || merchantId <= 0) {
      throw new UnauthorizedException({
        code: 'AUTHENTICATION_REQUIRED',
        message: 'กรุณาเข้าสู่ระบบร้านค้าใหม่อีกครั้ง',
      });
    }
    return merchantId;
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  async getWalletOverview(@Headers('authorization') authHeader: string | undefined) {
    const merchantId = this.authenticateMerchant(authHeader);
    const dateInfo = getBangkokDateParts();

    const settingsRes = await this.db.pool.query<SettingsRow>(
      `SELECT default_monthly_rent, withdraw_start_day, withdraw_end_day, enforce_withdraw_window
       FROM school_wallet_settings
       WHERE id = 1`,
    );
    const settingsRow = settingsRes.rows[0];
    const defaultMonthlyRent = settingsRow ? Number(settingsRow.default_monthly_rent) : 1500;
    const withdrawStartDay = settingsRow ? settingsRow.withdraw_start_day : 1;
    const withdrawEndDay = settingsRow ? settingsRow.withdraw_end_day : 10;
    const enforceWithdrawWindow = settingsRow ? settingsRow.enforce_withdraw_window : false;
    const isWithdrawWindowOpen =
      !enforceWithdrawWindow ||
      isWithinWithdrawWindow(dateInfo.day, withdrawStartDay, withdrawEndDay);

    const overviewRes = await this.db.pool.query<MerchantWalletOverviewRow>(
      `SELECT
         m.id,
         m.merchant_code,
         m.name,
         m.status,
         s.stall_code,
         m.monthly_rent_amount,
         m.payout_bank_name,
         m.payout_account_number,
         m.payout_account_name,
         COALESCE(p.today_sales, 0) AS today_sales,
         COALESCE(p.today_tx_count, 0)::int AS today_tx_count,
         COALESCE(p.total_sales, 0) AS total_sales,
         COALESCE(w.total_rent_deducted, 0) AS total_rent_deducted,
         COALESCE(w.total_withdrawn, 0) AS total_withdrawn,
         COALESCE(r.deducted_this_month, false) AS rent_deducted_this_month
       FROM merchants AS m
       LEFT JOIN canteen_stalls AS s ON s.merchant_id = m.id
       LEFT JOIN (
         SELECT
           merchant_id,
           SUM(amount) AS total_sales,
           SUM(amount) FILTER (
             WHERE (created_at AT TIME ZONE 'Asia/Bangkok')::date = (now() AT TIME ZONE 'Asia/Bangkok')::date
           ) AS today_sales,
           COUNT(*) FILTER (
             WHERE (created_at AT TIME ZONE 'Asia/Bangkok')::date = (now() AT TIME ZONE 'Asia/Bangkok')::date
           )::int AS today_tx_count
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
         WHERE entry_type = 'DEDUCT_RENT' AND billing_month = $2
       ) AS r ON r.merchant_id = m.id
       WHERE m.id = $1`,
      [merchantId, dateInfo.billingMonth],
    );

    const row = overviewRes.rows[0];
    if (!row || row.status !== 'active') {
      throw new UnauthorizedException({
        code: 'AUTHENTICATION_REQUIRED',
        message: 'ไม่พบบัญชีร้านค้าหรือร้านค้าถูกระงับ',
      });
    }

    const totalSales = Number(row.total_sales);
    const totalRentDeducted = Number(row.total_rent_deducted);
    const totalWithdrawn = Number(row.total_withdrawn);
    const availableBalance = Number((totalSales - totalRentDeducted - totalWithdrawn).toFixed(2));
    const effectiveMonthlyRent =
      row.monthly_rent_amount !== null ? Number(row.monthly_rent_amount) : defaultMonthlyRent;

    return {
      merchant: {
        id: row.id,
        merchantCode: row.merchant_code,
        name: row.name,
        status: row.status,
        stallCode: row.stall_code,
      },
      payoutAccount: {
        bankName: row.payout_bank_name,
        accountNumber: row.payout_account_number,
        accountName: row.payout_account_name,
      },
      wallet: {
        todaySales: Number(row.today_sales),
        todayTxCount: row.today_tx_count,
        totalSales,
        totalRentDeducted,
        totalWithdrawn,
        availableBalance,
        effectiveMonthlyRent,
        rentDeductedThisMonth: row.rent_deducted_this_month,
      },
      schedule: {
        currentBillingMonth: dateInfo.billingMonth,
        todayDayOfMonth: dateInfo.day,
        isLastDayOfMonth: dateInfo.isLastDayOfMonth,
        withdrawStartDay,
        withdrawEndDay,
        enforceWithdrawWindow,
        isWithdrawWindowOpen,
      },
    };
  }

  @Get('transactions')
  @HttpCode(HttpStatus.OK)
  async getWalletTransactions(
    @Headers('authorization') authHeader: string | undefined,
    @Query('month') month?: string,
  ) {
    const merchantId = this.authenticateMerchant(authHeader);

    if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      throw new BadRequestException({
        code: 'INVALID_BILLING_MONTH',
        message: 'รูปแบบเดือนต้องเป็น YYYY-MM เช่น 2026-12',
      });
    }

    const merchantRes = await this.db.pool.query<{
      id: number;
      name: string;
      merchant_code: string;
      status: 'active' | 'suspended' | 'inactive';
    }>('SELECT id, name, merchant_code, status FROM merchants WHERE id = $1', [merchantId]);

    const merchant = merchantRes.rows[0];
    if (!merchant || merchant.status !== 'active') {
      throw new UnauthorizedException({
        code: 'AUTHENTICATION_REQUIRED',
        message: 'ไม่พบบัญชีร้านค้าหรือร้านค้าถูกระงับ',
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

    const ledgerRes = await this.db.pool.query<WalletLedgerRow>(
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

    const dailyRes = await this.db.pool.query<DailySummaryLedgerRow>(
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

  @Put('payout-account')
  @HttpCode(HttpStatus.OK)
  async updatePayoutAccount(
    @Headers('authorization') authHeader: string | undefined,
    @Body()
    body: {
      bankName?: string;
      accountNumber?: string;
      accountName?: string;
    },
  ) {
    const merchantId = this.authenticateMerchant(authHeader);
    const bankName = typeof body?.bankName === 'string' ? body.bankName.trim().slice(0, 100) : '';
    const accountNumber =
      typeof body?.accountNumber === 'string' ? body.accountNumber.trim().slice(0, 50) : '';
    const accountName =
      typeof body?.accountName === 'string' ? body.accountName.trim().slice(0, 150) : '';

    if (!bankName || !accountNumber) {
      throw new BadRequestException({
        code: 'INVALID_PAYOUT_ACCOUNT',
        message: 'กรุณาเลือกธนาคาร/พร้อมเพย์ และกรอกเลขที่บัญชีให้ครบถ้วน',
      });
    }

    const updated = await this.db.pool.query<{
      payout_bank_name: string | null;
      payout_account_number: string | null;
      payout_account_name: string | null;
    }>(
      `UPDATE merchants
       SET payout_bank_name = $1,
           payout_account_number = $2,
           payout_account_name = $3
       WHERE id = $4
       RETURNING payout_bank_name, payout_account_number, payout_account_name`,
      [bankName, accountNumber, accountName || null, merchantId],
    );

    if (updated.rowCount === 0) {
      throw new UnauthorizedException({
        code: 'AUTHENTICATION_REQUIRED',
        message: 'ไม่พบบัญชีร้านค้า',
      });
    }

    const row = updated.rows[0];
    return {
      payoutAccount: {
        bankName: row.payout_bank_name,
        accountNumber: row.payout_account_number,
        accountName: row.payout_account_name,
      },
    };
  }
}
