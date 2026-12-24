import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { merchantApi } from '../api/merchant-api';
import { BankLogoBadge } from '../components/BankLogoBadge';
import {
  MerchantWalletDailyItem,
  MerchantWalletLedgerItem,
  MerchantWalletOverviewResponse,
  PaymentResponse,
} from '../types';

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

interface SummaryScreenProps {
  merchantId: number;
  recentPayments?: PaymentResponse[];
  isOffline?: boolean;
}

function formatMoney(value: number): string {
  return value.toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TrendChartIcon() {
  return (
    <View style={styles.trendBox}>
      <View style={styles.trendBars}>
        <View style={[styles.trendBar, { height: 7 }]} />
        <View style={[styles.trendBar, { height: 11 }]} />
        <View style={[styles.trendBar, { height: 15 }]} />
      </View>
      <Text style={styles.trendArrow}>↗</Text>
    </View>
  );
}

function WhiteWalletIcon() {
  return (
    <View style={styles.whiteWallet}>
      <View style={styles.whiteWalletTop} />
      <View style={styles.whiteWalletClasp}>
        <View style={styles.whiteWalletDot} />
      </View>
    </View>
  );
}

function CoinStackIcon() {
  return (
    <View style={styles.coinWrap}>
      <View style={[styles.coinDisc, { top: 0 }]} />
      <View style={[styles.coinDisc, { top: 4 }]} />
      <View style={[styles.coinDisc, { top: 8 }]} />
    </View>
  );
}

export function SummaryScreen({
  merchantId,
  recentPayments = [],
  isOffline = false,
}: SummaryScreenProps) {
  const insets = useSafeAreaInsets();
  const [infoVisible, setInfoVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [overview, setOverview] = useState<MerchantWalletOverviewResponse | null>(null);
  const [dailyItems, setDailyItems] = useState<MerchantWalletDailyItem[]>([]);
  const [allLedgerItems, setAllLedgerItems] = useState<MerchantWalletLedgerItem[]>([]);
  const [selectedDailyItem, setSelectedDailyItem] = useState<MerchantWalletDailyItem | null>(null);
  const [historyPageVisible, setHistoryPageVisible] = useState(false);
  const [payoutModalVisible, setPayoutModalVisible] = useState(false);
  const [bankDropdownOpen, setBankDropdownOpen] = useState(false);
  const [draftBankName, setDraftBankName] = useState('');
  const [draftAccountNumber, setDraftAccountNumber] = useState('');
  const [draftAccountName, setDraftAccountName] = useState('');
  const [savingPayout, setSavingPayout] = useState(false);

  function openPayoutEditor() {
    setDraftBankName(overview?.payoutAccount.bankName ?? '');
    setDraftAccountNumber(overview?.payoutAccount.accountNumber ?? '');
    setDraftAccountName(overview?.payoutAccount.accountName ?? '');
    setPayoutModalVisible(true);
  }

  async function handleSavePayoutAccount() {
    if (!draftBankName.trim() || !draftAccountNumber.trim()) {
      Alert.alert('ข้อมูลไม่ครบ', 'กรุณาเลือกธนาคาร/พร้อมเพย์ และกรอกเลขที่บัญชี');
      return;
    }
    setSavingPayout(true);
    try {
      const updated = await merchantApi.updatePayoutAccount({
        bankName: draftBankName.trim(),
        accountNumber: draftAccountNumber.trim(),
        accountName: draftAccountName.trim(),
      });
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              payoutAccount: updated,
            }
          : prev,
      );
      setPayoutModalVisible(false);
      Alert.alert('บันทึกสำเร็จ', 'อัปเดตบัญชีรับโอนเงินเรียบร้อยแล้ว (ซิงก์กับหน้า Admin แล้ว)');
    } catch (err: unknown) {
      Alert.alert(
        'เกิดข้อผิดพลาด',
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลบัญชีได้',
      );
    } finally {
      setSavingPayout(false);
    }
  }

  const loadWalletData = useCallback(
    async (isPullRefresh = false) => {
      if (isOffline) {
        setErrorMsg(null);
        return;
      }
      if (isPullRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMsg(null);
      try {
        const [walletRes, txRes] = await Promise.all([
          merchantApi.getWalletOverview(),
          merchantApi.getWalletTransactions(),
        ]);
        setOverview(walletRes);
        setDailyItems(txRes.dailyItems.slice(0, 20));
        setAllLedgerItems(txRes.items ?? []);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลบัญชีกลางได้',
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isOffline],
  );

  useEffect(() => {
    void loadWalletData(false);
  }, [loadWalletData, recentPayments.length]);

  const localSales = recentPayments.reduce((acc, p) => acc + parseFloat(p.amount), 0);
  const todaySales = overview ? overview.wallet.todaySales : localSales;
  const todayTxCount = overview ? overview.wallet.todayTxCount : recentPayments.length;
  const availableBalance = overview ? overview.wallet.availableBalance : localSales;

  const scheduleText = isOffline
    ? 'โหมดออฟไลน์ — แสดงยอดขายเฉพาะในเครื่อง'
    : overview
      ? overview.schedule.enforceWithdrawWindow
        ? overview.schedule.isWithdrawWindowOpen
          ? `เปิดให้เบิกเงินวันนี้ (วันที่ ${overview.schedule.withdrawStartDay}-${overview.schedule.withdrawEndDay})`
          : `นอกรอบเบิกเงิน (เปิดวันที่ ${overview.schedule.withdrawStartDay}-${overview.schedule.withdrawEndDay})`
        : 'เบิกเงินได้ทุกวันตามรอบบัญชีโรงเรียน'
      : 'กำลังเชื่อมต่อข้อมูลบัญชีกลาง...';

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadWalletData(true)}
          colors={['#1E5EEA']}
        />
      }
    >
      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>
            เชื่อมต่อบัญชีกลางไม่สำเร็จ: {errorMsg}
          </Text>
        </View>
      ) : null}

      {/* Main Central Wallet Hero Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroGlowCircle} />
        <View style={styles.heroRays}>
          <View style={[styles.heroRay, { transform: [{ rotate: '-35deg' }] }]} />
          <View style={[styles.heroRay, { transform: [{ rotate: '-10deg' }], marginTop: 4 }]} />
          <View style={[styles.heroRay, { transform: [{ rotate: '15deg' }], marginTop: 6 }]} />
        </View>

        <Text style={styles.heroSubtitle}>
          {overview ? 'ยอดเงินคงเหลือในบัญชีกลาง (บาท)' : 'ยอดขายในรอบล่าสุด (บาท)'}
        </Text>

        <View style={styles.heroAmountRow}>
          <WhiteWalletIcon />
          <Text style={styles.heroAmount}>฿{formatMoney(availableBalance)}</Text>
        </View>
      </View>

      {/* Calculation Breakdown Card */}
      <View style={styles.detailCard}>
        <View style={styles.detailHeader}>
          <View style={styles.detailHeaderLeft}>
            <View style={styles.docBadge}>
              <View style={styles.docLine} />
              <View style={[styles.docLine, { width: 7 }]} />
            </View>
            <Text style={styles.detailTitle}>รายละเอียดบัญชีกลาง (Wallet Summary)</Text>
          </View>

          <TouchableOpacity
            style={styles.infoIconBtn}
            onPress={() => setInfoVisible(true)}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.infoIconText}>i</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.headerDivider} />

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>ยอดขายวันนี้ ({todayTxCount} รายการ):</Text>
          <Text style={styles.detailVal}>฿{formatMoney(todaySales)}</Text>
        </View>

        {overview ? (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>ยอดขายสะสมทั้งหมด:</Text>
              <Text style={styles.detailVal}>฿{formatMoney(overview.wallet.totalSales)}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>ยอดที่เบิก/โอนออกไปแล้ว:</Text>
              <Text style={[styles.detailVal, styles.deductVal]}>
                -฿{formatMoney(overview.wallet.totalWithdrawn)}
              </Text>
            </View>
          </>
        ) : null}

        <View style={styles.netHighlightRow}>
          <View style={styles.netLabelWrap}>
            <CoinStackIcon />
            <Text style={styles.totalLabel}>
              {overview ? 'ยอดคงเหลือเบิกได้:' : 'ยอดขายสุทธิในเครื่อง:'}
            </Text>
          </View>
          <Text style={styles.totalVal}>฿{formatMoney(availableBalance)}</Text>
        </View>
      </View>

      {/* Payout Account Card */}
      <View style={styles.detailCard}>
        <View style={styles.detailHeader}>
          <Text style={styles.detailTitle}>บัญชีรับโอนเงินของร้าน</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {overview?.merchant.stallCode ? (
              <View style={styles.stallBadge}>
                <Text style={styles.stallBadgeText}>ล็อค {overview.merchant.stallCode}</Text>
              </View>
            ) : null}
            {!isOffline && overview ? (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={openPayoutEditor}
                style={{
                  backgroundColor: '#EFF6FF',
                  borderWidth: 1,
                  borderColor: '#BFDBFE',
                  borderRadius: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#1D4ED8' }}>
                  {overview.payoutAccount.accountNumber ? 'แก้ไข' : 'เพิ่มบัญชี'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
        <View style={styles.headerDivider} />
        {overview?.payoutAccount.accountNumber ? (
          <View style={styles.payoutBox}>
            <BankLogoBadge
              bankName={overview.payoutAccount.bankName || ''}
              size={42}
            />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.payoutBank}>
                {overview.payoutAccount.bankName || 'ธนาคาร / พร้อมเพย์'}
              </Text>
              <Text style={styles.payoutAccNum}>{overview.payoutAccount.accountNumber}</Text>
              {overview.payoutAccount.accountName ? (
                <Text style={styles.payoutAccName}>
                  ชื่อบัญชี: {overview.payoutAccount.accountName}
                </Text>
              ) : null}
            </View>
          </View>
        ) : (
          <Text style={styles.payoutEmpty}>
            {overview
              ? 'ยังไม่ได้ผูกบัญชีธนาคารสำหรับโอนเงิน (กดปุ่ม "เพิ่มบัญชี" ด้านบนเพื่อกรอกได้เอง)'
              : 'เชื่อมต่ออินเทอร์เน็ตเพื่อตรวจสอบข้อมูลบัญชีรับโอน'}
          </Text>
        )}

        {/* Payout Account Edit Modal */}
        <Modal
          visible={payoutModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setPayoutModalVisible(false)}
        >
          <KeyboardAvoidingView
            style={{
              flex: 1,
              backgroundColor: 'rgba(15, 23, 42, 0.5)',
              justifyContent: 'center',
              padding: 18,
            }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 18,
                padding: 18,
              }}
            >
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 12 }}>
                บัญชีรับโอนเงินของร้าน
              </Text>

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
                  {draftBankName ? <BankLogoBadge bankName={draftBankName} size={22} /> : null}
                  <Text
                    style={{
                      fontSize: 14,
                      color: draftBankName ? '#0F172A' : '#94A3B8',
                      fontWeight: draftBankName ? '600' : '400',
                      flex: 1,
                    }}
                    numberOfLines={1}
                  >
                    {draftBankName || 'เลือกธนาคารหรือพร้อมเพย์'}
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
                value={draftAccountNumber}
                onChangeText={setDraftAccountNumber}
                placeholder="เช่น 123-4-56789-0"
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
                  marginBottom: 14,
                }}
                value={draftAccountName}
                onChangeText={setDraftAccountName}
                placeholder="เช่น ป้าแดง ใจดี"
              />

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => setPayoutModalVisible(false)}
                  activeOpacity={0.8}
                  style={{
                    flex: 1,
                    backgroundColor: '#F1F5F9',
                    borderRadius: 12,
                    paddingVertical: 11,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#475569', fontSize: 14, fontWeight: '700' }}>ยกเลิก</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => void handleSavePayoutAccount()}
                  disabled={savingPayout}
                  activeOpacity={0.85}
                  style={{
                    flex: 1.4,
                    backgroundColor: '#13429D',
                    borderRadius: 12,
                    paddingVertical: 11,
                    alignItems: 'center',
                  }}
                >
                  {savingPayout ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
                      บันทึกบัญชี
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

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
            style={{
              flex: 1,
              backgroundColor: 'rgba(15, 23, 42, 0.5)',
              justifyContent: 'center',
              padding: 18,
            }}
          >
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 18,
                padding: 16,
                maxHeight: '70%',
              }}
              onStartShouldSetResponder={() => true}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 10 }}>
                เลือกธนาคาร / พร้อมเพย์
              </Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                {BANK_OPTIONS.map((option) => {
                  const selected = draftBankName === option;
                  return (
                    <TouchableOpacity
                      key={option}
                      activeOpacity={0.75}
                      onPress={() => {
                        setDraftBankName(option);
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
      </View>

      {/* Recent History Card */}
      <View style={styles.detailCard}>
        <View style={styles.detailHeader}>
          <Text style={styles.detailTitle}>ประวัติรายการล่าสุด</Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setHistoryPageVisible(true)}
            style={styles.seeAllLink}
          >
            <Text style={styles.seeAllLinkText}>ดูทั้งหมด</Text>
            <Text style={styles.seeAllChevron}>›</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.headerDivider} />

        {dailyItems.length === 0 ? (
          <Text style={styles.payoutEmpty}>
            {isOffline
              ? 'ไม่แสดงประวัติบัญชีกลางขณะออฟไลน์'
              : 'ยังไม่มีประวัติรายการในบัญชีกลาง'}
          </Text>
        ) : (
          <>
            <View style={styles.ledgerList}>
              {dailyItems.slice(0, 4).map((item) => {
                const isSale = item.entryType === 'DAILY_SALE';
                const isWithdraw = item.entryType === 'WITHDRAW';
                const badgeLabel = isSale
                  ? 'ยอดขายรายวัน'
                  : isWithdraw
                    ? item.payoutMethod === 'BANK_TRANSFER'
                      ? 'เบิกเงิน (โอนธนาคาร)'
                      : 'เบิกเงิน (เงินสด)'
                    : 'หักค่าเช่าล็อค';
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.ledgerRow}
                    activeOpacity={isSale ? 0.7 : 1}
                    disabled={!isSale}
                    onPress={() => {
                      if (isSale) setSelectedDailyItem(item);
                    }}
                  >
                    <View style={styles.ledgerLeft}>
                      {!isSale && (
                        <View
                          style={[
                            styles.ledgerBadge,
                            isWithdraw ? styles.badgeWithdraw : styles.badgeRent,
                          ]}
                        >
                          <Text
                            style={[
                              styles.ledgerBadgeText,
                              isWithdraw ? styles.badgeWithdrawText : styles.badgeRentText,
                            ]}
                          >
                            {badgeLabel}
                          </Text>
                        </View>
                      )}
                      <Text style={styles.ledgerNote} numberOfLines={1}>
                        {item.note || '-'}
                      </Text>
                      <Text style={styles.ledgerDate}>{formatDateTime(item.createdAt)}</Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text
                        style={[
                          styles.ledgerAmount,
                          isSale ? styles.amountPositive : styles.amountNegative,
                        ]}
                      >
                        {isSale ? '+' : '-'}฿{formatMoney(item.amount)}
                      </Text>
                      {isSale ? (
                        <Text style={{ fontSize: 18, color: '#94A3B8', fontWeight: '600' }}>›</Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.viewAllHistoryBtn}
              activeOpacity={0.75}
              onPress={() => setHistoryPageVisible(true)}
            >
              <Text style={styles.viewAllHistoryText}>ดูประวัติทั้งหมด</Text>
              <Text style={styles.viewAllHistoryChevron}>›</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Full History Page */}
      <Modal
        visible={historyPageVisible}
        animationType="none"
        presentationStyle="fullScreen"
        onRequestClose={() => setHistoryPageVisible(false)}
      >
        <View style={styles.fullPage}>
          <StatusBar barStyle="dark-content" />
          <View
            style={[
              styles.fullPageHeader,
              { paddingTop: Platform.OS === 'ios' ? Math.max(insets.top, 14) + 8 : 14 },
            ]}
          >
            <TouchableOpacity
              onPress={() => setHistoryPageVisible(false)}
              style={styles.fullPageBackBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.75}
              accessibilityLabel="ย้อนกลับ"
            >
              <Text style={styles.fullPageBackText}>←</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.fullPageTitle}>ประวัติรายการทั้งหมด</Text>
              <Text style={styles.fullPageSubtitle}>ทั้งหมด {dailyItems.length} รายการ</Text>
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 10,
              paddingBottom: Math.max(insets.bottom, 20) + 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            {dailyItems.length === 0 ? (
              <Text style={styles.payoutEmpty}>
                {isOffline
                  ? 'ไม่แสดงประวัติบัญชีกลางขณะออฟไลน์'
                  : 'ยังไม่มีประวัติรายการในบัญชีกลาง'}
              </Text>
            ) : (
              dailyItems.map((item) => {
                const isSale = item.entryType === 'DAILY_SALE';
                const isWithdraw = item.entryType === 'WITHDRAW';
                const badgeLabel = isSale
                  ? 'ยอดขายรายวัน'
                  : isWithdraw
                    ? item.payoutMethod === 'BANK_TRANSFER'
                      ? 'เบิกเงิน (โอนธนาคาร)'
                      : 'เบิกเงิน (เงินสด)'
                    : 'หักค่าเช่าล็อค';
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.ledgerRow}
                    activeOpacity={isSale ? 0.7 : 1}
                    disabled={!isSale}
                    onPress={() => {
                      if (isSale) setSelectedDailyItem(item);
                    }}
                  >
                    <View style={styles.ledgerLeft}>
                      {!isSale && (
                        <View
                          style={[
                            styles.ledgerBadge,
                            isWithdraw ? styles.badgeWithdraw : styles.badgeRent,
                          ]}
                        >
                          <Text
                            style={[
                              styles.ledgerBadgeText,
                              isWithdraw ? styles.badgeWithdrawText : styles.badgeRentText,
                            ]}
                          >
                            {badgeLabel}
                          </Text>
                        </View>
                      )}
                      <Text style={styles.ledgerNote} numberOfLines={1}>
                        {item.note || '-'}
                      </Text>
                      <Text style={styles.ledgerDate}>{formatDateTime(item.createdAt)}</Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text
                        style={[
                          styles.ledgerAmount,
                          isSale ? styles.amountPositive : styles.amountNegative,
                        ]}
                      >
                        {isSale ? '+' : '-'}฿{formatMoney(item.amount)}
                      </Text>
                      {isSale ? (
                        <Text style={{ fontSize: 18, color: '#94A3B8', fontWeight: '600' }}>›</Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Daily Sales Detail Page (Full Screen) */}
      <Modal
        visible={selectedDailyItem !== null}
        animationType="none"
        presentationStyle="fullScreen"
        onRequestClose={() => setSelectedDailyItem(null)}
      >
        <View style={styles.fullPage}>
          <StatusBar barStyle="dark-content" />
          <View
            style={[
              styles.fullPageHeader,
              { paddingTop: Platform.OS === 'ios' ? Math.max(insets.top, 14) + 8 : 14 },
            ]}
          >
            <TouchableOpacity
              onPress={() => setSelectedDailyItem(null)}
              style={styles.fullPageBackBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.75}
              accessibilityLabel="ย้อนกลับ"
            >
              <Text style={styles.fullPageBackText}>←</Text>
            </TouchableOpacity>
            <View style={{ flex: 1 }}>
              <Text style={styles.fullPageTitle} numberOfLines={1}>
                {selectedDailyItem?.note || 'รายละเอียดยอดขายรายวัน'}
              </Text>
              {selectedDailyItem ? (
                <Text style={styles.fullPageSubtitle}>
                  รวม +฿{formatMoney(selectedDailyItem.amount)} •{' '}
                  {formatDateTime(selectedDailyItem.createdAt)}
                </Text>
              ) : null}
            </View>
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 10,
              paddingBottom: Math.max(insets.bottom, 20) + 16,
            }}
            showsVerticalScrollIndicator={false}
          >
            {(() => {
              if (!selectedDailyItem) return null;
              const targetDay = new Date(selectedDailyItem.createdAt).toDateString();
              const daySales = allLedgerItems.filter(
                (tx) =>
                  tx.entryType === 'SALE' &&
                  new Date(tx.createdAt).toDateString() === targetDay,
              );
              if (daySales.length === 0) {
                return (
                  <Text style={{ color: '#64748B', textAlign: 'center', paddingVertical: 28 }}>
                    ไม่พบรายการย่อยของวันนี้
                  </Text>
                );
              }
              return daySales.map((tx) => (
                <View
                  key={tx.id}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: 1,
                    borderBottomColor: '#F1F5F9',
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#0F172A' }}>
                      {(tx.note || 'รายการขาย').replace(/\s*\(ONLINE\)/gi, '')}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                      {formatDateTime(tx.createdAt)}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#16A34A' }}>
                    +฿{formatMoney(tx.amount)}
                  </Text>
                </View>
              ));
            })()}
          </ScrollView>
        </View>
      </Modal>

      {/* Merchant Profile Card */}
      <View style={styles.merchantCard}>
        <Text style={styles.merchantLabel}>
          รหัสร้านค้า: {overview?.merchant.merchantCode ?? `#${merchantId}`}
        </Text>
        <Text style={styles.merchantSub}>สถานะบัญชี: เปิดใช้งานปกติ (Active)</Text>
      </View>

      {/* Settlement Info Modal */}
      <Modal
        visible={infoVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <View style={styles.modalInfoBadge}>
                <Text style={styles.modalInfoBadgeText}>i</Text>
              </View>
              <Text style={styles.modalTitle}>การทำงานของระบบบัญชีกลาง</Text>
            </View>
            <Text style={styles.modalBody}>
              1. ยอดขายทั้งหมดจากการสแกนจ่าย (ออนไลน์และออฟไลน์ที่ซิงก์แล้ว) จะเข้าบัญชีกลางอัตโนมัติ{'\n'}
              2. ระบบจะหักค่าเช่าล็อครายเดือนตามรอบบิลของโรงเรียน{'\n'}
              3. ยอดคงเหลือสามารถเบิกเป็นเงินสดหรือให้ฝ่ายบัญชีโอนเข้าบัญชีธนาคารที่ผูกไว้ได้ตามรอบที่โรงเรียนกำหนด
            </Text>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setInfoVisible(false)}
              activeOpacity={0.85}
            >
              <Text style={styles.modalCloseText}>รับทราบ</Text>
            </TouchableOpacity>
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
  container: {
    padding: 14,
    paddingBottom: 22,
    gap: 12,
  },
  titleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  trendBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trendBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2.5,
    marginTop: 8,
  },
  trendBar: {
    width: 4,
    borderRadius: 1.5,
    backgroundColor: '#2563EB',
  },
  trendArrow: {
    position: 'absolute',
    top: 3,
    right: 6,
    fontSize: 13,
    fontWeight: '900',
    color: '#1D4ED8',
  },
  titleTextWrap: {
    flexShrink: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF5FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 64,
    justifyContent: 'center',
  },
  todayText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorBannerText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '600',
  },
  heroCard: {
    backgroundColor: '#1E5EEA',
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    overflow: 'hidden',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  heroGlowCircle: {
    position: 'absolute',
    right: -30,
    bottom: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  heroRays: {
    position: 'absolute',
    top: 14,
    right: 16,
    flexDirection: 'row',
    gap: 4,
  },
  heroRay: {
    width: 10,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  heroSubtitle: {
    color: '#E0ECFF',
    fontSize: 13.5,
    fontWeight: '600',
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 10,
  },
  whiteWallet: {
    width: 40,
    height: 31,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  whiteWalletTop: {
    position: 'absolute',
    top: -4,
    left: 4,
    width: 24,
    height: 7,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  whiteWalletClasp: {
    width: 15,
    height: 13,
    backgroundColor: '#DBEAFE',
    borderTopLeftRadius: 6,
    borderBottomLeftRadius: 6,
    justifyContent: 'center',
    paddingLeft: 4,
  },
  whiteWalletDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1E5EEA',
  },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  clockCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockHand: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  heroBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600',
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
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '800',
  },
  docBadge: {
    width: 18,
    height: 20,
    borderRadius: 4,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    paddingHorizontal: 3.5,
    gap: 3,
  },
  docLine: {
    width: 10,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#FFFFFF',
  },
  detailTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginTop: 10,
    marginBottom: 6,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 8,
  },
  detailLabel: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '500',
    flexShrink: 1,
  },
  detailVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  deductVal: {
    color: '#DC2626',
  },
  netHighlightRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#EAF1FF',
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginVertical: 6,
  },
  netLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  coinWrap: {
    width: 16,
    height: 16,
  },
  coinDisc: {
    position: 'absolute',
    left: 1,
    width: 14,
    height: 6,
    borderRadius: 4,
    backgroundColor: '#2563EB',
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  totalLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  totalVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#16A34A',
  },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 2,
  },
  countLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCircleText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  stallBadge: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  stallBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  payoutBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  payoutBank: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  payoutAccNum: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.4,
  },
  payoutAccName: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '500',
  },
  payoutEmpty: {
    fontSize: 12.5,
    color: '#64748B',
    paddingVertical: 6,
  },
  historyCountText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  seeAllLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllLinkText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  seeAllChevron: {
    fontSize: 18,
    lineHeight: 19,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  viewAllHistoryBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 11,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  viewAllHistoryText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  viewAllHistoryChevron: {
    fontSize: 17,
    lineHeight: 18,
    fontWeight: '600',
    color: '#1E3A8A',
  },
  fullPage: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  fullPageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  fullPageBackBtn: {
    width: 36,
    height: 36,
    alignItems: 'flex-start',
    justifyContent: 'center',
    marginRight: 6,
  },
  fullPageBackText: {
    color: '#13429D',
    fontWeight: '700',
    fontSize: 24,
    lineHeight: 26,
  },
  fullPageTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  fullPageSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  ledgerList: {
    gap: 8,
    marginTop: 4,
  },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 8,
  },
  ledgerLeft: {
    flex: 1,
    gap: 2,
  },
  ledgerBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 2,
  },
  badgeSale: {
    backgroundColor: '#DCFCE7',
  },
  badgeWithdraw: {
    backgroundColor: '#DBEAFE',
  },
  badgeRent: {
    backgroundColor: '#FEF3C7',
  },
  ledgerBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeSaleText: {
    color: '#15803D',
  },
  badgeWithdrawText: {
    color: '#1D4ED8',
  },
  badgeRentText: {
    color: '#B45309',
  },
  ledgerNote: {
    fontSize: 12.5,
    color: '#0F172A',
    fontWeight: '600',
  },
  ledgerDate: {
    fontSize: 11,
    color: '#64748B',
  },
  ledgerAmount: {
    fontSize: 14,
    fontWeight: '800',
  },
  amountPositive: {
    color: '#16A34A',
  },
  amountNegative: {
    color: '#DC2626',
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
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  modalInfoBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalInfoBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    flexShrink: 1,
  },
  modalBody: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
    marginBottom: 16,
  },
  modalCloseBtn: {
    backgroundColor: '#1E64EE',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalCloseText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  merchantCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  merchantLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  merchantSub: {
    fontSize: 12,
    color: '#059669',
    fontWeight: '600',
    marginTop: 3,
  },
});
