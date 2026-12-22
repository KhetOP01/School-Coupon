import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { merchantApi } from '../api/merchant-api';
import { MerchantMenuItem } from '../types';

interface MenuScreenProps {
  merchantId: number;
  onSelectMenu: (itemSummary: string, price?: number) => void;
  onGoToPos: () => void;
  topInset?: number;
  bottomInset?: number;
  onDetailOpenChange?: (isOpen: boolean) => void;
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

export function MenuScreen({
  merchantId,
  onSelectMenu,
  onGoToPos,
  topInset = 0,
  bottomInset = 0,
  onDetailOpenChange,
}: MenuScreenProps) {
  const [menus, setMenus] = useState<MerchantMenuItem[]>([]);
  const [selectedMenu, setSelectedMenu] = useState<MerchantMenuItem | null>(null);
  const [pickedBySection, setPickedBySection] = useState<Record<number, string>>({});
  const [customOptionText, setCustomOptionText] = useState('');

  // Add / Edit main menu modal
  const [addModalVisible, setAddModalVisible] = useState(false);

  useEffect(() => {
    onDetailOpenChange?.(selectedMenu !== null || addModalVisible);
    return () => onDetailOpenChange?.(false);
  }, [selectedMenu, addModalVisible, onDetailOpenChange]);
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [newMenuName, setNewMenuName] = useState('');
  const [newMenuPrice, setNewMenuPrice] = useState('');
  const [newMenuImage, setNewMenuImage] = useState('');
  const [newMenuSections, setNewMenuSections] = useState<
    Array<{
      title: string;
      options: Array<{ name: string; extraPrice: string }>;
    }>
  >([
    {
      title: 'เนื้อสัตว์ / ประเภท',
      options: [
        { name: 'หมู', extraPrice: '' },
        { name: 'ไก่', extraPrice: '' },
        { name: 'ทะเล', extraPrice: '10' },
        { name: 'หมูกรอบ', extraPrice: '10' },
      ],
    },
    {
      title: 'ธรรมดา / พิเศษ',
      options: [
        { name: 'ธรรมดา', extraPrice: '' },
        { name: 'พิเศษ', extraPrice: '10' },
      ],
    },
  ]);

  useEffect(() => {
    let active = true;
    let localMenus: MerchantMenuItem[] = [];

    AsyncStorage.getItem(storageKey(merchantId))
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as MerchantMenuItem[];
        if (Array.isArray(parsed)) {
          localMenus = parsed.filter((m) => m.id.startsWith('custom-'));
          setMenus(localMenus);
        }
      })
      .catch(() => {})
      .finally(() => {
        merchantApi
          .getMenus()
          .then((remoteMenus) => {
            if (!active) return;
            const filtered = remoteMenus.filter((m) => m.id.startsWith('custom-'));
            if (filtered.length > 0) {
              setMenus(filtered);
              void AsyncStorage.setItem(storageKey(merchantId), JSON.stringify(filtered)).catch(
                () => {},
              );
            } else if (localMenus.length > 0) {
              // Seed server with existing local menus so other devices see them
              void merchantApi.saveMenus(localMenus).catch(() => {});
            } else {
              setMenus([]);
            }
          })
          .catch(() => {
            // Keep local cached menus when offline
          });
      });

    return () => {
      active = false;
    };
  }, [merchantId]);

  function saveMenus(nextMenus: MerchantMenuItem[]) {
    setMenus(nextMenus);
    void AsyncStorage.setItem(storageKey(merchantId), JSON.stringify(nextMenus)).catch(() => {});
    void merchantApi.saveMenus(nextMenus).catch(() => {
      // Keep local copy; will sync on next online update
    });
  }

  function openOptionPicker(menu: MerchantMenuItem) {
    setSelectedMenu(menu);
    setPickedBySection({});
    setCustomOptionText('');
  }

  function selectSectionOption(sectionIdx: number, opt: string) {
    setPickedBySection((prev) => {
      if (prev[sectionIdx] === opt) {
        const next = { ...prev };
        delete next[sectionIdx];
        return next;
      }
      return { ...prev, [sectionIdx]: opt };
    });
  }

  function getMenuSections(
    menu: MerchantMenuItem,
  ): Array<{ title: string; options: string[] }> {
    const ext = menu as MerchantMenuItem & {
      sizeOptions?: string[];
      optionSections?: Array<{ title: string; options: string[] }>;
    };
    return ext.optionSections && ext.optionSections.length > 0
      ? ext.optionSections
      : [
          { title: 'เนื้อสัตว์ / ประเภท', options: ext.options ?? [] },
          {
            title: 'เพิ่มเติม',
            options: ext.sizeOptions?.length ? ext.sizeOptions : EXTRA_OPTIONS,
          },
        ];
  }

  function handleConfirmSelection() {
    if (!selectedMenu) return;

    const selectedList = Object.keys(pickedBySection)
      .map(Number)
      .sort((a, b) => a - b)
      .map((idx) => pickedBySection[idx])
      .filter(Boolean);
    const allParts = [...selectedList];
    const trimmedCustom = customOptionText.trim();
    if (trimmedCustom) {
      allParts.push(trimmedCustom);
    }
    const summary =
      allParts.length > 0 ? `${selectedMenu.name} (${allParts.join(', ')})` : selectedMenu.name;

    const basePrice = (selectedMenu as MerchantMenuItem & { basePrice?: number }).basePrice ?? 0;
    const extraTotal = selectedList.reduce((sum, opt) => {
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
      quality: 0.4,
      base64: true,
    });
    const asset = result.canceled ? undefined : result.assets?.[0];
    if (asset?.base64) {
      const mime = asset.mimeType || 'image/jpeg';
      setNewMenuImage(`data:${mime};base64,${asset.base64}`);
    } else if (asset?.uri) {
      setNewMenuImage(asset.uri);
    }
  }

  function getDefaultSections() {
    return [
      {
        title: 'เนื้อสัตว์ / ประเภท',
        options: [
          { name: 'หมู', extraPrice: '' },
          { name: 'ไก่', extraPrice: '' },
          { name: 'ทะเล', extraPrice: '10' },
          { name: 'หมูกรอบ', extraPrice: '10' },
        ],
      },
      {
        title: 'ธรรมดา / พิเศษ',
        options: [
          { name: 'ธรรมดา', extraPrice: '' },
          { name: 'พิเศษ', extraPrice: '10' },
        ],
      },
    ];
  }

  function openAddModal() {
    setEditingMenuId(null);
    setNewMenuName('');
    setNewMenuPrice('');
    setNewMenuImage('');
    setNewMenuSections(getDefaultSections());
    setAddModalVisible(true);
  }

  function openEditModal(menu: MerchantMenuItem) {
    const ext = menu as MerchantMenuItem & {
      imageUri?: string;
      basePrice?: number;
      sizeOptions?: string[];
      optionSections?: Array<{ title: string; options: string[] }>;
    };
    setEditingMenuId(menu.id);
    setNewMenuName(menu.name);
    setNewMenuPrice(ext.basePrice ? String(ext.basePrice) : '');
    setNewMenuImage(ext.imageUri ?? '');

    const rawSections: Array<{ title: string; options: string[] }> =
      ext.optionSections && ext.optionSections.length > 0
        ? ext.optionSections
        : [
            { title: 'เนื้อสัตว์ / ประเภท', options: ext.options ?? [] },
            ...(ext.sizeOptions?.length
              ? [{ title: 'เพิ่มเติม', options: ext.sizeOptions }]
              : []),
          ];

    const parsedSections = rawSections.map((sec) => ({
      title: sec.title,
      options: sec.options.map((opt) => {
        const match = opt.match(/^(.*?)\s*\(\+(\d+)\)$/);
        return match
          ? { name: match[1], extraPrice: match[2] }
          : { name: opt, extraPrice: '' };
      }),
    }));

    setNewMenuSections(
      parsedSections.length > 0
        ? parsedSections
        : [{ title: 'ตัวเลือก', options: [{ name: '', extraPrice: '' }] }],
    );
    setAddModalVisible(true);
  }

  function handleAddMenu() {
    const name = newMenuName.trim();
    if (!name) {
      Alert.alert('กรุณากรอกชื่อเมนู', 'ระบุชื่อเมนูหลักที่ต้องการเพิ่ม เช่น ราดหน้า');
      return;
    }
    const parsedSections = newMenuSections
      .map((sec) => {
        const opts = sec.options
          .map((o) => {
            const optName = o.name.trim();
            if (!optName) return '';
            const price = o.extraPrice.trim();
            return price ? `${optName} (+${price})` : optName;
          })
          .filter(Boolean);
        return {
          title: sec.title.trim() || 'ตัวเลือก',
          options: opts,
        };
      })
      .filter((sec) => sec.options.length > 0);

    const parsedPrice = Number(newMenuPrice.trim());
    const nextItem: MerchantMenuItem & {
      imageUri?: string;
      basePrice?: number;
      optionSections?: Array<{ title: string; options: string[] }>;
    } = {
      id: editingMenuId ?? `custom-${Date.now()}`,
      name,
      options: parsedSections[0]?.options ?? ['ธรรมดา', 'พิเศษ'],
      allowCustomOption: true,
      imageUri: newMenuImage.trim() || undefined,
      basePrice: Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : undefined,
      optionSections: parsedSections,
    };

    if (editingMenuId) {
      const updatedList = menus.map((item) => (item.id === editingMenuId ? nextItem : item));
      saveMenus(updatedList);
      if (selectedMenu?.id === editingMenuId) {
        setSelectedMenu(nextItem);
        setPickedBySection({});
      }
    } else {
      saveMenus([...menus, nextItem]);
    }

    setEditingMenuId(null);
    setNewMenuName('');
    setNewMenuPrice('');
    setNewMenuImage('');
    setNewMenuSections(getDefaultSections());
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

  if (addModalVisible) {
    return (
      <View style={{ flex: 1, backgroundColor: '#EEF4FF' }}>
        {/* Full-Page Top Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FFFFFF',
            paddingHorizontal: 14,
            paddingTop: topInset + 12,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: '#E2E8F0',
          }}
        >
          <TouchableOpacity
            onPress={() => {
              setEditingMenuId(null);
              setAddModalVisible(false);
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingVertical: 4,
              paddingRight: 10,
              minWidth: 64,
            }}
            activeOpacity={0.75}
          >
            <Text style={{ fontSize: 18, color: '#2563EB', fontWeight: '700' }}>←</Text>
            <Text style={{ fontSize: 15, color: '#2563EB', fontWeight: '700' }}>กลับ</Text>
          </TouchableOpacity>

          <Text
            style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: '#0F172A' }}
            numberOfLines={1}
          >
            {editingMenuId ? 'แก้ไขเมนู' : 'เพิ่มเมนูหลักใหม่'}
          </Text>

          <View style={{ minWidth: 64 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 14, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              padding: 14,
              borderWidth: 1,
              borderColor: '#E2E8F0',
            }}
          >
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
                height: 150,
                marginBottom: 14,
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
                  <Text style={{ color: '#2563EB', fontWeight: '700', fontSize: 13 }}>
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

            {newMenuSections.map((sec, sIdx) => (
              <View key={sIdx} style={{ marginTop: 6, marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <TextInput
                    style={[styles.input, { flex: 1, marginBottom: 0, paddingVertical: 8, fontWeight: '700' }]}
                    placeholder="ชื่อหัวข้อ เช่น เนื้อสัตว์, ไข่ดาว"
                    placeholderTextColor="#94A3B8"
                    value={sec.title}
                    onChangeText={(val) => {
                      const next = [...newMenuSections];
                      next[sIdx] = { ...next[sIdx], title: val };
                      setNewMenuSections(next);
                    }}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      const next = [...newMenuSections];
                      next[sIdx] = {
                        ...next[sIdx],
                        options: [...next[sIdx].options, { name: '', extraPrice: '' }],
                      };
                      setNewMenuSections(next);
                    }}
                    style={{
                      backgroundColor: '#EFF6FF',
                      borderRadius: 8,
                      paddingHorizontal: 9,
                      paddingVertical: 8,
                      borderWidth: 1,
                      borderColor: '#BFDBFE',
                    }}
                  >
                    <Text style={{ color: '#1D4ED8', fontWeight: '700', fontSize: 12 }}>+ ตัวเลือก</Text>
                  </TouchableOpacity>
                  {newMenuSections.length > 1 ? (
                    <TouchableOpacity
                      onPress={() => setNewMenuSections(newMenuSections.filter((_, i) => i !== sIdx))}
                      style={{ paddingHorizontal: 4, paddingVertical: 6 }}
                    >
                      <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 15 }}>✕</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                <View style={{ gap: 8 }}>
                  {sec.options.map((opt, idx) => (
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
                        placeholder="ชื่อตัวเลือก"
                        placeholderTextColor="#94A3B8"
                        value={opt.name}
                        onChangeText={(val) => {
                          const next = [...newMenuSections];
                          const nextOpts = [...next[sIdx].options];
                          nextOpts[idx] = { ...nextOpts[idx], name: val };
                          next[sIdx] = { ...next[sIdx], options: nextOpts };
                          setNewMenuSections(next);
                        }}
                      />
                      <TextInput
                        style={[styles.input, { width: 68, marginBottom: 0, paddingVertical: 8, textAlign: 'center' }]}
                        placeholder="+ราคา"
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        value={opt.extraPrice}
                        onChangeText={(val) => {
                          const next = [...newMenuSections];
                          const nextOpts = [...next[sIdx].options];
                          nextOpts[idx] = { ...nextOpts[idx], extraPrice: val };
                          next[sIdx] = { ...next[sIdx], options: nextOpts };
                          setNewMenuSections(next);
                        }}
                      />
                      <TouchableOpacity
                        onPress={() => {
                          const next = [...newMenuSections];
                          next[sIdx] = {
                            ...next[sIdx],
                            options: next[sIdx].options.filter((_, i) => i !== idx),
                          };
                          setNewMenuSections(next);
                        }}
                        style={{ paddingHorizontal: 6, paddingVertical: 6 }}
                      >
                        <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 16 }}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            ))}

            <TouchableOpacity
              onPress={() =>
                setNewMenuSections([
                  ...newMenuSections,
                  { title: '', options: [{ name: '', extraPrice: '' }] },
                ])
              }
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 11,
                borderRadius: 10,
                borderWidth: 1.5,
                borderStyle: 'dashed',
                borderColor: '#93C5FD',
                backgroundColor: '#F8FAFC',
              }}
            >
              <Text style={{ color: '#1D4ED8', fontWeight: '700', fontSize: 13 }}>
                + เพิ่มหัวข้อตัวเลือก (Section)
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <View
          style={{
            flexDirection: 'row',
            gap: 10,
            paddingHorizontal: 14,
            paddingTop: 14,
            paddingBottom: Math.max(14, bottomInset + 8),
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: '#E2E8F0',
          }}
        >
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => {
              setEditingMenuId(null);
              setAddModalVisible(false);
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.cancelBtnText}>ยกเลิก</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.confirmBtn}
            onPress={handleAddMenu}
            activeOpacity={0.85}
          >
            <Text style={styles.confirmBtnText}>
              {editingMenuId ? 'บันทึกการแก้ไข' : 'บันทึกเมนู'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (selectedMenu !== null) {
    const m = selectedMenu as MerchantMenuItem & {
      imageUri?: string;
      basePrice?: number;
      sizeOptions?: string[];
      optionSections?: Array<{ title: string; options: string[] }>;
    };
    const sections = getMenuSections(selectedMenu);

    return (
      <View style={{ flex: 1, backgroundColor: '#EEF4FF' }}>
        {/* Full-Page Top Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FFFFFF',
            paddingHorizontal: 14,
            paddingTop: topInset + 12,
            paddingBottom: 12,
            borderBottomWidth: 1,
            borderBottomColor: '#E2E8F0',
          }}
        >
          <TouchableOpacity
            onPress={() => setSelectedMenu(null)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingVertical: 4,
              paddingRight: 10,
            }}
            activeOpacity={0.75}
          >
            <Text style={{ fontSize: 18, color: '#2563EB', fontWeight: '700' }}>←</Text>
            <Text style={{ fontSize: 15, color: '#2563EB', fontWeight: '700' }}>กลับ</Text>
          </TouchableOpacity>

          <Text
            style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: '#0F172A' }}
            numberOfLines={1}
          >
            {selectedMenu.name}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {m.basePrice ? (
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#2563EB' }}>฿{m.basePrice}</Text>
            ) : null}
            <TouchableOpacity
              onPress={() => openEditModal(selectedMenu)}
              activeOpacity={0.75}
              style={{
                backgroundColor: '#EFF6FF',
                borderRadius: 10,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderWidth: 1,
                borderColor: '#BFDBFE',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#1D4ED8' }}>แก้ไข</Text>
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 14, paddingBottom: 24 }}
          showsVerticalScrollIndicator={false}
        >
          {m.imageUri && !/^\p{Emoji}/u.test(m.imageUri) ? (
            <Image
              source={{ uri: m.imageUri }}
              style={{
                width: '100%',
                height: 200,
                borderRadius: 16,
                marginBottom: 14,
                resizeMode: 'cover',
              }}
            />
          ) : null}

          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              padding: 14,
              borderWidth: 1,
              borderColor: '#E2E8F0',
            }}
          >
            {sections.map((sec, sIdx) => (
              <View key={sIdx} style={{ marginBottom: 14 }}>
                <Text style={styles.sectionLabel}>{sec.title}</Text>
                <View style={{ gap: 8 }}>
                  {sec.options.map((opt) => {
                    const active = pickedBySection[sIdx] === opt;
                    const match = opt.match(/^(.*?)\s*\(\+(\d+)\)$/);
                    const label = match ? match[1] : opt;
                    const extra = match ? `+${match[2]}` : null;
                    return (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => selectSectionOption(sIdx, opt)}
                        activeOpacity={0.75}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          paddingVertical: 11,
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
              </View>
            ))}

            <Text style={styles.sectionLabel}>อื่นๆ (พิมพ์เพิ่มเองถ้าไม่มีในรายการ)</Text>
            <TextInput
              style={styles.input}
              placeholder="เช่น เนื้อ, ไม่ใส่พริก, เพิ่มข้าว"
              placeholderTextColor="#94A3B8"
              value={customOptionText}
              onChangeText={setCustomOptionText}
            />
          </View>
        </ScrollView>

        <View
          style={{
            flexDirection: 'row',
            gap: 10,
            paddingHorizontal: 14,
            paddingTop: 14,
            paddingBottom: Math.max(14, bottomInset + 8),
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: '#E2E8F0',
          }}
        >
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
            <Text style={styles.confirmBtnText}>ชำระเงิน</Text>
          </TouchableOpacity>
        </View>
        </View>
    );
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
          onPress={openAddModal}
          activeOpacity={0.8}
        >
          <Text style={styles.skipPosBtnText}>＋ เพิ่มเมนู / อื่นๆ</Text>
        </TouchableOpacity>
      </View>

      {/* Menu Grid */}
      <View style={styles.grid}>
        {menus.length === 0 ? (
          <View style={{ width: '100%', alignItems: 'center', paddingVertical: 40 }}>
            <Text
              style={{ color: '#64748B', fontSize: 14, fontWeight: '600', textAlign: 'center' }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              ยังไม่มีเมนู กด "＋ เพิ่มเมนู / อื่นๆ" ด้านบน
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
                    <Text style={{ fontSize: 12, color: '#94A3B8', fontWeight: '600' }}>ไม่มีรูปภาพ</Text>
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
