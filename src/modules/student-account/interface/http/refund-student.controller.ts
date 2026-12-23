import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { PostgresDatabase } from '../../../../shared/postgres-database';
import { RefundDepartingStudentUseCase } from '../../application/refund-departing-student';
import { StaffAuthGuard } from './staff-auth.guard';

const ALLOWED_REASONS = ['TRANSFER', 'GRADUATED_M3', 'GRADUATED_M6'] as const;
type DepartureReason = (typeof ALLOWED_REASONS)[number];

function normalizeReason(raw?: string): DepartureReason {
  if (raw && (ALLOWED_REASONS as readonly string[]).includes(raw)) {
    return raw as DepartureReason;
  }
  return 'TRANSFER';
}

@Controller('admin/students')
@UseGuards(StaffAuthGuard)
export class RefundStudentController {
  constructor(
    @Inject(RefundDepartingStudentUseCase)
    private readonly refundUseCase: RefundDepartingStudentUseCase,
    @Inject(PostgresDatabase)
    private readonly db: PostgresDatabase,
  ) {}

  @Post('batch-refund')
  @HttpCode(HttpStatus.OK)
  async batchRefund(
    @Body()
    body: {
      studentIds?: unknown;
      departureReason?: string;
    },
  ) {
    if (!Array.isArray(body?.studentIds) || body.studentIds.length === 0) {
      throw new BadRequestException({
        code: 'INVALID_STUDENT_IDS',
        message: 'กรุณาเลือกนักเรียนอย่างน้อย 1 คน',
      });
    }

    const uniqueIds = Array.from(
      new Set(
        body.studentIds
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0),
      ),
    );

    if (uniqueIds.length === 0) {
      throw new BadRequestException({
        code: 'INVALID_STUDENT_IDS',
        message: 'ไม่พบรหัสนักเรียนที่ถูกต้อง',
      });
    }

    const departureReason = normalizeReason(body.departureReason);
    let totalRefunded = 0;
    const results: Array<{
      studentId: number;
      success: boolean;
      refundedAmount?: string;
      cardStatus?: string | null;
      error?: string;
    }> = [];

    for (const studentId of uniqueIds) {
      try {
        const res = await this.refundUseCase.execute({
          studentId,
          processedBy: 'staff-admin',
        });
        await this.db.pool.query(
          'UPDATE students SET departure_reason = $1 WHERE id = $2',
          [departureReason, studentId],
        );
        totalRefunded += Number(res.refundedAmount) || 0;
        results.push({
          studentId,
          success: true,
          refundedAmount: res.refundedAmount,
          cardStatus: res.cardStatus,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'ไม่สามารถดำเนินการคืนเงินได้';
        results.push({
          studentId,
          success: false,
          error: message,
        });
      }
    }

    const succeeded = results.filter((r) => r.success).length;
    const failed = results.length - succeeded;

    return {
      departureReason,
      totalRequested: results.length,
      succeeded,
      failed,
      totalRefundedAmount: totalRefunded.toFixed(2),
      results,
    };
  }

  @Post(':studentId/refund')
  @HttpCode(HttpStatus.OK)
  async refund(
    @Param('studentId', ParseIntPipe) studentId: number,
    @Body() body?: { departureReason?: string },
  ) {
    const departureReason = normalizeReason(body?.departureReason);
    const res = await this.refundUseCase.execute({
      studentId,
      processedBy: 'staff-admin',
    });
    await this.db.pool.query(
      'UPDATE students SET departure_reason = $1 WHERE id = $2',
      [departureReason, studentId],
    );
    return {
      ...res,
      departureReason,
    };
  }
}
