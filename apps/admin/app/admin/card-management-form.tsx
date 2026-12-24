'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

interface CardResult {
  cardId: number;
  status: string;
}

interface ApiError {
  code: string;
  message: string;
}

interface CardItem {
  id: string;
  studentId: number;
  studentCode: string;
  rfidUid: string;
  studentName: string;
  status: 'active' | 'suspended' | 'deactivated';
}

interface MerchantItem {
  id: string;
  merchantCode: string;
  name: string;
  status: 'active' | 'suspended' | 'inactive';
  stallCode: string | null;
}

type TargetMode = 'student' | 'merchant';
type StatusFilter = 'all' | 'active' | 'suspended' | 'deactivated';

export default function CardManagementForm({
  initialCardId,
}: {
  initialCardId?: number;
}) {
  const [targetMode, setTargetMode] = useState<TargetMode>('student');
  const [cards, setCards] = useState<CardItem[]>([]);
  const [merchants, setMerchants] = useState<MerchantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [cardId, setCardId] = useState(initialCardId ? String(initialCardId) : '');
  const [merchantId, setMerchantId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchAllFromDb = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [studentsRes, merchantsRes] = await Promise.all([
        fetch('/admin/students', { cache: 'no-store' }),
        fetch('/admin/merchants', { cache: 'no-store' }),
      ]);

      if (studentsRes.status === 401 || merchantsRes.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }

      if (!studentsRes.ok) {
        throw new Error(`โหลดข้อมูลนักเรียนไม่สำเร็จ (HTTP ${studentsRes.status})`);
      }
      if (!merchantsRes.ok) {
        throw new Error(`โหลดข้อมูลร้านค้าไม่สำเร็จ (HTTP ${merchantsRes.status})`);
      }

      const studentsData = (await studentsRes.json()) as {
        students?: Array<{
          id: number;
          studentCode: string;
          name: string;
          cardId: number | null;
          rfidUid: string | null;
          cardStatus: string | null;
        }>;
      };

      const merchantsData = (await merchantsRes.json()) as {
        items?: Array<{
          id: number;
          merchantCode: string;
          name: string;
          status: 'active' | 'suspended' | 'inactive';
          stallCode: string | null;
        }>;
      };

      setCards(
        (studentsData.students ?? [])
          .filter((s) => s.cardId !== null && s.rfidUid !== null)
          .map((s) => ({
            id: String(s.cardId),
            studentId: s.id,
            studentCode: s.studentCode,
            rfidUid: s.rfidUid!,
            studentName: s.name,
            status:
              s.cardStatus === 'active' || s.cardStatus === 'suspended' || s.cardStatus === 'deactivated'
                ? s.cardStatus
                : 'deactivated',
          })),
      );
      setMerchants(
        (merchantsData.items ?? []).map((m) => ({
          id: String(m.id),
          merchantCode: m.merchantCode,
          name: m.name,
          status: m.status,
          stallCode: m.stallCode,
        })),
      );
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'ไม่สามารถดึงข้อมูลจากฐานข้อมูลได้',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAllFromDb();
  }, [fetchAllFromDb]);

  const counts = useMemo(
    () => ({
      totalCards: cards.length,
      activeCards: cards.filter((c) => c.status === 'active').length,
      suspendedCards: cards.filter((c) => c.status === 'suspended').length,
      totalMerchants: merchants.length,
    }),
    [cards, merchants],
  );

  const filteredCards = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return cards.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        c.id.startsWith(query) ||
        c.studentCode.toLowerCase().includes(query) ||
        c.rfidUid.toLowerCase().includes(query) ||
        c.studentName.toLowerCase().includes(query)
      );
    });
  }, [cards, searchQuery, statusFilter]);

  const filteredMerchants = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return merchants.filter((m) => {
      const normalized = m.status === 'inactive' ? 'deactivated' : m.status;
      if (statusFilter !== 'all' && normalized !== statusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        m.id.startsWith(query) ||
        m.merchantCode.toLowerCase().includes(query) ||
        m.name.toLowerCase().includes(query) ||
        (m.stallCode ?? '').toLowerCase().includes(query)
      );
    });
  }, [merchants, searchQuery, statusFilter]);

  const selectedCard = useMemo(
    () => cards.find((c) => c.id === cardId.trim()) ?? null,
    [cards, cardId],
  );
  const selectedMerchant = useMemo(
    () => merchants.find((m) => m.id === merchantId.trim()) ?? null,
    [merchants, merchantId],
  );

  async function handleAction(action: 'freeze' | 'unfreeze') {
    if (targetMode === 'merchant') {
      if (!/^[1-9]\d*$/.test(merchantId.trim())) {
        setMessage({ type: 'error', text: 'กรุณาเลือกร้านค้าที่ต้องการดำเนินการ' });
        return;
      }
      const nextStatus = action === 'freeze' ? 'suspended' : 'active';
      setBusy(true);
      setMessage(null);
      try {
        const response = await fetch(`/admin/merchants/${encodeURIComponent(merchantId.trim())}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        });
        if (!response.ok) {
          setMessage({ type: 'error', text: await getErrorMessage(response) });
          return;
        }
        const updated = (await response.json()) as { merchantCode: string; name: string };
        await fetchAllFromDb();
        setMessage({
          type: 'success',
          text: `ดำเนินการสำเร็จ: ร้านค้า ${updated.merchantCode} (${updated.name}) สถานะปัจจุบันคือ ${
            nextStatus === 'suspended' ? 'ระงับชั่วคราว (Suspended)' : 'เปิดใช้งาน (Active)'
          }`,
        });
      } catch {
        setMessage({ type: 'error', text: 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง' });
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!/^[1-9]\d*$/.test(cardId.trim())) {
      setMessage({ type: 'error', text: 'กรุณาเลือกบัตรนักเรียนที่ต้องการดำเนินการ' });
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/admin/cards/${encodeURIComponent(cardId.trim())}/${action}`, {
        method: 'PATCH',
      });
      if (!response.ok) {
        setMessage({ type: 'error', text: await getErrorMessage(response) });
        return;
      }
      const data = (await response.json()) as CardResult;
      await fetchAllFromDb();
      setMessage({
        type: 'success',
        text: `ดำเนินการสำเร็จ: บัตร ID ${data.cardId} สถานะปัจจุบันคือ ${
          action === 'freeze' ? 'ระงับบัตรชั่วคราว (Suspended)' : 'ปลดการระงับบัตร (Active)'
        }`,
      });
    } catch {
      setMessage({ type: 'error', text: 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Top Banner */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '1rem 1.35rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: 0, color: '#0f172a' }}>
            ระงับ / ปลดระงับบัตรนักเรียนและร้านค้า
          </h2>
          <p style={{ margin: '0.15rem 0 0 0', color: '#64748b', fontSize: '0.82rem' }}>
            จัดการสถานะบัตร RFID ของนักเรียนและสถานะบัญชีร้านค้า
          </p>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0.85rem',
        }}
      >
        <SummaryCard label="บัตรนักเรียนทั้งหมด" value={`${counts.totalCards} ใบ`} accent="#1d4ed8" />
        <SummaryCard label="บัตรใช้งานได้ (Active)" value={`${counts.activeCards} ใบ`} accent="#059669" />
        <SummaryCard label="บัตรถูกระงับ (Suspended)" value={`${counts.suspendedCards} ใบ`} accent="#d97706" />
        <SummaryCard label="ร้านค้าทั้งหมด" value={`${counts.totalMerchants} ร้าน`} accent="#334155" />
      </div>

      {loadError && (
        <div
          role="alert"
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            borderRadius: '12px',
            padding: '0.75rem 1rem',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          {loadError}
        </div>
      )}

      {/* Main Card Management Panel */}
      <section
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '1.25rem 1.35rem',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        {/* Mode Switcher + Search + Status Filter */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div
              style={{
                display: 'inline-flex',
                background: '#f1f5f9',
                padding: '0.25rem',
                borderRadius: '10px',
                gap: '0.25rem',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setTargetMode('student');
                  setStatusFilter('all');
                  setMessage(null);
                }}
                style={{
                  padding: '0.45rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: targetMode === 'student' ? '#ffffff' : 'transparent',
                  color: targetMode === 'student' ? '#1d4ed8' : '#475569',
                  boxShadow: targetMode === 'student' ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none',
                }}
              >
                บัตรนักเรียน ({cards.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setTargetMode('merchant');
                  setStatusFilter('all');
                  setMessage(null);
                }}
                style={{
                  padding: '0.45rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: targetMode === 'merchant' ? '#ffffff' : 'transparent',
                  color: targetMode === 'merchant' ? '#1d4ed8' : '#475569',
                  boxShadow: targetMode === 'merchant' ? '0 1px 4px rgba(15, 23, 42, 0.08)' : 'none',
                }}
              >
                ร้านค้า ({merchants.length})
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div
              style={{
                flex: 1,
                minWidth: '220px',
                display: 'flex',
                alignItems: 'center',
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '10px',
                paddingLeft: '0.8rem',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  targetMode === 'student'
                    ? 'ค้นหา Card ID, รหัสนักเรียน, ชื่อ-นามสกุล หรือ RFID UID...'
                    : 'ค้นหา Merchant ID, รหัสร้าน (M-001), ชื่อร้าน หรือล็อค...'
                }
                style={{
                  flex: 1,
                  padding: '0.62rem 0.7rem',
                  border: 'none',
                  outline: 'none',
                  background: 'transparent',
                  fontSize: '0.88rem',
                  color: '#0f172a',
                }}
              />
            </div>

            <div style={{ position: 'relative' }}>
              {filterOpen && (
                <div
                  onClick={() => setFilterOpen(false)}
                  style={{ position: 'fixed', inset: 0, zIndex: 20 }}
                />
              )}
              <button
                type="button"
                onClick={() => setFilterOpen((prev) => !prev)}
                style={{
                  position: 'relative',
                  zIndex: 21,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.62rem 0.95rem',
                  borderRadius: '10px',
                  border: statusFilter !== 'all' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: statusFilter !== 'all' ? '#eff6ff' : '#ffffff',
                  color: statusFilter !== 'all' ? '#1d4ed8' : '#334155',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
                <span>
                  {statusFilter === 'all'
                    ? 'ตัวกรอง'
                    : statusFilter === 'active'
                      ? 'ใช้งานได้ (Active)'
                      : statusFilter === 'suspended'
                        ? 'ระงับชั่วคราว (Suspended)'
                        : targetMode === 'student'
                          ? 'ปิดใช้งาน (Deactivated)'
                          : 'ปิดใช้งาน (Inactive)'}
                </span>
                <span style={{ fontSize: '0.72rem' }}>▾</span>
              </button>

              {filterOpen && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 6px)',
                    zIndex: 30,
                    minWidth: '215px',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 28px rgba(15, 23, 42, 0.14)',
                    padding: '0.35rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.15rem',
                  }}
                >
                  {(
                    [
                      { key: 'all', label: 'ทั้งหมด' },
                      { key: 'active', label: 'ใช้งานได้ (Active)' },
                      { key: 'suspended', label: 'ระงับชั่วคราว (Suspended)' },
                      {
                        key: 'deactivated',
                        label:
                          targetMode === 'student'
                            ? 'ปิดใช้งาน (Deactivated)'
                            : 'ปิดใช้งาน (Inactive)',
                      },
                    ] as Array<{ key: StatusFilter; label: string }>
                  ).map((opt) => {
                    const active = statusFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setStatusFilter(opt.key);
                          setFilterOpen(false);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.5rem 0.72rem',
                          borderRadius: '8px',
                          border: 'none',
                          background: active ? '#eff6ff' : 'transparent',
                          color: active ? '#1d4ed8' : '#334155',
                          fontSize: '0.84rem',
                          fontWeight: active ? 700 : 500,
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <span>{opt.label}</span>
                        {active && <span>✓</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Clean Table List */}
        <div
          style={{
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns:
                targetMode === 'student'
                  ? '28px 80px minmax(0, 1.2fr) minmax(0, 1.2fr) 150px'
                  : '28px 96px minmax(0, 1.4fr) 120px 150px',
              gap: '0.6rem',
              padding: '0.58rem 0.9rem',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              fontSize: '0.76rem',
              fontWeight: 700,
              color: '#475569',
            }}
          >
            <span />
            <span>{targetMode === 'student' ? 'Card ID' : 'รหัสร้าน'}</span>
            <span>{targetMode === 'student' ? 'นักเรียน' : 'ชื่อร้านค้า'}</span>
            <span>{targetMode === 'student' ? 'RFID UID' : 'ล็อค / ID'}</span>
            <span style={{ textAlign: 'right' }}>สถานะ</span>
          </div>

          <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
            {loading ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748b' }}>
                กำลังโหลดข้อมูลจากฐานข้อมูล...
              </div>
            ) : targetMode === 'student' ? (
              filteredCards.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748b' }}>
                  ไม่พบข้อมูลบัตรนักเรียนที่ตรงกับเงื่อนไข
                </div>
              ) : (
                filteredCards.map((c) => {
                  const selected = cardId.trim() === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCardId(c.id);
                        setMessage(null);
                      }}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '28px 80px minmax(0, 1.2fr) minmax(0, 1.2fr) 150px',
                        gap: '0.6rem',
                        alignItems: 'center',
                        width: '100%',
                        padding: '0.62rem 0.9rem',
                        border: 'none',
                        borderBottom: '1px solid #f1f5f9',
                        background: selected ? '#eff6ff' : '#ffffff',
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: '0.83rem',
                        color: '#0f172a',
                      }}
                    >
                      <span
                        style={{
                          width: '16px',
                          height: '16px',
                          borderRadius: '9999px',
                          border: selected ? '5px solid #2563eb' : '1.5px solid #cbd5e1',
                          background: '#ffffff',
                          boxSizing: 'border-box',
                        }}
                      />
                      <span style={{ fontWeight: 700, color: '#334155' }}>#{c.id}</span>
                      <span style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {c.studentName}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{c.studentCode}</div>
                      </span>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontSize: '0.76rem',
                          color: '#475569',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {c.rfidUid}
                      </span>
                      <span style={{ textAlign: 'right' }}>
                        <CardStatusPill status={c.status} detailed={selected || c.status === 'suspended'} />
                      </span>
                    </button>
                  );
                })
              )
            ) : filteredMerchants.length === 0 ? (
              <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748b' }}>
                ไม่พบข้อมูลร้านค้าที่ตรงกับเงื่อนไข
              </div>
            ) : (
              filteredMerchants.map((m) => {
                const selected = merchantId.trim() === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMerchantId(m.id);
                      setMessage(null);
                    }}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '28px 96px minmax(0, 1.4fr) 120px 150px',
                      gap: '0.6rem',
                      alignItems: 'center',
                      width: '100%',
                      padding: '0.62rem 0.9rem',
                      border: 'none',
                      borderBottom: '1px solid #f1f5f9',
                      background: selected ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontSize: '0.83rem',
                      color: '#0f172a',
                    }}
                  >
                    <span
                      style={{
                        width: '16px',
                        height: '16px',
                        borderRadius: '9999px',
                        border: selected ? '5px solid #2563eb' : '1.5px solid #cbd5e1',
                        background: '#ffffff',
                        boxSizing: 'border-box',
                      }}
                    />
                    <span style={{ fontWeight: 700, color: '#334155' }}>{m.merchantCode}</span>
                    <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.name}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      #{m.id}{m.stallCode ? ` • ล็อค ${m.stallCode}` : ''}
                    </span>
                    <span style={{ textAlign: 'right' }}>
                      <CardStatusPill
                        status={m.status === 'inactive' ? 'deactivated' : m.status}
                        detailed={selected || m.status === 'suspended'}
                      />
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Item + Solid Action Buttons */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.85rem',
            paddingTop: '0.25rem',
          }}
        >
          <div style={{ fontSize: '0.84rem', color: '#334155' }}>
            {targetMode === 'student' ? (
              selectedCard ? (
                <>
                  รายการที่เลือก: <strong>Card #{selectedCard.id}</strong> — {selectedCard.studentName} ({selectedCard.studentCode})
                </>
              ) : (
                <span style={{ color: '#64748b' }}>กรุณาเลือกบัตรนักเรียนจากตารางด้านบน</span>
              )
            ) : selectedMerchant ? (
              <>
                รายการที่เลือก: <strong>{selectedMerchant.merchantCode}</strong> — {selectedMerchant.name}
              </>
            ) : (
              <span style={{ color: '#64748b' }}>กรุณาเลือกร้านค้าจากตารางด้านบน</span>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={busy || loading || (targetMode === 'student' ? !selectedCard : !selectedMerchant)}
              onClick={() => void handleAction('freeze')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                padding: '0.64rem 1.2rem',
                background:
                  busy || loading || (targetMode === 'student' ? !selectedCard : !selectedMerchant)
                    ? '#cbd5e1'
                    : '#d97706',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                cursor:
                  busy || loading || (targetMode === 'student' ? !selectedCard : !selectedMerchant)
                    ? 'not-allowed'
                    : 'pointer',
                fontWeight: 700,
                fontSize: '0.86rem',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z" />
              </svg>
              <span>{targetMode === 'student' ? 'ระงับบัตร (Freeze)' : 'ระงับร้านค้า'}</span>
            </button>

            <button
              type="button"
              disabled={busy || loading || (targetMode === 'student' ? !selectedCard : !selectedMerchant)}
              onClick={() => void handleAction('unfreeze')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                padding: '0.64rem 1.2rem',
                background:
                  busy || loading || (targetMode === 'student' ? !selectedCard : !selectedMerchant)
                    ? '#cbd5e1'
                    : '#059669',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                cursor:
                  busy || loading || (targetMode === 'student' ? !selectedCard : !selectedMerchant)
                    ? 'not-allowed'
                    : 'pointer',
                fontWeight: 700,
                fontSize: '0.86rem',
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>{targetMode === 'student' ? 'ปลดระงับ (Unfreeze)' : 'เปิดใช้งานร้านค้า'}</span>
            </button>
          </div>
        </div>

        {message && (
          <div
            role={message.type === 'error' ? 'alert' : 'status'}
            style={{
              padding: '0.75rem 0.9rem',
              borderRadius: '10px',
              background: message.type === 'success' ? '#ecfdf5' : '#fef2f2',
              color: message.type === 'success' ? '#065f46' : '#991b1b',
              border: `1px solid ${message.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            {message.text}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div
      style={{
        background: '#ffffff',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        padding: '0.9rem 1.1rem',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)',
      }}
    >
      <div style={{ fontSize: '0.76rem', color: '#64748b', fontWeight: 500 }}>{label}</div>
      <div style={{ fontSize: '1.35rem', fontWeight: 800, color: accent, marginTop: '0.2rem' }}>
        {value}
      </div>
    </div>
  );
}

function CardStatusPill({
  status,
  detailed,
}: {
  status: CardItem['status'];
  detailed?: boolean;
}) {
  if (status === 'active') {
    return (
      <span
        style={{
          padding: '0.12rem 0.55rem',
          borderRadius: '9999px',
          background: '#16a34a',
          color: '#ffffff',
          fontSize: '0.72rem',
          fontWeight: 700,
          whiteSpace: 'nowrap',
        }}
      >
        {detailed ? 'Active (ใช้งานอยู่)' : 'Active'}
      </span>
    );
  }
  if (status === 'suspended') {
    return (
      <span
        style={{
          padding: '0.12rem 0.55rem',
          borderRadius: '9999px',
          background: '#ea580c',
          color: '#ffffff',
          fontSize: '0.72rem',
          fontWeight: 700,
          whiteSpace: 'nowrap',
        }}
      >
        Suspended (ระงับชั่วคราว)
      </span>
    );
  }
  return (
    <span
      style={{
        padding: '0.12rem 0.55rem',
        borderRadius: '9999px',
        background: '#64748b',
        color: '#ffffff',
        fontSize: '0.72rem',
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      Deactivated
    </span>
  );
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const errorBody = (await response.json()) as ApiError;
    if (errorBody?.code === 'CARD_NOT_FOUND') return 'ไม่พบข้อมูลบัตร RFID นี้ในระบบ';
    if (errorBody?.code === 'CARD_STATUS_CONFLICT') return 'สถานะบัตรไม่ถูกต้องสำหรับการดำเนินการนี้';
    if (errorBody?.message) return errorBody.message;
  } catch {
    // Ignore JSON parse failure
  }
  return `ระบบปฏิเสธคำขอ (HTTP ${response.status})`;
}
