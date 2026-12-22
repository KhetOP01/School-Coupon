import { Module } from '@nestjs/common';
import { SystemClock } from '../../shared/clock';
import { PostgresDatabase } from '../../shared/postgres-database';
import { GetOfflineCardCache } from './application/GetOfflineCardCache';
import { ProcessOnlinePayment } from './application/ProcessOnlinePayment';
import { SyncOfflinePayment } from './application/SyncOfflinePayment';
import { VoidPayment } from './application/VoidPayment';
import { PostgresMerchantGateway } from './infrastructure/PostgresMerchantGateway';
import { PostgresPaymentRepository } from './infrastructure/PostgresPaymentRepository';
import { PostgresStudentPaymentGateway } from './infrastructure/PostgresStudentPaymentGateway';
import { MerchantAuthController } from './interface/http/merchant-auth.controller';
import { MerchantMenuController } from './interface/http/merchant-menu.controller';
import { MerchantPaymentController } from './interface/http/merchant-payment.controller';
import { MerchantWalletController } from './interface/http/merchant-wallet.controller';

export const MERCHANT_GATEWAY = Symbol('MERCHANT_GATEWAY');
export const STUDENT_PAYMENT_GATEWAY = Symbol('STUDENT_PAYMENT_GATEWAY');
export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');

@Module({
  controllers: [
    MerchantPaymentController,
    MerchantAuthController,
    MerchantWalletController,
    MerchantMenuController,
  ],
  providers: [
    PostgresDatabase,
    SystemClock,
    {
      provide: MERCHANT_GATEWAY,
      useFactory: (db: PostgresDatabase) => new PostgresMerchantGateway(db.pool),
      inject: [PostgresDatabase],
    },
    {
      provide: STUDENT_PAYMENT_GATEWAY,
      useFactory: (db: PostgresDatabase) => new PostgresStudentPaymentGateway(db.pool),
      inject: [PostgresDatabase],
    },
    {
      provide: PAYMENT_REPOSITORY,
      useFactory: (db: PostgresDatabase) => new PostgresPaymentRepository(db.pool),
      inject: [PostgresDatabase],
    },
    {
      provide: ProcessOnlinePayment,
      useFactory: (
        merchantGateway: PostgresMerchantGateway,
        studentGateway: PostgresStudentPaymentGateway,
        paymentRepository: PostgresPaymentRepository,
        clock: SystemClock,
      ) => new ProcessOnlinePayment(merchantGateway, studentGateway, paymentRepository, clock),
      inject: [MERCHANT_GATEWAY, STUDENT_PAYMENT_GATEWAY, PAYMENT_REPOSITORY, SystemClock],
    },
    {
      provide: SyncOfflinePayment,
      useFactory: (
        merchantGateway: PostgresMerchantGateway,
        studentGateway: PostgresStudentPaymentGateway,
        paymentRepository: PostgresPaymentRepository,
        clock: SystemClock,
      ) => new SyncOfflinePayment(merchantGateway, studentGateway, paymentRepository, clock),
      inject: [MERCHANT_GATEWAY, STUDENT_PAYMENT_GATEWAY, PAYMENT_REPOSITORY, SystemClock],
    },
    {
      provide: VoidPayment,
      useFactory: (
        merchantGateway: PostgresMerchantGateway,
        paymentRepository: PostgresPaymentRepository,
        clock: SystemClock,
      ) => new VoidPayment(merchantGateway, paymentRepository, clock),
      inject: [MERCHANT_GATEWAY, PAYMENT_REPOSITORY, SystemClock],
    },
    {
      provide: GetOfflineCardCache,
      useFactory: (
        merchantGateway: PostgresMerchantGateway,
        studentGateway: PostgresStudentPaymentGateway,
        clock: SystemClock,
      ) => new GetOfflineCardCache(merchantGateway, studentGateway, clock),
      inject: [MERCHANT_GATEWAY, STUDENT_PAYMENT_GATEWAY, SystemClock],
    },
  ],
  exports: [PAYMENT_REPOSITORY],
})
export class PaymentsModule {}
