import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const LOGO_SOURCE = require('../../assets/logo.png');

interface CircularRevealSplashProps {
  /** Set to true once the app has finished hydrating session / initial data */
  ready: boolean;
  /** App title displayed below the logo */
  title: string;
  /** Short subtitle displayed below the title */
  subtitle: string;
  /** Minimum time in ms to keep the splash visible so the user sees the brand */
  minDurationMs?: number;
}

const CIRCLE_BASE_SIZE = 120;

export function CircularRevealSplash({
  ready,
  title,
  subtitle,
  minDurationMs = 850,
}: CircularRevealSplashProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [done, setDone] = useState(false);

  const pulseAnim = useRef(new Animated.Value(0)).current;
  const revealAnim = useRef(new Animated.Value(0)).current;
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const logoOpacity = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(0.86)).current;
  const startedRevealRef = useRef(false);

  const { width, height } = Dimensions.get('window');
  const diagonal = Math.hypot(width, height);
  const targetScale = (diagonal / CIRCLE_BASE_SIZE) * 1.15;

  // Entrance + pulsing halo while loading
  useEffect(() => {
    Animated.spring(logoScale, {
      toValue: 1,
      friction: 6,
      tension: 60,
      useNativeDriver: true,
    }).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 750,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();

    const timer = setTimeout(() => {
      setMinElapsed(true);
    }, minDurationMs);

    return () => {
      clearTimeout(timer);
      pulseLoop.stop();
    };
  }, [logoScale, minDurationMs, pulseAnim]);

  // Trigger circular reveal once ready and minimum display time elapsed
  useEffect(() => {
    if (!ready || !minElapsed || startedRevealRef.current) return;
    startedRevealRef.current = true;
    setRevealing(true);

    Animated.parallel([
      Animated.timing(revealAnim, {
        toValue: 1,
        duration: 620,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1.25,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        delay: 220,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setDone(true);
      }
    });
  }, [logoOpacity, logoScale, minElapsed, overlayOpacity, ready, revealAnim]);

  if (done) return null;

  const haloScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.38],
  });

  const haloOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.05],
  });

  const revealScale = revealAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.01, targetScale],
  });

  const revealOpacity = revealAnim.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.96, 1],
  });

  return (
    <Animated.View
      pointerEvents={revealing ? 'none' : 'auto'}
      style={[styles.overlay, { opacity: overlayOpacity }]}
    >
      {/* Expanding circular burst (Circular Reveal) */}
      <Animated.View
        style={[
          styles.revealCircle,
          {
            opacity: revealOpacity,
            transform: [{ scale: revealScale }],
          },
        ]}
      />

      {/* Brand content */}
      <Animated.View
        style={[
          styles.centerContent,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <View style={styles.logoWrapper}>
          <Animated.View
            style={[
              styles.haloRing,
              {
                opacity: haloOpacity,
                transform: [{ scale: haloScale }],
              },
            ]}
          />
          <View style={styles.logoBadge}>
            <Image
              source={LOGO_SOURCE}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
        </View>

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: '#1248A8',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  revealCircle: {
    position: 'absolute',
    width: CIRCLE_BASE_SIZE,
    height: CIRCLE_BASE_SIZE,
    borderRadius: CIRCLE_BASE_SIZE / 2,
    backgroundColor: '#EEF4FF',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoWrapper: {
    width: 148,
    height: 148,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  haloRing: {
    position: 'absolute',
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: '#FFFFFF',
  },
  logoBadge: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0B2B6B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  logoImage: {
    width: 82,
    height: 82,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    textAlign: 'center',
  },
});
