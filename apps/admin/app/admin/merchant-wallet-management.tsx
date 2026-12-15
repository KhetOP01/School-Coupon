'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';

interface WalletSettings {
  defaultMonthlyRent: number;
  withdrawStartDay: number;
  withdrawEndDay: number;
  enforceWithdrawWindow: boolean;
  updatedBy: string | null;
  updatedAt: string;
}

interface WalletSchedule {
  currentBillingMonth: string;
  todayDayOfMonth: number;
  isLastDayOfMonth: boolean;
  isWithdrawWindowOpen: boolean;
}

interface MerchantWalletItem {
  merchantId: number;
  merchantCode: string;
  name: string;
  status: 'active' | 'suspended' | 'inactive';
  stallCode: string | null;
  payoutBankName: string | null;
  payoutAccountNumber: string | null;
  payoutAccountName: string | null;
  totalSales: number;
  totalRentDeducted: number;
  totalWithdrawn: number;
  availableBalance: number;
  customMonthlyRent: number | null;
  effectiveMonthlyRent: number;
  rentDeductedThisMonth: boolean;
}

interface PayoutSummary {
  todayCashWithdrawn: number;
  todayBankWithdrawn: number;
  totalCashWithdrawn: number;
  totalBankWithdrawn: number;
}

interface WalletLedgerItem {
  id: string;
  entryType: 'SALE' | 'WITHDRAW' | 'DEDUCT_RENT';
  payoutMethod?: 'CASH' | 'BANK_TRANSFER' | null;
  amount: number;
  billingMonth: string | null;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
}

interface DailySummaryItem {
  id: string;
  entryType: 'DAILY_SALE' | 'WITHDRAW' | 'DEDUCT_RENT';
  payoutMethod?: 'CASH' | 'BANK_TRANSFER' | null;
  amount: number;
  txCount: number;
  onlineCount: number;
  offlineCount: number;
  billingMonth: string | null;
  note: string | null;
  createdAt: string;
}

