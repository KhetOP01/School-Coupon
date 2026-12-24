import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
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
import { PostgresDatabase } from '../../../../shared/postgres-database';
import { AdminRoleGuard, AuthenticatedAdminRequest } from '../../../school-configuration';
import { StaffAuthGuard } from './staff-auth.guard';

interface StudentRow {
  id: number;
  student_code: string;
  first_name: string;
  last_name: string;
  wallet_balance: string;
  current_daily_limit: string;
  next_daily_limit: string;
  departed_at: Date | null;
  grade_level: string | null;
  classroom: string | null;
  departure_reason: string | null;
  card_id: number | null;
  rfid_uid: string | null;
  card_status: string | null;
}

interface StatsRow {
  total_students: string;
  active_cards: string;
  suspended_cards: string;
  total_wallet_balance: string;
  pending_settlements: string;
  pending_settlement_amount: string;
  today_payments_count: string;
  today_payments_amount: string;
}

@Controller('admin')
@UseGuards(StaffAuthGuard)
export class AdminQueryController {
  constructor(
    @Inject(PostgresDatabase)
    private readonly db: PostgresDatabase,
  ) {}

  @Get('students')
  async listStudents(
    @Query('search') search?: string,
    @Query('gradeLevel') gradeLevel?: string,
  ) {
    const trimmed = search?.trim();
    const trimmedGrade = gradeLevel?.trim().toUpperCase();
    const params: unknown[] = [];
    const conditions: string[] = [];

    if (trimmed) {
      params.push(`%${trimmed}%`);
      const idx = params.length;
      conditions.push(`(
        s.student_code ILIKE $${idx}
        OR s.first_name ILIKE $${idx}
        OR s.last_name ILIKE $${idx}
        OR c.rfid_uid ILIKE $${idx}
        OR COALESCE(s.classroom, '') ILIKE $${idx}
      )`);
    }

    if (trimmedGrade && ['M1', 'M2', 'M3', 'M4', 'M5', 'M6'].includes(trimmedGrade)) {
      params.push(trimmedGrade);
      conditions.push(`s.grade_level = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await this.db.pool.query<StudentRow>(
      `
      SELECT
        s.id,
        s.student_code,
        s.first_name,
        s.last_name,
        s.wallet_balance::text AS wallet_balance,
        s.current_daily_limit::text AS current_daily_limit,
        s.next_daily_limit::text AS next_daily_limit,
        s.departed_at,
        s.grade_level,
        s.classroom,
        s.departure_reason,
        c.id AS card_id,
        c.rfid_uid,
        c.status AS card_status
      FROM students s
      LEFT JOIN LATERAL (
        SELECT rc.id, rc.rfid_uid, rc.status
        FROM rfid_cards rc
        WHERE rc.student_id = s.id
        ORDER BY CASE WHEN rc.status = 'active' THEN 0 ELSE 1 END, rc.id DESC
        LIMIT 1
      ) c ON true
      ${whereClause}
      ORDER BY s.id ASC
      `,
      params,
    );

    return {
      students: result.rows.map((row) => ({
        id: row.id,
        studentCode: row.student_code,
        firstName: row.first_name,
        lastName: row.last_name,
        name: `${row.first_name} ${row.last_name}`,
        walletBalance: Number(row.wallet_balance).toFixed(2),
        currentDailyLimit: Number(row.current_daily_limit).toFixed(2),
        nextDailyLimit: Number(row.next_daily_limit).toFixed(2),
        departedAt: row.departed_at ? row.departed_at.toISOString() : null,
        gradeLevel: row.grade_level,
        classroom: row.classroom,
        departureReason: row.departure_reason,
        cardId: row.card_id,
        rfidUid: row.rfid_uid,
        cardStatus: row.card_status,
      })),
    };
  }

  @Get('stats')
  async getStats() {
    const result = await this.db.pool.query<StatsRow>(`
      SELECT
        (SELECT COUNT(*)::text FROM students) AS total_students,
        (SELECT COUNT(*)::text FROM rfid_cards WHERE status = 'active') AS active_cards,
        (SELECT COUNT(*)::text FROM rfid_cards WHERE status = 'suspended') AS suspended_cards,
        (SELECT COALESCE(SUM(wallet_balance), 0)::text FROM students) AS total_wallet_balance,
        (SELECT COUNT(*)::text FROM settlements WHERE status = 'PENDING_APPROVAL') AS pending_settlements,
        (SELECT COALESCE(SUM(net_amount), 0)::text FROM settlements WHERE status = 'PENDING_APPROVAL') AS pending_settlement_amount,
        (SELECT COUNT(*)::text FROM payments WHERE status = 'COMPLETED' AND created_at::date = CURRENT_DATE) AS today_payments_count,
        (SELECT COALESCE(SUM(amount), 0)::text FROM payments WHERE status = 'COMPLETED' AND created_at::date = CURRENT_DATE) AS today_payments_amount
    `);

    const row = result.rows[0];
    return {
      totalStudents: Number(row.total_students),
      activeCards: Number(row.active_cards),
      suspendedCards: Number(row.suspended_cards),
      totalWalletBalance: Number(row.total_wallet_balance).toFixed(2),
      pendingSettlements: Number(row.pending_settlements),
      pendingSettlementAmount: Number(row.pending_settlement_amount).toFixed(2),
      todayPaymentsCount: Number(row.today_payments_count),
      todayPaymentsAmount: Number(row.today_payments_amount).toFixed(2),
    };
  }

  @Post('students')
  async createStudentWithCard(
    @Body()
    body: {
      studentCode?: string;
      firstName?: string;
      lastName?: string;
      rfidUid?: string;
      initialBalance?: number | string;
      dailyLimit?: number | string;
    },
  ) {
    const studentCode = typeof body.studentCode === 'string' ? body.studentCode.trim() : '';
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';
    const rfidUid = typeof body.rfidUid === 'string' ? body.rfidUid.trim() : '';

    if (
      !studentCode ||
      !firstName ||
      !lastName ||
      !rfidUid ||
      studentCode.length > 20 ||
      firstName.length > 100 ||
      lastName.length > 100 ||
      rfidUid.length > 50
    ) {
      throw new BadRequestException({
        code: 'INVALID_NEW_STUDENT',
        message: 'กรุณากรอกรหัสนักเรียน ชื่อ นามสกุล และ RFID UID ให้ครบถ้วน',
      });
    }

    const parsedBalance =
      body.initialBalance === undefined || body.initialBalance === ''
        ? 0
        : Number(body.initialBalance);
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      throw new BadRequestException({
        code: 'INVALID_INITIAL_BALANCE',
        message: 'ยอดเงินเริ่มต้นต้องเป็นตัวเลขตั้งแต่ 0 บาทขึ้นไป',
      });
    }

    const parsedLimit =
      body.dailyLimit === undefined || body.dailyLimit === '' ? 200 : Number(body.dailyLimit);
    if (!Number.isFinite(parsedLimit) || parsedLimit < 0) {
      throw new BadRequestException({
        code: 'INVALID_DAILY_LIMIT',
        message: 'วงเงินต่อวันต้องเป็นตัวเลขตั้งแต่ 0 บาทขึ้นไป',
      });
    }

    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');

      const studentRes = await client.query<{
        id: number;
        student_code: string;
        first_name: string;
        last_name: string;
        wallet_balance: string;
      }>(
        `
        INSERT INTO students (
          student_code,
          first_name,
          last_name,
          wallet_balance,
          current_daily_limit,
          next_daily_limit
        )
        VALUES ($1, $2, $3, $4, $5, $5)
        RETURNING id, student_code, first_name, last_name, wallet_balance::text AS wallet_balance
        `,
        [studentCode, firstName, lastName, parsedBalance.toFixed(2), parsedLimit.toFixed(2)],
      );
      const student = studentRes.rows[0];

      const cardRes = await client.query<{
        id: number;
        rfid_uid: string;
        status: string;
      }>(
        `
        INSERT INTO rfid_cards (rfid_uid, student_id, status)
        VALUES ($1, $2, 'active')
        RETURNING id, rfid_uid, status
        `,
        [rfidUid, student.id],
      );
      const card = cardRes.rows[0];

      await client.query('COMMIT');

      return {
        studentId: student.id,
        studentCode: student.student_code,
        firstName: student.first_name,
        lastName: student.last_name,
        walletBalance: Number(student.wallet_balance).toFixed(2),
        cardId: card.id,
        rfidUid: card.rfid_uid,
        cardStatus: card.status,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      if (typeof error === 'object' && error !== null && 'code' in error) {
        const pgErr = error as { code?: string; constraint?: string };
        if (pgErr.code === '23505') {
          if (pgErr.constraint?.includes('rfid_uid')) {
            throw new ConflictException({
              code: 'RFID_UID_CONFLICT',
              message: 'รหัส RFID UID นี้ถูกใช้งานในระบบแล้ว',
            });
          }
          throw new ConflictException({
            code: 'STUDENT_CODE_CONFLICT',
            message: 'รหัสนักเรียนนี้มีอยู่ในระบบแล้ว',
          });
        }
      }
      throw error;
    } finally {
      client.release();
    }
  }

  @Patch('students/:id')
  async updateStudentProfile(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      studentCode?: string;
      firstName?: string;
      lastName?: string;
    },
  ) {
    const studentCode = typeof body.studentCode === 'string' ? body.studentCode.trim() : '';
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';

    if (
      !studentCode ||
      !firstName ||
      !lastName ||
      studentCode.length > 20 ||
      firstName.length > 100 ||
      lastName.length > 100
    ) {
      throw new BadRequestException({
        code: 'INVALID_STUDENT_PROFILE',
        message: 'กรุณากรอกรหัสนักเรียน ชื่อ และนามสกุลให้ครบถ้วนและถูกต้อง',
      });
    }

    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query<{
        id: number;
        student_code: string;
        first_name: string;
        last_name: string;
        wallet_balance: string;
      }>(
        `
        UPDATE students
        SET student_code = $1,
            first_name = $2,
            last_name = $3,
            updated_at = now()
        WHERE id = $4
        RETURNING id, student_code, first_name, last_name, wallet_balance::text AS wallet_balance
        `,
        [studentCode, firstName, lastName, id],
      );

      if (result.rowCount === 0) {
        throw new NotFoundException({
          code: 'STUDENT_NOT_FOUND',
          message: 'Student not found.',
        });
      }

      await client.query('COMMIT');

      const row = result.rows[0];
      return {
        id: row.id,
        studentCode: row.student_code,
        firstName: row.first_name,
        lastName: row.last_name,
        walletBalance: Number(row.wallet_balance).toFixed(2),
      };
    } catch (error) {
      await client.query('ROLLBACK');
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code?: string }).code === '23505'
      ) {
        throw new ConflictException({
          code: 'STUDENT_CODE_CONFLICT',
          message: 'รหัสนักเรียนนี้มีอยู่ในระบบแล้ว',
        });
      }
      throw error;
    } finally {
      client.release();
    }
  }

  @Get('students/:id/wallet-adjustments')
  @UseGuards(AdminRoleGuard)
  async listWalletAdjustments(@Param('id', ParseIntPipe) id: number) {
    const result = await this.db.pool.query<{
      id: string;
      previous_balance: string;
      new_balance: string;
      delta: string;
      reason: string;
      created_at: Date;
    }>(
      `
      SELECT id::text, previous_balance::text, new_balance::text, delta::text, reason, created_at
      FROM wallet_adjustments
      WHERE student_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT 20
      `,
      [id],
    );

    return {
      adjustments: result.rows.map((row) => ({
        id: row.id,
        previousBalance: Number(row.previous_balance).toFixed(2),
        newBalance: Number(row.new_balance).toFixed(2),
        delta: Number(row.delta).toFixed(2),
        reason: row.reason,
        createdAt: row.created_at.toISOString(),
      })),
    };
  }

  @Post('students/:id/wallet-adjustments')
  @UseGuards(AdminRoleGuard)
  async adjustStudentWallet(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    body: {
      newBalance?: string | number;
      reason?: string;
    },
    @Req() request: AuthenticatedAdminRequest,
  ) {
    const parsedNewBalance = Number(body.newBalance);
    if (
      body.newBalance === undefined ||
      body.newBalance === null ||
      String(body.newBalance).trim() === '' ||
      !Number.isFinite(parsedNewBalance) ||
      parsedNewBalance < 0 ||
      Math.round(parsedNewBalance * 100) !== parsedNewBalance * 100
    ) {
      throw new BadRequestException({
        code: 'INVALID_WALLET_BALANCE',
        message: 'ยอดเงิน Wallet ต้องเป็นตัวเลขไม่ติดลบ (ทศนิยมไม่เกิน 2 ตำแหน่ง)',
      });
    }

    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (!reason) {
      throw new BadRequestException({
        code: 'ADJUSTMENT_REASON_REQUIRED',
        message: 'กรุณาระบุเหตุผลในการปรับยอดเงิน Wallet',
      });
    }

    const actor = request.adminUser?.username ?? 'admin';
    const recordedReason = `${reason} (โดย ${actor})`;

    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');

      const existing = await client.query<{ wallet_balance: string }>(
        'SELECT wallet_balance::text AS wallet_balance FROM students WHERE id = $1 FOR UPDATE',
        [id],
      );
      if (existing.rowCount === 0) {
        throw new NotFoundException({
          code: 'STUDENT_NOT_FOUND',
          message: 'Student not found.',
        });
      }

      const currentBalance = Number(existing.rows[0].wallet_balance);
      if (Math.abs(parsedNewBalance - currentBalance) <= 0.0001) {
        throw new BadRequestException({
          code: 'WALLET_BALANCE_UNCHANGED',
          message: 'ยอดเงินใหม่ต้องแตกต่างจากยอดเงินเดิม',
        });
      }

      const delta = Number((parsedNewBalance - currentBalance).toFixed(2));
      await client.query(
        'UPDATE students SET wallet_balance = $1, updated_at = now() WHERE id = $2',
        [parsedNewBalance.toFixed(2), id],
      );

      const adjRes = await client.query<{
        id: string;
        previous_balance: string;
        new_balance: string;
        delta: string;
        reason: string;
        created_at: Date;
      }>(
        `
        INSERT INTO wallet_adjustments (student_id, previous_balance, new_balance, delta, reason)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id::text, previous_balance::text, new_balance::text, delta::text, reason, created_at
        `,
        [id, currentBalance.toFixed(2), parsedNewBalance.toFixed(2), delta.toFixed(2), recordedReason],
      );

      await client.query('COMMIT');

      const adj = adjRes.rows[0];
      return {
        walletBalance: parsedNewBalance.toFixed(2),
        adjustment: {
          id: adj.id,
          previousBalance: Number(adj.previous_balance).toFixed(2),
          newBalance: Number(adj.new_balance).toFixed(2),
          delta: Number(adj.delta).toFixed(2),
          reason: adj.reason,
          createdAt: adj.created_at.toISOString(),
        },
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
