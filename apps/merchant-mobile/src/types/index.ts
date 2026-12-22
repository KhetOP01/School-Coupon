export interface MerchantProfile {
  id: number;
  merchantCode: string;
  name: string;
}

export interface PaymentRequest {
  merchantId: number;
  rfidUid: string;
  amount: string;
}

export interface PaymentResponse {
  paymentId: number | string;
  status?: 'COMPLETED' | 'FAILED';
  amount: string;
  walletBalance: string;
  receiptNumber?: string;
  itemSummary?: string;
  rfidUid?: string;
  studentName?: string;
  createdAt: string;
}

export interface OfflinePaymentRecord {
  offlineTrxId: string;
  merchantId: number;
  rfidUid: string;
  amount: string;
  itemSummary?: string;
  createdAt: string; // ISO String
  synced: boolean;
}

export interface MerchantMenuItem {
  id: string;
  name: string;
  options: string[];
  allowCustomOption?: boolean;
  imageUri?: string;
  basePrice?: number;
  sizeOptions?: string[];
  optionSections?: Array<{ title: string; options: string[] }>;
}

export interface VoidResponse {
  voidId?: number | string;
  paymentId: number | string;
  refundedAmount?: string;
  amount?: string;
  studentWalletBalance?: string;
  walletBalance?: string;
  status: 'COMPLETED' | 'VOIDED';
  voidedAt: string;
}

export interface DailySummary {
  date: string;
  grossSales: string;
  netAmount: string;
  totalTransactions: number;
}

export interface MerchantLoginResponse {
  token: string;
  merchant: MerchantProfile;
}

export type OfflineCardStatus = 'active' | 'suspended' | 'lost' | 'deactivated';

export interface OfflineCardCacheItem {
  rfidUid: string;
  cardStatus: OfflineCardStatus;
  walletBalance: string;
  currentDailyLimit: string;
}

export interface OfflineCardCacheResponse {
  syncedAt: string;
  cards: OfflineCardCacheItem[];
}

export interface MerchantWalletOverviewResponse {
  merchant: {
    id: number;
    merchantCode: string;
    name: string;
    status: 'active' | 'suspended' | 'inactive';
    stallCode: string | null;
  };
  payoutAccount: {
    bankName: string | null;
    accountNumber: string | null;
    accountName: string | null;
  };
  wallet: {
    todaySales: number;
    todayTxCount: number;
    totalSales: number;
    totalRentDeducted: number;
    totalWithdrawn: number;
    availableBalance: number;
    effectiveMonthlyRent: number;
    rentDeductedThisMonth: boolean;
  };
  schedule: {
    currentBillingMonth: string;
    todayDayOfMonth: number;
    isLastDayOfMonth: boolean;
    withdrawStartDay: number;
    withdrawEndDay: number;
    enforceWithdrawWindow: boolean;
    isWithdrawWindowOpen: boolean;
  };
}

export interface MerchantWalletDailyItem {
  id: string;
  entryType: 'DAILY_SALE' | 'WITHDRAW' | 'DEDUCT_RENT';
  payoutMethod: 'CASH' | 'BANK_TRANSFER' | null;
  amount: number;
  txCount: number;
  onlineCount: number;
  offlineCount: number;
  billingMonth: string | null;
  note: string | null;
  createdAt: string;
}

export interface MerchantWalletLedgerItem {
  id: string;
  entryType: 'SALE' | 'WITHDRAW' | 'DEDUCT_RENT';
  payoutMethod: 'CASH' | 'BANK_TRANSFER' | null;
  amount: number;
  billingMonth: string | null;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
}

export interface MerchantWalletTransactionsResponse {
  merchant: {
    id: number;
    merchantCode: string;
    name: string;
  };
  dailyItems: MerchantWalletDailyItem[];
  items: MerchantWalletLedgerItem[];
}
