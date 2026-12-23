import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { verifyMobileToken } from '../../../../shared/mobile-auth';
import { PostgresDatabase } from '../../../../shared/postgres-database';
import { RefundDepartingStudentUseCase } from '../../application/refund-departing-student';
import { StaffAuthGuard } from './staff-auth.guard';

type RequestType = 'WITHDRAW' | 'DEPARTURE';
type PayoutMethod = 'CASH' | 'BANK_TRANSFER';
type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface RefundRequestRow {
  id: number;
  student_id: number;
  parent_id: number | null;
  request_type: RequestType;
  amount: string;
  reason: string | null;
  payout_method: PayoutMethod;
  bank_info: string | null;
  status: RequestStatus;
  admin_note: string | null;
  processed_by: string | null;
  processed_at: Date | null;
  created_at: Date;
  student_code?: string;
  first_name?: string;
  last_name?: string;
  classroom?: string | null;
  wallet_balance?: string;
  card_status?: string | null;
  parent_name?: string | null;
  parent_phone?: string | null;
}

@Controller()
export class RefundRequestsController {
  constructor(
    @Inject(PostgresDatabase)
    private readonly db: PostgresDatabase,
    @Inject(RefundDepartingStudentUseCase)
    private readonly refundDepartingUseCase: RefundDepartingStudentUseCase,
  ) {}

  private extractParentId(authorization?: string, headerParentId?: string): number {
    if (authorization?.startsWith('Bearer ')) {
      const token = authorization.slice('Bearer '.length).trim();
      const verified = verifyMobileToken(token);
      if (verified && verified.role === 'parent') {
        return Number(verified.sub);
      }
      if (/^\d+$/.test(token)) {
        return Number(token);
      }
    }
    if (headerParentId && /^\d+$/.test(headerParentId.trim())) {
      return Number(headerParentId.trim());
    }
    if (headerParentId && /^parent-(\d+)$/i.test(headerParentId.trim())) {
      return Number(headerParentId.trim().slice(7));
    }
    throw new UnauthorizedException({
      code: 'PARENT_AUTH_REQUIRED',
      message: 'กรุณาเข้าสู่ระบบผู้ปกครองก่อนทำรายการ',
    });
  }

  private async verifyParentOwnsStudent(parentId: number, studentId: number) {
    const link = await this.db.pool.query(
      'SELECT 1 FROM parent_students WHERE parent_id = $1 AND student_id = $2',
      [parentId, studentId],
    );
    if (link.rowCount === 0) {
      throw new ForbiddenException({
        code: 'STUDENT_ACCESS_DENIED',
        message: 'บัญชีนี้ไม่มีสิทธิ์ยื่นคำขอให้นักเรียนคนนี้',
      });
    }
  }

  private mapRow(row: RefundRequestRow) {
    return {
      id: row.id,
      studentId: row.student_id,
      studentCode: row.student_code ?? undefined,
      studentName:
        row.first_name && row.last_name
          ? `${row.first_name} ${row.last_name}`
          : undefined,
      classroom: row.classroom ?? null,
      walletBalance:
        row.wallet_balance !== undefined
          ? Number(row.wallet_balance).toFixed(2)
          : undefined,
      cardStatus: row.card_status ?? null,
      parentId: row.parent_id,
      parentName: row.parent_name ?? null,
      parentPhone: row.parent_phone ?? null,
      requestType: row.request_type,
      amount: Number(row.amount).toFixed(2),
      reason: row.reason,
      payoutMethod: row.payout_method,
      bankInfo: row.bank_info,
      status: row.status,
      adminNote: row.admin_note,
      processedBy: row.processed_by,
      processedAt: row.processed_at ? row.processed_at.toISOString() : null,
      createdAt: row.created_at.toISOString(),
    };
  }

  // ==================== PARENT ENDPOINTS ====================

