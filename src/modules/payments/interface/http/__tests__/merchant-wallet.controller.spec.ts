import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { ApiExceptionFilter } from '../../../../../shared/api-exception.filter';
import { signMobileToken } from '../../../../../shared/mobile-auth';
import { PostgresDatabase } from '../../../../../shared/postgres-database';
import { MerchantWalletController } from '../merchant-wallet.controller';

describe('MerchantWalletController', () => {
  let app: INestApplication;
  const mockQuery = jest.fn();

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [MerchantWalletController],
      providers: [
        {
          provide: PostgresDatabase,
          useValue: {
            pool: {
              query: mockQuery,
            },
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.useGlobalFilters(new ApiExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  function createMerchantToken(merchantId = 1): string {
    return signMobileToken({
      sub: String(merchantId),
      role: 'merchant',
      name: 'Pa Daeng Rice Shop',
      merchantCode: 'M-001',
    });
  }

  it('rejects missing or non-merchant token with 401', async () => {
    await request(app.getHttpServer()).get('/merchant/wallet').expect(401);

    const parentToken = signMobileToken({
      sub: '10',
      role: 'parent',
      name: 'Parent',
    });
    await request(app.getHttpServer())
      .get('/merchant/wallet')
      .set('Authorization', `Bearer ${parentToken}`)
      .expect(401);
  });

  it('returns wallet overview, payout account, and withdraw schedule for active merchant', async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            default_monthly_rent: '1500.00',
            withdraw_start_day: 1,
            withdraw_end_day: 10,
            enforce_withdraw_window: false,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            merchant_code: 'M-001',
            name: 'Pa Daeng Rice Shop',
            status: 'active',
            stall_code: 'A01',
            monthly_rent_amount: '1200.00',
            payout_bank_name: 'KBANK',
            payout_account_number: '123-4-56789-0',
            payout_account_name: 'นางแดง ใจดี',
            today_sales: '450.00',
            today_tx_count: 9,
            total_sales: '10000.00',
            total_rent_deducted: '1200.00',
            total_withdrawn: '5000.00',
            rent_deducted_this_month: true,
          },
        ],
      });

    const token = createMerchantToken(1);
    const res = await request(app.getHttpServer())
      .get('/merchant/wallet')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.merchant).toEqual({
      id: 1,
      merchantCode: 'M-001',
      name: 'Pa Daeng Rice Shop',
      status: 'active',
      stallCode: 'A01',
    });
    expect(res.body.payoutAccount).toEqual({
      bankName: 'KBANK',
      accountNumber: '123-4-56789-0',
      accountName: 'นางแดง ใจดี',
    });
    expect(res.body.wallet).toEqual({
      todaySales: 450,
      todayTxCount: 9,
      totalSales: 10000,
      totalRentDeducted: 1200,
      totalWithdrawn: 5000,
      availableBalance: 3800,
      effectiveMonthlyRent: 1200,
      rentDeductedThisMonth: true,
    });
    expect(res.body.schedule.withdrawStartDay).toBe(1);
    expect(res.body.schedule.withdrawEndDay).toBe(10);
    expect(res.body.schedule.isWithdrawWindowOpen).toBe(true);
  });

  it('rejects suspended merchant with 401', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 2,
            merchant_code: 'M-002',
            name: 'Suspended Shop',
            status: 'suspended',
            stall_code: null,
            monthly_rent_amount: null,
            payout_bank_name: null,
            payout_account_number: null,
            payout_account_name: null,
            today_sales: '0',
            today_tx_count: 0,
            total_sales: '0',
            total_rent_deducted: '0',
            total_withdrawn: '0',
            rent_deducted_this_month: false,
          },
        ],
      });

    const token = createMerchantToken(2);
    await request(app.getHttpServer())
      .get('/merchant/wallet')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  it('validates month format on GET /merchant/wallet/transactions', async () => {
    const token = createMerchantToken(1);
    await request(app.getHttpServer())
      .get('/merchant/wallet/transactions?month=2026-13')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
  });

  it('returns dailyItems and ledger items on GET /merchant/wallet/transactions', async () => {
    const createdAt = new Date('2026-12-15T04:00:00.000Z');
    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1, merchant_code: 'M-001', name: 'Pa Daeng Rice Shop', status: 'active' }],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 'wt-5',
            entry_type: 'WITHDRAW',
            payout_method: 'BANK_TRANSFER',
            amount: '2000.00',
            billing_month: '2026-12',
            note: 'โอนรอบกลางเดือน',
            created_by: 'admin',
            created_at: createdAt,
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 'day-2026-12-15',
            entry_type: 'DAILY_SALE',
            payout_method: null,
            amount: '450.00',
            tx_count: 9,
            online_count: 7,
            offline_count: 2,
            billing_month: '2026-12',
            note: 'ยอดขายรวมประจำวัน (9 รายการ)',
            created_at: createdAt,
          },
        ],
      });

    const token = createMerchantToken(1);
    const res = await request(app.getHttpServer())
      .get('/merchant/wallet/transactions?month=2026-12')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.merchant).toEqual({
      id: 1,
      merchantCode: 'M-001',
      name: 'Pa Daeng Rice Shop',
    });
    expect(res.body.dailyItems).toEqual([
      {
        id: 'day-2026-12-15',
        entryType: 'DAILY_SALE',
        payoutMethod: null,
        amount: 450,
        txCount: 9,
        onlineCount: 7,
        offlineCount: 2,
        billingMonth: '2026-12',
        note: 'ยอดขายรวมประจำวัน (9 รายการ)',
        createdAt: createdAt.toISOString(),
      },
    ]);
    expect(res.body.items).toEqual([
      {
        id: 'wt-5',
        entryType: 'WITHDRAW',
        payoutMethod: 'BANK_TRANSFER',
        amount: 2000,
        billingMonth: '2026-12',
        note: 'โอนรอบกลางเดือน',
        createdBy: 'admin',
        createdAt: createdAt.toISOString(),
      },
    ]);
  });
});
