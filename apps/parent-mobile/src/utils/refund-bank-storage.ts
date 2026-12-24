import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SavedRefundBankAccount {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

function storageKey(studentId: number): string {
  return `school_coupon_refund_bank_${studentId}`;
}

export async function loadRefundBankAccount(
  studentId: number,
): Promise<SavedRefundBankAccount | null> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(studentId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedRefundBankAccount>;
    if (!parsed.bankName || !parsed.accountNumber) return null;
    return {
      bankName: String(parsed.bankName).trim(),
      accountNumber: String(parsed.accountNumber).trim(),
      accountName: String(parsed.accountName ?? '').trim(),
    };
  } catch {
    return null;
  }
}

export async function saveRefundBankAccount(
  studentId: number,
  account: SavedRefundBankAccount,
): Promise<void> {
  await AsyncStorage.setItem(storageKey(studentId), JSON.stringify(account));
}

export function formatRefundBankInfo(account: SavedRefundBankAccount): string {
  const parts = [`${account.bankName} ${account.accountNumber}`.trim()];
  if (account.accountName) {
    parts.push(`(${account.accountName})`);
  }
  return parts.join(' ');
}
