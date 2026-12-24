import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { parentApi, ParentRefundRequestItem } from '../api/parent-api';
import { StudentProfile } from '../types';
import {
  formatRefundBankInfo,
  loadRefundBankAccount,
  SavedRefundBankAccount,
} from '../utils/refund-bank-storage';

interface RefundRequestModalProps {
  visible: boolean;
  student: StudentProfile;
  onClose: () => void;
  onSubmitted?: () => void;
}

export function RefundRequestModal({
  visible,
  student,
  onClose,
  onSubmitted,
}: RefundRequestModalProps) {
  const [requestType, setRequestType] = useState<'WITHDRAW' | 'DEPARTURE'>('WITHDRAW');
  const [payoutMethod, setPayoutMethod] = useState<'CASH' | 'BANK_TRANSFER'>('CASH');
  const [amountInput, setAmountInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [savedBank, setSavedBank] = useState<SavedRefundBankAccount | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [history, setHistory] = useState<ParentRefundRequestItem[]>([]);

  const balanceNum = Math.max(0, Number(student.walletBalance) || 0);
  const hasPending = history.some((item) => item.status === 'PENDING');

  const loadHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const items = await parentApi.getRefundRequests(student.id);
      setHistory(items);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }, [student.id]);

  useEffect(() => {
    if (visible) {
      setAmountInput(balanceNum > 0 ? balanceNum.toFixed(0) : '');
      setReasonInput('');
      void loadHistory();
      void loadRefundBankAccount(student.id).then(setSavedBank);
    }
  }, [visible, student.id, balanceNum, loadHistory]);

  async function handleSubmit() {
    if (hasPending) {
      Alert.alert('มีคำขอค้างอยู่แล้ว', 'กรุณารอเจ้าหน้าที่ตรวจสอบคำขอเดิมก่อนยื่นคำขอใหม่');
      return;
    }

    if (requestType === 'WITHDRAW') {
      const parsed = Number(amountInput);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        Alert.alert('ข้อมูลไม่ถูกต้อง', 'กรุณากรอกจำนวนเงินที่ต้องการถอนให้มากกว่า 0 บาท');
        return;
      }
      if (parsed > balanceNum) {
        Alert.alert('ยอดเงินไม่พอ', `ยอดคงเหลือปัจจุบันคือ ฿${balanceNum.toFixed(2)}`);
        return;
      }
    } else if (balanceNum <= 0) {
      Alert.alert('ไม่มียอดเงิน', 'ไม่มียอดเงินคงเหลือให้ขอคืน');
      return;
    }

    if (payoutMethod === 'BANK_TRANSFER' && !savedBank) {
      Alert.alert(
        'ยังไม่มีบัญชีรับเงินคืน',
        'กรุณาไปตั้งค่าเลขบัญชีธนาคารที่หน้า "บัตร RFID" ก่อนส่งคำขอแบบโอนธนาคาร',
      );
      return;
    }

    setSubmitting(true);
    try {
      await parentApi.createRefundRequest(student.id, {
        requestType,
        amount: requestType === 'WITHDRAW' ? amountInput.trim() : undefined,
        reason: reasonInput.trim() || undefined,
        payoutMethod,
        bankInfo:
          payoutMethod === 'BANK_TRANSFER' && savedBank
            ? formatRefundBankInfo(savedBank)
            : undefined,
      });
      Alert.alert(
        'ส่งคำขอเรียบร้อยแล้ว',
        'ระบบส่งคำขอไปยังเจ้าหน้าที่โรงเรียนแล้ว กรุณารอการตรวจสอบและอนุมัติ',
      );
      await loadHistory();
      onSubmitted?.();
      setReasonInput('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'ส่งคำขอไม่สำเร็จ';
      Alert.alert('เกิดข้อผิดพลาด', msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>ขอคืนเงิน / ถอนเงิน</Text>
              <Text style={styles.subtitle}>
                {student.firstName} {student.lastName} • คงเหลือ ฿{balanceNum.toFixed(2)}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            {/* Type Selector */}
            <Text style={styles.label}>ประเภทคำขอ</Text>
            <View style={styles.segmentRow}>
              <TouchableOpacity
                style={[styles.segmentBtn, requestType === 'WITHDRAW' && styles.segmentBtnActive]}
                onPress={() => setRequestType('WITHDRAW')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.segmentText,
                    requestType === 'WITHDRAW' && styles.segmentTextActive,
                  ]}
                >
                  ถอนชั่วคราว (ปิดเทอม)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentBtn, requestType === 'DEPARTURE' && styles.segmentBtnActive]}
                onPress={() => setRequestType('DEPARTURE')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.segmentText,
                    requestType === 'DEPARTURE' && styles.segmentTextActive,
                  ]}
                >
                  ย้ายออก / จบ (ปิดบัตร)
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.hintText}>
              {requestType === 'WITHDRAW'
                ? 'ถอนเงินบางส่วนหรือทั้งหมดโดยบัตร RFID ยังใช้งานต่อได้ตามปกติ'
                : 'คืนเงินคงเหลือทั้งหมดและปิดใช้งานบัตร RFID ถาวรเมื่อได้รับอนุมัติ'}
            </Text>

            {/* Amount */}
            {requestType === 'WITHDRAW' && (
              <>
                <Text style={styles.label}>จำนวนเงินที่ต้องการถอน (บาท)</Text>
                <TextInput
                  style={styles.input}
                  value={amountInput}
                  onChangeText={setAmountInput}
                  keyboardType="decimal-pad"
                  placeholder="เช่น 100"
                />
              </>
            )}

            {/* Payout Method */}
            <Text style={styles.label}>ช่องทางรับเงิน</Text>
            <View style={styles.segmentRow}>
              <TouchableOpacity
                style={[styles.segmentBtn, payoutMethod === 'CASH' && styles.segmentBtnActive]}
                onPress={() => setPayoutMethod('CASH')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.segmentText,
                    payoutMethod === 'CASH' && styles.segmentTextActive,
                  ]}
                >
                  รับเงินสดที่โรงเรียน
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.segmentBtn,
                  payoutMethod === 'BANK_TRANSFER' && styles.segmentBtnActive,
                ]}
                onPress={() => setPayoutMethod('BANK_TRANSFER')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.segmentText,
                    payoutMethod === 'BANK_TRANSFER' && styles.segmentTextActive,
                  ]}
                >
                  โอนธนาคาร / พร้อมเพย์
                </Text>
              </TouchableOpacity>
            </View>

            {payoutMethod === 'BANK_TRANSFER' && (
              <View
                style={{
                  marginTop: 10,
                  padding: 10,
                  borderRadius: 10,
                  backgroundColor: savedBank ? '#EFF6FF' : '#FFFBEB',
                  borderWidth: 1,
                  borderColor: savedBank ? '#BFDBFE' : '#FDE68A',
                }}
              >
                {savedBank ? (
                  <>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#1E40AF' }}>
                      โอนเข้าบัญชีที่บันทึกไว้ (แก้ไขได้ที่หน้า บัตร RFID)
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginTop: 2 }}>
                      {formatRefundBankInfo(savedBank)}
                    </Text>
                  </>
                ) : (
                  <Text style={{ fontSize: 12, color: '#92400E', fontWeight: '600' }}>
                    ยังไม่ได้บันทึกบัญชีธนาคาร — กรุณาไปเพิ่มเลขบัญชีที่หน้า "บัตร RFID" ก่อนนะครับ
                  </Text>
                )}
              </View>
            )}

            {/* Admin Note */}
            <Text style={styles.label}>หมายเหตุถึงแอดมิน (ให้เจ้าหน้าที่ตรวจสอบ)</Text>
            <TextInput
              style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
              value={reasonInput}
              onChangeText={setReasonInput}
              multiline
              numberOfLines={3}
              placeholder={
                requestType === 'WITHDRAW'
                  ? 'เช่น ปิดเทอม อยากนำเงินไปใช้ หรือฝากแจ้งกลับช่วงเย็น'
                  : 'เช่น ย้ายโรงเรียนสิ้นภาคเรียน'
              }
            />

            <TouchableOpacity
              style={[
                styles.submitBtn,
                (submitting || hasPending || balanceNum <= 0) && styles.submitBtnDisabled,
              ]}
              onPress={() => void handleSubmit()}
              disabled={submitting || hasPending || balanceNum <= 0}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>
                  {hasPending ? 'มีคำขอรอตรวจสอบอยู่แล้ว' : 'ส่งคำขอคืนเงินให้โรงเรียน'}
                </Text>
              )}
            </TouchableOpacity>

            {/* Recent history */}
            <View style={styles.historySection}>
              <Text style={styles.historyTitle}>สถานะคำขอล่าสุด</Text>
              {loadingHistory ? (
                <ActivityIndicator color="#13429D" style={{ marginVertical: 8 }} />
              ) : history.length === 0 ? (
                <Text style={styles.historyEmpty}>ยังไม่มีประวัติคำขอคืนเงิน</Text>
              ) : (
                history.slice(0, 5).map((item) => {
                  const statusLabel =
                    item.status === 'PENDING'
                      ? 'รออนุมัติ'
                      : item.status === 'APPROVED'
                        ? 'อนุมัติแล้ว'
                        : 'ปฏิเสธ';
                  const statusColor =
                    item.status === 'PENDING'
                      ? '#D97706'
                      : item.status === 'APPROVED'
                        ? '#059669'
                        : '#DC2626';
                  return (
                    <View key={item.id} style={styles.historyItem}>
                      <View style={styles.historyItemTop}>
                        <Text style={styles.historyType}>
                          {item.requestType === 'WITHDRAW' ? 'ถอนชั่วคราว' : 'ย้ายออก/ปิดบัตร'} • ฿
                          {Number(item.amount).toFixed(2)}
                        </Text>
                        <Text style={[styles.historyStatus, { color: statusColor }]}>
                          {statusLabel}
                        </Text>
                      </View>
                      {item.reason ? (
                        <Text style={styles.historyMeta}>เหตุผล: {item.reason}</Text>
                      ) : null}
                      {item.adminNote ? (
                        <Text style={styles.historyMeta}>หมายเหตุจากโรงเรียน: {item.adminNote}</Text>
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    maxHeight: '88%',
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 14,
  },
  scroll: {
    flexGrow: 0,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
    marginBottom: 5,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 8,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  segmentBtnActive: {
    borderColor: '#13429D',
    backgroundColor: '#EFF6FF',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  segmentTextActive: {
    color: '#13429D',
    fontWeight: '800',
  },
  hintText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  submitBtn: {
    marginTop: 14,
    backgroundColor: '#13429D',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  historySection: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  historyEmpty: {
    fontSize: 12,
    color: '#94A3B8',
  },
  historyItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    marginBottom: 8,
  },
  historyItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyType: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  historyStatus: {
    fontSize: 12,
    fontWeight: '800',
  },
  historyMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
  },
});