  @Get('parent/students/:studentId/refund-requests')
  async listParentRequests(
    @Param('studentId', ParseIntPipe) studentId: number,
    @Headers('authorization') authorization?: string,
    @Headers('x-parent-id') headerParentId?: string,
  ) {
    const parentId = this.extractParentId(authorization, headerParentId);
    await this.verifyParentOwnsStudent(parentId, studentId);

    const res = await this.db.pool.query<RefundRequestRow>(
      `
      SELECT id, student_id, parent_id, request_type, amount::text, reason,
             payout_method, bank_info, status, admin_note, processed_by,
             processed_at, created_at
      FROM refund_requests
      WHERE student_id = $1
      ORDER BY created_at DESC, id DESC
      LIMIT 20
      `,
      [studentId],
    );

    return { items: res.rows.map((r) => this.mapRow(r)) };
  }

  @Post('parent/students/:studentId/refund-requests')
  @HttpCode(HttpStatus.CREATED)
  async createParentRequest(
    @Param('studentId', ParseIntPipe) studentId: number,
    @Body()
    body: {
      requestType?: string;
      amount?: string | number;
      reason?: string;
      payoutMethod?: string;
      bankInfo?: string;
    },
    @Headers('authorization') authorization?: string,
    @Headers('x-parent-id') headerParentId?: string,
  ) {
    const parentId = this.extractParentId(authorization, headerParentId);
    await this.verifyParentOwnsStudent(parentId, studentId);

    const requestType: RequestType =
      body.requestType === 'DEPARTURE' ? 'DEPARTURE' : 'WITHDRAW';
    const payoutMethod: PayoutMethod =
      body.payoutMethod === 'BANK_TRANSFER' ? 'BANK_TRANSFER' : 'CASH';
    const bankInfo = typeof body.bankInfo === 'string' ? body.bankInfo.trim().slice(0, 150) : '';
    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 300) : '';

    if (payoutMethod === 'BANK_TRANSFER' && !bankInfo) {
      throw new BadRequestException({
        code: 'BANK_INFO_REQUIRED',
        message: 'กรุณาระบุชื่อธนาคารและเลขบัญชี หรือพร้อมเพย์',
      });
    }

    const studentRes = await this.db.pool.query<{
      id: number;
      wallet_balance: string;
      departed_at: Date | null;
    }>(
      'SELECT id, wallet_balance::text, departed_at FROM students WHERE id = $1',
      [studentId],
    );
    const student = studentRes.rows[0];
    if (!student) {
      throw new NotFoundException({
        code: 'STUDENT_NOT_FOUND',
        message: 'ไม่พบข้อมูลนักเรียน',
      });
    }
    if (student.departed_at) {
      throw new BadRequestException({
        code: 'STUDENT_DEPARTED',
        message: 'นักเรียนคนนี้ได้ย้ายออกและปิดบัตรไปแล้ว',
      });
    }

    const existingPending = await this.db.pool.query(
      "SELECT id FROM refund_requests WHERE student_id = $1 AND status = 'PENDING' LIMIT 1",
      [studentId],
    );
    if ((existingPending.rowCount ?? 0) > 0) {
      throw new ConflictException({
        code: 'REFUND_REQUEST_PENDING',
        message: 'มีคำขอคืนเงินของนักเรียนคนนี้ที่รอตรวจสอบอยู่แล้ว',
      });
    }

