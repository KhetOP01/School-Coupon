'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

interface RefundResult {
  studentId: number;
  refundedAmount: string;
  walletBalance: string;
  cardStatus: string;
  departureReason?: string;
}

interface BatchRefundResult {
  departureReason: string;
  totalRequested: number;
  succeeded: number;
  failed: number;
  totalRefundedAmount: string;
  results: Array<{
    studentId: number;
    success: boolean;
    refundedAmount?: string;
    cardStatus?: string | null;
    error?: string;
  }>;
}

interface ApiError {
  code: string;
  message: string;
}

interface RefundStudentItem {
  id: string;
  studentCode: string;
  shortName: string;
  fullName: string;
  balance: string;
  balanceNum: number;
  cardId: number | null;
  rfidUid: string | null;
  cardStatus: string | null;
  departedAt: string | null;
  gradeLevel: string | null;
  classroom: string | null;
  departureReason: string | null;
}

interface RefundRequestItem {
  id: number;
  studentId: number;
  studentCode?: string;
  studentName?: string;
  classroom: string | null;
  walletBalance?: string;
  cardStatus: string | null;
  parentId: number | null;
  parentName: string | null;
  parentPhone: string | null;
  requestType: 'WITHDRAW' | 'DEPARTURE';
  amount: string;
  reason: string | null;
  payoutMethod: 'CASH' | 'BANK_TRANSFER';
  bankInfo: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote: string | null;
  createdAt: string;
  processedBy?: string | null;
  processedAt?: string | null;
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadExcelCsv(filename: string, headers: string[], rows: unknown[][]) {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  // UTF-8 BOM so Microsoft Excel displays Thai characters cleanly
  const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

type RefundMode = 'requests' | 'individual' | 'graduation';
type RequestStatusFilter = 'PENDING' | 'APPROVED' | 'REJECTED' | 'all';
type GradGrade = 'M3' | 'M6';

function formatReasonLabel(reason: string | null): string {
  if (reason === 'GRADUATED_M3') return 'จบ ม.3 (ไม่เรียนต่อ)';
  if (reason === 'GRADUATED_M6') return 'จบ ม.6';
  if (reason === 'TRANSFER') return 'ย้ายออก';
  return 'ย้ายออกแล้ว';
}

export default function DepartureRefundForm({
  initialStudentId,
  onPendingCountChange,
}: {
  initialStudentId?: number;
  onPendingCountChange?: (count: number) => void;
}) {
  const [mode, setMode] = useState<RefundMode>('requests');
  const [students, setStudents] = useState<RefundStudentItem[]>([]);
  const [requests, setRequests] = useState<RefundRequestItem[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [requestStatusFilter, setRequestStatusFilter] = useState<RequestStatusFilter>('all');
  const [requestFilterOpen, setRequestFilterOpen] = useState(false);
  const [requestMessage, setRequestMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Individual mode
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState(initialStudentId ? String(initialStudentId) : '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Graduation batch mode
  const [gradGrade, setGradGrade] = useState<GradGrade>('M3');
  const [roomFilter, setRoomFilter] = useState<string>('all');
  const [selectedBatchIds, setSelectedBatchIds] = useState<Set<string>>(new Set());
  const [batchMessage, setBatchMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchStudentsFromDb = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [response, reqResponse] = await Promise.all([
        fetch('/admin/students', { cache: 'no-store' }),
        fetch('/admin/refund-requests', { cache: 'no-store' }),
      ]);
      if (response.status === 401 || reqResponse.status === 401) {
        window.location.assign('/admin/login?error=session_error');
        return;
      }
      if (!response.ok) {
        throw new Error(`โหลดข้อมูลนักเรียนไม่สำเร็จ (HTTP ${response.status})`);
      }
      if (reqResponse.ok) {
        const reqData = (await reqResponse.json()) as {
          pendingCount?: number;
          items?: RefundRequestItem[];
        };
        const nextPending = reqData.pendingCount ?? 0;
        setRequests(reqData.items ?? []);
        setPendingCount(nextPending);
        onPendingCountChange?.(nextPending);
      }
      const data = (await response.json()) as {
        students?: Array<{
          id: number;
          studentCode: string;
          firstName: string;
          name: string;
          walletBalance: string;
          departedAt: string | null;
          gradeLevel: string | null;
          classroom: string | null;
          departureReason: string | null;
          cardId: number | null;
          rfidUid: string | null;
          cardStatus: string | null;
        }>;
      };
      setStudents(
        (data.students ?? []).map((s) => ({
          id: String(s.id),
          studentCode: s.studentCode,
          shortName: s.firstName,
          fullName: s.name,
          balance: s.walletBalance,
          balanceNum: Number(s.walletBalance) || 0,
          cardId: s.cardId,
          rfidUid: s.rfidUid,
          cardStatus: s.cardStatus,
          departedAt: s.departedAt,
          gradeLevel: s.gradeLevel,
          classroom: s.classroom,
          departureReason: s.departureReason,
        })),
      );
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'ไม่สามารถดึงข้อมูลจากฐานข้อมูลได้',
      );
    } finally {
      setLoading(false);
    }
  }, [onPendingCountChange]);

  const visibleRequests = useMemo(() => {
    if (requestStatusFilter === 'all') {
      return requests;
    }
    return requests.filter((r) => r.status === requestStatusFilter);
  }, [requests, requestStatusFilter]);

  async function handleApproveRequest(item: RefundRequestItem) {
    const typeText =
      item.requestType === 'WITHDRAW'
        ? 'ถอนเงินชั่วคราว (บัตรยังใช้งานได้)'
        : 'ย้ายออก / จบการศึกษา (ปิดบัตรถาวร)';
    if (
      !confirm(
        `ยืนยันอนุมัติคำขอ #${item.id}\nนักเรียน: ${item.studentName ?? `#${item.studentId}`}\nประเภท: ${typeText}\nยอดเงิน: ฿${item.amount}`,
      )
    ) {
      return;
    }
    setBusy(true);
    setRequestMessage(null);
    try {
      const res = await fetch(`/admin/refund-requests/${item.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        setRequestMessage({ type: 'error', text: await getErrorMessage(res) });
        return;
      }
      const data = (await res.json()) as {
        refundedAmount: string;
        walletBalance: string;
        cardDeactivated: boolean;
      };
      await fetchStudentsFromDb();
      setRequestMessage({
        type: 'success',
        text: `อนุมัติคำขอ #${item.id} สำเร็จ: จ่ายคืน ฿${data.refundedAmount} • คงเหลือ ฿${data.walletBalance}${
          data.cardDeactivated ? ' • ปิดบัตรถาวรแล้ว' : ' • บัตรยังใช้งานได้ตามปกติ'
        }`,
      });
    } catch {
      setRequestMessage({ type: 'error', text: 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง' });
    } finally {
      setBusy(false);
    }
  }

  async function handleRejectRequest(item: RefundRequestItem) {
    const note = window.prompt('ระบุเหตุผลที่ปฏิเสธคำขอ (เว้นว่างได้):', '') ?? null;
    if (note === null) {
      return;
    }
    setBusy(true);
    setRequestMessage(null);
    try {
      const res = await fetch(`/admin/refund-requests/${item.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminNote: note }),
      });
      if (!res.ok) {
        setRequestMessage({ type: 'error', text: await getErrorMessage(res) });
        return;
      }
      await fetchStudentsFromDb();
      setRequestMessage({
        type: 'success',
        text: `ปฏิเสธคำขอ #${item.id} เรียบร้อยแล้ว`,
      });
    } catch {
      setRequestMessage({ type: 'error', text: 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง' });
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void fetchStudentsFromDb();
  }, [fetchStudentsFromDb]);

  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return students;
    }
    return students.filter(
      (s) =>
        s.id.startsWith(query) ||
        s.studentCode.toLowerCase().includes(query) ||
        s.shortName.toLowerCase().includes(query) ||
        s.fullName.toLowerCase().includes(query) ||
        (s.classroom ?? '').toLowerCase().includes(query) ||
        (s.rfidUid ?? '').toLowerCase().includes(query),
    );
  }, [students, searchQuery]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedId.trim()) ?? null,
    [students, selectedId],
  );

  // Graduation mode memos
  const gradStudentsInGrade = useMemo(
    () => students.filter((s) => s.gradeLevel === gradGrade),
    [students, gradGrade],
  );

  const classroomsInGrade = useMemo(() => {
    const set = new Set<string>();
    for (const s of gradStudentsInGrade) {
      if (s.classroom) {
        set.add(s.classroom);
      }
    }
    return Array.from(set).sort();
  }, [gradStudentsInGrade]);

  const visibleGradStudents = useMemo(() => {
    if (roomFilter === 'all') {
      return gradStudentsInGrade;
    }
    return gradStudentsInGrade.filter((s) => s.classroom === roomFilter);
  }, [gradStudentsInGrade, roomFilter]);

  const eligibleVisibleGradStudents = useMemo(
    () => visibleGradStudents.filter((s) => !s.departedAt),
    [visibleGradStudents],
  );

  const selectedBatchStudents = useMemo(
    () => students.filter((s) => selectedBatchIds.has(s.id) && !s.departedAt),
    [students, selectedBatchIds],
  );

  const batchTotalRefund = useMemo(
    () => selectedBatchStudents.reduce((sum, s) => sum + s.balanceNum, 0),
    [selectedBatchStudents],
  );

  const m3Count = useMemo(() => students.filter((s) => s.gradeLevel === 'M3').length, [students]);
  const m6Count = useMemo(() => students.filter((s) => s.gradeLevel === 'M6').length, [students]);

  function toggleBatchStudent(id: string) {
    setSelectedBatchIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setBatchMessage(null);
  }

  function selectAllEligibleVisible() {
    setSelectedBatchIds((prev) => {
      const next = new Set(prev);
      for (const s of eligibleVisibleGradStudents) {
        next.add(s.id);
      }
      return next;
    });
    setBatchMessage(null);
  }

  function clearBatchSelection() {
    setSelectedBatchIds(new Set());
    setBatchMessage(null);
  }

  async function handleRefund(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetId = selectedId.trim();
    if (!/^[1-9]\d*$/.test(targetId)) {
      setMessage({ type: 'error', text: 'กรุณาเลือกนักเรียนที่ต้องการทำรายการคืนเงิน' });
      return;
    }

    const displayName = selectedStudent
      ? `${selectedStudent.fullName} (${selectedStudent.studentCode}) ยอดคืน ฿${selectedStudent.balance}`
      : `รหัส ${targetId}`;

    if (!confirm(`ยืนยันการคืนเงินทั้งหมดและปิดบัตรถาวรสำหรับ ${displayName} หรือไม่?`)) {
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/admin/students/${encodeURIComponent(targetId)}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ departureReason: 'TRANSFER' }),
      });
      if (!response.ok) {
        setMessage({ type: 'error', text: await getErrorMessage(response) });
        return;
      }
      const data = (await response.json()) as RefundResult;
      await fetchStudentsFromDb();
      setMessage({
        type: 'success',
        text: `คืนเงินสำเร็จ: นักเรียน #${data.studentId} • ยอดที่คืน ฿${data.refundedAmount} • ยอดคงเหลือ ฿0.00 • สถานะบัตร: ${data.cardStatus}`,
      });
    } catch {
      setMessage({ type: 'error', text: 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง' });
    } finally {
      setBusy(false);
    }
  }

  async function handleBatchRefund() {
    if (selectedBatchStudents.length === 0) {
      setBatchMessage({ type: 'error', text: 'กรุณาเลือกนักเรียนอย่างน้อย 1 คน' });
      return;
    }

    const gradeLabel = gradGrade === 'M3' ? 'จบ ม.3 (ไม่เรียนต่อ)' : 'จบ ม.6';
    const confirmed = confirm(
      `ยืนยันคืนเงินและปิดบัตรถาวรสำหรับนักเรียน ${selectedBatchStudents.length} คน (${gradeLabel})\nยอดเงินคืนรวม ฿${batchTotalRefund.toFixed(2)} หรือไม่?`,
    );
    if (!confirmed) {
      return;
    }

    setBusy(true);
    setBatchMessage(null);
    try {
      const response = await fetch('/admin/students/batch-refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentIds: selectedBatchStudents.map((s) => Number(s.id)),
          departureReason: gradGrade === 'M3' ? 'GRADUATED_M3' : 'GRADUATED_M6',
        }),
      });
      if (!response.ok) {
        setBatchMessage({ type: 'error', text: await getErrorMessage(response) });
        return;
      }
      const data = (await response.json()) as BatchRefundResult;
      setSelectedBatchIds(new Set());
      await fetchStudentsFromDb();
      setBatchMessage({
        type: data.failed > 0 ? 'error' : 'success',
        text: `ดำเนินการเสร็จสิ้น: สำเร็จ ${data.succeeded}/${data.totalRequested} คน • ยอดเงินคืนรวม ฿${data.totalRefundedAmount}${
          data.failed > 0 ? ` • ไม่สำเร็จ ${data.failed} คน` : ''
        }`,
      });
    } catch {
      setBatchMessage({ type: 'error', text: 'ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองอีกครั้ง' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      {/* Top Banner */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          padding: '1.05rem 1.35rem',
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
            คืนเงินนักเรียนย้ายออก (Departure Refund)
          </h2>
          <p style={{ margin: '0.15rem 0 0 0', color: '#64748b', fontSize: '0.82rem' }}>
            บันทึกการคืนเงินคงเหลือทั้งหมดให้แก่นักเรียน พร้อมปิดใช้งานบัตร RFID ถาวร
          </p>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.45rem 0.9rem',
            borderRadius: '10px',
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
          }}
        >
          <span style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 500 }}>
            นักเรียนทั้งหมด
          </span>
          <span style={{ fontSize: '0.96rem', color: '#1d4ed8', fontWeight: 800 }}>
            {students.length} คน
          </span>
        </div>
      </div>

      {/* Mode Switcher Tabs + Requests Filter Dropdown */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            background: '#e2e8f0',
            padding: '0.28rem',
            borderRadius: '12px',
            gap: '0.25rem',
            flexWrap: 'wrap',
          }}
        >
        <button
          type="button"
          onClick={() => {
            setMode('requests');
            setRequestMessage(null);
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.52rem 1.1rem',
            borderRadius: '9px',
            border: 'none',
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: mode === 'requests' ? '#ffffff' : 'transparent',
            color: mode === 'requests' ? '#1d4ed8' : '#475569',
            boxShadow: mode === 'requests' ? '0 2px 6px rgba(15, 23, 42, 0.08)' : 'none',
          }}
        >
          <span>คำขอจากผู้ปกครอง</span>
          {pendingCount > 0 && (
            <span
              style={{
                minWidth: '20px',
                height: '20px',
                padding: '0 6px',
                borderRadius: '9999px',
                background: '#ef4444',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {pendingCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('individual');
            setMessage(null);
          }}
          style={{
            padding: '0.52rem 1.1rem',
            borderRadius: '9px',
            border: 'none',
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: mode === 'individual' ? '#ffffff' : 'transparent',
            color: mode === 'individual' ? '#1d4ed8' : '#475569',
            boxShadow: mode === 'individual' ? '0 2px 6px rgba(15, 23, 42, 0.08)' : 'none',
          }}
        >
          ย้ายออกรายบุคคล
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('graduation');
            setBatchMessage(null);
          }}
          style={{
            padding: '0.52rem 1.1rem',
            borderRadius: '9px',
            border: 'none',
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: mode === 'graduation' ? '#ffffff' : 'transparent',
            color: mode === 'graduation' ? '#1d4ed8' : '#475569',
            boxShadow: mode === 'graduation' ? '0 2px 6px rgba(15, 23, 42, 0.08)' : 'none',
          }}
        >
          จบการศึกษา (ม.3 / ม.6)
        </button>
        </div>

        {mode === 'requests' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <button
              type="button"
              disabled={visibleRequests.length === 0}
              onClick={() => {
                const today = new Date().toISOString().slice(0, 10);
                downloadExcelCsv(
                  `refund-requests-${today}.csv`,
                  [
                    'เลขคำขอ',
                    'Student ID',
                    'รหัสนักเรียน',
                    'ชื่อ-นามสกุล',
                    'ห้อง',
                    'ประเภทคำขอ',
                    'ยอดเงินคืน (บาท)',
                    'ช่องทางรับเงิน',
                    'บัญชีธนาคาร/พร้อมเพย์',
                    'หมายเหตุจากผู้ปกครอง',
                    'ผู้ยื่นคำขอ',
                    'เบอร์โทร',
                    'สถานะ',
                    'หมายเหตุแอดมิน',
                    'วันที่ส่งคำขอ',
                    'ผู้ดำเนินการ',
                    'วันที่ดำเนินการ',
                  ],
                  visibleRequests.map((r) => [
                    r.id,
                    r.studentId,
                    r.studentCode ?? '',
                    r.studentName ?? '',
                    r.classroom ?? '',
                    r.requestType === 'WITHDRAW' ? 'ถอนชั่วคราว (ไม่ปิดบัตร)' : 'ย้ายออก / ปิดบัตรถาวร',
                    r.amount,
                    r.payoutMethod === 'BANK_TRANSFER' ? 'โอนธนาคาร' : 'เงินสดที่โรงเรียน',
                    r.bankInfo ?? '',
                    r.reason ?? '',
                    r.parentName ?? '',
                    r.parentPhone ?? '',
                    r.status === 'PENDING' ? 'รออนุมัติ' : r.status === 'APPROVED' ? 'อนุมัติแล้ว' : 'ปฏิเสธ',
                    r.adminNote ?? '',
                    new Date(r.createdAt).toLocaleString('th-TH'),
                    r.processedBy ?? '',
                    r.processedAt ? new Date(r.processedAt).toLocaleString('th-TH') : '',
                  ]),
                );
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 0.9rem',
                borderRadius: '10px',
                border: '1px solid #a7f3d0',
                background: visibleRequests.length === 0 ? '#f1f5f9' : '#ecfdf5',
                color: visibleRequests.length === 0 ? '#94a3b8' : '#047857',
                fontSize: '0.84rem',
                fontWeight: 700,
                cursor: visibleRequests.length === 0 ? 'not-allowed' : 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <ExcelIcon />
              <span>Export Excel</span>
            </button>

            <div style={{ position: 'relative' }}>
              {requestFilterOpen && (
                <div
                  onClick={() => setRequestFilterOpen(false)}
                  style={{ position: 'fixed', inset: 0, zIndex: 20 }}
                />
              )}
              <button
                type="button"
                onClick={() => setRequestFilterOpen((prev) => !prev)}
                style={{
                  position: 'relative',
                  zIndex: 21,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.5rem 0.95rem',
                  borderRadius: '10px',
                  border: requestStatusFilter !== 'all' ? '1px solid #2563eb' : '1px solid #cbd5e1',
                  background: requestStatusFilter !== 'all' ? '#eff6ff' : '#ffffff',
                  color: requestStatusFilter !== 'all' ? '#1d4ed8' : '#334155',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
                <span>
                  {requestStatusFilter === 'all'
                    ? `ตัวกรอง (${requests.length})`
                    : requestStatusFilter === 'PENDING'
                      ? `รออนุมัติ (${pendingCount})`
                      : requestStatusFilter === 'APPROVED'
                        ? `อนุมัติแล้ว (${requests.filter((r) => r.status === 'APPROVED').length})`
                        : `ปฏิเสธ (${requests.filter((r) => r.status === 'REJECTED').length})`}
                </span>
                <span style={{ fontSize: '0.72rem' }}>▾</span>
              </button>

              {requestFilterOpen && (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 'calc(100% + 6px)',
                    zIndex: 30,
                    minWidth: '175px',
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
                      { key: 'all', label: `ทั้งหมด (${requests.length})` },
                      { key: 'PENDING', label: `รออนุมัติ (${pendingCount})` },
                      {
                        key: 'APPROVED',
                        label: `อนุมัติแล้ว (${requests.filter((r) => r.status === 'APPROVED').length})`,
                      },
                      {
                        key: 'REJECTED',
                        label: `ปฏิเสธ (${requests.filter((r) => r.status === 'REJECTED').length})`,
                      },
                    ] as Array<{ key: RequestStatusFilter; label: string }>
                  ).map((opt) => {
                    const active = requestStatusFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setRequestStatusFilter(opt.key);
                          setRequestFilterOpen(false);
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
        )}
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

      {mode === 'requests' ? (
        /* TAB 0: Parent Refund Requests Queue */
        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.9rem',
          }}
        >
          {requestMessage?.type === 'error' && (
            <div
              role="alert"
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '10px',
                background: '#fef2f2',
                color: '#991b1b',
                border: '1px solid #fecaca',
                fontSize: '0.83rem',
                fontWeight: 600,
              }}
            >
              {requestMessage.text}
            </div>
          )}

          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', fontSize: '0.85rem', color: '#64748b' }}>
              กำลังโหลดคำขอคืนเงิน...
            </div>
          ) : visibleRequests.length === 0 ? (
            <div
              style={{
                padding: '2.2rem 1rem',
                textAlign: 'center',
                fontSize: '0.86rem',
                color: '#64748b',
                background: '#f8fafc',
                borderRadius: '12px',
                border: '1px dashed #cbd5e1',
              }}
            >
              ยังไม่มีคำขอคืนเงินในหมวดนี้
            </div>
          ) : (
            <div
              style={{
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
                overflowX: 'auto',
              }}
            >
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  minWidth: '780px',
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: '#f8fafc',
                      borderBottom: '1px solid #e2e8f0',
                    }}
                  >
                    <th style={{ padding: '0.85rem 1.1rem', textAlign: 'left', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                      ID / นักเรียน
                    </th>
                    <th style={{ padding: '0.85rem 0.9rem', textAlign: 'left', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                      ประเภท
                    </th>
                    <th style={{ padding: '0.85rem 0.9rem', textAlign: 'left', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                      ผู้ยื่น &amp; บัญชีรับเงิน
                    </th>
                    <th style={{ padding: '0.85rem 0.9rem', textAlign: 'left', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                      หมายเหตุ
                    </th>
                    <th style={{ padding: '0.85rem 0.9rem', textAlign: 'left', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                      สถานะ
                    </th>
                    <th style={{ padding: '0.85rem 0.9rem', textAlign: 'right', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                      ยอดที่ขอคืน
                    </th>
                    <th style={{ padding: '0.85rem 1.1rem', textAlign: 'right', fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                      จัดการ
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRequests.map((item, idx) => {
                    const isPending = item.status === 'PENDING';
                    const isApproved = item.status === 'APPROVED';
                    const isWithdraw = item.requestType === 'WITHDRAW';
                    const amountNum = Number(item.amount);
                    const formattedAmount = Number.isFinite(amountNum)
                      ? amountNum.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })
                      : item.amount;
                    const compactBankInfo = item.bankInfo
                      ? item.bankInfo.replace(/^.*?\(([A-Za-z]+)\)\s*/, '$1 ')
                      : '-';

                    return (
                      <tr
                        key={item.id}
                        style={{
                          borderBottom: idx === visibleRequests.length - 1 ? 'none' : '1px solid #f1f5f9',
                          background: isPending ? '#f8fbff' : '#ffffff',
                        }}
                      >
                        {/* ID / นักเรียน */}
                        <td style={{ padding: '0.95rem 1.1rem', verticalAlign: 'middle' }}>
                          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            #{item.id} • {item.studentName ?? `Student #${item.studentId}`}
                          </div>
                          {item.classroom && (
                            <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.15rem' }}>
                              ({item.classroom})
                            </div>
                          )}
                        </td>

                        {/* ประเภท */}
                        <td style={{ padding: '0.95rem 0.9rem', verticalAlign: 'middle' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.24rem 0.7rem',
                              borderRadius: '9999px',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              background: isWithdraw ? '#dbeafe' : '#fef3c7',
                              color: isWithdraw ? '#1d4ed8' : '#b45309',
                            }}
                          >
                            {isWithdraw ? 'ถอนชั่วคราว' : 'ย้ายออก / ปิดบัตรถาวร'}
                          </span>
                        </td>

                        {/* ผู้ยื่น & บัญชีรับเงิน */}
                        <td style={{ padding: '0.95rem 0.9rem', verticalAlign: 'middle' }}>
                          <div style={{ fontSize: '0.84rem', fontWeight: 600, color: '#0f172a', whiteSpace: 'nowrap' }}>
                            ผู้ยื่น: {item.parentName ?? '-'}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.15rem' }}>
                            {item.payoutMethod === 'BANK_TRANSFER'
                              ? compactBankInfo
                              : 'รับเงินสดที่โรงเรียน'}
                          </div>
                        </td>

                        {/* หมายเหตุ */}
                        <td style={{ padding: '0.95rem 0.9rem', verticalAlign: 'middle', fontSize: '0.84rem', color: '#0f172a' }}>
                          <div>{item.reason || '-'}</div>
                          {item.adminNote && (
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.15rem' }}>
                              แอดมิน: {item.adminNote}
                            </div>
                          )}
                        </td>

                        {/* สถานะ */}
                        <td style={{ padding: '0.95rem 0.9rem', verticalAlign: 'middle' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '0.24rem 0.75rem',
                              borderRadius: '9999px',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              whiteSpace: 'nowrap',
                              background: isPending ? '#fef3c7' : isApproved ? '#dcfce7' : '#fee2e2',
                              color: isPending ? '#b45309' : isApproved ? '#15803d' : '#dc2626',
                            }}
                          >
                            {isPending ? 'รออนุมัติ' : isApproved ? 'อนุมัติแล้ว' : 'ปฏิเสธ'}
                          </span>
                        </td>

                        {/* ยอดที่ขอคืน */}
                        <td
                          style={{
                            padding: '0.95rem 0.9rem',
                            verticalAlign: 'middle',
                            textAlign: 'right',
                            fontSize: '0.95rem',
                            fontWeight: 800,
                            color: '#0f172a',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ฿{formattedAmount}
                        </td>

                        {/* จัดการ */}
                        <td
                          style={{
                            padding: '0.95rem 1.1rem',
                            verticalAlign: 'middle',
                            textAlign: 'right',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isPending ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleApproveRequest(item)}
                                style={{
                                  padding: '0.35rem 0.8rem',
                                  borderRadius: '8px',
                                  border: 'none',
                                  background: '#059669',
                                  color: '#ffffff',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: busy ? 'not-allowed' : 'pointer',
                                }}
                              >
                                อนุมัติ
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleRejectRequest(item)}
                                style={{
                                  padding: '0.35rem 0.8rem',
                                  borderRadius: '8px',
                                  border: '1px solid #dc2626',
                                  background: '#ffffff',
                                  color: '#dc2626',
                                  fontSize: '0.78rem',
                                  fontWeight: 700,
                                  cursor: busy ? 'not-allowed' : 'pointer',
                                }}
                              >
                                ปฏิเสธ
                              </button>
                            </div>
                          ) : (
                            <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : mode === 'individual' ? (
        /* TAB 1: Individual Transfer Refund */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 0.95fr)',
            gap: '1.1rem',
            alignItems: 'start',
          }}
        >
          {/* Left: Search + Student List */}
          <section
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              padding: '1.2rem 1.3rem',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            <div
              style={{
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
                placeholder="ค้นหาด้วย ID, รหัสนักเรียน, ชื่อ, ห้อง (ม.3/1) หรือ RFID UID..."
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
                  gridTemplateColumns: '28px 60px minmax(0, 1.3fr) 72px 115px 96px',
                  gap: '0.5rem',
                  padding: '0.55rem 0.85rem',
                  background: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#475569',
                }}
              >
                <span />
                <span>ID</span>
                <span>นักเรียน</span>
                <span>ห้อง</span>
                <span>สถานะ</span>
                <span style={{ textAlign: 'right' }}>ยอดเงินคืน</span>
              </div>

              <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
                {loading ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748b' }}>
                    กำลังโหลดข้อมูลจากฐานข้อมูล...
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748b' }}>
                    ไม่พบข้อมูลนักเรียนที่ตรงกับเงื่อนไข
                  </div>
                ) : (
                  filteredStudents.map((s) => {
                    const selected = selectedId.trim() === s.id;
                    const isDeparted = Boolean(s.departedAt);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(s.id);
                          setMessage(null);
                        }}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '28px 60px minmax(0, 1.3fr) 72px 115px 96px',
                          gap: '0.5rem',
                          alignItems: 'center',
                          width: '100%',
                          padding: '0.62rem 0.85rem',
                          border: 'none',
                          borderBottom: '1px solid #f1f5f9',
                          background: selected ? '#eff6ff' : '#ffffff',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontSize: '0.82rem',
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
                        <span style={{ fontWeight: 700, color: '#334155' }}>#{s.id}</span>
                        <span style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {s.fullName}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{s.studentCode}</div>
                        </span>
                        <span style={{ fontSize: '0.76rem', color: '#334155', fontWeight: 600 }}>
                          {s.classroom ?? '-'}
                        </span>
                        <span>
                          <StatusBadge
                            label={
                              isDeparted
                                ? formatReasonLabel(s.departureReason)
                                : s.cardStatus === 'active'
                                  ? 'Active'
                                  : s.cardStatus === 'suspended'
                                    ? 'Suspended'
                                    : s.cardStatus === 'deactivated'
                                      ? 'Deactivated'
                                      : 'ไม่มีบัตร'
                            }
                            tone={
                              isDeparted
                                ? 'slate'
                                : s.cardStatus === 'active'
                                  ? 'green'
                                  : s.cardStatus === 'suspended'
                                    ? 'amber'
                                    : 'slate'
                            }
                          />
                        </span>
                        <span
                          style={{
                            textAlign: 'right',
                            fontWeight: 700,
                            color: s.balanceNum > 0 && !isDeparted ? '#b45309' : '#64748b',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ฿{s.balance}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* Right: Selected Student Summary & Confirm Action */}
          <form
            onSubmit={handleRefund}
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
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                สรุปการคืนเงิน
              </h3>
              <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                เลือกนักเรียนจากรายการด้านซ้ายหรือกรอก Student ID
              </p>
            </div>

            <div>
              <label
                htmlFor="refund-selected-id"
                style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#334155', marginBottom: '0.3rem' }}
              >
                Student ID
              </label>
              <input
                id="refund-selected-id"
                type="text"
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setMessage(null);
                }}
                placeholder="เช่น 1, 203"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '0.55rem 0.75rem',
                  borderRadius: '9px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  color: '#0f172a',
                }}
              />
            </div>

            {selectedStudent ? (
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '0.95rem 1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                  fontSize: '0.83rem',
                }}
              >
                <DetailRow label="ชื่อ-นามสกุล" value={selectedStudent.fullName} />
                <DetailRow label="รหัสนักเรียน" value={selectedStudent.studentCode} />
                <DetailRow label="ชั้น / ห้อง" value={selectedStudent.classroom ?? '-'} />
                <DetailRow
                  label="บัตร RFID"
                  value={
                    selectedStudent.cardId
                      ? `#${selectedStudent.cardId} (${selectedStudent.cardStatus ?? '-'})`
                      : 'ไม่มีบัตรผูกอยู่'
                  }
                />
                <DetailRow
                  label="สถานะ"
                  value={
                    selectedStudent.departedAt
                      ? formatReasonLabel(selectedStudent.departureReason)
                      : 'กำลังศึกษาอยู่'
                  }
                />

                <div
                  style={{
                    marginTop: '0.35rem',
                    paddingTop: '0.65rem',
                    borderTop: '1px solid #e2e8f0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <span style={{ fontWeight: 600, color: '#334155' }}>ยอดเงินที่จะคืน</span>
                  <span style={{ fontSize: '1.45rem', fontWeight: 800, color: '#dc2626' }}>
                    ฿{selectedStudent.balance}
                  </span>
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px dashed #cbd5e1',
                  borderRadius: '12px',
                  padding: '1.2rem 1rem',
                  textAlign: 'center',
                  fontSize: '0.82rem',
                  color: '#64748b',
                }}
              >
                ยังไม่ได้เลือกนักเรียน
              </div>
            )}

            <div
              style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '10px',
                padding: '0.65rem 0.85rem',
                fontSize: '0.76rem',
                color: '#92400e',
                lineHeight: 1.5,
              }}
            >
              <strong>คำเตือน:</strong> เมื่อกดยืนยัน ระบบจะปรับยอดเงินใน Wallet เป็น ฿0.00 และปิดใช้งานบัตร RFID ของนักเรียนถาวร (ไม่สามารถย้อนกลับได้)
            </div>

            <button
              type="submit"
              disabled={busy || loading || !selectedStudent || Boolean(selectedStudent.departedAt)}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1rem',
                background:
                  busy || loading || !selectedStudent || Boolean(selectedStudent.departedAt)
                    ? '#cbd5e1'
                    : '#dc2626',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                cursor:
                  busy || loading || !selectedStudent || Boolean(selectedStudent.departedAt)
                    ? 'not-allowed'
                    : 'pointer',
                fontWeight: 700,
                fontSize: '0.88rem',
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                <path d="M21 18v1c0 1.1-.9 2-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14c1.1 0 2 .9 2 2v1h-9a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
              </svg>
              <span>
                {busy
                  ? 'กำลังดำเนินการ...'
                  : selectedStudent?.departedAt
                    ? 'คืนเงินแล้ว (ปิดบัตรแล้ว)'
                    : 'ดำเนินการคืนเงินและยกเลิกบัตร (Refund)'}
              </span>
            </button>

            {message && (
              <div
                role={message.type === 'error' ? 'alert' : 'status'}
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: '10px',
                  background: message.type === 'success' ? '#ecfdf5' : '#fef2f2',
                  color: message.type === 'success' ? '#065f46' : '#991b1b',
                  border: `1px solid ${message.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                {message.text}
              </div>
            )}
          </form>
        </div>
      ) : (
        /* TAB 2: Graduating Students (M.3 / M.6) Batch Refund */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.55fr) minmax(300px, 0.95fr)',
            gap: '1.1rem',
            alignItems: 'start',
          }}
        >
          {/* Left: Grade + Classroom Filter + Checkbox Table */}
          <section
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #e2e8f0',
              padding: '1.2rem 1.3rem',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.9rem',
            }}
          >
            {/* Grade Selector */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
              <div style={{ display: 'inline-flex', gap: '0.45rem' }}>
                <button
                  type="button"
                  onClick={() => {
                    setGradGrade('M3');
                    setRoomFilter('all');
                    setSelectedBatchIds(new Set());
                    setBatchMessage(null);
                  }}
                  style={{
                    padding: '0.48rem 1rem',
                    borderRadius: '10px',
                    border: gradGrade === 'M3' ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                    background: gradGrade === 'M3' ? '#eff6ff' : '#ffffff',
                    color: gradGrade === 'M3' ? '#1d4ed8' : '#334155',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ชั้น ม.3 ({m3Count} คน)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGradGrade('M6');
                    setRoomFilter('all');
                    setSelectedBatchIds(new Set());
                    setBatchMessage(null);
                  }}
                  style={{
                    padding: '0.48rem 1rem',
                    borderRadius: '10px',
                    border: gradGrade === 'M6' ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                    background: gradGrade === 'M6' ? '#eff6ff' : '#ffffff',
                    color: gradGrade === 'M6' ? '#1d4ed8' : '#334155',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ชั้น ม.6 ({m6Count} คน)
                </button>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={visibleGradStudents.length === 0}
                  onClick={() => {
                    const today = new Date().toISOString().slice(0, 10);
                    downloadExcelCsv(
                      `graduation-${gradGrade}-${today}.csv`,
                      [
                        'Student ID',
                        'รหัสนักเรียน',
                        'ชื่อ-นามสกุล',
                        'ชั้น/ห้อง',
                        'สถานะบัตร',
                        'ยอดเงินคงเหลือ (บาท)',
                        'สถานะย้ายออก/จบ',
                      ],
                      visibleGradStudents.map((s) => [
                        s.id,
                        s.studentCode,
                        s.fullName,
                        s.classroom ?? '',
                        s.cardStatus ?? 'ไม่มีบัตร',
                        s.balance,
                        s.departedAt ? formatReasonLabel(s.departureReason) : 'ยังไม่ย้ายออก',
                      ]),
                    );
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.38rem 0.78rem',
                    borderRadius: '8px',
                    border: '1px solid #a7f3d0',
                    background: visibleGradStudents.length === 0 ? '#f1f5f9' : '#ecfdf5',
                    color: visibleGradStudents.length === 0 ? '#94a3b8' : '#047857',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: visibleGradStudents.length === 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  <ExcelIcon />
                  <span>Export Excel</span>
                </button>
              </div>
            </div>

            {/* Classroom filter dropdown + select all row */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.6rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: 500 }}>
                  เลือกห้อง:
                </span>
                <select
                  value={roomFilter}
                  onChange={(e) => setRoomFilter(e.target.value)}
                  style={{
                    padding: '0.4rem 0.8rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <option value="all">ทุกห้อง ({gradStudentsInGrade.length})</option>
                  {classroomsInGrade.map((room) => {
                    const count = gradStudentsInGrade.filter((s) => s.classroom === room).length;
                    return (
                      <option key={room} value={room}>
                        {room} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                {selectedBatchIds.size > 0 && (
                  <button
                    type="button"
                    onClick={clearBatchSelection}
                    style={{
                      padding: '0.4rem 0.8rem',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#475569',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    ล้างที่เลือก
                  </button>
                )}
                <button
                  type="button"
                  onClick={selectAllEligibleVisible}
                  disabled={eligibleVisibleGradStudents.length === 0}
                  style={{
                    padding: '0.42rem 0.9rem',
                    borderRadius: '8px',
                    border: '1px solid #bfdbfe',
                    background: '#eff6ff',
                    color: '#1d4ed8',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: eligibleVisibleGradStudents.length === 0 ? 'not-allowed' : 'pointer',
                  }}
                >
                  เลือกทั้งห้องที่ยังไม่ย้ายออก
                </button>
              </div>
            </div>

            {/* M.6 note */}
            {gradGrade !== 'M3' && (
              <div
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '0.6rem 0.85rem',
                  fontSize: '0.78rem',
                  color: '#1e40af',
                }}
              >
                <strong>สำหรับ ม.6:</strong> สามารถกด <strong>เลือกทั้งห้องที่ยังไม่ย้ายออก</strong> เพื่อคืนเงินและปิดบัตรทั้งรุ่นได้ทันที
              </div>
            )}

            {/* Checkbox Table */}
            <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '34px 58px minmax(0, 1.3fr) 72px 120px 96px',
                  gap: '0.5rem',
                  padding: '0.55rem 0.85rem',
                  background: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                  alignItems: 'center',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#475569',
                }}
              >
                <input
                  type="checkbox"
                  checked={
                    eligibleVisibleGradStudents.length > 0 &&
                    eligibleVisibleGradStudents.every((s) => selectedBatchIds.has(s.id))
                  }
                  disabled={eligibleVisibleGradStudents.length === 0}
                  onChange={(e) => {
                    if (e.target.checked) {
                      selectAllEligibleVisible();
                    } else {
                      clearBatchSelection();
                    }
                  }}
                  style={{ width: '16px', height: '16px', cursor: 'pointer', margin: 0 }}
                />
                <span>ID</span>
                <span>นักเรียน</span>
                <span>ห้อง</span>
                <span>สถานะ</span>
                <span style={{ textAlign: 'right' }}>ยอดเงินคืน</span>
              </div>

              <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
                {loading ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748b' }}>
                    กำลังโหลดข้อมูลจากฐานข้อมูล...
                  </div>
                ) : visibleGradStudents.length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.84rem', color: '#64748b' }}>
                    ไม่พบนักเรียนในชั้น/ห้องที่เลือก
                  </div>
                ) : (
                  visibleGradStudents.map((s) => {
                    const isDeparted = Boolean(s.departedAt);
                    const checked = selectedBatchIds.has(s.id) && !isDeparted;
                    return (
                      <label
                        key={s.id}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '34px 58px minmax(0, 1.3fr) 72px 120px 96px',
                          gap: '0.5rem',
                          alignItems: 'center',
                          padding: '0.62rem 0.85rem',
                          borderBottom: '1px solid #f1f5f9',
                          background: checked ? '#eff6ff' : isDeparted ? '#f8fafc' : '#ffffff',
                          opacity: isDeparted ? 0.65 : 1,
                          cursor: isDeparted ? 'not-allowed' : 'pointer',
                          fontSize: '0.82rem',
                          color: '#0f172a',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={isDeparted}
                          onChange={() => !isDeparted && toggleBatchStudent(s.id)}
                          style={{ width: '16px', height: '16px', cursor: isDeparted ? 'not-allowed' : 'pointer' }}
                        />
                        <span style={{ fontWeight: 700, color: '#334155' }}>#{s.id}</span>
                        <span style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {s.fullName}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{s.studentCode}</div>
                        </span>
                        <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#334155' }}>
                          {s.classroom ?? '-'}
                        </span>
                        <span>
                          <StatusBadge
                            label={
                              isDeparted
                                ? formatReasonLabel(s.departureReason)
                                : s.cardStatus === 'active'
                                  ? 'Active'
                                  : s.cardStatus === 'suspended'
                                    ? 'Suspended'
                                    : s.cardStatus === 'deactivated'
                                      ? 'Deactivated'
                                      : 'ไม่มีบัตร'
                            }
                            tone={
                              isDeparted
                                ? 'slate'
                                : s.cardStatus === 'active'
                                  ? 'green'
                                  : s.cardStatus === 'suspended'
                                    ? 'amber'
                                    : 'slate'
                            }
                          />
                        </span>
                        <span
                          style={{
                            textAlign: 'right',
                            fontWeight: 700,
                            color: s.balanceNum > 0 && !isDeparted ? '#b45309' : '#64748b',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ฿{s.balance}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* Right: Batch Refund Summary */}
          <div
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
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                สรุปคืนเงินจบการศึกษา
              </h3>
              <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                ประเภท: {gradGrade === 'M3' ? 'จบ ม.3 (ไม่เรียนต่อ)' : 'จบ ม.6'}
              </p>
            </div>

            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '0.95rem 1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.55rem',
                fontSize: '0.83rem',
              }}
            >
              <DetailRow label="จำนวนที่เลือก" value={`${selectedBatchStudents.length} คน`} />
              <div
                style={{
                  marginTop: '0.2rem',
                  paddingTop: '0.6rem',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                }}
              >
                <span style={{ fontWeight: 600, color: '#334155' }}>ยอดเงินคืนรวม</span>
                <span style={{ fontSize: '1.45rem', fontWeight: 800, color: '#dc2626' }}>
                  ฿{batchTotalRefund.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {selectedBatchStudents.length > 0 && (
              <div
                style={{
                  maxHeight: '170px',
                  overflowY: 'auto',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '0.5rem 0.7rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                  fontSize: '0.78rem',
                }}
              >
                {selectedBatchStudents.map((s) => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span style={{ color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      #{s.id} {s.fullName} ({s.classroom ?? '-'})
                    </span>
                    <span style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                      ฿{s.balance}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={busy || loading || selectedBatchStudents.length === 0}
              onClick={() => void handleBatchRefund()}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0.75rem 1rem',
                background:
                  busy || loading || selectedBatchStudents.length === 0
                    ? '#cbd5e1'
                    : '#dc2626',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                cursor:
                  busy || loading || selectedBatchStudents.length === 0
                    ? 'not-allowed'
                    : 'pointer',
                fontWeight: 700,
                fontSize: '0.88rem',
              }}
            >
              <span>
                {busy
                  ? 'กำลังดำเนินการ...'
                  : `คืนเงินและปิดบัตรที่เลือก (${selectedBatchStudents.length} คน)`}
              </span>
            </button>

            {batchMessage && (
              <div
                role={batchMessage.type === 'error' ? 'alert' : 'status'}
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: '10px',
                  background: batchMessage.type === 'success' ? '#ecfdf5' : '#fef2f2',
                  color: batchMessage.type === 'success' ? '#065f46' : '#991b1b',
                  border: `1px solid ${batchMessage.type === 'success' ? '#a7f3d0' : '#fecaca'}`,
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                {batchMessage.text}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ExcelIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="m8 13 4 4" />
      <path d="m12 13-4 4" />
      <path d="M14 15h3" />
    </svg>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
      <span style={{ color: '#64748b' }}>{label}</span>
      <span style={{ color: '#0f172a', fontWeight: 600, textAlign: 'right' }}>{value}</span>
    </div>
  );
}

function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: 'green' | 'amber' | 'slate';
}) {
  const bg = tone === 'green' ? '#16a34a' : tone === 'amber' ? '#ea580c' : '#64748b';
  return (
    <span
      style={{
        display: 'inline-flex',
        padding: '0.12rem 0.52rem',
        borderRadius: '9999px',
        background: bg,
        color: '#ffffff',
        fontSize: '0.72rem',
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const errorBody = (await response.json()) as ApiError;
    if (errorBody?.code === 'STUDENT_NOT_FOUND') return 'ไม่พบข้อมูลนักเรียนนี้ในระบบ';
    if (errorBody?.code === 'REFUND_ALREADY_PROCESSED') return 'นักเรียนคนนี้ได้ทำเรื่องคืนเงินและปิดบัตรไปแล้ว';
    if (errorBody?.code === 'STUDENT_DEPARTED') return 'นักเรียนคนนี้ได้ย้ายออกไปแล้ว';
    if (errorBody?.message) return errorBody.message;
  } catch {
    // Ignore JSON parse failure
  }
  return `ระบบปฏิเสธคำขอ (HTTP ${response.status})`;
}
