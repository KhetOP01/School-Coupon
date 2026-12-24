import {
  MerchantLoginResponse,
  MerchantMenuItem,
  MerchantWalletOverviewResponse,
  MerchantWalletTransactionsResponse,
  OfflineCardCacheResponse,
  OfflinePaymentRecord,
  PaymentResponse,
  VoidResponse,
} from '../types';

export class MerchantApiClient {
  private baseUrl: string;
  private merchantId: string;
  private token: string | null;

  constructor(options?: { baseUrl?: string; merchantId?: string }) {
    this.baseUrl = options?.baseUrl ?? 'http://192.168.1.53';
    this.merchantId = options?.merchantId ?? '1'; // Default test merchant
    this.token = null;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/$/, '');
  }

  setMerchantId(id: string) {
    this.merchantId = id;
  }

  setSession(token: string, merchantId: number) {
    this.token = token;
    this.merchantId = String(merchantId);
  }

  logout() {
    this.token = null;
    this.merchantId = '1';
  }

  /**
   * ดึงข้อมูลร้านค้าปัจจุบันจาก token ที่บันทึกไว้
   */
  async getMe(): Promise<{ merchant: MerchantLoginResponse['merchant'] }> {
    const res = await fetch(`${this.baseUrl}/merchant/auth/me`, {
      method: 'GET',
      headers: this.headers,
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      const error = new Error(
        err.message ?? `ไม่สามารถตรวจสอบสิทธิ์ร้านค้าได้ (${res.status})`,
      ) as Error & { status?: number };
      error.status = res.status;
      throw error;
    }

    return (await res.json()) as { merchant: MerchantLoginResponse['merchant'] };
  }

  private get headers(): HeadersInit {
    return {
      'Content-Type': 'application/json',
      'x-merchant-id': this.merchantId,
      Authorization: `Bearer ${this.token ?? this.merchantId}`,
    };
  }

  /**
   * เข้าสู่ระบบร้านค้าด้วยรหัสร้านค้า (เช่น M-001) และรหัส PIN
   */
  async login(merchantCode: string, pin: string): Promise<MerchantLoginResponse> {
    const res = await fetch(`${this.baseUrl}/merchant/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchantCode: merchantCode.trim(),
        pin: pin.trim(),
      }),
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as {
        code?: string;
        message?: string;
      };
      const error = new Error(
        err.message ?? `เข้าสู่ระบบร้านค้าไม่สำเร็จ (${res.status})`,
      ) as Error & { code?: string };
      error.code = err.code;
      throw error;
    }

    const data = (await res.json()) as MerchantLoginResponse;
    this.setSession(data.token, data.merchant.id);
    return data;
  }

  /**
   * ลงทะเบียนร้านค้าใหม่โดยยืนยันกับข้อมูลผู้ชนะประมูลล็อค
   */
  async register(params: {
    stallCode: string;
    winnerPhone: string;
    merchantName: string;
    pin: string;
  }): Promise<MerchantLoginResponse> {
    const res = await fetch(`${this.baseUrl}/merchant/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stallCode: params.stallCode.trim(),
        winnerPhone: params.winnerPhone.trim(),
        merchantName: params.merchantName.trim(),
        pin: params.pin.trim(),
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message ?? `ลงทะเบียนร้านค้าไม่สำเร็จ (${res.status})`);
    }

    const data = (await res.json()) as MerchantLoginResponse;
    this.setSession(data.token, data.merchant.id);
    return data;
  }

  /**
   * ดึงสถานะบัตรและยอดเงินล่าสุดสำหรับใช้ตรวจสอบในโหมด Offline
   */
  async fetchOfflineCardCache(): Promise<OfflineCardCacheResponse> {
    const res = await fetch(`${this.baseUrl}/merchant/offline-cache`, {
      method: 'GET',
      headers: this.headers,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message ?? `โหลดข้อมูลบัตรไม่สำเร็จ (${res.status})`);
    }

    return (await res.json()) as OfflineCardCacheResponse;
  }

  /**
   * UC-05: ชำระเงินแบบ Online
   */
  async processOnlinePayment(params: {
    rfidUid: string;
    amount: string;
    itemSummary?: string;
  }): Promise<PaymentResponse> {
    const res = await fetch(`${this.baseUrl}/merchant/payments`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({
        rfidUid: params.rfidUid,
        amount: params.amount,
        ...(params.itemSummary?.trim() ? { itemSummary: params.itemSummary.trim() } : {}),
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message ?? `Payment failed (${res.status})`);
    }

    return (await res.json()) as PaymentResponse;
  }

  /**
   * UC-05: ซิงก์รายการ Offline ขึ้น Server
   */
  async syncOfflinePayment(record: OfflinePaymentRecord): Promise<PaymentResponse> {
    // Generate valid RFC 4122 UUID v4 if the queued record used a legacy ID format
    let uuid = record.offlineTrxId;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uuid)) {
      uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
    }

    const res = await fetch(`${this.baseUrl}/merchant/payments/sync`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({
        offlineTrxId: uuid,
        rfidUid: record.rfidUid,
        amount: record.amount,
        offlineCreatedAt: record.createdAt,
        ...(record.itemSummary?.trim() ? { itemSummary: record.itemSummary.trim() } : {}),
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message ?? `Offline sync failed (${res.status})`);
    }

    return (await res.json()) as PaymentResponse;
  }

  /**
   * UC-06: ยกเลิกรายการชำระเงิน (Void Transaction ภายในวันเดียวกัน)
   */
  async voidPayment(paymentId: string, reason?: string): Promise<VoidResponse> {
    const res = await fetch(`${this.baseUrl}/merchant/payments/${paymentId}/void`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({ reason: reason ?? 'Customer requested void' }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message ?? `Void payment failed (${res.status})`);
    }

    return (await res.json()) as VoidResponse;
  }

  /**
   * ดึงภาพรวมบัญชีกลางของร้านค้า (ยอดขาย, ค่าเช่า, ยอดเบิก, คงเหลือ, บัญชีรับโอน)
   */
  async getWalletOverview(): Promise<MerchantWalletOverviewResponse> {
    const res = await fetch(`${this.baseUrl}/merchant/wallet`, {
      method: 'GET',
      headers: this.headers,
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(err.message ?? `โหลดข้อมูลบัญชีกลางไม่สำเร็จ (${res.status})`);
    }

    return (await res.json()) as MerchantWalletOverviewResponse;
  }

  /**
   * ดึงประวัติรายการบัญชีกลางของร้านค้า (สรุปรายวัน, เบิกเงิน, หักค่าเช่า)
   */
  async getWalletTransactions(month?: string): Promise<MerchantWalletTransactionsResponse> {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    const res = await fetch(`${this.baseUrl}/merchant/wallet/transactions${query}`, {
      method: 'GET',
      headers: this.headers,
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(err.message ?? `โหลดประวัติบัญชีกลางไม่สำเร็จ (${res.status})`);
    }

    return (await res.json()) as MerchantWalletTransactionsResponse;
  }

  /**
   * ดึงรายการเมนูของร้านค้าจากเซิร์ฟเวอร์ (ซิงก์ข้ามเครื่อง)
   */
  async getMenus(): Promise<MerchantMenuItem[]> {
    const res = await fetch(`${this.baseUrl}/merchant/menus`, {
      method: 'GET',
      headers: this.headers,
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(err.message ?? `โหลดรายการเมนูไม่สำเร็จ (${res.status})`);
    }

    const data = (await res.json()) as { menus?: MerchantMenuItem[] };
    return Array.isArray(data.menus) ? data.menus : [];
  }

  /**
   * บันทึกรายการเมนูของร้านค้าขึ้นเซิร์ฟเวอร์ (ซิงก์ข้ามเครื่อง)
   */
  async saveMenus(menus: MerchantMenuItem[]): Promise<MerchantMenuItem[]> {
    const res = await fetch(`${this.baseUrl}/merchant/menus`, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify({ menus }),
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(err.message ?? `บันทึกรายการเมนูไม่สำเร็จ (${res.status})`);
    }

    const data = (await res.json()) as { menus?: MerchantMenuItem[] };
    return Array.isArray(data.menus) ? data.menus : menus;
  }

  /**
   * บันทึกหรือแก้ไขบัญชีรับโอนเงินของร้านค้า (ซิงก์กับหน้า Admin)
   */
  async updatePayoutAccount(payload: {
    bankName: string;
    accountNumber: string;
    accountName?: string;
  }): Promise<{
    bankName: string | null;
    accountNumber: string | null;
    accountName: string | null;
  }> {
    const res = await fetch(`${this.baseUrl}/merchant/wallet/payout-account`, {
      method: 'PUT',
      headers: this.headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { message?: string };
      throw new Error(err.message ?? `บันทึกบัญชีรับโอนไม่สำเร็จ (${res.status})`);
    }

    const data = (await res.json()) as {
      payoutAccount: {
        bankName: string | null;
        accountNumber: string | null;
        accountName: string | null;
      };
    };
    return data.payoutAccount;
  }
}

export const merchantApi = new MerchantApiClient();
