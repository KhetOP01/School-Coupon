import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MerchantMenuItem } from '../types';

interface MenuScreenProps {
  merchantId: number;
  onSelectMenu: (itemSummary: string) => void;
  onGoToPos: () => void;
}

const DEFAULT_MENUS: MerchantMenuItem[] = [
  {
    id: 'kaphrao',
    name: 'กะเพรา',
    options: ['หมู', 'ไก่', 'ทะเล', 'หมูกรอบ'],
    allowCustomOption: true,
  },
  {
    id: 'fried-rice',
    name: 'ข้าวผัด',
    options: ['หมู', 'ไก่', 'ทะเล', 'หมูกรอบ'],
    allowCustomOption: true,
  },
  {
    id: 'noodle',
    name: 'ก๋วยเตี๋ยว',
    options: ['หมู', 'ไก่', 'ลูกชิ้น', 'ทะเล'],
    allowCustomOption: true,
  },
  {
    id: 'omelet-rice',
    name: 'ข้าวไข่เจียว',
    options: ['ธรรมดา', 'หมูสับ', 'กุ้งสับ'],
    allowCustomOption: true,
  },
  {
    id: 'drinks',
    name: 'เครื่องดื่ม',
    options: ['น้ำเปล่า', 'ชาเย็น', 'น้ำอัดลม'],
    allowCustomOption: true,
  },
];

const EXTRA_OPTIONS = ['ธรรมดา', 'พิเศษ', 'ไข่ดาว'];

function storageKey(merchantId: number): string {
  return `merchant_custom_menus_${merchantId}`;
}

