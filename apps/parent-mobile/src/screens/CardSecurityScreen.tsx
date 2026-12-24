import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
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
import { parentApi } from '../api/parent-api';
import { BankLogoBadge } from '../components/BankLogoBadge';
import { HeaderRightActions } from '../components/HeaderRightActions';
import { RefundRequestModal } from '../components/RefundRequestModal';
import { StudentProfile } from '../types';
import {
  loadRefundBankAccount,
  SavedRefundBankAccount,
  saveRefundBankAccount,
} from '../utils/refund-bank-storage';

interface CardSecurityScreenProps {
  student: StudentProfile;
  students?: StudentProfile[];
  topInset?: number;
  onSelectStudent?: (studentId: number) => void;
  onSuccess: (newStatus: 'lost') => void;
  onBack?: () => void;
  onLogout?: () => void;
}

function CardChipIcon() {
  return (
    <View style={styles.chipBox}>
      <View style={styles.chipLineH} />
      <View style={styles.chipLineV} />
    </View>
  );
}

const BANK_OPTIONS = [
  'ธนาคารกสิกรไทย (KBANK)',
  'ธนาคารกรุงไทย (KTB)',
  'ธนาคารไทยพาณิชย์ (SCB)',
  'ธนาคารกรุงเทพ (BBL)',
  'ธนาคารกรุงศรีอยุธยา (BAY)',
  'ธนาคารทหารไทยธนชาต (TTB)',
  'ธนาคารออมสิน (GSB)',
  'ธนาคารเพื่อการเกษตรฯ (BAAC)',
  'พร้อมเพย์ (PromptPay)',
] as const;

