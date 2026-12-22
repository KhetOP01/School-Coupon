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

interface PinPadStepProps {
  loading?: boolean;
  externalError?: string | null;
  onPinConfirmed: (pin: string) => void;
}

const PIN_LENGTH = 6;
const KEYPAD_ROWS: Array<Array<string | 'empty' | 'backspace'>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['empty', '0', 'backspace'],
];

export function PinPadStep({
  loading = false,
  externalError = null,
  onPinConfirmed,
}: PinPadStepProps) {
  const [phase, setPhase] = useState<'create' | 'confirm'>('create');
  const [firstPin, setFirstPin] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  function triggerShake() {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }

  function handleResetToCreate() {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    setPhase('create');
    setFirstPin('');
    setCurrentPin('');
    setLocalError(null);
  }

  function handlePressDigit(digit: string) {
    if (loading || currentPin.length >= PIN_LENGTH) return;
    setLocalError(null);
    const nextPin = currentPin + digit;
    setCurrentPin(nextPin);

    if (nextPin.length === PIN_LENGTH) {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        if (phase === 'create') {
          setFirstPin(nextPin);
          setCurrentPin('');
          setPhase('confirm');
        } else if (nextPin === firstPin) {
          onPinConfirmed(nextPin);
        } else {
          setLocalError('รหัส PIN ไม่ตรงกัน กรุณาใส่อีกครั้ง');
          triggerShake();
          setCurrentPin('');
        }
      }, 180);
    }
  }

  function handleBackspace() {
    if (loading || currentPin.length === 0) return;
    setLocalError(null);
    setCurrentPin((prev) => prev.slice(0, -1));
  }

  const displayError = localError || externalError;

  return (
    <View style={styles.container}>
      <Image source={LOGO_SOURCE} style={styles.logo} resizeMode="contain" />

      <Text style={styles.title}>
        {phase === 'create' ? 'กรุณาตั้งรหัสผ่าน PIN' : 'ยืนยันรหัสผ่าน PIN อีกครั้ง'}
      </Text>
      <Text style={styles.subtitle}>
        {phase === 'create'
          ? 'กำหนดตัวเลข 6 หลักสำหรับเข้าสู่ระบบ'
          : 'กรอกรหัส 6 หลักเดิมซ้ำอีกครั้งเพื่อยืนยัน'}
      </Text>

      {/* 6 Circular Dots */}
      <Animated.View
        style={[
          styles.dotsRow,
          { transform: [{ translateX: shakeAnim }] },
        ]}
      >
        {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
          const filled = idx < currentPin.length;
          return (
            <View
              key={idx}
              style={[
                styles.dot,
                filled && styles.dotFilled,
                Boolean(displayError) && !filled && styles.dotError,
              ]}
            />
          );
        })}
      </Animated.View>

      {/* Error or Loading Area */}
      <View style={styles.statusArea}>
        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color="#1E64EE" />
            <Text style={styles.loadingText}>กำลังลงทะเบียน...</Text>
          </View>
        ) : displayError ? (
          <Text style={styles.errorText}>{displayError}</Text>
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
                    disabled={loading || currentPin.length === 0}
                    activeOpacity={0.6}
                    accessibilityLabel="ลบตัวเลข"
                  >
                    <View
                      style={[
                        styles.backspaceShape,
                        (loading || currentPin.length === 0) && { opacity: 0.45 },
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

      {phase === 'confirm' && !loading ? (
        <TouchableOpacity
          onPress={handleResetToCreate}
          style={styles.resetBtn}
          activeOpacity={0.75}
        >
          <Text style={styles.resetText}>ตั้งรหัส PIN ใหม่</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  logo: {
    width: 112,
    height: 112,
    marginBottom: 6,
  },
  title: {
    fontSize: 18,
    color: '#1E293B',
    fontFamily: resolveSarabunFont('700'),
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: '#64748B',
    fontFamily: resolveSarabunFont('400'),
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 22,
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
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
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
    gap: 16,
    alignItems: 'center',
  },
  keypadRow: {
    flexDirection: 'row',
    gap: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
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
    width: 72,
    height: 72,
  },
  backspaceBtn: {
    width: 72,
    height: 72,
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
  resetBtn: {
    marginTop: 18,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  resetText: {
    fontSize: 13,
    color: '#1E64EE',
    fontFamily: resolveSarabunFont('600'),
    textDecorationLine: 'underline',
  },
});
