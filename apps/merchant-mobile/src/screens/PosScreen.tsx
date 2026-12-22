import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  Vibration,
} from 'react-native';
import { merchantApi } from '../api/merchant-api';
import { offlineStorage } from '../offline/offline-storage';
import { PaymentResponse } from '../types';

interface PosScreenProps {
  merchantId: number;
  isOffline?: boolean;
  pauseScanner?: boolean;
  selectedItemSummary?: string | null;
  initialAmount?: number | null;
  topInset?: number;
  bottomInset?: number;
  onSuccessPageChange?: (isOpen: boolean) => void;
  onClearItemSummary?: () => void;
  onPaymentSuccess?: (res: PaymentResponse) => void;
}

const TEST_RFID_CARDS = [
  { label: '1. สมชาย ใจดี (STD-1001)', uid: 'E280F3020000000145A58295' },
  { label: '2. สมหญิง รักเรียน (STD-1002)', uid: 'E280F3020000000145A58285' },
  { label: '3. ต้นกล้า มีสุข (STD-1003)', uid: 'E280F3020000000145A5828D' },
  { label: '4. น้ำใส สว่างจิต (STD-1004)', uid: 'E280F3020000000145A58289' },
  { label: '5. ภูผา มั่นคง (STD-1005)', uid: 'E280F3020000000145A58291' },
];

function WalletBadgeIcon() {
  return (
    <View style={styles.walletHalo}>
      <View style={styles.walletCardPeek}>
        <Text style={styles.walletStar}>★</Text>
      </View>
      <View style={styles.walletBody}>
        <View style={styles.walletFlap}>
          <View style={styles.walletClasp} />
        </View>
      </View>
    </View>
  );
}