export function CardSecurityScreen({
  student,
  students,
  topInset = 0,
  onSelectStudent,
  onSuccess,
  onLogout,
}: CardSecurityScreenProps) {
  const [loading, setLoading] = useState(false);
  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [bankName, setBankName] = useState('');
  const [bankDropdownOpen, setBankDropdownOpen] = useState(false);
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [savedAccount, setSavedAccount] = useState<SavedRefundBankAccount | null>(null);
  const [editingBank, setEditingBank] = useState(false);
  const [refundModalVisible, setRefundModalVisible] = useState(false);
  const [savingBank, setSavingBank] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const card = student.card;
  const isLost = card?.status === 'lost';
  const isActive = card?.status === 'active';

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    void loadRefundBankAccount(student.id).then((saved) => {
      if (!mounted) return;
      setSavedAccount(saved);
      setBankName(saved?.bankName ?? '');
      setAccountNumber(saved?.accountNumber ?? '');
      setAccountName(saved?.accountName ?? '');
      setEditingBank(!saved);
    });
    return () => {
      mounted = false;
    };
  }, [student.id]);

  async function handleSaveBankAccount() {
    if (!bankName.trim() || !accountNumber.trim()) {
      Alert.alert('ข้อมูลไม่ครบ', 'กรุณาเลือกธนาคาร/พร้อมเพย์ และกรอกเลขบัญชี');
      return;
    }
    const nextAccount: SavedRefundBankAccount = {
      bankName: bankName.trim(),
      accountNumber: accountNumber.trim(),
      accountName: accountName.trim(),
    };
    setSavingBank(true);
    try {
      await saveRefundBankAccount(student.id, nextAccount);
      setSavedAccount(nextAccount);
      setEditingBank(false);
      Alert.alert('บันทึกสำเร็จ', 'บันทึกบัญชีธนาคารสำหรับรับเงินคืนเรียบร้อยแล้ว');
    } catch {
      Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถบันทึกข้อมูลบัญชีได้');
    } finally {
      setSavingBank(false);
    }
  }

  async function handleFreezeCard() {
    if (!card) {
      Alert.alert('ข้อผิดพลาด', 'ไม่พบข้อมูลบัตร RFID ของนักเรียน');
      return;
    }

    Alert.alert(
      'ยืนยันการอายัดบัตรหาย',
      'หากยืนยัน บัตรนี้จะถูกเปลี่ยนสถานะเป็น "LOST" ทันที และจะไม่สามารถนำกลับมาแตะจ่ายเงินได้อีกต่อไป โดยต้องติดต่อสตาฟโรงเรียนเพื่อออกบัตรใหม่เท่านั้น',
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ยืนยันอายัดบัตร',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const res = await parentApi.reportLostCard(card.id);
              Alert.alert('อายัดบัตรสำเร็จ', 'บัตร RFID นี้ถูกระงับการใช้งานถาวรเรียบร้อยแล้ว', [
                { text: 'ตกลง', onPress: () => onSuccess(res.status) },
              ]);
            } catch (err: unknown) {
              const message = err instanceof Error ? err.message : 'ไม่สามารถอายัดบัตรได้';
              Alert.alert('เกิดข้อผิดพลาด', message);
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  }

  return (
    <View style={styles.screen}>
      {/* Top Royal Blue Rounded Header (matching HomeScreen) */}
      <View style={[styles.topHeader, { paddingTop: topInset + 10 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle}>จัดการบัตร RFID</Text>
            <Text style={styles.headerSubtitle}>
              ความปลอดภัยของบัตร {student.firstName} {student.lastName} ({student.studentCode})
            </Text>
          </View>
          <HeaderRightActions
            student={student}
            students={students}
            onSelectStudent={onSelectStudent}
            onLogout={onLogout}
          />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 48 : 32 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero Virtual RFID Card Preview */}
        <View style={[styles.cardPreview, isLost && styles.cardPreviewLost]}>
          <View style={styles.cardDecorCircle} />

          <View style={styles.cardTopRow}>
            <Text style={styles.cardTitle}>บัตร RFID ประจำตัวนักเรียน</Text>
            <CardChipIcon />
          </View>

          <Text style={styles.cardHolder} numberOfLines={1} adjustsFontSizeToFit>
            {student.firstName} {student.lastName}
          </Text>

          <View style={styles.uidPill}>
            <Text style={styles.uidLabel}>UID: </Text>
            <Text style={styles.cardUid} numberOfLines={1} adjustsFontSizeToFit>
              {card?.rfidUid ?? 'ยังไม่ได้ผูกบัตร'}
            </Text>
          </View>

          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusBadgePill,
                isLost ? styles.statusLostBg : styles.statusActiveBg,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  isLost ? styles.statusDotLost : styles.statusDotActive,
                ]}
              />
              <Text style={styles.statusBadgeText}>
                สถานะบัตร: {card?.status ? card.status.toUpperCase() : 'NONE'}
                {isActive ? ' (พร้อมใช้งาน)' : isLost ? ' (อายัดถาวร)' : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Card Summary Details Card */}
        <View style={styles.detailCard}>
          <View style={styles.detailHeaderRow}>
            <Text style={styles.detailTitle}>ข้อมูลบัตรและการคุ้มครองยอดเงิน</Text>
            <TouchableOpacity
              style={styles.infoIconBtn}
              onPress={() => setNoteModalVisible(true)}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.infoIconText}>i</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>รหัสนักเรียน:</Text>
            <Text style={styles.detailValue}>{student.studentCode}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>ยอดเงินคงเหลือปัจจุบัน:</Text>
            <Text style={styles.detailValueBlue}>
              ฿{parseFloat(student.walletBalance).toFixed(2)}
            </Text>
          </View>
        </View>

        {/* Refund Bank Account Card */}
        <View style={styles.detailCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text style={styles.detailTitle}>บัญชีธนาคารสำหรับรับเงินคืน</Text>
            {savedAccount && !editingBank ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setBankName(savedAccount.bankName);
                  setAccountNumber(savedAccount.accountNumber);
                  setAccountName(savedAccount.accountName);
                  setEditingBank(true);
                }}
                style={{
                  backgroundColor: '#EFF6FF',
                  borderWidth: 1,
                  borderColor: '#BFDBFE',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#1D4ED8' }}>แก้ไข</Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <View style={styles.detailDivider} />

          {savedAccount && !editingBank ? (
            <>
              <View
                style={{
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  borderRadius: 14,
                  padding: 14,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <BankLogoBadge bankName={savedAccount.bankName} size={44} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E40AF' }}>
                    {savedAccount.bankName}
                  </Text>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: '#0F172A', letterSpacing: 0.4 }}>
                    {savedAccount.accountNumber}
                  </Text>
                  {savedAccount.accountName ? (
                    <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '500' }}>
                      ชื่อบัญชี: {savedAccount.accountName}
                    </Text>
                  ) : null}
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setRefundModalVisible(true)}
                activeOpacity={0.85}
                style={{
                  marginTop: 12,
                  backgroundColor: '#13429D',
                  borderRadius: 12,
                  paddingVertical: 12,
                  alignItems: 'center',
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>
                  ขอคืนเงิน / ถอนเงิน
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>
                ธนาคาร / พร้อมเพย์
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setBankDropdownOpen(true)}
                style={{
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 11,
                  backgroundColor: '#F8FAFC',
                  marginBottom: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  {bankName ? <BankLogoBadge bankName={bankName} size={22} /> : null}
                  <Text
                    style={{
                      fontSize: 14,
                      color: bankName ? '#0F172A' : '#94A3B8',
                      fontWeight: bankName ? '600' : '400',
                      flex: 1,
                    }}
                    numberOfLines={1}
                  >
                    {bankName || 'เลือกธนาคารหรือพร้อมเพย์'}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: '#64748B', marginLeft: 8 }}>▼</Text>
              </TouchableOpacity>

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>
                เลขที่บัญชี / เบอร์พร้อมเพย์
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  fontSize: 14,
                  color: '#0F172A',
                  backgroundColor: '#F8FAFC',
                  marginBottom: 10,
                }}
                value={accountNumber}
                onChangeText={setAccountNumber}
                onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120)}
                keyboardType="number-pad"
                placeholder="เช่น 1234567890"
              />

              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>
                ชื่อบัญชี (ถ้ามี)
              </Text>
              <TextInput
                style={{
                  borderWidth: 1,
                  borderColor: '#CBD5E1',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  fontSize: 14,
                  color: '#0F172A',
                  backgroundColor: '#F8FAFC',
                  marginBottom: 12,
                }}
                value={accountName}
                onChangeText={setAccountName}
                onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120)}
                placeholder="เช่น นางสมศรี ใจดี"
              />

              <View style={{ flexDirection: 'row', gap: 8 }}>
                {savedAccount ? (
                  <TouchableOpacity
                    onPress={() => setEditingBank(false)}
                    activeOpacity={0.8}
                    style={{
                      flex: 1,
                      backgroundColor: '#F1F5F9',
                      borderWidth: 1,
                      borderColor: '#CBD5E1',
                      borderRadius: 12,
                      paddingVertical: 11,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ color: '#475569', fontSize: 14, fontWeight: '700' }}>ยกเลิก</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  onPress={() => void handleSaveBankAccount()}
                  disabled={savingBank}
                  activeOpacity={0.85}
                  style={{
                    flex: savedAccount ? 1.5 : 1,
                    backgroundColor: '#13429D',
                    borderRadius: 12,
                    paddingVertical: 11,
                    alignItems: 'center',
                  }}
                >
                  {savingBank ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
                      บันทึกบัญชีรับเงินคืน
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Freeze Button or Lost Banner */}
        {isActive && (
          <TouchableOpacity
            style={[styles.freezeButton, loading && styles.freezeButtonDisabled]}
            onPress={handleFreezeCard}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <View style={styles.freezeBtnInner}>
                <Text style={styles.freezeButtonText}>แจ้งบัตรหายและอายัดทันที</Text>
              </View>
            )}
          </TouchableOpacity>
        )}

        {isLost && (
          <View style={styles.alreadyLostBox}>
            <Text style={styles.alreadyLostText}>
              ✓ บัตรนี้ถูกอายัดเรียบร้อยแล้ว กรุณาติดต่อสตาฟโรงเรียนเพื่อออกบัตรใหม่
            </Text>
          </View>
        )}

      </ScrollView>
      </KeyboardAvoidingView>

      <RefundRequestModal
        visible={refundModalVisible}
        student={student}
        onClose={() => setRefundModalVisible(false)}
      />

      {/* Bank Dropdown Modal */}
      <Modal
        visible={bankDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBankDropdownOpen(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setBankDropdownOpen(false)}
          style={styles.modalBackdrop}
        >
          <View
            style={[styles.modalCard, { maxHeight: '70%', paddingVertical: 16 }]}
            onStartShouldSetResponder={() => true}
          >
            <Text style={[styles.modalTitle, { marginBottom: 10 }]}>เลือกธนาคาร / พร้อมเพย์</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {BANK_OPTIONS.map((option) => {
                const selected = bankName === option;
                return (
                  <TouchableOpacity
                    key={option}
                    activeOpacity={0.75}
                    onPress={() => {
                      setBankName(option);
                      setBankDropdownOpen(false);
                    }}
                    style={{
                      paddingVertical: 12,
                      paddingHorizontal: 12,
                      borderRadius: 10,
                      marginBottom: 6,
                      backgroundColor: selected ? '#EFF6FF' : '#F8FAFC',
                      borderWidth: 1,
                      borderColor: selected ? '#2563EB' : '#E2E8F0',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                      <BankLogoBadge bankName={option} size={28} />
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: selected ? '700' : '500',
                          color: selected ? '#1D4ED8' : '#0F172A',
                          flex: 1,
                        }}
                      >
                        {option}
                      </Text>
                    </View>
                    {selected ? (
                      <Text style={{ fontSize: 14, color: '#1D4ED8', fontWeight: '800' }}>✓</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Card Freeze Rule Info Modal */}
      <Modal
        visible={noteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.noteModalHeader}>
              <View style={styles.noteModalBadge}>
                <Text style={styles.noteModalBadgeText}>i</Text>
              </View>
              <Text style={styles.modalTitle}>กฎการอายัดบัตร (BR-CARD-04)</Text>
            </View>
            <Text style={styles.noteModalBody}>
              เมื่อกดอายัด บัตรจะเปลี่ยนสถานะเป็น LOST ทันทีและไม่สามารถปลดอายัดกลับมาใช้ได้ ต้องติดต่อเจ้าหน้าที่โรงเรียนออกบัตรใหม่ โดยยอดเงินทั้งหมดจะถูกโอนไปยังบัตรใหม่อัตโนมัติ 100%
            </Text>
            <TouchableOpacity
              style={styles.noteModalCloseBtn}
              onPress={() => setNoteModalVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.noteModalCloseText}>รับทราบ</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#EEF4FF',
  },
  topHeader: {
    backgroundColor: '#13429D',
    paddingHorizontal: 18,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#0B2559',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 5,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#DBEAFE',
    fontSize: 12,
    marginTop: 2,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 14,
    paddingBottom: 22,
    gap: 12,
  },
  cardPreview: {
    backgroundColor: '#1E5EEA',
    borderRadius: 20,
    padding: 18,
    overflow: 'hidden',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  cardPreviewLost: {
    backgroundColor: '#991B1B',
    shadowColor: '#7F1D1D',
  },
  cardDecorCircle: {
    position: 'absolute',
    right: -28,
    bottom: -36,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: '#DBEAFE',
    fontSize: 13,
    fontWeight: '600',
  },
  chipBox: {
    width: 32,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#FCD34D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: 'rgba(146, 64, 14, 0.35)',
  },
  chipLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(146, 64, 14, 0.35)',
  },
  cardHolder: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 10,
  },
  uidPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 10,
  },
  uidLabel: {
    color: '#DBEAFE',
    fontSize: 12,
    fontWeight: '700',
  },
  cardUid: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  statusBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusActiveBg: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  statusLostBg: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotActive: {
    backgroundColor: '#4ADE80',
  },
  statusDotLost: {
    backgroundColor: '#FCA5A5',
  },
  statusBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  detailHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
    flexShrink: 1,
  },
  infoIconBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoIconText: {
    color: '#1E64EE',
    fontSize: 13,
    fontWeight: '800',
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  detailLabel: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  detailValueBlue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E64EE',
  },
  freezeButton: {
    backgroundColor: '#DC2626',
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#B91C1C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  freezeButtonDisabled: {
    backgroundColor: '#F87171',
  },
  freezeBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  alertCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertMark: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '900',
  },
  freezeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  alreadyLostBox: {
    padding: 14,
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
  },
  alreadyLostText: {
    color: '#991B1B',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
  },
  noteModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  noteModalBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#1E64EE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteModalBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  modalTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
    flexShrink: 1,
  },
  noteModalBody: {
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 21,
    marginBottom: 16,
  },
  noteModalCloseBtn: {
    backgroundColor: '#1E64EE',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  noteModalCloseText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