    const balance = Number(student.wallet_balance);
    let requestedAmount = balance;
    if (requestType === 'WITHDRAW') {
      const parsed = Number(body.amount);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new BadRequestException({
          code: 'INVALID_AMOUNT',
          message: 'กรุณาระบุจำนวนเงินที่ต้องการถอนให้มากกว่า 0 บาท',
        });
      }
      if (parsed > balance) {
        throw new BadRequestException({
          code: 'INSUFFICIENT_BALANCE',
          message: `ยอดเงินคงเหลือไม่เพียงพอ (คงเหลือ ฿${balance.toFixed(2)})`,
        });
      }
      requestedAmount = Math.round(parsed * 100) / 100;
    } else if (balance <= 0) {
      throw new BadRequestException({
        code: 'NO_BALANCE_TO_REFUND',
        message: 'ไม่มียอดเงินคงเหลือให้ขอคืน',
      });
    }

    const inserted = await this.db.pool.query<RefundRequestRow>(
      `
      INSERT INTO refund_requests (
        student_id, parent_id, request_type, amount, reason, payout_method, bank_info, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING')
      RETURNING id, student_id, parent_id, request_type, amount::text, reason,
                payout_method, bank_info, status, admin_note, processed_by,
                processed_at, created_at
      `,
      [
        studentId,
        parentId,
        requestType,
        requestedAmount.toFixed(2),
        reason || (requestType === 'WITHDRAW' ? 'ขอถอนเงินชั่วคราว' : 'ขอย้ายออก/จบการศึกษา'),
        payoutMethod,
        bankInfo || null,
      ],
    );

    return this.mapRow(inserted.rows[0]);
  }

  // ==================== ADMIN ENDPOINTS ====================

  @Get('admin/refund-requests')
  @UseGuards(StaffAuthGuard)
  async listAdminRequests(@Query('status') status?: string) {
    const normalized = status?.trim().toUpperCase();
    const params: unknown[] = [];
    let whereClause = '';
    if (normalized && ['PENDING', 'APPROVED', 'REJECTED'].includes(normalized)) {
      params.push(normalized);
      whereClause = 'WHERE rr.status = $1';
    }

    const [listRes, countRes] = await Promise.all([
      this.db.pool.query<RefundRequestRow>(
        `
        SELECT
          rr.id, rr.student_id, rr.parent_id, rr.request_type, rr.amount::text,
          rr.reason, rr.payout_method, rr.bank_info, rr.status, rr.admin_note,
          rr.processed_by, rr.processed_at, rr.created_at,
          s.student_code, s.first_name, s.last_name, s.classroom,
          s.wallet_balance::text AS wallet_balance,
          c.status AS card_status,
          p.full_name AS parent_name,
          p.phone AS parent_phone
        FROM refund_requests rr
        JOIN students s ON s.id = rr.student_id
        LEFT JOIN parents p ON p.id = rr.parent_id
        LEFT JOIN LATERAL (
          SELECT rc.status
          FROM rfid_cards rc
          WHERE rc.student_id = s.id
          ORDER BY CASE WHEN rc.status = 'active' THEN 0 ELSE 1 END, rc.id DESC
          LIMIT 1
        ) c ON true
        ${whereClause}
        ORDER BY
          CASE WHEN rr.status = 'PENDING' THEN 0 ELSE 1 END,
          rr.created_at DESC,
          rr.id DESC
        LIMIT 100
        `,
        params,
      ),
      this.db.pool.query<{ cnt: string }>(
        "SELECT COUNT(*)::text AS cnt FROM refund_requests WHERE status = 'PENDING'",
      ),
    ]);

    return {
      pendingCount: Number(countRes.rows[0]?.cnt ?? 0),
      items: listRes.rows.map((r) => this.mapRow(r)),
    };
  }

  @Post('admin/refund-requests/:id/approve')
  @UseGuards(StaffAuthGuard)
  @HttpCode(HttpStatus.OK)
  async approveRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body?: { adminNote?: string },
  ) {
    const adminNote = typeof body?.adminNote === 'string' ? body.adminNote.trim().slice(0, 300) : '';
    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');

      const reqRes = await client.query<RefundRequestRow>(
        'SELECT * FROM refund_requests WHERE id = $1 FOR UPDATE',
        [id],
      );
      const reqRow = reqRes.rows[0];
      if (!reqRow) {
        throw new NotFoundException({
          code: 'REFUND_REQUEST_NOT_FOUND',
          message: 'ไม่พบคำขอคืนเงินนี้',
        });
      }
      if (reqRow.status !== 'PENDING') {
        throw new BadRequestException({
          code: 'REFUND_REQUEST_ALREADY_PROCESSED',
          message: 'คำขอนี้ถูกดำเนินการไปแล้ว',
        });
      }

      if (reqRow.request_type === 'WITHDRAW') {
        const studentRes = await client.query<{
          wallet_balance: string;
          departed_at: Date | null;
        }>(
          'SELECT wallet_balance::text, departed_at FROM students WHERE id = $1 FOR UPDATE',
          [reqRow.student_id],
        );
        const student = studentRes.rows[0];
        if (!student) {
          throw new NotFoundException({ code: 'STUDENT_NOT_FOUND', message: 'ไม่พบนักเรียน' });
        }
        if (student.departed_at) {
          throw new BadRequestException({
            code: 'STUDENT_DEPARTED',
            message: 'นักเรียนย้ายออกไปแล้ว',
          });
        }
        const currentBal = Number(student.wallet_balance);
        const amount = Number(reqRow.amount);
        if (amount > currentBal) {
          throw new BadRequestException({
            code: 'INSUFFICIENT_BALANCE',
            message: `ยอดเงินคงเหลือไม่พอสำหรับการถอน (คงเหลือ ฿${currentBal.toFixed(2)})`,
          });
        }
        const nextBal = Number((currentBal - amount).toFixed(2));
        await client.query(
          'UPDATE students SET wallet_balance = $1, updated_at = now() WHERE id = $2',
          [nextBal.toFixed(2), reqRow.student_id],
        );
        await client.query(
          `INSERT INTO wallet_adjustments (student_id, previous_balance, new_balance, delta, reason)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            reqRow.student_id,
            currentBal.toFixed(2),
            nextBal.toFixed(2),
            (-amount).toFixed(2),
            `อนุมัติคำขอถอนเงินชั่วคราว #${reqRow.id}${reqRow.reason ? ` (${reqRow.reason})` : ''}`,
          ],
        );
        await client.query(
          `UPDATE refund_requests
           SET status = 'APPROVED', admin_note = $1, processed_by = 'staff-admin', processed_at = now()
           WHERE id = $2`,
          [adminNote || null, id],
        );
        await client.query('COMMIT');
        return {
          id,
          status: 'APPROVED',
          requestType: 'WITHDRAW',
          refundedAmount: amount.toFixed(2),
          walletBalance: nextBal.toFixed(2),
          cardDeactivated: false,
        };
      }

      // DEPARTURE: commit lock release first, then use domain use case
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    // Handle DEPARTURE via domain use case
    const reqCheck = await this.db.pool.query<RefundRequestRow>(
      'SELECT * FROM refund_requests WHERE id = $1',
      [id],
    );
    const depReq = reqCheck.rows[0];
    const result = await this.refundDepartingUseCase.execute({
      studentId: depReq.student_id,
      processedBy: 'staff-admin',
    });
    await this.db.pool.query(
      "UPDATE students SET departure_reason = 'TRANSFER' WHERE id = $1",
      [depReq.student_id],
    );
    await this.db.pool.query(
      `UPDATE refund_requests
       SET status = 'APPROVED', admin_note = $1, processed_by = 'staff-admin', processed_at = now()
       WHERE id = $2`,
      [adminNote || null, id],
    );
    return {
      id,
      status: 'APPROVED',
      requestType: 'DEPARTURE',
      refundedAmount: result.refundedAmount,
      walletBalance: result.walletBalance,
      cardDeactivated: true,
    };
  }

  @Post('admin/refund-requests/:id/reject')
  @UseGuards(StaffAuthGuard)
  @HttpCode(HttpStatus.OK)
  async rejectRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() body?: { adminNote?: string },
  ) {
    const adminNote = typeof body?.adminNote === 'string' ? body.adminNote.trim().slice(0, 300) : '';
    const updated = await this.db.pool.query(
      `
      UPDATE refund_requests
      SET status = 'REJECTED', admin_note = $1, processed_by = 'staff-admin', processed_at = now()
      WHERE id = $2 AND status = 'PENDING'
      RETURNING id
      `,
      [adminNote || null, id],
    );
    if (updated.rowCount === 0) {
      throw new BadRequestException({
        code: 'REFUND_REQUEST_NOT_FOUND_OR_PROCESSED',
        message: 'ไม่พบคำขอที่รอตรวจสอบ',
      });
    }
    return { id, status: 'REJECTED' };
  }
}