export function PosScreen({
  merchantId,
  isOffline = false,
  pauseScanner = false,
  selectedItemSummary = null,
  initialAmount = null,
  topInset = 0,
  bottomInset = 0,
  onSuccessPageChange,
  onClearItemSummary,
  onPaymentSuccess,
}: PosScreenProps) {
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (initialAmount && initialAmount > 0) {
      setAmount(String(initialAmount));
    }
  }, [initialAmount]);
  const [rfidUid, setRfidUid] = useState('');
  const [scanBuffer, setScanBuffer] = useState('');
  const [knownBalances, setKnownBalances] = useState<Record<string, string>>({});
  const [scanModalVisible, setScanModalVisible] = useState(false);
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [manualUidDraft, setManualUidDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldownNotice, setCooldownNotice] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<{
    amount: string;
    walletBalance: string;
    mode: 'ONLINE' | 'OFFLINE';
    itemSummary?: string;
    studentName?: string;
    rfidUid?: string;
    receiptNumber?: string;
    paidAt: string;
  } | null>(null);

  useEffect(() => {
    onSuccessPageChange?.(successData !== null);
    return () => onSuccessPageChange?.(false);
  }, [successData, onSuccessPageChange]);

  const scannerInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastChargedRef = useRef<{ uid: string; at: number } | null>(null);
  const latestBufferRef = useRef('');
  const amountRef = useRef('');
  const chargingRef = useRef(false);

  useEffect(() => {
    amountRef.current = amount;
  }, [amount]);

  const isModalOpen = pauseScanner || scanModalVisible || manualModalVisible || successData !== null;

  useEffect(() => {
    if (!isModalOpen) {
      const timer = setTimeout(() => {
        scannerInputRef.current?.focus();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [isModalOpen]);

  useEffect(() => {
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    };
  }, []);

  async function playScanBeep() {
    try {
      Vibration.vibrate(100);
      await setAudioModeAsync({
        playsInSilentMode: true,
      });
      const player = createAudioPlayer(require('../../assets/scan-beep.wav'));
      player.volume = 1.0;
      player.play();
      setTimeout(() => {
        try {
          player.remove();
        } catch {
          // Ignore cleanup errors
        }
      }, 1000);
    } catch {
      // Ignore audio errors on unsupported devices
    }
  }

  function showCooldownWarning(msg: string) {
    setCooldownNotice(msg);
    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
    }
    cooldownTimerRef.current = setTimeout(() => {
      setCooldownNotice(null);
    }, 2500);
  }

  function normalizeThaiScannerInput(raw: string): string {
    const map: Record<string, string> = {
      'ๅ': '1', '/': '2', '-': '3', 'ภ': '4', 'ถ': '5', 'ุ': '6', 'ึ': '7', 'ค': '8', 'ต': '9', 'จ': '0',
      'ๆ': 'q', 'ไ': 'w', 'ำ': 'e', 'พ': 'r', 'ะ': 't', 'ั': 'y', 'ี': 'u', 'ร': 'i', 'น': 'o', 'ย': 'p',
      'ฟ': 'a', 'ห': 's', 'ก': 'd', 'ด': 'f', 'เ': 'g', '้': 'h', '่': 'j', 'า': 'k', 'ส': 'l',
      'ผ': 'z', 'ป': 'x', 'แ': 'c', 'อ': 'v', 'ิ': 'b', 'ื': 'n', 'ท': 'm',
      'ฎ': 'E', 'ฑ': 'R', 'ธ': 'T', 'ํ': 'Y', '๊': 'U', 'ณ': 'I', 'ฯ': 'O', 'ญ': 'P',
      'ฤ': 'A', 'ฆ': 'S', 'ฏ': 'D', 'โ': 'F', 'ฌ': 'G', '็': 'H', '๋': 'J', 'ษ': 'K', 'ศ': 'L',
      'ฉ': 'C', 'ฮ': 'V', 'ฺ': 'B', '์': 'N',
      '+': '1', '๑': '2', '๒': '3', '๓': '4', '๔': '5', 'ู': '6', '฿': '7', '๕': '8', '๖': '9', '๗': '0',
    };
    return Array.from(raw)
      .map((ch) => map[ch] ?? ch)
      .join('');
  }

  function commitScannedUid(raw: string) {
    if (scanTimerRef.current) {
      clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (/[ก-๙]/.test(raw)) {
      latestBufferRef.current = '';
      setScanBuffer('');
      showCooldownWarning('กรุณาเปลี่ยนภาษาแป้นพิมพ์เป็นอังกฤษ (EN) ก่อนสแกนบัตร');
      Alert.alert(
        'เปลี่ยนภาษาเป็น EN',
        'กรุณาเปลี่ยนแป้นพิมพ์เป็นอังกฤษ (EN) แล้วสแกนใหม่',
      );
      return;
    }
    const normalized = normalizeThaiScannerInput(raw);
    const cleaned = normalized.replace(/[^0-9A-Za-z_-]/g, '').toUpperCase();
    latestBufferRef.current = '';
    setScanBuffer('');
    if (cleaned.length >= 4) {
      const last = lastChargedRef.current;
      if (last && last.uid === cleaned && Date.now() - last.at < 5000) {
        showCooldownWarning('เพิ่งชำระเงินด้วยบัตรนี้ไป กรุณารอสักครู่ (กันสแกนซ้ำ 5 วิ)');
        return;
      }
      setCooldownNotice(null);
      setRfidUid(cleaned);
      setSuccessData(null);
      void playScanBeep();

      const currentAmt = parseFloat(amountRef.current);
      if (!isNaN(currentAmt) && currentAmt > 0) {
        void handleCharge(cleaned, amountRef.current);
      } else {
        showCooldownWarning('กรุณาระบุจำนวนเงินก่อนสแกนบัตร');
      }
    }
  }

  function handleScannerChange(text: string) {
    latestBufferRef.current = text;
    setScanBuffer(text);

    if (scanTimerRef.current) {
      clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }

    if (text.includes('\n') || text.includes('\r')) {
      commitScannedUid(text);
      return;
    }

    // Fallback for RFID readers configured without trailing Enter key
    scanTimerRef.current = setTimeout(() => {
      if (latestBufferRef.current) {
        commitScannedUid(latestBufferRef.current);
      }
    }, 180);
  }

  const normalizedUid = rfidUid.trim();
  const cachedBal = normalizedUid ? offlineStorage.getCachedBalance(normalizedUid) : null;
  const activeBalanceText = normalizedUid
    ? (knownBalances[normalizedUid] ?? (cachedBal !== null ? cachedBal.toFixed(2) : null))
    : null;

  function handleKeyPress(key: string) {
    if (key === 'C') {
      setAmount('');
      setSuccessData(null);
    } else if (key === '⌫') {
      setAmount((prev) => prev.slice(0, -1));
    } else {
      if (amount.includes('.') && amount.split('.')[1].length >= 2) return;
      if (amount.length >= 7) return;
      if (amount === '0') {
        setAmount(key);
      } else {
        setAmount((prev) => prev + key);
      }
    }
    if (!isModalOpen) {
      scannerInputRef.current?.focus();
    }
  }

  async function handleCharge(overrideUid?: string, overrideAmount?: string) {
    if (chargingRef.current) return;
    const rawAmount = overrideAmount ?? amount;
    const amountNum = parseFloat(rawAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      Alert.alert('ข้อผิดพลาด', 'กรุณาระบุจำนวนเงินค่าสินค้าให้ถูกต้อง');
      return;
    }
    const uid = (overrideUid ?? rfidUid).trim();
    if (!uid) {
      Alert.alert('ข้อผิดพลาด', 'กรุณาสแกนหรือระบุ RFID UID ของนักเรียน');
      return;
    }

    chargingRef.current = true;
    setLoading(true);
    setSuccessData(null);

    if (isOffline) {
      try {
        const { record, remainingBalance } = offlineStorage.processOfflinePayment({
          merchantId,
          rfidUid: uid,
          amount: amountNum,
          itemSummary: selectedItemSummary ?? undefined,
        });

        const formattedBal = remainingBalance.toFixed(2);
        const matchedCard = TEST_RFID_CARDS.find((c) => c.uid === uid);
        const cleanStudentName = matchedCard
          ? matchedCard.label.replace(/^\d+\.\s*/, '').replace(/\s*\([^)]*\)$/, '')
          : undefined;
        lastChargedRef.current = { uid, at: Date.now() };
        setKnownBalances((prev) => ({ ...prev, [uid]: formattedBal }));
        setSuccessData({
          amount: record.amount,
          walletBalance: formattedBal,
          mode: 'OFFLINE',
          itemSummary: selectedItemSummary ?? undefined,
          studentName: cleanStudentName,
          rfidUid: uid,
          paidAt: record.createdAt,
        });
        setAmount('');
        setRfidUid('');
        onClearItemSummary?.();
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'เกิดข้อผิดพลาดโหมด Offline';
        Alert.alert('ชำระเงินแบบ Offline ไม่สำเร็จ', message);
      } finally {
        chargingRef.current = false;
        setLoading(false);
      }
    } else {
      try {
        const res = await merchantApi.processOnlinePayment({
          rfidUid: uid,
          amount: amountNum.toFixed(2),
          itemSummary: selectedItemSummary ?? undefined,
        });

        const balNum = parseFloat(res.walletBalance);
        if (!isNaN(balNum)) {
          offlineStorage.updateCachedBalance(uid, balNum);
        }
        lastChargedRef.current = { uid, at: Date.now() };
        setKnownBalances((prev) => ({ ...prev, [uid]: res.walletBalance }));
        const matchedCard = TEST_RFID_CARDS.find((c) => c.uid === uid);
        const cleanStudentName = matchedCard
          ? matchedCard.label.replace(/^\d+\.\s*/, '').replace(/\s*\([^)]*\)$/, '')
          : undefined;
        setSuccessData({
          amount: res.amount,
          walletBalance: res.walletBalance,
          mode: 'ONLINE',
          itemSummary: selectedItemSummary ?? res.itemSummary,
          studentName: cleanStudentName,
          rfidUid: uid,
          receiptNumber: res.receiptNumber,
          paidAt: res.createdAt,
        });
        setAmount('');
        setRfidUid('');
        onClearItemSummary?.();
        if (onPaymentSuccess) {
          onPaymentSuccess({
            ...res,
            rfidUid: uid,
            studentName: cleanStudentName,
            itemSummary: selectedItemSummary ?? res.itemSummary,
          });
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'ชำระเงินไม่สำเร็จ';
        Alert.alert('การชำระเงินถูกปฏิเสธ', message);
      } finally {
        chargingRef.current = false;
        setLoading(false);
      }
    }
  }

  function handleSelectScannedCard(uid: string) {
    setRfidUid(uid);
    setScanModalVisible(false);
    void playScanBeep();
    const currentAmt = parseFloat(amountRef.current);
    if (!isNaN(currentAmt) && currentAmt > 0) {
      void handleCharge(uid, amountRef.current);
    } else {
      showCooldownWarning('กรุณาระบุจำนวนเงินก่อนเลือกบัตร');
    }
  }

  if (successData !== null) {
    const paidDate = new Date(successData.paidAt);
    const timeText = isNaN(paidDate.getTime())
      ? '-'
      : paidDate.toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });

    return (
      <View style={{ flex: 1, backgroundColor: '#EEF4FF' }}>
        {/* Full-Page Top Bar */}
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#FFFFFF',
            paddingHorizontal: 16,
            paddingTop: topInset + 14,
            paddingBottom: 14,
            borderBottomWidth: 1,
            borderBottomColor: '#E2E8F0',
          }}
        >
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A' }}>
            สรุปรายการชำระเงิน
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 16, paddingBottom: 28, gap: 14 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Success Hero Card */}
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 20,
              paddingTop: 18,
              paddingBottom: 22,
              paddingHorizontal: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#E2E8F0',
            }}
          >
            <Image
              source={require('../../assets/vendor-thank-you.png')}
              style={{ width: 170, height: 170, marginBottom: 6 }}
              resizeMode="contain"
            />
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#DCFCE7',
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 999,
                marginBottom: 8,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#15803D' }}>
                ✓ ชำระเงินสำเร็จ • ขอบคุณครับ/ค่ะ
              </Text>
            </View>
            <Text style={[styles.successAmount, { marginBottom: 4 }]}>
              ฿{parseFloat(successData.amount).toFixed(2)}
            </Text>
            <Text style={[styles.successModeNote, { marginBottom: 0 }]}>
              {successData.mode === 'OFFLINE'
                ? 'บันทึกรายการแบบออฟไลน์รอซิงก์แล้ว'
                : 'ตัดเงินจากระบบเรียบร้อยแล้ว'}
            </Text>
          </View>

          {/* Details Card */}
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 20,
              padding: 18,
              borderWidth: 1,
              borderColor: '#E2E8F0',
              gap: 14,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }}>
              รายละเอียดการสั่งซื้อ
            </Text>

            <View
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: 12,
                padding: 12,
                borderWidth: 1,
                borderColor: '#E2E8F0',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#64748B', marginBottom: 4 }}>
                รายการที่ซื้อ
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: '#0F172A', lineHeight: 22 }}>
                {successData.itemSummary?.trim() ? successData.itemSummary : 'ไม่ระบุรายการอาหาร'}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingVertical: 4,
                borderBottomWidth: 1,
                borderBottomColor: '#F1F5F9',
              }}
            >
              <Text style={{ fontSize: 14, color: '#64748B', fontWeight: '600' }}>ผู้ชำระ / บัตร</Text>
              <Text
                style={{ fontSize: 14, color: '#0F172A', fontWeight: '700', maxWidth: '62%' }}
                numberOfLines={1}
              >
                {successData.studentName ?? successData.rfidUid ?? '-'}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingVertical: 4,
                borderBottomWidth: 1,
                borderBottomColor: '#F1F5F9',
              }}
            >
              <Text style={{ fontSize: 14, color: '#64748B', fontWeight: '600' }}>เวลาที่ชำระ</Text>
              <Text style={{ fontSize: 14, color: '#0F172A', fontWeight: '700' }}>{timeText}</Text>
            </View>

            {successData.receiptNumber ? (
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 4,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F1F5F9',
                }}
              >
                <Text style={{ fontSize: 14, color: '#64748B', fontWeight: '600' }}>เลขที่ใบเสร็จ</Text>
                <Text style={{ fontSize: 13, color: '#334155', fontWeight: '700' }}>
                  {successData.receiptNumber}
                </Text>
              </View>
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#EFF6FF',
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 14,
                borderWidth: 1,
                borderColor: '#BFDBFE',
                marginTop: 2,
              }}
            >
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E3A8A' }}>
                ยอดเงินคงเหลือในบัตร
              </Text>
              <Text style={{ fontSize: 22, fontWeight: '800', color: '#1D4ED8' }}>
                ฿{parseFloat(successData.walletBalance).toFixed(2)}
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Bottom Sticky Done Button */}
        <View
          style={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: Math.max(16, bottomInset + 8),
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: '#E2E8F0',
          }}
        >
          <TouchableOpacity
            style={styles.successOkBtn}
            onPress={() => setSuccessData(null)}
            activeOpacity={0.85}
          >
            <Text style={styles.successOkText}>เสร็จสิ้น</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      bounces={false}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="always"
    >
      {/* Hidden-width always-focused HID RFID reader input (no soft keyboard popup) */}
      <TextInput
        ref={scannerInputRef}
        style={styles.hiddenScannerInput}
        value={scanBuffer}
        onChangeText={handleScannerChange}
        onSubmitEditing={() => commitScannedUid(latestBufferRef.current)}
        onBlur={() => {
          if (!isModalOpen) {
            setTimeout(() => scannerInputRef.current?.focus(), 60);
          }
        }}
        autoFocus={!isModalOpen}
        showSoftInputOnFocus={false}
        editable={!isModalOpen}
        blurOnSubmit={false}
        autoCapitalize="characters"
        autoCorrect={false}
        keyboardType={Platform.OS === 'ios' ? 'ascii-capable' : 'visible-password'}
        caretHidden
      />

      {/* Card 1: Wallet Balance & Direct RFID Scan Box */}
      <View style={styles.balanceCard}>
        <TouchableOpacity
          style={styles.balanceLeft}
          onPress={() => setScanModalVisible(true)}
          activeOpacity={0.75}
        >
          <WalletBadgeIcon />
          <View style={styles.balanceTextWrap}>
            <Text style={styles.balanceLabel}>ยอดคงเหลือในบัตร</Text>
            <Text style={styles.balanceValue} numberOfLines={1} adjustsFontSizeToFit>
              {activeBalanceText !== null
                ? `฿${parseFloat(activeBalanceText).toFixed(2)}`
                : '฿--.--'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cardNumberBox}
          onPress={() => scannerInputRef.current?.focus()}
          onLongPress={() => {
            setManualUidDraft(rfidUid);
            setManualModalVisible(true);
          }}
          activeOpacity={0.8}
        >
          <View style={styles.cardNumberHeader}>
            <View style={styles.personIcon}>
              <View style={styles.personHead} />
              <View style={styles.personBody} />
            </View>
            <Text style={styles.cardNumberTitle} numberOfLines={1}>
              {(() => {
                if (!normalizedUid) return 'บัตรเลขที่';
                const matched = TEST_RFID_CARDS.find((c) => c.uid === normalizedUid);
                if (!matched) return 'บัตรเลขที่';
                return matched.label.replace(/^\d+\.\s*/, '').replace(/\s*\([^)]*\)$/, '');
              })()}
            </Text>
            {normalizedUid !== '' && (
              <TouchableOpacity
                style={styles.clearUidBtn}
                onPress={() => {
                  setRfidUid('');
                  scannerInputRef.current?.focus();
                }}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Text style={styles.clearUidText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text
            style={normalizedUid ? styles.cardNumberUidText : styles.cardNumberPlaceholder}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {normalizedUid || 'รอสแกนบัตร...'}
          </Text>
        </TouchableOpacity>
      </View>

      {cooldownNotice ? (
        <View style={styles.cooldownBanner}>
          <Text style={styles.cooldownBannerText}>{cooldownNotice}</Text>
        </View>
      ) : null}

      {/* Selected Menu Summary Banner (if coming from MenuScreen) */}
      {selectedItemSummary ? (
        <View style={styles.selectedMenuBanner}>
          <View style={styles.selectedMenuTextWrap}>
            <Text style={styles.selectedMenuLabel}>รายการอาหารที่เลือก:</Text>
            <Text style={styles.selectedMenuValue} numberOfLines={2}>
              {selectedItemSummary}
            </Text>
          </View>
          {onClearItemSummary ? (
            <TouchableOpacity
              style={styles.selectedMenuClearBtn}
              onPress={onClearItemSummary}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.selectedMenuClearText}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* Amount Input Card */}
      <View style={styles.amountCard}>
        <View style={styles.amountHeaderRow}>
          <Text style={styles.amountCardTitle}>กรอกจำนวนเงิน</Text>
          <View style={styles.currencyBadge}>
            <Text style={styles.currencyBadgeText}>บาท</Text>
          </View>
        </View>

        <View style={styles.amountWell}>
          <Text style={styles.amountDisplay} numberOfLines={1} adjustsFontSizeToFit>
            {amount ? amount : '0.00'}
          </Text>
        </View>
      </View>

      {/* 3x4 Numpad */}
      <View style={styles.keypad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((key) => {
          const isClear = key === 'C';
          const isBackspace = key === '⌫';
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.key,
                isClear && styles.clearKey,
                isBackspace && styles.backspaceKey,
              ]}
              onPress={() => handleKeyPress(key)}
              activeOpacity={0.65}
            >
              {isClear ? (
                <Text style={styles.clearKeyText}>ล้าง</Text>
              ) : isBackspace ? (
                <Text style={styles.backspaceText}>⌫</Text>
              ) : (
                <Text style={styles.keyText}>{key}</Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Auto-charge Loading Indicator */}
      {loading && (
        <View style={[styles.chargeButton, styles.chargeButtonDisabled]}>
          <View style={styles.chargeBtnInner}>
            <ActivityIndicator color="#FFFFFF" />
            <Text style={styles.chargeButtonText}>กำลังตัดเงินจากบัตร...</Text>
          </View>
        </View>
      )}

      {/* Scan Card Selector Modal */}
      <Modal
        visible={scanModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setScanModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>สแกนบัตร RFID นักเรียน</Text>
            <Text style={styles.modalSubtitle}>เลือกบัตรจำลองที่ต้องการแตะชำระเงิน</Text>

            {TEST_RFID_CARDS.map((c) => {
              const selected = rfidUid === c.uid;
              const bal =
                knownBalances[c.uid] ??
                (offlineStorage.getCachedBalance(c.uid)?.toFixed(2) ?? '0.00');
              return (
                <TouchableOpacity
                  key={c.uid}
                  style={[styles.cardOptionRow, selected && styles.cardOptionRowActive]}
                  onPress={() => handleSelectScannedCard(c.uid)}
                >
                  <View style={styles.cardOptionLeft}>
                    <Text style={styles.cardOptionName}>{c.label}</Text>
                    <Text style={styles.cardOptionUid}>{c.uid}</Text>
                  </View>
                  <Text style={styles.cardOptionBal}>฿{bal}</Text>
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setScanModalVisible(false)}
            >
              <Text style={styles.modalCloseText}>ปิด</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Manual Fallback Modal (long press card box) */}
      <Modal
        visible={manualModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setManualModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>กรอกเลขบัตร RFID</Text>
            <Text style={styles.modalSubtitle}>พิมพ์หรือวางรหัสบัตรด้วยตนเอง</Text>

            <TextInput
              style={styles.manualInput}
              value={manualUidDraft}
              onChangeText={setManualUidDraft}
              placeholder="เช่น E280F3020000000145A58291"
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus
            />

            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setManualModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={() => {
                  const trimmed = manualUidDraft.trim().toUpperCase();
                  setManualModalVisible(false);
                  if (trimmed) {
                    setRfidUid(trimmed);
                    const currentAmt = parseFloat(amountRef.current);
                    if (!isNaN(currentAmt) && currentAmt > 0) {
                      void handleCharge(trimmed, amountRef.current);
                    } else {
                      showCooldownWarning('กรุณาระบุจำนวนเงินก่อนกรอกบัตร');
                    }
                  }
                }}
              >
                <Text style={styles.modalConfirmText}>ตกลง</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#EEF4FF',
  },
  hiddenScannerInput: {
    position: 'absolute',
    top: 8,
    left: 14,
    width: 120,
    height: 32,
    opacity: 0.02,
  },
  container: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  balanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  balanceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  walletHalo: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletCardPeek: {
    position: 'absolute',
    top: 7,
    width: 28,
    height: 16,
    borderRadius: 4,
    backgroundColor: '#FCD34D',
    alignItems: 'center',
    justifyContent: 'flex-start',
    transform: [{ rotate: '-8deg' }],
  },
  walletStar: {
    fontSize: 9,
    color: '#FFFFFF',
    lineHeight: 11,
  },
  walletBody: {
    marginTop: 8,
    width: 38,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'flex-end',
    shadowColor: '#1E40AF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
  },
  walletFlap: {
    width: 15,
    height: 12,
    backgroundColor: '#1D4ED8',
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    justifyContent: 'center',
    paddingLeft: 4,
  },
  walletClasp: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  balanceTextWrap: {
    flexShrink: 1,
  },
  balanceLabel: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  balanceValue: {
    fontSize: 27,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 1,
  },
  cardNumberBox: {
    backgroundColor: '#EFF5FF',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 10,
    width: '45%',
    borderWidth: 1,
    borderColor: '#E0EBFF',
  },
  cardNumberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  personIcon: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personHead: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563EB',
    marginBottom: 1,
  },
  personBody: {
    width: 10,
    height: 5,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    backgroundColor: '#2563EB',
  },
  cardNumberTitle: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
    flex: 1,
  },
  clearUidBtn: {
    paddingHorizontal: 4,
  },
  clearUidText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
  },
  cardNumberUidText: {
    fontSize: 10.5,
    color: '#0F172A',
    fontWeight: '700',
  },
  cardNumberPlaceholder: {
    fontSize: 11.5,
    color: '#94A3B8',
    fontWeight: '600',
  },
  amountCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  amountHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  amountCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  currencyBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  currencyBadgeText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  amountWell: {
    backgroundColor: '#F3F6FB',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountDisplay: {
    fontSize: 38,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.5,
  },
  keypad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  key: {
    width: '31.5%',
    height: 50,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  keyText: {
    fontSize: 23,
    fontWeight: '700',
    color: '#0F172A',
  },
  clearKey: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
  },
  clearKeyText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#DC2626',
  },
  backspaceKey: {
    backgroundColor: '#E8EFFA',
    borderColor: '#CBD5E1',
  },
  backspaceText: {
    fontSize: 25,
    fontWeight: '600',
    color: '#0F2B6B',
  },
  chargeButton: {
    marginTop: 2,
    backgroundColor: '#1E64EE',
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  chargeButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  chargeBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1E64EE',
  },
  chargeButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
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
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 12,
  },
  cardOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
  },
  cardOptionRowActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
  },
  cardOptionLeft: {
    flexShrink: 1,
  },
  cardOptionName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardOptionUid: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  cardOptionBal: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  modalCloseBtn: {
    marginTop: 6,
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#334155',
    fontWeight: '700',
  },
  manualInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  modalActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  modalCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: {
    color: '#475569',
    fontWeight: '600',
  },
  modalConfirmBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#1E64EE',
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  successModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    alignItems: 'center',
  },
  successIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  successIconText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  successAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#10B981',
    marginVertical: 4,
  },
  successBalance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  successModeNote: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 16,
  },
  successOkBtn: {
    width: '100%',
    backgroundColor: '#1E64EE',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  successOkText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  selectedMenuBanner: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectedMenuTextWrap: {
    flex: 1,
  },
  selectedMenuLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  selectedMenuValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E3A8A',
    marginTop: 1,
  },
  selectedMenuClearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedMenuClearText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  cooldownBanner: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cooldownBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
});