export function MenuScreen({ merchantId, onSelectMenu, onGoToPos }: MenuScreenProps) {
  const [menus, setMenus] = useState<MerchantMenuItem[]>(DEFAULT_MENUS);
  const [selectedMenu, setSelectedMenu] = useState<MerchantMenuItem | null>(null);
  const [pickedOptions, setPickedOptions] = useState<string[]>([]);
  const [customOptionText, setCustomOptionText] = useState('');

  // Add new main menu modal
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuOptionsText, setNewMenuOptionsText] = useState('หมู, ไก่, ทะเล, หมูกรอบ');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey(merchantId))
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as MerchantMenuItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMenus(parsed);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [merchantId]);

  function saveMenus(nextMenus: MerchantMenuItem[]) {
    setMenus(nextMenus);
    void AsyncStorage.setItem(storageKey(merchantId), JSON.stringify(nextMenus)).catch(() => {});
  }

  function openOptionPicker(menu: MerchantMenuItem) {
    setSelectedMenu(menu);
    setPickedOptions([]);
    setCustomOptionText('');
  }

  function toggleOption(opt: string) {
    setPickedOptions((prev) =>
      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt],
    );
  }

  function handleConfirmSelection() {
    if (!selectedMenu) return;
    const allParts = [...pickedOptions];
    const trimmedCustom = customOptionText.trim();
    if (trimmedCustom) {
      allParts.push(trimmedCustom);
    }
    const summary =
      allParts.length > 0 ? `${selectedMenu.name} (${allParts.join(', ')})` : selectedMenu.name;
    setSelectedMenu(null);
    onSelectMenu(summary);
  }

  function handleAddMenu() {
    const name = newMenuName.trim();
    if (!name) {
      Alert.alert('กรุณากรอกชื่อเมนู', 'ระบุชื่อเมนูหลักที่ต้องการเพิ่ม เช่น ราดหน้า');
      return;
    }
    const parsedOptions = newMenuOptionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newItem: MerchantMenuItem = {
      id: `custom-${Date.now()}`,
      name,
      options: parsedOptions.length > 0 ? parsedOptions : ['ธรรมดา', 'พิเศษ'],
      allowCustomOption: true,
    };
    saveMenus([...menus, newItem]);
    setNewMenuName('');
    setNewMenuOptionsText('หมู, ไก่, ทะเล, หมูกรอบ');
    setAddModalVisible(false);
  }

  function handleRemoveCustomMenu(item: MerchantMenuItem) {
    if (!item.id.startsWith('custom-')) return;
    Alert.alert('ลบเมนู', `ต้องการลบเมนู "${item.name}" ใช่หรือไม่?`, [
      { text: 'ยกเลิก', style: 'cancel' },
      {
        text: 'ลบ',
        style: 'destructive',
        onPress: () => saveMenus(menus.filter((m) => m.id !== item.id)),
      },
    ]);
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header Card */}
      <View style={styles.headerCard}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.title}>เลือกเมนูอาหาร</Text>
          <Text style={styles.subtitle}>
            กดเมนูเพื่อเลือกเนื้อสัตว์/รายละเอียด แล้วไปหน้าคิดเงิน
          </Text>
        </View>
        <TouchableOpacity
          style={styles.skipPosBtn}
          onPress={onGoToPos}
          activeOpacity={0.8}
        >
          <Text style={styles.skipPosBtnText}>คิดเงินเลย →</Text>
        </TouchableOpacity>
      </View>

      {/* Menu Grid */}
      <View style={styles.grid}>
        {menus.map((item) => {
          const isCustom = item.id.startsWith('custom-');
          return (
            <TouchableOpacity
              key={item.id}
              style={styles.menuCard}
              onPress={() => openOptionPicker(item)}
              onLongPress={() => handleRemoveCustomMenu(item)}
              activeOpacity={0.8}
            >
              <View style={styles.menuCardTop}>
                <Text style={styles.menuEmoji}>🍽️</Text>
                {isCustom ? (
                  <TouchableOpacity
                    style={styles.removeBtn}
                    onPress={() => handleRemoveCustomMenu(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={styles.removeBtnText}>✕</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <Text style={styles.menuName} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={styles.menuHint} numberOfLines={1}>
                {item.options.slice(0, 3).join(' • ')}
              </Text>
            </TouchableOpacity>
          );
        })}

        {/* Add Other Main Menu Card */}
        <TouchableOpacity
          style={[styles.menuCard, styles.addMenuCard]}
          onPress={() => setAddModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.addMenuPlus}>＋</Text>
          <Text style={styles.addMenuText}>อื่นๆ / เพิ่มเมนู</Text>
          <Text style={styles.addMenuHint}>เพิ่มเมนูใหม่ของร้าน</Text>
        </TouchableOpacity>
      </View>

      {/* Option Picker Modal */}
      <Modal
        visible={selectedMenu !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedMenu(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>เลือกตัวเลือก: {selectedMenu?.name}</Text>
              <TouchableOpacity onPress={() => setSelectedMenu(null)}>
                <Text style={styles.modalCloseX}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>เนื้อสัตว์ / ประเภท</Text>
            <View style={styles.pillWrap}>
              {(selectedMenu?.options ?? []).map((opt) => {
                const active = pickedOptions.includes(opt);
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.optionPill, active && styles.optionPillActive]}
                    onPress={() => toggleOption(opt)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>
                      {active ? '✓ ' : ''}
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>เพิ่มเติม</Text>
            <View style={styles.pillWrap}>
              {EXTRA_OPTIONS.map((opt) => {
                const active = pickedOptions.includes(opt);
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.optionPill, active && styles.optionPillActive]}
                    onPress={() => toggleOption(opt)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>
                      {active ? '✓ ' : ''}
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>อื่นๆ (พิมพ์เพิ่มเองถ้าไม่มีในรายการ)</Text>
            <TextInput
              style={styles.input}
              placeholder="เช่น เนื้อ, ไม่ใส่พริก, เพิ่มข้าว"
              placeholderTextColor="#94A3B8"
              value={customOptionText}
              onChangeText={setCustomOptionText}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setSelectedMenu(null)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleConfirmSelection}
                activeOpacity={0.85}
              >
                <Text style={styles.confirmBtnText}>ไปหน้าคิดเงิน →</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Main Menu Modal */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>เพิ่มเมนูหลักใหม่</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <Text style={styles.modalCloseX}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>ชื่อเมนู</Text>
            <TextInput
              style={styles.input}
              placeholder="เช่น ราดหน้า, ผัดซีอิ๊ว, ข้าวมันไก่"
              placeholderTextColor="#94A3B8"
              value={newMenuName}
              onChangeText={setNewMenuName}
            />

            <Text style={styles.sectionLabel}>ตัวเลือกย่อย (คั่นด้วยเครื่องหมาย ,)</Text>
            <TextInput
              style={styles.input}
              placeholder="เช่น หมู, ไก่, ทะเล, หมูกรอบ"
              placeholderTextColor="#94A3B8"
              value={newMenuOptionsText}
              onChangeText={setNewMenuOptionsText}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setAddModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>ยกเลิก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleAddMenu}
                activeOpacity={0.85}
              >
                <Text style={styles.confirmBtnText}>บันทึกเมนู</Text>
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
  container: {
    padding: 14,
    paddingBottom: 24,
    gap: 12,
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  skipPosBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  skipPosBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  menuCard: {
    width: '48.2%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  menuCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuEmoji: {
    fontSize: 24,
  },
  removeBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '800',
  },
  menuName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 6,
  },
  menuHint: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 3,
  },
  addMenuCard: {
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: '#93C5FD',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMenuPlus: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2563EB',
  },
  addMenuText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1D4ED8',
    marginTop: 2,
  },
  addMenuHint: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    flexShrink: 1,
  },
  modalCloseX: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '700',
    padding: 4,
  },
  sectionLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
    marginBottom: 6,
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  optionPillActive: {
    borderColor: '#1D4ED8',
    backgroundColor: '#DBEAFE',
  },
  optionText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#334155',
  },
  optionTextActive: {
    color: '#1D4ED8',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  confirmBtn: {
    flex: 1.5,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#1E64EE',
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
