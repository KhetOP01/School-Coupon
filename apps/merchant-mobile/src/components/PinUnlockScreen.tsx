import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { resolveSarabunFont } from '../theme/sarabun';

const LOGO_SOURCE = require('../../assets/mascot-coupon.png');

interface PinUnlockScreenProps {
  accountLabel: string;
  subtitle?: string;
  loading?: boolean;
  error?: string | null;
  topInset?: number;
  bottomInset?: number;
  onSubmitPin: (pin: string) => void;
  onSwitchAccount: () => void;
}

const PIN_LENGTH = 6;
const KEYPAD_ROWS: Array<Array<string | 'empty' | 'backspace'>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['empty', '0', 'backspace'],
];

export function PinUnlockScreen({
  accountLabel,
  subtitle = 'กรุณาใส่รหัสผ่าน PIN',
  loading = false,
  error = null,
  topInset = 0,
  bottomInset = 0,
  onSubmitPin,
  onSwitchAccount,
}: PinUnlockScreenProps) {
  const [pin, setPin] = useState('');
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const submitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastErrorRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (error && error !== lastErrorRef.current) {
      shakeAnim.setValue(0);
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
      ]).start();
      setPin('');
    }
    lastErrorRef.current = error;
  }, [error, shakeAnim]);

  function handlePressDigit(digit: string) {
    if (loading || pin.length >= PIN_LENGTH) return;
    const nextPin = pin + digit;
    setPin(nextPin);

    if (nextPin.length === PIN_LENGTH) {
      if (submitTimerRef.current) clearTimeout(submitTimerRef.current);
      submitTimerRef.current = setTimeout(() => {
        onSubmitPin(nextPin);
      }, 160);
    }
  }

  function handleBackspace() {
    if (loading || pin.length === 0) return;
    setPin((prev) => prev.slice(0, -1));
  }

  return (
    <View
      style={[
        styles.container,
        { paddingTop: topInset + 24, paddingBottom: Math.max(bottomInset, 20) + 12 },
      ]}
    >
      <View style={styles.headerBlock}>
        <Image source={LOGO_SOURCE} style={styles.logo} resizeMode="contain" />
        <Text style={styles.title}>{subtitle}</Text>
        <Text style={styles.accountText} numberOfLines={1}>
          {accountLabel}
        </Text>
      </View>

      {/* 6 Circular Dots */}
      <Animated.View
        style={[
          styles.dotsRow,
          { transform: [{ translateX: shakeAnim }] },
        ]}
      >
        {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
          const filled = idx < pin.length;
          return (
            <View
              key={idx}
              style={[
                styles.dot,
                filled && styles.dotFilled,
                Boolean(error) && !filled && styles.dotError,
              ]}
            />
          );
        })}
      </Animated.View>

      {/* Status / Error */}
      <View style={styles.statusArea}>
        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color="#1E64EE" />
            <Text style={styles.loadingText}>กำลังตรวจสอบรหัส PIN...</Text>
          </View>
        ) : error ? (
          <Text style={styles.errorText}>{error}</Text>
        ) : null}
      </View>

      {/* Circular Numeric Keypad (No Fingerprint) */}
      <View style={styles.keypad}>
        {KEYPAD_ROWS.map((row, rIdx) => (
          <View key={rIdx} style={styles.keypadRow}>
            {row.map((key, cIdx) => {
              if (key === 'empty') {
                return <View key={`empty-${cIdx}`} style={styles.keySpacer} />;
              }
              if (key === 'backspace') {
                return (
                  <TouchableOpacity
                    key="backspace"
                    style={styles.backspaceBtn}
                    onPress={handleBackspace}
                    disabled={loading || pin.length === 0}
                    activeOpacity={0.6}
                    accessibilityLabel="ลบตัวเลข"
                  >
                    <View
                      style={[
                        styles.backspaceShape,
                        (loading || pin.length === 0) && { opacity: 0.4 },
                      ]}
                    >
                      <View style={styles.backspaceTip} />
                      <View style={styles.backspaceBox}>
                        <Text style={styles.backspaceX}>✕</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              }
              return (
                <Pressable
                  key={key}
                  style={({ pressed }) => [
                    styles.keyCircle,
                    pressed && styles.keyCirclePressed,
                    loading && { opacity: 0.55 },
                  ]}
                  onPress={() => handlePressDigit(key)}
                  disabled={loading}
                >
                  {({ pressed }) => (
                    <Text style={[styles.keyText, pressed && styles.keyTextPressed]}>
                      {key}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <TouchableOpacity
        onPress={onSwitchAccount}
        disabled={loading}
        style={styles.switchBtn}
        activeOpacity={0.75}
      >
        <Text style={styles.switchText}>เข้าสู่ระบบด้วยบัญชีอื่น</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  headerBlock: {
    alignItems: 'center',
  },
  logo: {
    width: 128,
    height: 128,
    marginBottom: 8,
  },
  title: {
    fontSize: 19,
    color: '#1E293B',
    fontFamily: resolveSarabunFont('700'),
    textAlign: 'center',
  },
  accountText: {
    marginTop: 4,
    fontSize: 13,
    color: '#64748B',
    fontFamily: resolveSarabunFont('500'),
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 26,
    marginBottom: 8,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    backgroundColor: 'transparent',
  },
  dotFilled: {
    backgroundColor: '#1E64EE',
    borderColor: '#1E64EE',
  },
  dotError: {
    borderColor: '#EF4444',
  },
  statusArea: {
    minHeight: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#1E64EE',
    fontFamily: resolveSarabunFont('600'),
  },
  errorText: {
    fontSize: 13,
    color: '#DC2626',
    fontFamily: resolveSarabunFont('600'),
    textAlign: 'center',
  },
  keypad: {
    gap: 18,
    alignItems: 'center',
  },
  keypadRow: {
    flexDirection: 'row',
    gap: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: {
    fontSize: 28,
    color: '#334155',
    fontFamily: resolveSarabunFont('400'),
  },
  keyCirclePressed: {
    backgroundColor: '#1E64EE',
    borderColor: '#1E64EE',
  },
  keyTextPressed: {
    color: '#FFFFFF',
  },
  keySpacer: {
    width: 74,
    height: 74,
  },
  backspaceBtn: {
    width: 74,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backspaceShape: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backspaceTip: {
    width: 11,
    height: 11,
    borderLeftWidth: 1.8,
    borderBottomWidth: 1.8,
    borderColor: '#475569',
    transform: [{ rotate: '45deg' }],
    marginRight: -6,
  },
  backspaceBox: {
    width: 24,
    height: 18,
    borderWidth: 1.8,
    borderLeftWidth: 0,
    borderColor: '#475569',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backspaceX: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '700',
    lineHeight: 13,
  },
  switchBtn: {
    marginTop: 26,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  switchText: {
    fontSize: 14,
    color: '#64748B',
    fontFamily: resolveSarabunFont('600'),
    textDecorationLine: 'underline',
  },
});