function formatMoney(amount: number): string {
  return amount.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toBangkokDateKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function formatBangkokDateKey(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return dateKey;
  return date.toLocaleDateString('th-TH', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function MerchantWalletManagement({
  userRole,
}: {
  userRole: 'staff' | 'admin';
}) {
  const isAdmin = userRole === 'admin';

  const [settings, setSettings] = useState<WalletSettings>({
    defaultMonthlyRent: 1500,
    withdrawStartDay: 1,
    withdrawEndDay: 10,
    enforceWithdrawWindow: false,
    updatedBy: null,
    updatedAt: '',
  });
  const [schedule, setSchedule] = useState<WalletSchedule>({
    currentBillingMonth: '',
    todayDayOfMonth: 1,
    isLastDayOfMonth: false,
    isWithdrawWindowOpen: false,
  });
  const [items, setItems] = useState<MerchantWalletItem[]>([]);
  const [payoutSummary, setPayoutSummary] = useState<PayoutSummary>({
    todayCashWithdrawn: 0,
    todayBankWithdrawn: 0,
    totalCashWithdrawn: 0,
    totalBankWithdrawn: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Withdraw modal
  const [withdrawTarget, setWithdrawTarget] = useState<MerchantWalletItem | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<'CASH' | 'BANK_TRANSFER'>('CASH');
  const [withdrawNote, setWithdrawNote] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  // Payout bank account modal (Admin)
  const [accountTarget, setAccountTarget] = useState<MerchantWalletItem | null>(null);
  const [bankNameInput, setBankNameInput] = useState('');
  const [accountNumberInput, setAccountNumberInput] = useState('');
  const [accountNameInput, setAccountNameInput] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);

  // Statement modal
  const [ledgerTarget, setLedgerTarget] = useState<MerchantWalletItem | null>(null);
  const [ledgerMonth, setLedgerMonth] = useState('');
  const [ledgerView, setLedgerView] = useState<'daily' | 'detail'>('daily');
  const [selectedLedgerDate, setSelectedLedgerDate] = useState<string | null>(null);
  const [dailyLedgerItems, setDailyLedgerItems] = useState<DailySummaryItem[]>([]);
  const [ledgerItems, setLedgerItems] = useState<WalletLedgerItem[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Settings modal (Admin)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [defaultRentInput, setDefaultRentInput] = useState('1500');
  const [startDayInput, setStartDayInput] = useState('1');
  const [endDayInput, setEndDayInput] = useState('10');
  const [enforceWindowInput, setEnforceWindowInput] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Custom merchant rent modal (Admin)
  const [rentTarget, setRentTarget] = useState<MerchantWalletItem | null>(null);
  const [customRentInput, setCustomRentInput] = useState('');
  const [savingRent, setSavingRent] = useState(false);

  // Deduct monthly rent modal (Admin)
  const [deductOpen, setDeductOpen] = useState(false);
  const [deductMonthInput, setDeductMonthInput] = useState('');
  const [deducting, setDeducting] = useState(false);

  const loadWallets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/admin/merchant-wallets', { cache: 'no-store' });
      if (res.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(body?.message ?? 'ไม่สามารถโหลดข้อมูลกระเป๋าเงินร้านค้าได้');
        return;
      }
      const data = (await res.json()) as {
        settings: WalletSettings;
        schedule: WalletSchedule;
        payoutSummary?: PayoutSummary;
        items: MerchantWalletItem[];
      };
      setSettings(data.settings);
      setSchedule(data.schedule);
      if (data.payoutSummary) {
        setPayoutSummary(data.payoutSummary);
      }
      setItems(data.items ?? []);
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWallets();
  }, [loadWallets]);

  const loadLedger = useCallback(async (merchantId: number, month: string) => {
    setLedgerLoading(true);
    try {
      const qs = month.trim() ? `?month=${encodeURIComponent(month.trim())}` : '';
      const res = await fetch(`/admin/merchant-wallets/${merchantId}/transactions${qs}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }
      if (!res.ok) {
        setDailyLedgerItems([]);
        setLedgerItems([]);
        return;
      }
      const data = (await res.json()) as {
        dailyItems?: DailySummaryItem[];
        items: WalletLedgerItem[];
      };
      setDailyLedgerItems(data.dailyItems ?? []);
      setLedgerItems(data.items ?? []);
    } catch {
      setDailyLedgerItems([]);
      setLedgerItems([]);
    } finally {
      setLedgerLoading(false);
    }
  }, []);

  function openLedger(item: MerchantWalletItem) {
    setLedgerTarget(item);
    setLedgerMonth('');
    setLedgerView('daily');
    setSelectedLedgerDate(null);
    void loadLedger(item.merchantId, '');
  }

  async function handleWithdraw(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!withdrawTarget) return;
    setError('');
    setNotice('');

    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('กรุณาระบุจำนวนเงินที่ต้องการเบิกให้ถูกต้อง');
      return;
    }

    setWithdrawing(true);
    try {
      const res = await fetch(`/admin/merchant-wallets/${withdrawTarget.merchantId}/withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          payoutMethod: withdrawMethod,
          note: withdrawNote.trim() || undefined,
        }),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        setError(body?.message ?? 'ไม่สามารถทำรายการเบิกเงินได้');
        return;
      }
      const methodLabel = withdrawMethod === 'BANK_TRANSFER' ? 'โอนธนาคาร' : 'เงินสด';
      setNotice(
        `บันทึกการเบิกเงิน (${methodLabel}) ให้ร้าน "${withdrawTarget.name}" จำนวน ${formatMoney(amount)} บาทเรียบร้อยแล้ว`,
      );
      setWithdrawTarget(null);
      setWithdrawAmount('');
      setWithdrawMethod('CASH');
      setWithdrawNote('');
      await loadWallets();
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setWithdrawing(false);
    }
  }

  async function handleSaveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setNotice('');

    const defaultMonthlyRent = Number(defaultRentInput);
    const withdrawStartDay = Number(startDayInput);
    const withdrawEndDay = Number(endDayInput);
    if (
      !Number.isFinite(defaultMonthlyRent) ||
      defaultMonthlyRent < 0 ||
      !Number.isInteger(withdrawStartDay) ||
      !Number.isInteger(withdrawEndDay)
    ) {
      setError('กรุณากรอกข้อมูลการตั้งค่าให้ถูกต้อง');
      return;
    }

    setSavingSettings(true);
    try {
      const res = await fetch('/admin/merchant-wallets/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          defaultMonthlyRent,
          withdrawStartDay,
          withdrawEndDay,
          enforceWithdrawWindow: enforceWindowInput,
        }),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        setError(body?.message ?? 'ไม่สามารถบันทึกการตั้งค่าได้');
        return;
      }
      setNotice('บันทึกการตั้งค่ากระเป๋าเงินและค่าที่เรียบร้อยแล้ว');
      setSettingsOpen(false);
      await loadWallets();
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveCustomRent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rentTarget) return;
    setError('');
    setNotice('');

    const trimmed = customRentInput.trim();
    const monthlyRentAmount = trimmed === '' ? null : Number(trimmed);
    if (monthlyRentAmount !== null && (!Number.isFinite(monthlyRentAmount) || monthlyRentAmount < 0)) {
      setError('กรุณาระบุค่าเช่าที่ต่อเดือนให้ถูกต้อง');
      return;
    }

    setSavingRent(true);
    try {
      const res = await fetch(`/admin/merchant-wallets/${rentTarget.merchantId}/rent`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthlyRentAmount }),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        setError(body?.message ?? 'ไม่สามารถบันทึกค่าที่เฉพาะร้านได้');
        return;
      }
      setNotice(`อัปเดตค่าเช่าที่ของร้าน "${rentTarget.name}" เรียบร้อยแล้ว`);
      setRentTarget(null);
      await loadWallets();
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSavingRent(false);
    }
  }

  async function handleSavePayoutAccount(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!accountTarget) return;
    setError('');
    setNotice('');

    setSavingAccount(true);
    try {
      const res = await fetch(`/admin/merchant-wallets/${accountTarget.merchantId}/payout-account`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          payoutBankName: bankNameInput.trim() || null,
          payoutAccountNumber: accountNumberInput.trim() || null,
          payoutAccountName: accountNameInput.trim() || null,
        }),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      if (!res.ok) {
        setError(body?.message ?? 'ไม่สามารถบันทึกข้อมูลบัญชีรับเงินได้');
        return;
      }
      setNotice(`บันทึกบัญชีรับเงินของร้าน "${accountTarget.name}" เรียบร้อยแล้ว`);
      setAccountTarget(null);
      await loadWallets();
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSavingAccount(false);
    }
  }

  async function handleDeductRent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setNotice('');
    setDeducting(true);
    try {
      const res = await fetch('/admin/merchant-wallets/deduct-rent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billingMonth: deductMonthInput.trim() || undefined,
        }),
      });
      if (res.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }
      const body = (await res.json().catch(() => null)) as {
        message?: string;
        billingMonth?: string;
        deductedCount?: number;
        skippedCount?: number;
        totalDeductedAmount?: number;
      } | null;
      if (!res.ok) {
        setError(body?.message ?? 'ไม่สามารถหักค่าที่ประจำเดือนได้');
        return;
      }
      setNotice(
        `หักค่าที่เดือน ${body?.billingMonth ?? ''} สำเร็จ ${body?.deductedCount ?? 0} ร้าน (รวม ${formatMoney(body?.totalDeductedAmount ?? 0)} บาท, ข้าม ${body?.skippedCount ?? 0} ร้าน)`,
      );
      setDeductOpen(false);
      await loadWallets();
    } catch {
      setError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setDeducting(false);
    }
  }

  const totalSalesAll = items.reduce((acc, i) => acc + i.totalSales, 0);
  const totalRentAll = items.reduce((acc, i) => acc + i.totalRentDeducted, 0);
  const totalWithdrawnAll = items.reduce((acc, i) => acc + i.totalWithdrawn, 0);
  const totalAvailableAll = items.reduce((acc, i) => acc + i.availableBalance, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Header & Schedule Banner */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '14px',
          padding: '1.25rem 1.4rem',
          border: '1px solid #dbe4f0',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.22rem', color: '#0f172a', fontWeight: 700 }}>
            กระเป๋าเงินส่วนกลางของร้านค้า (Merchant Wallets)
          </h2>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: '#475569' }}>
            ตรวจสอบยอดเงินเข้า ยอดหักค่าที่สิ้นเดือน และบันทึกการเบิกจ่ายให้ร้านค้าแต่ละร้าน
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.65rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.25rem 0.7rem',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: 700,
                background: schedule.isWithdrawWindowOpen ? '#dcfce7' : '#fef3c7',
                color: schedule.isWithdrawWindowOpen ? '#166534' : '#92400e',
                border: schedule.isWithdrawWindowOpen
                  ? '1px solid #86efac'
                  : '1px solid #fde68a',
              }}
            >
              {!settings.enforceWithdrawWindow
                ? 'เปิดให้เบิกเงินได้ทุกวัน (ไม่จำกัดช่วงวันที่)'
                : schedule.isWithdrawWindowOpen
                  ? `เปิดให้เบิกเงิน (วันที่ ${settings.withdrawStartDay}–${settings.withdrawEndDay} ของเดือน)`
                  : `ปิดรับเบิกเงินชั่วคราว (เปิดวันที่ ${settings.withdrawStartDay}–${settings.withdrawEndDay} ของเดือน)`}
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '0.25rem 0.7rem',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: 600,
                background: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
              }}
            >
              ค่าที่มาตรฐาน: {formatMoney(settings.defaultMonthlyRent)} บาท/เดือน (หักสิ้นเดือน)
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button
            type="button"
            onClick={() => void loadWallets()}
            style={{
              padding: '0.55rem 0.95rem',
              borderRadius: '9px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontSize: '0.84rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            รีเฟรชยอด
          </button>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  setDefaultRentInput(String(settings.defaultMonthlyRent));
                  setStartDayInput(String(settings.withdrawStartDay));
                  setEndDayInput(String(settings.withdrawEndDay));
                  setEnforceWindowInput(Boolean(settings.enforceWithdrawWindow));
                  setSettingsOpen(true);
                }}
                style={{
                  padding: '0.55rem 0.95rem',
                  borderRadius: '9px',
                  border: '1px solid #93c5fd',
                  background: '#eff6ff',
                  color: '#1d4ed8',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ตั้งค่ากระเป๋า & ค่าที่
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeductMonthInput(schedule.currentBillingMonth);
                  setDeductOpen(true);
                }}
                style={{
                  padding: '0.55rem 1rem',
                  borderRadius: '9px',
                  border: 'none',
                  background: '#1d4ed8',
                  color: '#ffffff',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                หักค่าที่ประจำเดือน
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.85rem',
        }}
      >
        {[
          { label: 'ยอดเงินเข้าทั้งหมด', value: totalSalesAll, color: '#0369a1', bg: '#f0f9ff' },
          { label: 'หักค่าที่สะสม', value: totalRentAll, color: '#b45309', bg: '#fffbeb' },
          { label: 'เบิกออกไปแล้ว', value: totalWithdrawnAll, color: '#475569', bg: '#f8fafc' },
          { label: 'คงเหลือเบิกได้รวม', value: totalAvailableAll, color: '#15803d', bg: '#f0fdf4' },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: '#ffffff',
              borderRadius: '12px',
              padding: '0.95rem 1.15rem',
              border: '1px solid #dbe4f0',
              boxShadow: '0 1px 4px rgba(15, 23, 42, 0.03)',
            }}
          >
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>{card.label}</div>
            <div
              style={{
                marginTop: '0.3rem',
                fontSize: '1.35rem',
                fontWeight: 800,
                color: card.color,
              }}
            >
              ฿{formatMoney(card.value)}
            </div>
          </div>
        ))}
      </div>

      {/* Accounting Breakdown: Cash vs Bank Transfer */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '0.85rem',
        }}
      >
        <div
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '0.9rem 1.15rem',
            border: '1px solid #dbe4f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
              จ่ายเงินสดวันนี้ (สำหรับฝ่ายบัญชี)
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 800, color: '#0f766e', marginTop: '0.2rem' }}>
              ฿{formatMoney(payoutSummary.todayCashWithdrawn)}
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.78rem', color: '#64748b' }}>
            สะสมทั้งหมด
            <div style={{ fontWeight: 700, color: '#334155' }}>
              ฿{formatMoney(payoutSummary.totalCashWithdrawn)}
            </div>
          </div>
        </div>
        <div
          style={{
            background: '#ffffff',
            borderRadius: '12px',
            padding: '0.9rem 1.15rem',
            border: '1px solid #dbe4f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
              โอนเข้าบัญชีธนาคารวันนี้ (สำหรับฝ่ายบัญชี)
            </div>
            <div style={{ fontSize: '1.22rem', fontWeight: 800, color: '#1d4ed8', marginTop: '0.2rem' }}>
              ฿{formatMoney(payoutSummary.todayBankWithdrawn)}
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '0.78rem', color: '#64748b' }}>
            สะสมทั้งหมด
            <div style={{ fontWeight: 700, color: '#334155' }}>
              ฿{formatMoney(payoutSummary.totalBankWithdrawn)}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          style={{
            background: '#f0fdf4',
            border: '1px solid #bbf7d0',
            color: '#166534',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          {notice}
        </div>
      )}

      {/* Wallets Table */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #dbe4f0',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
          overflowX: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
              <th style={{ padding: '0.85rem 1rem', color: '#475569' }}>ร้านค้า / ล็อค</th>
              <th style={{ padding: '0.85rem 0.8rem', color: '#475569', textAlign: 'right' }}>
                ค่าที่/เดือน
              </th>
              <th style={{ padding: '0.85rem 0.8rem', color: '#475569', textAlign: 'right' }}>
                เงินเข้าทั้งหมด
              </th>
              <th style={{ padding: '0.85rem 0.8rem', color: '#475569', textAlign: 'right' }}>
                หักค่าที่แล้ว
              </th>
              <th style={{ padding: '0.85rem 0.8rem', color: '#475569', textAlign: 'right' }}>
                เบิกออกแล้ว
              </th>
              <th style={{ padding: '0.85rem 0.8rem', color: '#475569', textAlign: 'right' }}>
                ยอดคงเหลือ
              </th>
              <th style={{ padding: '0.85rem 1rem', color: '#475569', textAlign: 'right' }}>
                จัดการ
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  กำลังโหลดข้อมูลกระเป๋าเงินร้านค้า...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  ยังไม่มีข้อมูลร้านค้าในระบบ
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.merchantId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{item.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.15rem' }}>
                      {item.merchantCode}
                      {item.stallCode ? ` · ล็อค ${item.stallCode}` : ''}
                      {item.rentDeductedThisMonth ? ' · หักค่าที่เดือนนี้แล้ว' : ''}
                    </div>
                    {item.payoutAccountNumber ? (
                      <div style={{ fontSize: '0.74rem', color: '#1d4ed8', marginTop: '0.15rem' }}>
                        {item.payoutBankName ?? 'พร้อมเพย์'}: {item.payoutAccountNumber}
                        {item.payoutAccountName ? ` (${item.payoutAccountName})` : ''}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '0.15rem' }}>
                        ยังไม่ระบุบัญชีรับโอน
                      </div>
                    )}
                  </td>
                  <td style={{ padding: '0.85rem 0.8rem', textAlign: 'right', color: '#334155' }}>
                    ฿{formatMoney(item.effectiveMonthlyRent)}
                    {item.customMonthlyRent !== null && (
                      <div style={{ fontSize: '0.72rem', color: '#2563eb' }}>กำหนดเฉพาะร้าน</div>
                    )}
                  </td>
                  <td
                    style={{
                      padding: '0.85rem 0.8rem',
                      textAlign: 'right',
                      fontWeight: 600,
                      color: '#0369a1',
                    }}
                  >
                    ฿{formatMoney(item.totalSales)}
                  </td>
                  <td style={{ padding: '0.85rem 0.8rem', textAlign: 'right', color: '#b45309' }}>
                    ฿{formatMoney(item.totalRentDeducted)}
                  </td>
                  <td style={{ padding: '0.85rem 0.8rem', textAlign: 'right', color: '#475569' }}>
                    ฿{formatMoney(item.totalWithdrawn)}
                  </td>
                  <td
                    style={{
                      padding: '0.85rem 0.8rem',
                      textAlign: 'right',
                      fontWeight: 800,
                      color: item.availableBalance < 0 ? '#dc2626' : '#15803d',
                    }}
                  >
                    ฿{formatMoney(item.availableBalance)}
                  </td>
                  <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => openLedger(item)}
                        style={{
                          padding: '0.38rem 0.68rem',
                          borderRadius: '7px',
                          border: '1px solid #cbd5e1',
                          background: '#ffffff',
                          color: '#334155',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        ดูรายการ
                      </button>
                      <button
                        type="button"
                        disabled={!schedule.isWithdrawWindowOpen || item.availableBalance <= 0}
                        onClick={() => {
                          setWithdrawTarget(item);
                          setWithdrawAmount(String(item.availableBalance));
                          setWithdrawMethod(item.payoutAccountNumber ? 'BANK_TRANSFER' : 'CASH');
                          setWithdrawNote('');
                        }}
                        style={{
                          padding: '0.38rem 0.72rem',
                          borderRadius: '7px',
                          border: 'none',
                          background:
                            schedule.isWithdrawWindowOpen && item.availableBalance > 0
                              ? '#16a34a'
                              : '#cbd5e1',
                          color: '#ffffff',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor:
                            schedule.isWithdrawWindowOpen && item.availableBalance > 0
                              ? 'pointer'
                              : 'not-allowed',
                        }}
                      >
                        เบิกเงิน
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRentTarget(item);
                              setCustomRentInput(
                                item.customMonthlyRent !== null ? String(item.customMonthlyRent) : '',
                              );
                            }}
                            style={{
                              padding: '0.38rem 0.68rem',
                              borderRadius: '7px',
                              border: '1px solid #bfdbfe',
                              background: '#eff6ff',
                              color: '#1d4ed8',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            ค่าที่
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAccountTarget(item);
                              setBankNameInput(item.payoutBankName ?? '');
                              setAccountNumberInput(item.payoutAccountNumber ?? '');
                              setAccountNameInput(item.payoutAccountName ?? '');
                            }}
                            style={{
                              padding: '0.38rem 0.68rem',
                              borderRadius: '7px',
                              border: '1px solid #ddd6fe',
                              background: '#f5f3ff',
                              color: '#5b21b6',
                              fontSize: '0.78rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            บัญชีรับเงิน
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Withdraw Modal */}
      {withdrawTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <form
            onSubmit={handleWithdraw}
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '1.35rem',
              width: '100%',
              maxWidth: '430px',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.2)',
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#0f172a' }}>
              บันทึกเบิกเงินร้านค้า: {withdrawTarget.name}
            </h3>
            <p style={{ margin: '0.35rem 0 1rem', fontSize: '0.84rem', color: '#475569' }}>
              ยอดคงเหลือที่เบิกได้: <strong>฿{formatMoney(withdrawTarget.availableBalance)}</strong>
            </p>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              จำนวนเงินที่เบิก (บาท)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={withdrawTarget.availableBalance}
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                marginBottom: '0.85rem',
                boxSizing: 'border-box',
              }}
            />
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              วิธีจ่ายเงิน
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.85rem' }}>
              {[
                { value: 'CASH' as const, label: 'เงินสดหน้าเคาน์เตอร์', disabled: false },
                {
                  value: 'BANK_TRANSFER' as const,
                  label: 'โอนธนาคาร / พร้อมเพย์',
                  disabled: !withdrawTarget.payoutAccountNumber,
                },
              ].map((opt) => {
                const active = withdrawMethod === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => setWithdrawMethod(opt.value)}
                    style={{
                      padding: '0.55rem 0.65rem',
                      borderRadius: '8px',
                      border: opt.disabled
                        ? '1px solid #e2e8f0'
                        : active
                          ? '2px solid #16a34a'
                          : '1px solid #cbd5e1',
                      background: opt.disabled ? '#f8fafc' : active ? '#f0fdf4' : '#ffffff',
                      color: opt.disabled ? '#94a3b8' : active ? '#15803d' : '#334155',
                      fontSize: '0.8rem',
                      fontWeight: active ? 700 : 500,
                      cursor: opt.disabled ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {!withdrawTarget.payoutAccountNumber && (
              <div
                style={{
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '8px',
                  padding: '0.55rem 0.75rem',
                  marginBottom: '0.85rem',
                  fontSize: '0.78rem',
                  color: '#92400e',
                }}
              >
                ร้านนี้ยังไม่ระบุบัญชีรับโอน (ต้องเพิ่มในปุ่ม <strong>บัญชีรับเงิน</strong> ก่อน จึงจะเลือกโอนธนาคารได้)
              </div>
            )}
            {withdrawMethod === 'BANK_TRANSFER' && withdrawTarget.payoutAccountNumber && (
              <div
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '8px',
                  padding: '0.6rem 0.75rem',
                  marginBottom: '0.85rem',
                  fontSize: '0.8rem',
                  color: '#1e40af',
                }}
              >
                <div style={{ fontWeight: 700 }}>บัญชีรับโอนของร้าน:</div>
                <div>
                  {withdrawTarget.payoutBankName ?? 'พร้อมเพย์'} ·{' '}
                  <strong>{withdrawTarget.payoutAccountNumber}</strong>
                </div>
                {withdrawTarget.payoutAccountName && (
                  <div>ชื่อบัญชี: {withdrawTarget.payoutAccountName}</div>
                )}
              </div>
            )}
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              หมายเหตุ / เลขอ้างอิง (ถ้ามี)
            </label>
            <input
              type="text"
              value={withdrawNote}
              onChange={(e) => setWithdrawNote(e.target.value)}
              placeholder={
                withdrawMethod === 'BANK_TRANSFER'
                  ? 'เช่น เลขอ้างอิงสลิป #12345'
                  : 'เช่น จ่ายเงินสดหน้าเคาน์เตอร์'
              }
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                marginBottom: '1.1rem',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem' }}>
              <button
                type="button"
                onClick={() => setWithdrawTarget(null)}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={withdrawing}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#16a34a',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {withdrawing ? 'กำลังบันทึก...' : 'ยืนยันเบิกเงิน'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Statement / Ledger Modal */}
      {ledgerTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '1.35rem',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.2)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#0f172a' }}>
                  รายการเดินบัญชี: {ledgerTarget.name}
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.2rem' }}>
                  ยอดคงเหลือปัจจุบัน: ฿{formatMoney(ledgerTarget.availableBalance)}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="month"
                  value={ledgerMonth}
                  onChange={(e) => {
                    setLedgerMonth(e.target.value);
                    setSelectedLedgerDate(null);
                    void loadLedger(ledgerTarget.merchantId, e.target.value);
                  }}
                  style={{
                    padding: '0.35rem 0.55rem',
                    borderRadius: '7px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.82rem',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setLedgerTarget(null)}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    cursor: 'pointer',
                    fontSize: '0.82rem',
                  }}
                >
                  ปิด
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.85rem' }}>
              <button
                type="button"
                onClick={() => {
                  setLedgerView('daily');
                  setSelectedLedgerDate(null);
                }}
                style={{
                  padding: '0.38rem 0.85rem',
                  borderRadius: '8px',
                  border: ledgerView === 'daily' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: ledgerView === 'daily' ? '#eff6ff' : '#ffffff',
                  color: ledgerView === 'daily' ? '#1d4ed8' : '#475569',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                สรุปยอดรายวัน
              </button>
              <button
                type="button"
                onClick={() => {
                  setLedgerView('detail');
                  setSelectedLedgerDate(null);
                }}
                style={{
                  padding: '0.38rem 0.85rem',
                  borderRadius: '8px',
                  border: ledgerView === 'detail' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: ledgerView === 'detail' ? '#eff6ff' : '#ffffff',
                  color: ledgerView === 'detail' ? '#1d4ed8' : '#475569',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                รายการย่อยทั้งหมด
              </button>
            </div>

            <div style={{ overflowY: 'auto', marginTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
              {ledgerLoading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  กำลังโหลดรายการ...
                </div>
              ) : ledgerView === 'daily' ? (
                selectedLedgerDate ? (
                  (() => {
                    const dayItems = ledgerItems.filter(
                      (tx) => toBangkokDateKey(tx.createdAt) === selectedLedgerDate,
                    );
                    const dayIncome = dayItems
                      .filter((tx) => tx.entryType === 'SALE')
                      .reduce((sum, tx) => sum + tx.amount, 0);
                    const dayOutflow = dayItems
                      .filter((tx) => tx.entryType !== 'SALE')
                      .reduce((sum, tx) => sum + tx.amount, 0);
                    return (
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '0.5rem',
                            padding: '0.7rem 0.75rem',
                            background: '#f8fafc',
                            borderBottom: '1px solid #e2e8f0',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <button
                              type="button"
                              onClick={() => setSelectedLedgerDate(null)}
                              style={{
                                padding: '0.32rem 0.7rem',
                                borderRadius: '7px',
                                border: '1px solid #cbd5e1',
                                background: '#ffffff',
                                color: '#1e293b',
                                fontSize: '0.8rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              ← กลับไปรายวัน
                            </button>
                            <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>
                              รายการวันที่ {formatBangkokDateKey(selectedLedgerDate)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.8rem', fontWeight: 700 }}>
                            <span style={{ color: '#15803d' }}>เงินเข้า +฿{formatMoney(dayIncome)}</span>
                            <span style={{ color: '#dc2626' }}>เงินออก -฿{formatMoney(dayOutflow)}</span>
                            <span style={{ color: '#475569' }}>({dayItems.length} รายการ)</span>
                          </div>
                        </div>
                        {dayItems.length === 0 ? (
                          <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                            ไม่พบรายการย่อยในวันที่เลือก
                          </div>
                        ) : (
                          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                            <thead>
                              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                                <th style={{ padding: '0.6rem 0.7rem' }}>วันเวลา</th>
                                <th style={{ padding: '0.6rem 0.7rem' }}>ประเภท</th>
                                <th style={{ padding: '0.6rem 0.7rem' }}>รายละเอียด</th>
                                <th style={{ padding: '0.6rem 0.7rem', textAlign: 'right' }}>จำนวนเงิน</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dayItems.map((tx) => {
                                const isIncome = tx.entryType === 'SALE';
                                const typeLabel =
                                  tx.entryType === 'SALE'
                                    ? 'เงินเข้า (ขายสินค้า)'
                                    : tx.entryType === 'DEDUCT_RENT'
                                      ? 'หักค่าที่สิ้นเดือน'
                                      : tx.payoutMethod === 'BANK_TRANSFER'
                                        ? 'เบิกเงินออก (โอนธนาคาร)'
                                        : 'เบิกเงินออก (เงินสด)';
                                return (
                                  <tr key={tx.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                    <td style={{ padding: '0.6rem 0.7rem', color: '#475569' }}>
                                      {formatDateTime(tx.createdAt)}
                                    </td>
                                    <td style={{ padding: '0.6rem 0.7rem', fontWeight: 600 }}>
                                      {typeLabel}
                                    </td>
                                    <td style={{ padding: '0.6rem 0.7rem', color: '#64748b' }}>
                                      {tx.note ?? '-'}
                                    </td>
                                    <td
                                      style={{
                                        padding: '0.6rem 0.7rem',
                                        textAlign: 'right',
                                        fontWeight: 700,
                                        color: isIncome ? '#15803d' : '#dc2626',
                                      }}
                                    >
                                      {isIncome ? '+' : '-'}฿{formatMoney(tx.amount)}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}
                      </div>
                    );
                  })()
                ) : dailyLedgerItems.length === 0 ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                    ไม่พบรายการเดินบัญชีในช่วงที่เลือก
                  </div>
                ) : (
                  (() => {
                    const groupedByDate = new Map<
                      string,
                      {
                        dateKey: string;
                        salesAmount: number;
                        salesCount: number;
                        onlineCount: number;
                        offlineCount: number;
                        withdrawnAmount: number;
                        withdrawCount: number;
                        rentAmount: number;
                      }
                    >();

                    for (const tx of dailyLedgerItems) {
                      const dateKey = toBangkokDateKey(tx.createdAt);
                      if (!dateKey) continue;
                      const existing = groupedByDate.get(dateKey) ?? {
                        dateKey,
                        salesAmount: 0,
                        salesCount: 0,
                        onlineCount: 0,
                        offlineCount: 0,
                        withdrawnAmount: 0,
                        withdrawCount: 0,
                        rentAmount: 0,
                      };
                      if (tx.entryType === 'DAILY_SALE') {
                        existing.salesAmount += tx.amount;
                        existing.salesCount += tx.txCount;
                        existing.onlineCount += tx.onlineCount;
                        existing.offlineCount += tx.offlineCount;
                      } else if (tx.entryType === 'WITHDRAW') {
                        existing.withdrawnAmount += tx.amount;
                        existing.withdrawCount += 1;
                      } else if (tx.entryType === 'DEDUCT_RENT') {
                        existing.rentAmount += tx.amount;
                      }
                      groupedByDate.set(dateKey, existing);
                    }

                    const dayGroups = Array.from(groupedByDate.values()).sort((a, b) =>
                      b.dateKey.localeCompare(a.dateKey),
                    );

                    return (
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                        <thead>
                          <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                            <th style={{ padding: '0.6rem 0.7rem' }}>วันที่</th>
                            <th style={{ padding: '0.6rem 0.7rem' }}>สรุปรายการประจำวัน</th>
                            <th style={{ padding: '0.6rem 0.7rem', textAlign: 'right' }}>ยอดสุทธิวันนั้น</th>
                            <th style={{ padding: '0.6rem 0.7rem', textAlign: 'right' }}>ดูรายละเอียด</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dayGroups.map((day) => {
                            const netDay = day.salesAmount - day.withdrawnAmount - day.rentAmount;
                            const summaryParts: string[] = [];
                            if (day.salesCount > 0) {
                              summaryParts.push(
                                `ขาย ${day.salesCount} รายการ (+฿${formatMoney(day.salesAmount)})`,
                              );
                            }
                            if (day.withdrawCount > 0) {
                              summaryParts.push(
                                `เบิกออก ${day.withdrawCount} ครั้ง (-฿${formatMoney(day.withdrawnAmount)})`,
                              );
                            }
                            if (day.rentAmount > 0) {
                              summaryParts.push(`หักค่าที่ (-฿${formatMoney(day.rentAmount)})`);
                            }
                            return (
                              <tr
                                key={day.dateKey}
                                onClick={() => setSelectedLedgerDate(day.dateKey)}
                                style={{
                                  borderBottom: '1px solid #f1f5f9',
                                  cursor: 'pointer',
                                }}
                                title="คลิกเพื่อดูรายการย่อยของวันนี้"
                              >
                                <td style={{ padding: '0.65rem 0.7rem', fontWeight: 700, color: '#0f172a' }}>
                                  {formatBangkokDateKey(day.dateKey)}
                                </td>
                                <td style={{ padding: '0.65rem 0.7rem', color: '#475569' }}>
                                  {summaryParts.join(' • ') || '-'}
                                </td>
                                <td
                                  style={{
                                    padding: '0.65rem 0.7rem',
                                    textAlign: 'right',
                                    fontWeight: 700,
                                    color: netDay >= 0 ? '#15803d' : '#dc2626',
                                  }}
                                >
                                  {netDay >= 0 ? '+' : '-'}฿{formatMoney(Math.abs(netDay))}
                                </td>
                                <td style={{ padding: '0.65rem 0.7rem', textAlign: 'right' }}>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedLedgerDate(day.dateKey);
                                    }}
                                    style={{
                                      padding: '0.28rem 0.65rem',
                                      borderRadius: '7px',
                                      border: '1px solid #bfdbfe',
                                      background: '#eff6ff',
                                      color: '#1d4ed8',
                                      fontSize: '0.78rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    ดูรายการย่อย →
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    );
                  })()
                )
              ) : ledgerItems.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                  ไม่พบรายการเดินบัญชีในช่วงที่เลือก
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left' }}>
                      <th style={{ padding: '0.6rem 0.7rem' }}>วันเวลา</th>
                      <th style={{ padding: '0.6rem 0.7rem' }}>ประเภท</th>
                      <th style={{ padding: '0.6rem 0.7rem' }}>รายละเอียด</th>
                      <th style={{ padding: '0.6rem 0.7rem', textAlign: 'right' }}>จำนวนเงิน</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerItems.map((tx) => {
                      const isIncome = tx.entryType === 'SALE';
                      const typeLabel =
                        tx.entryType === 'SALE'
                          ? 'เงินเข้า (ขายสินค้า)'
                          : tx.entryType === 'DEDUCT_RENT'
                            ? 'หักค่าที่สิ้นเดือน'
                            : tx.payoutMethod === 'BANK_TRANSFER'
                              ? 'เบิกเงินออก (โอนธนาคาร)'
                              : 'เบิกเงินออก (เงินสด)';
                      return (
                        <tr key={tx.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '0.6rem 0.7rem', color: '#475569' }}>
                            {formatDateTime(tx.createdAt)}
                          </td>
                          <td style={{ padding: '0.6rem 0.7rem', fontWeight: 600 }}>
                            {typeLabel}
                          </td>
                          <td style={{ padding: '0.6rem 0.7rem', color: '#64748b' }}>
                            {tx.note ?? '-'}
                          </td>
                          <td
                            style={{
                              padding: '0.6rem 0.7rem',
                              textAlign: 'right',
                              fontWeight: 700,
                              color: isIncome ? '#15803d' : '#dc2626',
                            }}
                          >
                            {isIncome ? '+' : '-'}฿{formatMoney(tx.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal (Admin Only) */}
      {settingsOpen && isAdmin && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <form
            onSubmit={handleSaveSettings}
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '1.35rem',
              width: '100%',
              maxWidth: '430px',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.2)',
            }}
          >
            <h3 style={{ margin: '0 0 1rem', fontSize: '1.08rem', color: '#0f172a' }}>
              ตั้งค่ากระเป๋าเงิน & ค่าเช่าที่ของโรงเรียน
            </h3>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              ค่าเช่าที่มาตรฐานต่อเดือน (บาท)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={defaultRentInput}
              onChange={(e) => setDefaultRentInput(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                marginBottom: '0.85rem',
                boxSizing: 'border-box',
              }}
            />
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.86rem',
                fontWeight: 600,
                color: '#0f172a',
                marginBottom: '0.75rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={enforceWindowInput}
                onChange={(e) => setEnforceWindowInput(e.target.checked)}
              />
              จำกัดช่วงวันเบิกเงินในแต่ละเดือน (ถ้าไม่ติ๊กจะเบิกได้ทุกวัน)
            </label>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.75rem',
                marginBottom: '1.1rem',
                opacity: enforceWindowInput ? 1 : 0.5,
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  วันเริ่มเบิก (ของเดือน)
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  disabled={!enforceWindowInput}
                  value={startDayInput}
                  onChange={(e) => setStartDayInput(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
                  วันสิ้นสุดเบิก (ของเดือน)
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  disabled={!enforceWindowInput}
                  value={endDayInput}
                  onChange={(e) => setEndDayInput(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem' }}>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={savingSettings}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#1d4ed8',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {savingSettings ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Merchant Rent Modal (Admin Only) */}
      {rentTarget && isAdmin && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <form
            onSubmit={handleSaveCustomRent}
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '1.35rem',
              width: '100%',
              maxWidth: '410px',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.2)',
            }}
          >
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.08rem', color: '#0f172a' }}>
              กำหนดค่าเช่าที่เฉพาะร้าน: {rentTarget.name}
            </h3>
            <p style={{ margin: '0 0 0.9rem', fontSize: '0.82rem', color: '#64748b' }}>
              เว้นว่างไว้หากต้องการใช้ค่ามาตรฐานของโรงเรียน ({formatMoney(settings.defaultMonthlyRent)} บาท)
            </p>
            <input
              type="number"
              step="0.01"
              min="0"
              value={customRentInput}
              onChange={(e) => setCustomRentInput(e.target.value)}
              placeholder={`ค่ามาตรฐาน ${settings.defaultMonthlyRent} บาท`}
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                marginBottom: '1.1rem',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem' }}>
              <button
                type="button"
                onClick={() => setRentTarget(null)}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={savingRent}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#1d4ed8',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {savingRent ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Deduct Monthly Rent Modal (Admin Only) */}
      {deductOpen && isAdmin && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <form
            onSubmit={handleDeductRent}
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '1.35rem',
              width: '100%',
              maxWidth: '410px',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.2)',
            }}
          >
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.08rem', color: '#0f172a' }}>
              หักค่าที่ประจำเดือน
            </h3>
            <p style={{ margin: '0 0 0.9rem', fontSize: '0.82rem', color: '#64748b' }}>
              ระบบจะหักค่าที่ของร้านค้าที่ยังไม่ได้หักในเดือนที่เลือก (ร้านที่หักแล้วจะถูกข้ามอัตโนมัติ)
            </p>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              เดือนที่ต้องการหัก (YYYY-MM)
            </label>
            <input
              type="month"
              value={deductMonthInput}
              onChange={(e) => setDeductMonthInput(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                marginBottom: '1.1rem',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem' }}>
              <button
                type="button"
                onClick={() => setDeductOpen(false)}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={deducting}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#1d4ed8',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {deducting ? 'กำลังหักค่าที่...' : 'ยืนยันหักค่าที่'}
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Payout Account Modal (Admin Only) */}
      {accountTarget && isAdmin && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <form
            onSubmit={handleSavePayoutAccount}
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              padding: '1.35rem',
              width: '100%',
              maxWidth: '420px',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.2)',
            }}
          >
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.08rem', color: '#0f172a' }}>
              บัญชีรับโอนเงิน: {accountTarget.name}
            </h3>
            <p style={{ margin: '0 0 0.9rem', fontSize: '0.82rem', color: '#64748b' }}>
              บันทึกธนาคาร / พร้อมเพย์ และชื่อบัญชีของร้าน เพื่อใช้อ้างอิงตอนโอนเงินเบิกออก
            </p>
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              ธนาคาร หรือ พร้อมเพย์
            </label>
            <input
              type="text"
              value={bankNameInput}
              onChange={(e) => setBankNameInput(e.target.value)}
              placeholder="เช่น กสิกรไทย / ไทยพาณิชย์ / พร้อมเพย์"
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                marginBottom: '0.75rem',
                boxSizing: 'border-box',
              }}
            />
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              เลขที่บัญชี / เบอร์พร้อมเพย์
            </label>
            <input
              type="text"
              value={accountNumberInput}
              onChange={(e) => setAccountNumberInput(e.target.value)}
              placeholder="เช่น 123-4-56789-0 หรือ 0812345678"
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                marginBottom: '0.75rem',
                boxSizing: 'border-box',
              }}
            />
            <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.3rem' }}>
              ชื่อบัญชี
            </label>
            <input
              type="text"
              value={accountNameInput}
              onChange={(e) => setAccountNameInput(e.target.value)}
              placeholder="เช่น นางสาวป้าแดง ใจดี"
              style={{
                width: '100%',
                padding: '0.55rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                marginBottom: '1.1rem',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem' }}>
              <button
                type="button"
                onClick={() => setAccountTarget(null)}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={savingAccount}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#5b21b6',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {savingAccount ? 'กำลังบันทึก...' : 'บันทึกบัญชี'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
