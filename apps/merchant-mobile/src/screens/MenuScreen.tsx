import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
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
  onSelectMenu: (itemSummary: string, price?: number) => void;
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
  const [menus, setMenus] = useState<MerchantMenuItem[]>([]);
  const [selectedMenu, setSelectedMenu] = useState<MerchantMenuItem | null>(null);
  const [pickedOptions, setPickedOptions] = useState<string[]>([]);
  const [customOptionText, setCustomOptionText] = useState('');

  // Add new main menu modal
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuPrice, setNewMenuPrice] = useState('');
  const [newMenuImage, setNewMenuImage] = useState('🍛');
  const [newMenuOptions, setNewMenuOptions] = useState<Array<{ name: string; extraPrice: string }>>([
    { name: 'หมู', extraPrice: '' },
    { name: 'ไก่', extraPrice: '' },
    { name: 'ทะเล', extraPrice: '10' },
    { name: 'หมูกรอบ', extraPrice: '10' },
  ]);
  const [newMenuSizeOptions, setNewMenuSizeOptions] = useState<Array<{ name: string; extraPrice: string }>>([
    { name: 'ธรรมดา', extraPrice: '' },
    { name: 'พิเศษ', extraPrice: '10' },
  ]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey(merchantId))
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as MerchantMenuItem[];
        if (Array.isArray(parsed)) {
          setMenus(parsed.filter((m) => m.id.startsWith('custom-')));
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

    const basePrice = (selectedMenu as MerchantMenuItem & { basePrice?: number }).basePrice ?? 0;
    const extraTotal = pickedOptions.reduce((sum, opt) => {
      const m = opt.match(/\(\+(\d+)\)/);
      return sum + (m ? Number(m[1]) : 0);
    }, 0);
    const totalPrice = basePrice + extraTotal;

    setSelectedMenu(null);
    onSelectMenu(summary, totalPrice > 0 ? totalPrice : undefined);
  }

  async function handlePickImage() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('ต้องอนุญาตการเข้าถึงรูปภาพ', 'กรุณาอนุญาตการเข้าถึงคลังรูปภาพเพื่ออัพโหลดรูปเมนู');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets?.[0]?.uri) {
      setNewMenuImage(result.assets[0].uri);
    }
  }

  function handleAddMenu() {
    const name = newMenuName.trim();
    if (!name) {
      Alert.alert('กรุณากรอกชื่อเมนู', 'ระบุชื่อเมนูหลักที่ต้องการเพิ่ม เช่น ราดหน้า');
      return;
    }
    const parsedOptions = newMenuOptions
      .map((o) => {
        const optName = o.name.trim();
        if (!optName) return '';
        const price = o.extraPrice.trim();
        return price ? `${optName} (+${price})` : optName;
      })
      .filter(Boolean);

    const parsedSizeOptions = newMenuSizeOptions
      .map((o) => {
        const optName = o.name.trim();
        if (!optName) return '';
        const price = o.extraPrice.trim();
        return price ? `${optName} (+${price})` : optName;
      })
      .filter(Boolean);

    const parsedPrice = Number(newMenuPrice.trim());
    const newItem: MerchantMenuItem & { imageUri?: string; basePrice?: number; sizeOptions?: string[] } = {
      id: `custom-${Date.now()}`,
      name,
      options: parsedOptions.length > 0 ? parsedOptions : ['ธรรมดา', 'พิเศษ'],
      allowCustomOption: true,
      imageUri: newMenuImage.trim() || '🍽️',
      basePrice: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : undefined,
      sizeOptions: parsedSizeOptions,
    };
    saveMenus([...menus, newItem]);
    setNewMenuName('');
    setNewMenuPrice('');
    setNewMenuImage('🍛');
    setNewMenuOptions([
      { name: 'หมู', extraPrice: '' },
      { name: 'ไก่', extraPrice: '' },
      { name: 'ทะเล', extraPrice: '10' },
      { name: 'หมูกรอบ', extraPrice: '10' },
    ]);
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
          <Text style={styles.subtitle} numberOfLines={1} adjustsFontSizeToFit>
            แตะเมนูเพื่อคิดเงิน หรือกดเพิ่มเมนู
          </Text>
        </View>
        <TouchableOpacity
          style={styles.skipPosBtn}
          onPress={() => setAddModalVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.skipPosBtnText}>＋ เพิ่มเมนู / อื่นๆ</Text>
        </TouchableOpacity>
      </View>

      {/* Menu Grid */}
      <View style={styles.grid}>
        {menus.length === 0 ? (
          <View style={{ width: '100%', alignItems: 'center', paddingVertical: 40 }}>
            <Text style={{ color: '#64748B', fontSize: 15, fontWeight: '600' }}>
              ยังไม่มีเมนูที่เพิ่มไว้ กดปุ่ม "＋ เพิ่มเมนู / อื่นๆ" ด้านบนได้เลย
            </Text>
          </View>
        ) : null}
        {menus.map((item) => {
          const isCustom = item.id.startsWith('custom-');
          const imgUri = (item as MerchantMenuItem & { imageUri?: string }).imageUri;
          return (
            <TouchableOpacity
              key={item.id}
              style={styles.menuCard}
              onPress={() => openOptionPicker(item)}
              onLongPress={() => handleRemoveCustomMenu(item)}
              activeOpacity={0.8}
            >
              <View style={{ position: 'relative', marginBottom: 8 }}>
                {imgUri && !/^\p{Emoji}/u.test(imgUri) ? (
                  <Image
                    source={{ uri: imgUri }}
                    style={{ width: '100%', height: 120, borderRadius: 12, resizeMode: 'cover' }}
                  />
                ) : (
                  <View
                    style={{
                      width: '100%',
                      height: 120,
                      borderRadius: 12,
                      backgroundColor: '#F1F5F9',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 40 }}>{imgUri || '🍽️'}</Text>
                  </View>
                )}
                {isCustom ? (
                  <TouchableOpacity
                    style={[styles.removeBtn, { position: 'absolute', top: 6, right: 6 }]}
                    onPress={() => handleRemoveCustomMenu(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={styles.removeBtnText}>✕</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <Text style={[styles.menuName, { flex: 1, marginBottom: 0 }]} numberOfLines={2}>
                  {item.name}
                </Text>
                {(item as MerchantMenuItem & { basePrice?: number }).basePrice ? (
                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#2563EB' }}>
                    ฿{(item as MerchantMenuItem & { basePrice?: number }).basePrice}
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          );
        })}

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

            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              {(selectedMenu as (MerchantMenuItem & { imageUri?: string }) | null)?.imageUri &&
              !/^\p{Emoji}/u.test(
                (selectedMenu as (MerchantMenuItem & { imageUri?: string }) | null)?.imageUri || '',
              ) ? (
                <Image
                  source={{
                    uri: (selectedMenu as MerchantMenuItem & { imageUri?: string }).imageUri,
                  }}
                  style={{
                    width: '100%',
                    height: 160,
                    borderRadius: 14,
                    marginBottom: 12,
                    resizeMode: 'cover',
                  }}
                />
              ) : null}
              <Text style={styles.sectionLabel}>เนื้อสัตว์ / ประเภท</Text>
              <View style={{ gap: 8, marginBottom: 12 }}>
                {(selectedMenu?.options ?? []).map((opt) => {
                  const active = pickedOptions.includes(opt);
                  const match = opt.match(/^(.*?)\s*\(\+(\d+)\)$/);
                  const label = match ? match[1] : opt;
                  const extra = match ? `+${match[2]}` : null;
                  return (
                    <TouchableOpacity
                      key={opt}
                      onPress={() => toggleOption(opt)}
                      activeOpacity={0.75}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 10,
                        paddingHorizontal: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: active ? '#2563EB' : '#CBD5E1',
                        backgroundColor: active ? '#EFF6FF' : '#FFFFFF',
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 10,
                            borderWidth: 2,
                            borderColor: active ? '#2563EB' : '#94A3B8',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {active ? (
                            <View
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 5,
                                backgroundColor: '#2563EB',
                              }}
                            />
                          ) : null}
                        </View>
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: active ? '700' : '500',
                            color: active ? '#1E3A8A' : '#1E293B',
                          }}
                        >
                          {label}
                        </Text>
                      </View>
                      {extra ? (
                        <Text style={{ fontSize: 14, fontWeight: '700', color: '#2563EB' }}>{extra}</Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.sectionLabel}>เพิ่มเติม</Text>
              <View style={{ gap: 8, marginBottom: 12 }}>
                {((selectedMenu as (MerchantMenuItem & { sizeOptions?: string[] }) | null)?.sizeOptions?.length
                  ? (selectedMenu as MerchantMenuItem & { sizeOptions?: string[] }).sizeOptions!
                  : EXTRA_OPTIONS
                ).map((opt) => {
                  const active = pickedOptions.includes(opt);
                  const match = opt.match(/^(.*?)\s*\(\+(\d+)\)$/);
                  const label = match ? match[1] : opt;
                  const extra = match ? `+${match[2]}` : null;
                  return (
                    <TouchableOpacity
                      key={opt}
                      onPress={() => toggleOption(opt)}
                      activeOpacity={0.75}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                        paddingVertical: 10,
                        paddingHorizontal: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: active ? '#2563EB' : '#CBD5E1',
                        backgroundColor: active ? '#EFF6FF' : '#FFFFFF',
                      }}
                    >
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          borderWidth: 2,
                          borderColor: active ? '#2563EB' : '#94A3B8',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {active ? (
                          <View
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 5,
                              backgroundColor: '#2563EB',
                            }}
                          />
                        ) : null}
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flex: 1 }}>
                        <Text
                          style={{
                            fontSize: 15,
                            fontWeight: active ? '700' : '500',
                            color: active ? '#1E3A8A' : '#1E293B',
                          }}
                        >
                          {label}
                        </Text>
                        {extra ? (
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#2563EB' }}>{extra}</Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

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

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.sectionLabel}>รูปภาพเมนู</Text>
              <TouchableOpacity
                onPress={handlePickImage}
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#F8FAFC',
                  borderWidth: 1.5,
                  borderColor: '#93C5FD',
                  borderStyle: 'dashed',
                  borderRadius: 14,
                  height: 96,
                  marginBottom: 12,
                  overflow: 'hidden',
                }}
                activeOpacity={0.8}
              >
                {newMenuImage && !/^\p{Emoji}/u.test(newMenuImage) ? (
                  <Image
                    source={{ uri: newMenuImage }}
                    style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                  />
                ) : (
                  <View style={{ alignItems: 'center', gap: 6 }}>
                    <View style={{ alignItems: 'center' }}>
                      <View
                        style={{
                          width: 14,
                          height: 4,
                          backgroundColor: '#2563EB',
                          borderTopLeftRadius: 3,
                          borderTopRightRadius: 3,
                        }}
                      />
                      <View
                        style={{
                          width: 34,
                          height: 22,
                          borderRadius: 6,
                          borderWidth: 2,
                          borderColor: '#2563EB',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <View
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 5,
                            borderWidth: 2,
                            borderColor: '#2563EB',
                          }}
                        />
                      </View>
                    </View>
                    <Text style={{ color: '#2563EB', fontWeight: '700', fontSize: 12 }}>
                      อัพโหลดรูปภาพ
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              <Text style={styles.sectionLabel}>ชื่อเมนู</Text>
              <TextInput
                style={styles.input}
                placeholder="เช่น ราดหน้า, ผัดซีอิ๊ว, ข้าวมันไก่"
                placeholderTextColor="#94A3B8"
                value={newMenuName}
                onChangeText={setNewMenuName}
              />

              <Text style={styles.sectionLabel}>ราคาเมนู (บาท)</Text>
              <TextInput
                style={styles.input}
                placeholder="เช่น 40, 45, 50"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={newMenuPrice}
                onChangeText={setNewMenuPrice}
              />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <Text style={styles.sectionLabel}>ตัวเลือกย่อย (เพิ่ม/ลด/แก้ไขได้)</Text>
                <TouchableOpacity
                  onPress={() => setNewMenuOptions([...newMenuOptions, { name: '', extraPrice: '' }])}
                  style={{
                    backgroundColor: '#EFF6FF',
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderWidth: 1,
                    borderColor: '#BFDBFE',
                  }}
                >
                  <Text style={{ color: '#1D4ED8', fontWeight: '700', fontSize: 12 }}>+ เพิ่มตัวเลือก</Text>
                </TouchableOpacity>
              </View>

              <View style={{ gap: 8, marginTop: 6, marginBottom: 10 }}>
                {newMenuOptions.map((opt, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 9,
                        borderWidth: 1.5,
                        borderColor: '#94A3B8',
                      }}
                    />
                    <TextInput
                      style={[styles.input, { flex: 1, marginBottom: 0, paddingVertical: 8 }]}
                      placeholder="ชื่อตัวเลือก เช่น หมูสับ"
                      placeholderTextColor="#94A3B8"
                      value={opt.name}
                      onChangeText={(val) => {
                        const next = [...newMenuOptions];
                        next[idx] = { ...next[idx], name: val };
                        setNewMenuOptions(next);
                      }}
                    />
                    <TextInput
                      style={[styles.input, { width: 68, marginBottom: 0, paddingVertical: 8, textAlign: 'center' }]}
                      placeholder="+ราคา"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={opt.extraPrice}
                      onChangeText={(val) => {
                        const next = [...newMenuOptions];
                        next[idx] = { ...next[idx], extraPrice: val };
                        setNewMenuOptions(next);
                      }}
                    />
                    <TouchableOpacity
                      onPress={() => setNewMenuOptions(newMenuOptions.filter((_, i) => i !== idx))}
                      style={{ paddingHorizontal: 6, paddingVertical: 6 }}
                    >
                      <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 16 }}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <Text style={styles.sectionLabel}>ธรรมดา / พิเศษ</Text>
                <TouchableOpacity
                  onPress={() => setNewMenuSizeOptions([...newMenuSizeOptions, { name: '', extraPrice: '' }])}
                  style={{
                    backgroundColor: '#EFF6FF',
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderWidth: 1,
                    borderColor: '#BFDBFE',
                  }}
                >
                  <Text style={{ color: '#1D4ED8', fontWeight: '700', fontSize: 12 }}>+ เพิ่มตัวเลือก</Text>
                </TouchableOpacity>
              </View>

              <View style={{ gap: 8, marginTop: 6, marginBottom: 10 }}>
                {newMenuSizeOptions.map((opt, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 9,
                        borderWidth: 1.5,
                        borderColor: '#94A3B8',
                      }}
                    />
                    <TextInput
                      style={[styles.input, { flex: 1, marginBottom: 0, paddingVertical: 8 }]}
                      placeholder="เช่น ธรรมดา, พิเศษ"
                      placeholderTextColor="#94A3B8"
                      value={opt.name}
                      onChangeText={(val) => {
                        const next = [...newMenuSizeOptions];
                        next[idx] = { ...next[idx], name: val };
                        setNewMenuSizeOptions(next);
                      }}
                    />
                    <TextInput
                      style={[styles.input, { width: 68, marginBottom: 0, paddingVertical: 8, textAlign: 'center' }]}
                      placeholder="+ราคา"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                      value={opt.extraPrice}
                      onChangeText={(val) => {
                        const next = [...newMenuSizeOptions];
                        next[idx] = { ...next[idx], extraPrice: val };
                        setNewMenuSizeOptions(next);
                      }}
                    />
                    <TouchableOpacity
                      onPress={() => setNewMenuSizeOptions(newMenuSizeOptions.filter((_, i) => i !== idx))}
                      style={{ paddingHorizontal: 6, paddingVertical: 6 }}
                    >
                      <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 16 }}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </ScrollView>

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
