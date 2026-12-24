import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { resolveSarabunFont } from '../theme/sarabun';

const BANK_LOGO_ASSETS: Record<string, ImageSourcePropType> = {
  KBANK: require('../../assets/banks/KBANK.png'),
  KTB: require('../../assets/banks/KTB.png'),
  SCB: require('../../assets/banks/SCB.png'),
  BBL: require('../../assets/banks/BBL.png'),
  BAY: require('../../assets/banks/BAY.png'),
  TTB: require('../../assets/banks/TTB.png'),
  GSB: require('../../assets/banks/GSB.png'),
  BAAC: require('../../assets/banks/BAAC.png'),
  PromptPay: require('../../assets/banks/PromptPay.png'),
};

function resolveBankLogo(bankName: string): ImageSourcePropType | null {
  const name = (bankName || '').toLowerCase();

  if (name.includes('kbank') || name.includes('กสิกร')) {
    return BANK_LOGO_ASSETS.KBANK;
  }
  if (name.includes('ktb') || name.includes('กรุงไทย')) {
    return BANK_LOGO_ASSETS.KTB;
  }
  if (name.includes('scb') || name.includes('ไทยพาณิชย์')) {
    return BANK_LOGO_ASSETS.SCB;
  }
  if (name.includes('bbl') || name.includes('กรุงเทพ')) {
    return BANK_LOGO_ASSETS.BBL;
  }
  if (name.includes('bay') || name.includes('กรุงศรี')) {
    return BANK_LOGO_ASSETS.BAY;
  }
  if (name.includes('ttb') || name.includes('ทหารไทย') || name.includes('ธนชาต')) {
    return BANK_LOGO_ASSETS.TTB;
  }
  if (name.includes('gsb') || name.includes('ออมสิน')) {
    return BANK_LOGO_ASSETS.GSB;
  }
  if (name.includes('baac') || name.includes('เพื่อการเกษตร') || name.includes('ธ.ก.ส')) {
    return BANK_LOGO_ASSETS.BAAC;
  }
  if (name.includes('promptpay') || name.includes('พร้อมเพย์')) {
    return BANK_LOGO_ASSETS.PromptPay;
  }
  return null;
}

interface BankLogoBadgeProps {
  bankName: string;
  size?: number;
}

export function BankLogoBadge({ bankName, size = 38 }: BankLogoBadgeProps) {
  const logoSource = resolveBankLogo(bankName);
  const borderRadius = size / 2;

  if (!logoSource) {
    return (
      <View
        style={[
          styles.fallback,
          {
            width: size,
            height: size,
            borderRadius,
          },
        ]}
      >
        <Text
          style={[
            styles.fallbackLabel,
            {
              fontSize: Math.round(size * 0.36),
            },
          ]}
        >
          ฿
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
        },
      ]}
    >
      <Image
        source={logoSource}
        style={{ width: size, height: size, borderRadius }}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DBEAFE',
  },
  fallbackLabel: {
    color: '#1D4ED8',
    fontFamily: resolveSarabunFont('700'),
    fontWeight: '800',
    includeFontPadding: false,
    textAlign: 'center',
  },
});
