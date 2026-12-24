import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { parentApi, ParentRefundRequestItem } from '../api/parent-api';
import { resolveSarabunFont } from '../theme/sarabun';
import { StudentProfile } from '../types';
import { BankLogoBadge } from './BankLogoBadge';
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

function TicketIcon({ color }: { color: string }) {
  return (
    <View style={[iconStyles.walletBody, { borderColor: color }]}>
      <View style={[iconStyles.walletFlap, { borderColor: color }]}>
        <View style={[iconStyles.walletClasp, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

function ReturnIcon({ color }: { color: string }) {
  return (
    <View style={iconStyles.logoutBox}>
      <View style={[iconStyles.logoutFrame, { borderColor: color }]} />
      <View style={[iconStyles.logoutShaft, { backgroundColor: color }]} />
      <View style={[iconStyles.logoutHead, { borderColor: color }]} />
    </View>
  );
}

function CashMoneyIcon({ color }: { color: string }) {
  return (
    <Text
      style={{
        fontSize: 21,
        lineHeight: 23,
        color,
        fontFamily: resolveSarabunFont('700'),
        fontWeight: '700',
        includeFontPadding: false,
        textAlign: 'center',
      }}
    >
      ฿
    </Text>
  );
}

function BankBuildingIcon({ color = '#2563EB' }: { color?: string }) {
  return (
    <View style={iconStyles.bankWrap}>
      <View style={[iconStyles.bankTriangle, { borderBottomColor: color }]} />
      <View style={[iconStyles.bankCornice, { backgroundColor: color }]} />
      <View style={iconStyles.bankPillars}>
        <View style={[iconStyles.bankPillar, { backgroundColor: color }]} />
        <View style={[iconStyles.bankPillar, { backgroundColor: color }]} />
        <View style={[iconStyles.bankPillar, { backgroundColor: color }]} />
        <View style={[iconStyles.bankPillar, { backgroundColor: color }]} />
      </View>
      <View style={[iconStyles.bankBase, { backgroundColor: color }]} />
    </View>
  );
}

export function RefundRequestModal({
  visible,
  student,
  onClose,
  onSubmitted,
}: RefundRequestModalProps) {
  const insets = useSafeAreaInsets();
  const [requestType, setRequestType] = useState<'WITHDRAW' | 'DEPARTURE'>('WITHDRAW');
  const [payoutMethod, setPayoutMethod] = useState<'CASH' | 'BANK_TRANSFER'>('CASH');
  const [amountInput, setAmountInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [savedBank, setSavedBank] = useState<SavedRefundBankAccount | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<'form' | 'history'>('form');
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
      setAmountInput('');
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
    <Modal
      visible={visible}
      animationType="none"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.page}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <StatusBar barStyle="dark-content" />
        <View
          style={[
            styles.headerRow,
            { paddingTop: Platform.OS === 'ios' ? Math.max(insets.top, 14) + 8 : 14 },
          ]}
        >
          <TouchableOpacity
            onPress={onClose}
            style={styles.backBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.75}
            accessibilityLabel="ย้อนกลับ"
          >
            <Text style={styles.backBtnText}>←</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>ขอคืนเงิน / ถอนเงิน</Text>
            <Text style={styles.subtitle}>
              {student.firstName} {student.lastName} • คงเหลือ ฿{balanceNum.toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Tab Bar */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => setActiveTab('form')}
            activeOpacity={0.75}
          >
            <Text style={[styles.tabText, activeTab === 'form' && styles.tabTextActive]}>
              ขอคืนเงิน
            </Text>
            <View
              style={[
                styles.tabIndicator,
                activeTab === 'form' ? styles.tabIndicatorActive : styles.tabIndicatorInactive,
              ]}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabBtn}
            onPress={() => setActiveTab('history')}
            activeOpacity={0.75}
          >
            <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
              ประวัติคำขอ ({history.length})
            </Text>
            <View
              style={[
                styles.tabIndicator,
                activeTab === 'history' ? styles.tabIndicatorActive : styles.tabIndicatorInactive,
              ]}
            />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'form' ? (
            <>
            {/* Amount (top of form) */}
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

            {/* Type Selector */}
            <Text style={styles.label}>ประเภทคำขอ</Text>
            <View style={styles.radioList}>
              <TouchableOpacity
                style={[styles.radioCard, requestType === 'WITHDRAW' && styles.radioCardActive]}
                onPress={() => setRequestType('WITHDRAW')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.radioOuter,
                    requestType === 'WITHDRAW' && styles.radioOuterActive,
                  ]}
                >
                  {requestType === 'WITHDRAW' ? <View style={styles.radioInner} /> : null}
                </View>
                <View style={styles.radioIconWrap}>
                  <TicketIcon color={requestType === 'WITHDRAW' ? '#1E40AF' : '#64748B'} />
                </View>
                <View style={styles.radioTextCol}>
                  <Text
                    style={[
                      styles.radioTitle,
                      requestType === 'WITHDRAW' && styles.radioTitleActive,
                    ]}
                  >
                    ถอนชั่วคราว
                  </Text>
                  <Text style={styles.radioSubtitle}>
                    ถอนเงินบางส่วนหรือทั้งหมด บัตรใช้งานต่อได้
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.radioCard, requestType === 'DEPARTURE' && styles.radioCardActive]}
                onPress={() => setRequestType('DEPARTURE')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.radioOuter,
                    requestType === 'DEPARTURE' && styles.radioOuterActive,
                  ]}
                >
                  {requestType === 'DEPARTURE' ? <View style={styles.radioInner} /> : null}
                </View>
                <View style={styles.radioIconWrap}>
                  <ReturnIcon color={requestType === 'DEPARTURE' ? '#1E40AF' : '#64748B'} />
                </View>
                <View style={styles.radioTextCol}>
                  <Text
                    style={[
                      styles.radioTitle,
                      requestType === 'DEPARTURE' && styles.radioTitleActive,
                    ]}
                  >
                    ย้ายออก / ปิดบัตร
                  </Text>
                  <Text style={styles.radioSubtitle}>
                    คืนเงินคงเหลือทั้งหมดและปิดใช้งานบัตรถาวร
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Payout Method */}
            <Text style={styles.label}>ช่องทางรับเงิน</Text>
            <View style={styles.radioList}>
              <TouchableOpacity
                style={[styles.radioCard, payoutMethod === 'CASH' && styles.radioCardActive]}
                onPress={() => setPayoutMethod('CASH')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.radioOuter,
                    payoutMethod === 'CASH' && styles.radioOuterActive,
                  ]}
                >
                  {payoutMethod === 'CASH' ? <View style={styles.radioInner} /> : null}
                </View>
                <View style={styles.radioIconWrap}>
                  <CashMoneyIcon color={payoutMethod === 'CASH' ? '#1E40AF' : '#64748B'} />
                </View>
                <View style={styles.radioTextCol}>
                  <Text
                    style={[
                      styles.radioTitle,
                      payoutMethod === 'CASH' && styles.radioTitleActive,
                    ]}
                  >
                    รับเงินสด
                  </Text>
                  <Text style={styles.radioSubtitle}>
                    รับเงินสดด้วยตัวเองที่โรงเรียน
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.radioCard,
                  payoutMethod === 'BANK_TRANSFER' && styles.radioCardActive,
                ]}
                onPress={() => setPayoutMethod('BANK_TRANSFER')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.radioOuter,
                    payoutMethod === 'BANK_TRANSFER' && styles.radioOuterActive,
                  ]}
                >
                  {payoutMethod === 'BANK_TRANSFER' ? <View style={styles.radioInner} /> : null}
                </View>
                <View style={styles.radioIconWrap}>
                  <BankBuildingIcon color={payoutMethod === 'BANK_TRANSFER' ? '#1E40AF' : '#64748B'} />
                </View>
                <View style={styles.radioTextCol}>
                  <Text
                    style={[
                      styles.radioTitle,
                      payoutMethod === 'BANK_TRANSFER' && styles.radioTitleActive,
                    ]}
                  >
                    โอนผ่านธนาคาร
                  </Text>
                  <Text style={styles.radioSubtitle}>
                    โอนเข้าบัญชีธนาคารที่ผูกไว้
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {payoutMethod === 'BANK_TRANSFER' && (
              <View
                style={{
                  marginTop: 10,
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  borderRadius: 14,
                  backgroundColor: savedBank ? '#EFF6FF' : '#FFFBEB',
                  borderWidth: 1,
                  borderColor: savedBank ? '#DBEAFE' : '#FDE68A',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                {savedBank ? (
                  <BankLogoBadge bankName={savedBank.bankName} size={38} />
                ) : (
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 11,
                      backgroundColor: '#FEF3C7',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <BankBuildingIcon color="#B45309" />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  {savedBank ? (
                    <>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#1D4ED8' }}>
                        โอนเข้าบัญชีที่บันทึกไว้
                      </Text>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A', marginTop: 2 }}>
                        {savedBank.bankName} • {savedBank.accountNumber}
                      </Text>
                    </>
                  ) : (
                    <Text style={{ fontSize: 12, color: '#92400E', fontWeight: '600' }}>
                      ยังไม่ได้บันทึกบัญชีธนาคาร — กรุณาไปเพิ่มเลขบัญชีที่หน้า "บัตร RFID" ก่อนนะครับ
                    </Text>
                  )}
                </View>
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
            </>
          ) : (
            /* History Tab */
            <View style={{ paddingTop: 10 }}>
              <Text style={styles.historyTitle}>สถานะคำขอล่าสุด</Text>
              {loadingHistory ? (
                <ActivityIndicator color="#13429D" style={{ marginVertical: 16 }} />
              ) : history.length === 0 ? (
                <Text style={styles.historyEmpty}>ยังไม่มีประวัติคำขอคืนเงิน</Text>
              ) : (
                history.map((item) => {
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
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.historyType}>
                            {item.requestType === 'WITHDRAW' ? 'ถอนชั่วคราว' : 'ย้ายออก/ปิดบัตร'}
                          </Text>
                          {item.reason ? (
                            <Text style={styles.historyMeta}>เหตุผล: {item.reason}</Text>
                          ) : null}
                          {item.adminNote ? (
                            <Text style={styles.historyMeta}>หมายเหตุจากโรงเรียน: {item.adminNote}</Text>
                          ) : null}
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={[styles.historyStatus, { color: statusColor }]}>
                            {statusLabel}
                          </Text>
                          <Text style={[styles.historyType, { marginTop: 3 }]}>
                            ฿{Number(item.amount).toFixed(2)}
                          </Text>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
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
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginRight: 6,
  },
  backBtnText: {
    color: '#13429D',
    fontWeight: '700',
    fontSize: 24,
    lineHeight: 26,
  },
  scroll: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 12,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 10,
  },
  tabTextActive: {
    color: '#13429D',
  },
  tabIndicator: {
    height: 3.5,
    width: '88%',
    borderRadius: 999,
  },
  tabIndicatorActive: {
    backgroundColor: '#13429D',
  },
  tabIndicatorInactive: {
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
    marginBottom: 5,
  },
  radioList: {
    gap: 10,
  },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
  },
  radioCardActive: {
    borderColor: '#1E40AF',
    backgroundColor: '#EFF6FF',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    borderColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: '#1E40AF',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#1E40AF',
  },
  radioIconWrap: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioTextCol: {
    flex: 1,
  },
  radioTitle: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: resolveSarabunFont('700'),
    color: '#0F172A',
  },
  radioTitleActive: {
    fontWeight: '700',
    fontFamily: resolveSarabunFont('700'),
    color: '#1E3A8A',
  },
  radioSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 7,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  segmentBtnActive: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    flexShrink: 1,
  },
  segmentTextActive: {
    color: '#1D4ED8',
    fontWeight: '700',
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

const iconStyles = StyleSheet.create({
  walletBody: {
    width: 19,
    height: 14,
    borderRadius: 3.5,
    borderWidth: 1.7,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  walletFlap: {
    width: 8,
    height: 6.5,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
    borderWidth: 1.5,
    borderRightWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
    paddingRight: 1,
    marginRight: -1,
  },
  walletClasp: {
    width: 2.5,
    height: 2.5,
    borderRadius: 1.25,
  },
  logoutBox: {
    width: 17,
    height: 15,
    justifyContent: 'center',
    position: 'relative',
  },
  logoutFrame: {
    width: 10,
    height: 14,
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
    borderWidth: 1.7,
    borderRightWidth: 0,
  },
  logoutShaft: {
    position: 'absolute',
    left: 5,
    width: 10,
    height: 1.7,
    borderRadius: 1,
  },
  logoutHead: {
    position: 'absolute',
    right: 1,
    width: 6,
    height: 6,
    borderTopWidth: 1.7,
    borderRightWidth: 1.7,
    transform: [{ rotate: '45deg' }],
  },
  moneyBill: {
    width: 22,
    height: 14,
    borderRadius: 3,
    borderWidth: 1.6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2.5,
  },
  moneyDot: {
    width: 2,
    height: 2,
    borderRadius: 1,
  },
  moneyCoin: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
    borderWidth: 1.5,
  },
  bankWrap: {
    width: 20,
    alignItems: 'center',
    gap: 1.2,
  },
  bankTriangle: {
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderBottomWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  bankCornice: {
    width: 18,
    height: 1.6,
    borderRadius: 0.8,
  },
  bankPillars: {
    flexDirection: 'row',
    gap: 2.6,
  },
  bankPillar: {
    width: 2,
    height: 6.5,
    borderRadius: 0.6,
  },
  bankBase: {
    width: 19,
    height: 2,
    borderRadius: 1,
  },
});
