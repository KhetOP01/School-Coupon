import {
  OfflineCardCacheItem,
  OfflineCardStatus,
  OfflinePaymentRecord,
} from '../types';

export class OfflineStorageManager {
  private cachedBalances: Map<string, number> = new Map();
  private cardStatuses: Map<string, OfflineCardStatus> = new Map();
  private lastCacheSyncedAt: string | null = null;
  private queue: OfflinePaymentRecord[] = [];

  constructor() {
    // Seed initial cached balances & active status for the 5 real RFID cards
    const initialCards: Array<[string, number]> = [
      ['E280F3020000000145A58295', 150.0],
      ['E280F3020000000145A58285', 200.0],
      ['E280F3020000000145A5828D', 100.0],
      ['E280F3020000000145A58289', 50.0],
      ['E280F3020000000145A58291', 300.0],
    ];
    for (const [uid, balance] of initialCards) {
      this.cachedBalances.set(uid, balance);
      this.cardStatuses.set(uid, 'active');
    }
  }

  syncCardCache(cards: OfflineCardCacheItem[], syncedAt?: string) {
    this.cachedBalances.clear();
    this.cardStatuses.clear();
    for (const card of cards) {
      const bal = parseFloat(card.walletBalance);
      this.cachedBalances.set(card.rfidUid, Number.isFinite(bal) ? bal : 0);
      this.cardStatuses.set(card.rfidUid, card.cardStatus);
    }
    this.lastCacheSyncedAt = syncedAt ?? new Date().toISOString();
  }

  getLastCacheSyncedAt(): string | null {
    return this.lastCacheSyncedAt;
  }

  getCardStatus(rfidUid: string): OfflineCardStatus | null {
    return this.cardStatuses.get(rfidUid) ?? null;
  }

  getCachedBalance(rfidUid: string): number | null {
    return this.cachedBalances.get(rfidUid) ?? null;
  }

  updateCachedBalance(rfidUid: string, newBalance: number) {
    this.cachedBalances.set(rfidUid, newBalance);
  }

  getPendingQueue(): OfflinePaymentRecord[] {
    return this.queue.filter((r) => !r.synced);
  }

  getAllQueue(): OfflinePaymentRecord[] {
    return [...this.queue];
  }

  /**
   * BR-PAY-03: ตรวจสอบว่ามีรายการสะสมเกิน 12 ชั่วโมงหรือไม่
   */
  isOfflineLocked(now: Date = new Date()): boolean {
    const pending = this.getPendingQueue();
    if (pending.length === 0) return false;

    const oldestTime = new Date(pending[0].createdAt).getTime();
    const twelveHoursMs = 12 * 60 * 60 * 1000;
    return now.getTime() - oldestTime > twelveHoursMs;
  }

  /**
   * BR-PAY-01: บันทึกรายการชำระเงินแบบ Offline พร้อมตรวจสถานะบัตรที่ซิงค์ไว้ล่าสุด
   */
  processOfflinePayment(params: {
    merchantId: number;
    rfidUid: string;
    amount: number;
    itemSummary?: string;
    now?: Date;
  }): { record: OfflinePaymentRecord; remainingBalance: number } {
    const now = params.now ?? new Date();

    if (this.isOfflineLocked(now)) {
      throw new Error(
        'แอปสะสมรายการ Offline เกิน 12 ชั่วโมงแล้ว กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อ Sync ข้อมูลก่อนทำรายการต่อ (BR-PAY-03)',
      );
    }

    const cardStatus = this.getCardStatus(params.rfidUid);
    if (cardStatus !== null && cardStatus !== 'active') {
      throw new Error(
        'บัตรนี้ถูกอายัดหรือระงับการใช้งาน ไม่สามารถชำระแบบออฟไลน์ได้ (CARD_NOT_ACTIVE)',
      );
    }
    if (cardStatus === null && this.lastCacheSyncedAt !== null) {
      throw new Error('ไม่พบบัตรนี้ในระบบ กรุณาเชื่อมต่ออินเทอร์เน็ตเพื่อตรวจสอบ');
    }

    if (params.amount > 100.0) {
      throw new Error('ยอดชำระแบบ Offline สูงสุดต้องไม่เกิน 100.00 บาท ต่อรายการ (BR-PAY-01)');
    }

    const currentBal = this.getCachedBalance(params.rfidUid) ?? 0;
    if (currentBal < params.amount) {
      throw new Error(`ยอดเงินในบัตรไม่พอชำระ (ยอดเงินในเครื่อง: ฿${currentBal.toFixed(2)})`);
    }

    const remainingBalance = currentBal - params.amount;
    this.updateCachedBalance(params.rfidUid, remainingBalance);

    const uuidV4 = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });

    const record: OfflinePaymentRecord = {
      offlineTrxId: uuidV4,
      merchantId: params.merchantId,
      rfidUid: params.rfidUid,
      amount: params.amount.toFixed(2),
      ...(params.itemSummary?.trim() ? { itemSummary: params.itemSummary.trim() } : {}),
      createdAt: now.toISOString(),
      synced: false,
    };

    this.queue.push(record);
    return { record, remainingBalance };
  }

  markAsSynced(offlineTrxIds: string[]) {
    const idSet = new Set(offlineTrxIds);
    for (const item of this.queue) {
      if (idSet.has(item.offlineTrxId)) {
        item.synced = true;
      }
    }
  }

  clearQueue() {
    this.queue = [];
  }
}

export const offlineStorage = new OfflineStorageManager();
