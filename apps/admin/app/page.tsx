import type { Metadata } from 'next';
import Link from 'next/link';
import LandingShowcase from './landing-showcase';

export const metadata: Metadata = {
  title: 'School Coupon — ระบบคูปองดิจิทัลและบัตรนักเรียน RFID สำหรับโรงเรียน',
  description:
    'เชื่อมผู้ปกครอง ร้านค้าโรงอาหาร และฝ่ายการเงินโรงเรียนในระบบเดียว เติมเงิน PromptPay ตั้งวงเงินรายวัน และชำระด้วยบัตร RFID อย่างปลอดภัย',
};

function BrandForkSpoonLogo() {
  return (
    <span className="landing-logo-box" aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path
          d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 3c-1.8 0-3 1.7-3 4.2 0 1.8.8 3.2 2 3.7V21h2V3h-1z"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

const HERO_TRUST_ITEMS = [
  {
    title: 'ปลอดภัย มั่นใจ',
    desc: 'ด้วยระบบมาตรฐานโรงเรียน',
    color: '#1D63ED',
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1.06 13.54L7.4 12l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41-5.64 5.66z" />
      </svg>
    ),
  },
  {
    title: 'จ่ายง่าย รวดเร็ว',
    desc: 'แตะจ่ายได้ทันที',
    color: '#059669',
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
      </svg>
    ),
  },
  {
    title: 'ตรวจสอบได้',
    desc: 'ดูประวัติการใช้จ่ายได้ตลอดเวลา',
    color: '#D97706',
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <rect x="4" y="13" width="3.5" height="7" rx="1" />
        <rect x="10.25" y="8" width="3.5" height="12" rx="1" />
        <rect x="16.5" y="4" width="3.5" height="16" rx="1" />
      </svg>
    ),
  },
  {
    title: 'ใช้งานได้ทุกที่ทุกเวลา',
    desc: 'นักเรียน ผู้ปกครอง และร้านค้า',
    color: '#7C3AED',
    icon: (
      <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
      </svg>
    ),
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'เติมเงินผ่าน PromptPay',
    desc: 'ผู้ปกครองเติมเงินเข้าคูปอง ผ่าน PromptPay ได้อย่างสะดวก',
    illustration: (
      <svg width="160" height="104" viewBox="0 0 160 104" fill="none" aria-hidden="true">
        {/* Smartphone Body */}
        <rect x="46" y="8" width="54" height="90" rx="11" fill="#1E293B" />
        <rect x="50" y="14" width="46" height="78" rx="7" fill="#FFFFFF" />
        <rect x="66" y="10.5" width="14" height="2.2" rx="1.1" fill="#475569" />
        {/* PromptPay Header Pill */}
        <rect x="54" y="34" width="38" height="14" rx="4" fill="#103E7E" />
        <text
          x="73"
          y="44"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="7"
          fontWeight="700"
          fontFamily="sans-serif"
        >
          PromptPay
        </text>
        {/* Mini QR Pattern */}
        <rect x="61" y="54" width="24" height="24" rx="3" fill="#F1F5F9" stroke="#CBD5E1" />
        <rect x="65" y="58" width="6" height="6" rx="1" fill="#1E3A8A" />
        <rect x="75" y="58" width="6" height="6" rx="1" fill="#1E3A8A" />
        <rect x="65" y="68" width="6" height="6" rx="1" fill="#1E3A8A" />
        <rect x="75" y="68" width="3" height="3" fill="#1D63ED" />
        <rect x="79" y="71" width="3" height="3" fill="#1D63ED" />
        {/* Floating Blue Plus Badge */}
        <circle cx="106" cy="54" r="14" fill="#2563EB" stroke="#FFFFFF" strokeWidth="3" />
        <path d="M106 48V60M100 54H112" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    step: 2,
    title: 'แตะบัตรที่เครื่อง',
    desc: 'นักเรียนแตะบัตรที่เครื่องในโรงอาหาร',
    illustration: (
      <svg width="170" height="104" viewBox="0 0 170 104" fill="none" aria-hidden="true">
        {/* Stainless Steel Terminal */}
        <rect x="86" y="20" width="60" height="78" rx="10" fill="#CBD5E1" />
        <rect x="90" y="24" width="52" height="70" rx="8" fill="#E2E8F0" />
        <rect x="94" y="30" width="44" height="44" rx="7" fill="#0F172A" />
        <rect x="98" y="34" width="36" height="36" rx="5" fill="#172554" />
        {/* Contactless Icon on Terminal Screen */}
        <circle cx="116" cy="52" r="11" stroke="#38BDF8" strokeWidth="1.6" strokeOpacity="0.65" />
        <path
          d="M111 47C114 50 114 54 111 57M115 44C119 48.5 119 55.5 115 60"
          stroke="#60A5FA"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Tilted Blue RFID Student Card */}
        <g transform="translate(26, 26) rotate(-14)">
          <rect x="0" y="0" width="68" height="44" rx="7" fill="#1D63ED" stroke="#93C5FD" strokeWidth="1.2" />
          <rect x="8" y="10" width="11" height="8" rx="2" fill="#FBBF24" />
          <path d="M51 15C53.5 18 53.5 22 51 25M55 12.5C58.5 17 58.5 23 55 27.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="8" y="28" width="28" height="4" rx="2" fill="rgba(255,255,255,0.65)" />
        </g>
      </svg>
    ),
  },
  {
    step: 3,
    title: 'ใช้จ่ายได้ทันที',
    desc: 'ซื้อสินค้าได้อย่างรวดเร็ว ไม่ต้องพกเงินสด',
    illustration: (
      <svg width="180" height="104" viewBox="0 0 180 104" fill="none" aria-hidden="true">
        {/* Wooden Tray */}
        <rect x="14" y="34" width="146" height="58" rx="14" fill="#B47B44" />
        <rect x="20" y="38" width="134" height="48" rx="10" fill="#D49B62" />
        {/* Left Bowl: Steamed Rice */}
        <ellipse cx="56" cy="60" rx="25" ry="20" fill="#E2E8F0" />
        <ellipse cx="56" cy="57" rx="22" ry="17" fill="#FFFFFF" />
        <ellipse cx="56" cy="54" rx="17" ry="12" fill="#F8FAFC" />
        {/* Right Bowl: Stir-fry / Meal */}
        <ellipse cx="116" cy="60" rx="26" ry="20" fill="#E2E8F0" />
        <ellipse cx="116" cy="57" rx="23" ry="17" fill="#FFFFFF" />
        <ellipse cx="116" cy="57" rx="19" ry="13" fill="#F59E0B" />
        <circle cx="108" cy="55" r="4.5" fill="#EA580C" />
        <circle cx="120" cy="54" r="4" fill="#16A34A" />
        <circle cx="115" cy="61" r="4.5" fill="#D97706" />
        <circle cx="125" cy="60" r="3.5" fill="#22C55E" />
        {/* Sparkles */}
        <path d="M148 24L153 16M156 30L164 26M157 38L165 39" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    ),
  },
];

const AUDIENCE_CARDS = [
  {
    title: 'สำหรับผู้ปกครอง',
    subtitle: 'เติมเงินง่าย ดูการใช้จ่ายของลูกได้ตลอด',
    bg: '#FFFFFF',
    border: '#E2E8F0',
    accent: '#059669',
    cornerIllustration: (
      <svg width="92" height="92" viewBox="0 0 96 96" fill="none" aria-hidden="true">
        {/* Yellow Sparkles Top-Left */}
        <path d="M8 22L16 14M6 34L17 31M10 45L19 46" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
        {/* Tilted Smartphone */}
        <g transform="translate(26, 8) rotate(8)">
          <rect x="0" y="0" width="52" height="76" rx="11" fill="#2563EB" />
          <rect x="4" y="5" width="44" height="66" rx="8" fill="#EFF6FF" />
          <rect x="17" y="7" width="18" height="3" rx="1.5" fill="#BFDBFE" />
          <rect x="11" y="21" width="30" height="30" rx="8" fill="#3B82F6" />
          <path
            d="M21 27v6a2 2 0 0 0 4 0v-6M23 27v16M30 27c-1.5 0-2.5 1.4-2.5 3.4 0 1.4.6 2.6 1.5 3V43h2V27h-1z"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        {/* Green Shield Badge */}
        <g transform="translate(56, 56)">
          <path
            d="M14 2L26 6.5v8.8c0 7.2-5 13.4-12 15.5C7 28.7 2 22.5 2 15.3V6.5L14 2z"
            fill="#10B981"
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <path d="M9 15.5l3.5 3.5 7-7" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    ),
    points: [
      'เติมเงินผ่าน PromptPay QR ฟรีค่าธรรมเนียม',
      'ดูรายการใช้จ่ายย้อนหลังรายวัน เดือน และปี',
      'ตั้งวงเงินต่อวันและอายัดบัตรหายได้ทันที',
    ],
  },
  {
    title: 'สำหรับร้านค้าโรงอาหาร',
    subtitle: 'ขายคล่อง แตะจ่ายไว ไม่ต้องเตรียมเงินทอน',
    bg: '#FFFFFF',
    border: '#E2E8F0',
    accent: '#D97706',
    cornerIllustration: (
      <img
        src="/admin/bento-vendor-chef.png"
        alt="พ่อครัวร้านค้าโรงอาหาร"
        className="landing-bento-chef-img"
      />
    ),
    points: [
      'รับชำระผ่านบัตร RFID เร็วทันช่วงพักเที่ยง',
      'ขายแบบออฟไลน์ได้เมื่อสัญญาณขาดช่วง',
      'สรุปยอดขายรายวันโปร่งใส รับเงินเต็ม 100%',
    ],
  },
  {
    title: 'สำหรับเจ้าหน้าที่โรงเรียน',
    subtitle: 'จัดการครบ จบในหน้า Web Admin เดียว',
    bg: '#FFFFFF',
    border: '#E2E8F0',
    accent: '#1D63ED',
    cornerIllustration: (
      <svg width="96" height="92" viewBox="0 0 100 92" fill="none" aria-hidden="true">
        {/* Yellow Sparkles */}
        <path d="M8 22L16 14M6 34L17 31M10 44L19 45" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
        {/* Tilted Laptop */}
        <g transform="translate(22, 16) rotate(7)">
          <rect x="4" y="0" width="60" height="42" rx="6" fill="#1E3A8A" />
          <rect x="8" y="4" width="52" height="34" rx="3" fill="#FFFFFF" />
          {/* Bar chart inside laptop */}
          <rect x="16" y="21" width="7" height="11" rx="2" fill="#93C5FD" />
          <rect x="27" y="15" width="7" height="17" rx="2" fill="#3B82F6" />
          <rect x="38" y="10" width="7" height="22" rx="2" fill="#1D4ED8" />
          {/* Laptop base */}
          <path d="M0 44h68l4 7H-4l4-7z" fill="#94A3B8" />
        </g>
        {/* Green Shield Badge */}
        <g transform="translate(64, 52)">
          <path
            d="M14 2L26 6.5v8.8c0 7.2-5 13.4-12 15.5C7 28.7 2 22.5 2 15.3V6.5L14 2z"
            fill="#10B981"
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <path d="M9 15.5l3.5 3.5 7-7" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    ),
    points: [
      'ออกบัตร RFID ทดแทนและโอนยอดเงินอัตโนมัติ',
      'จัดการข้อมูลนักเรียน ล็อค และร้านค้าในระบบ',
      'อนุมัติยอดโอนร้านค้าประจำวัน',
    ],
  },
];

const SAFETY_PILLARS = [
  {
    title: 'จำกัดวงเงินรายวัน',
    desc: 'ผู้ปกครองกำหนดเพดานการใช้จ่ายต่อวันของบุตรหลานได้ล่วงหน้า ช่วยฝึกวินัยทางการเงิน',
    cornerIllustration: (
      <svg width="68" height="68" viewBox="15 9 64 64" fill="none" aria-hidden="true">
        {/* Tilted Blue Limit Wallet/Card */}
        <g transform="translate(22, 12) rotate(7)">
          <rect x="0" y="0" width="48" height="36" rx="8" fill="#2563EB" />
          <rect x="6" y="7" width="12" height="9" rx="2.5" fill="#FCD34D" />
          <rect x="6" y="21" width="26" height="4" rx="2" fill="#93C5FD" />
          <rect x="6" y="28" width="18" height="3" rx="1.5" fill="#BFDBFE" />
        </g>
        {/* Check Badge */}
        <g transform="translate(46, 40)">
          <circle cx="15" cy="15" r="14" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M9.5 15.5l3.5 3.5 7-7" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    ),
  },
  {
    title: 'อายัดบัตรหายทันที',
    desc: 'หากบัตร RFID สูญหาย สามารถอายัดจากมือถือและให้โรงเรียนออกบัตรใหม่พร้อมยอดเงินเดิม',
    cornerIllustration: (
      <svg width="68" height="68" viewBox="15 5 64 64" fill="none" aria-hidden="true">
        {/* Tilted RFID Card */}
        <g transform="translate(20, 11) rotate(-6)">
          <rect x="0" y="0" width="46" height="32" rx="7" fill="#3B82F6" />
          <rect x="6" y="8" width="10" height="8" rx="2" fill="#DBEAFE" />
          <path d="M25 12c2.5 2 2.5 6 0 8M30 9.5c4 3.5 4 9.5 0 13" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* Amber Padlock Badge */}
        <g transform="translate(45, 32)">
          <path
            d="M8 14V10a7 7 0 0 1 14 0v4"
            stroke="#1E3A8A"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
          <rect x="3" y="13" width="24" height="20" rx="6" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="15" cy="22" r="2.5" fill="#FFFFFF" />
          <path d="M15 24v3.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </svg>
    ),
  },
  {
    title: 'ขายต่อเนื่องแม้ออฟไลน์',
    desc: 'มีระบบตรวจสอบสถานะบัตรและจำกัดยอดออฟไลน์ไม่เกิน 12 ชั่วโมงตามกติกาความปลอดภัย',
    cornerIllustration: (
      <svg width="68" height="68" viewBox="14 9 64 64" fill="none" aria-hidden="true">
        {/* Tilted Terminal / Signal Screen */}
        <g transform="translate(21, 12) rotate(6)">
          <rect x="0" y="0" width="50" height="38" rx="7" fill="#1E3A8A" />
          <rect x="4" y="4" width="42" height="30" rx="4" fill="#FFFFFF" />
          <rect x="10" y="20" width="6" height="9" rx="1.8" fill="#93C5FD" />
          <rect x="19" y="15" width="6" height="14" rx="1.8" fill="#3B82F6" />
          <rect x="28" y="9" width="6" height="20" rx="1.8" fill="#1D4ED8" />
        </g>
        {/* Green Verified Shield */}
        <g transform="translate(50, 40)">
          <path
            d="M13 2L24 6.2v8.2c0 6.8-4.6 12.6-11 14.6C6.6 27 2 21.2 2 14.4V6.2L13 2z"
            fill="#10B981"
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <path d="M8.5 14.8l3.2 3.2 6.5-6.5" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    ),
  },
  {
    title: 'โปร่งใสตรวจสอบได้',
    desc: 'บันทึกทุกรายการเติมเงิน ชำระเงิน ยกเลิกบิล และอนุมัติยอดโอน ตรวจสอบย้อนหลังได้ครบ',
    cornerIllustration: (
      <svg width="68" height="68" viewBox="13 8 64 64" fill="none" aria-hidden="true">
        {/* Tilted Audit Document */}
        <g transform="translate(22, 10) rotate(6)">
          <rect x="0" y="0" width="44" height="52" rx="8" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="2" />
          <rect x="0" y="0" width="44" height="14" rx="7" fill="#2563EB" />
          <rect x="8" y="21" width="26" height="4" rx="2" fill="#CBD5E1" />
          <rect x="8" y="29" width="20" height="4" rx="2" fill="#E2E8F0" />
          <rect x="8" y="37" width="24" height="4" rx="2" fill="#CBD5E1" />
        </g>
        {/* Green Verified Shield */}
        <g transform="translate(49, 41)">
          <path
            d="M13 2L24 6.2v8.2c0 6.8-4.6 12.6-11 14.6C6.6 27 2 21.2 2 14.4V6.2L13 2z"
            fill="#10B981"
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <path d="M8.5 14.8l3.2 3.2 6.5-6.5" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    ),
  },
];

export default function LandingPage() {
  return (
    <div className="landing-root">
      {/* Floating Pill Navbar (Image 2 Style) */}
      <header className="landing-navbar">
        <div className="landing-nav-pill">
          <Link href="/" className="landing-brand">
            <BrandForkSpoonLogo />
            <div>
              <div className="landing-brand-name">School Coupon</div>
              <div className="landing-brand-sub">ระบบคูปองดิจิทัลโรงเรียน</div>
            </div>
          </Link>

          <nav className="landing-nav-links" aria-label="เมนูหลัก">
            <a href="#top" className="landing-nav-link is-active">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
              </svg>
              <span>หน้าหลัก</span>
            </a>
            <span className="landing-nav-sep" aria-hidden="true" />
            <a href="#audiences" className="landing-nav-link">
              จุดเด่นระบบ
            </a>
            <span className="landing-nav-sep" aria-hidden="true" />
            <a href="#roles" className="landing-nav-link">
              ตัวอย่างหน้าจอ
            </a>
            <span className="landing-nav-sep" aria-hidden="true" />
            <a href="#safety" className="landing-nav-link">
              ความปลอดภัย
            </a>
          </nav>

          <div className="landing-nav-actions">
            <Link href="/admin/login" className="landing-btn-nav">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
              <span>เข้าสู่ระบบเจ้าหน้าที่</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Top Hero Section with Single Unified Cafeteria + Student + Merchant Photo */}
        <section className="landing-hero-v2">
          <picture className="landing-hero-bg-picture">
            <source media="(max-width: 768px)" srcSet="/admin/hero-scene-mobile.jpg" />
            <img
              src="/admin/hero-scene.jpg"
              alt="นักเรียนแตะบัตร RFID ชำระค่าอาหารกับร้านค้าในโรงอาหาร"
              className="landing-hero-bg-img"
            />
          </picture>

          {/* Soft Left White Fade so Headline Stays Crisp */}
          <div className="landing-hero-scrim" aria-hidden="true" />

          <div className="landing-container landing-hero-v2-inner">
            <div className="landing-hero-copy">
              <h1 className="landing-h1-v2">
                ปลอดภัย <span className="landing-h1-accent">ไร้เงินสด</span>
              </h1>

              <p className="landing-hero-desc-v2">
                ให้ลูกใช้บัตร RFID แตะจ่ายค่าอาหารได้สะดวก ผู้ปกครองเติมเงินผ่าน PromptPay
                ตั้งวงเงินรายวันและดูประวัติการใช้จ่ายได้ทันที พร้อมระบบจัดการโรงเรียน
              </p>

              <div className="landing-cta-group">
                <Link href="/admin/login" className="landing-btn-primary-v2">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z" />
                  </svg>
                  <span style={{ textAlign: 'left', lineHeight: 1.2 }}>
                    <span style={{ display: 'block', fontSize: '1.08rem' }}>เข้าสู่ระบบเจ้าหน้าที่</span>
                    <span style={{ display: 'block', fontSize: '0.86rem', opacity: 0.92 }}>
                      (Web Admin)
                    </span>
                  </span>
                  <span aria-hidden="true" style={{ marginLeft: '0.5rem', fontSize: '1.2rem' }}>
                    →
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Floating White 4-Pillar Trust Bar overlapping bottom of Hero */}
        <section className="landing-floating-strip-wrap">
          <div className="landing-container">
            <div className="landing-floating-strip">
              {HERO_TRUST_ITEMS.map((item, idx) => (
                <div
                  key={item.title}
                  className={`landing-strip-item ${idx > 0 ? 'has-divider' : ''}`}
                >
                  <span
                    className="landing-strip-icon"
                    style={{ color: item.color }}
                  >
                    {item.icon}
                  </span>
                  <div>
                    <div className="landing-strip-title">{item.title}</div>
                    <div className="landing-strip-desc">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works 3-Step Section (Immediately after Hero & Trust Bar) */}
        <section className="landing-how-section">
          {/* Subtle decorative school silhouette in bottom-right corner */}
          <svg
            className="landing-how-school-wm"
            width="180"
            height="120"
            viewBox="0 0 180 120"
            fill="none"
            aria-hidden="true"
          >
            <rect x="40" y="54" width="100" height="66" rx="4" fill="#DBEAFE" />
            <path d="M28 56L90 22L152 56H28Z" fill="#BFDBFE" />
            <circle cx="90" cy="48" r="8" fill="#EFF6FF" />
            <rect x="82" y="88" width="16" height="32" rx="2" fill="#93C5FD" />
            <rect x="52" y="72" width="12" height="14" rx="2" fill="#93C5FD" />
            <rect x="116" y="72" width="12" height="14" rx="2" fill="#93C5FD" />
          </svg>

          <div className="landing-container" style={{ position: 'relative', zIndex: 2 }}>
            <div className="landing-how-heading">
              <h2 className="landing-how-title">ระบบทำงานอย่างไร ?</h2>
            </div>

            <div className="landing-how-grid">
              {HOW_IT_WORKS_STEPS.map((item, idx) => (
                <div key={item.step} className="landing-how-step-slot">
                  <article className="landing-how-card">
                    <div className="landing-how-card-head">
                      <span className="landing-how-num">{item.step}</span>
                      <h3 className="landing-how-card-title">{item.title}</h3>
                    </div>
                    <div className="landing-how-illus-box">{item.illustration}</div>
                    <p className="landing-how-card-desc">{item.desc}</p>
                  </article>

                  {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                    <span className="landing-how-arrow" aria-hidden="true">
                      →
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3-Audience Bento Grid (Sky Pastel Theme) */}
        <section id="audiences" className="landing-audiences-sky-section">
          {/* Decorative Soft Clouds */}
          <svg className="landing-aud-cloud-l" width="145" height="72" viewBox="0 0 140 72" fill="none" aria-hidden="true">
            <path
              d="M24 62h92c11 0 20-8.5 20-19s-8.5-18.8-19.2-19C112 10.5 99 2 84 2 69.8 2 57.6 10 52 21.8 48.2 19.6 43.8 18.4 39 18.4 24.6 18.4 13 30 13 44.2c0 2.5.4 4.9 1 7.1C6 53.3 0 58.6 0 62h24z"
              fill="#FFFFFF"
              fillOpacity="0.82"
            />
          </svg>
          <svg className="landing-aud-cloud-r" width="160" height="80" viewBox="0 0 160 80" fill="none" aria-hidden="true">
            <path
              d="M26 70h108c13 0 24-9.5 24-21.5S148 27 135 27c-5.5-15.5-20.5-26-38-26-17 0-31.5 10-38 24.5-4.5-2.5-9.5-3.8-15-3.8-16.5 0-30 13.5-30 30 0 2.8.4 5.5 1.2 8C6 61.5 0 66.5 0 70h26z"
              fill="#FFFFFF"
              fillOpacity="0.86"
            />
          </svg>

          {/* Pastel School & Trees Illustration on Right */}
          <svg
            className="landing-aud-school-r"
            width="210"
            height="170"
            viewBox="0 0 210 170"
            fill="none"
            aria-hidden="true"
          >
            {/* Soft Green Bushes */}
            <circle cx="34" cy="134" r="24" fill="#A7F3D0" />
            <circle cx="58" cy="140" r="18" fill="#6EE7B7" />
            {/* School Building */}
            <rect x="64" y="76" width="124" height="68" rx="4" fill="#DCEBFF" />
            <rect x="102" y="48" width="48" height="96" rx="3" fill="#FFFFFF" />
            <path d="M94 50L126 26L158 50H94Z" fill="#60A5FA" />
            <path d="M56 78L82 60L102 78H56Z" fill="#93C5FD" />
            <path d="M150 78L170 60L196 78H150Z" fill="#93C5FD" />
            <circle cx="126" cy="64" r="10" fill="#EFF6FF" stroke="#F87171" strokeWidth="2.5" />
            <path d="M126 64V58M126 64H130" stroke="#1E3A8A" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="116" y="110" width="20" height="34" rx="3" fill="#3B82F6" />
            <rect x="74" y="88" width="16" height="22" rx="2" fill="#93C5FD" />
            <rect x="162" y="88" width="16" height="22" rx="2" fill="#93C5FD" />
          </svg>

          {/* Bottom Blue Rolling Waves */}
          <svg
            className="landing-aud-bottom-waves"
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 44 C260 12 520 74 840 36 C1120 4 1300 42 1440 28 V120 H0 Z"
              fill="#60A5FA"
              fillOpacity="0.55"
            />
            <path
              d="M0 68 C320 44 680 96 1060 56 C1250 38 1360 54 1440 48 V120 H0 Z"
              fill="#2563EB"
            />
          </svg>

          <div className="landing-container" style={{ position: 'relative', zIndex: 3 }}>
            <div className="landing-section-head landing-aud-head">
              <h2 className="landing-h2 landing-aud-h2">
                เชื่อมความสุขของบ้าน โรงอาหาร และ{' '}
                <span className="landing-aud-highlight">
                  โรงเรียน
                  <svg
                    className="landing-aud-underline"
                    viewBox="0 0 160 14"
                    fill="none"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path d="M3 10C48 3 106 3 157 9" stroke="#FBBF24" strokeWidth="4.5" strokeLinecap="round" />
                  </svg>
                </span>
              </h2>
              <p className="landing-lead landing-aud-lead">
                ทุกฝ่ายใช้งานง่ายในรูปแบบที่ออกแบบมาเพื่อหน้างานจริง ทั้งบนมือถือและเว็บแอดมิน
              </p>
            </div>

            <div className="landing-bento-grid">
              {AUDIENCE_CARDS.map((card) => (
                <article
                  key={card.title}
                  className="landing-bento-card"
                  style={{ background: card.bg, borderColor: card.border }}
                >
                  <div className="landing-bento-deco">{card.cornerIllustration}</div>

                  <div className="landing-bento-label" style={{ color: card.accent }}>
                    {card.title}
                  </div>

                  <h3 className="landing-bento-title">{card.subtitle}</h3>

                  <ul className="landing-bento-list">
                    {card.points.map((point) => (
                      <li key={point}>
                        <span
                          className="landing-bento-bullet"
                          style={{ color: card.accent }}
                          aria-hidden="true"
                        >
                          •
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Role Showcase */}
        <LandingShowcase />

        {/* Safety & Reliability + CTA Sky Section */}
        <section id="safety" className="landing-safety-sky-section">
          {/* Decorative Soft Clouds */}
          <svg className="landing-safety-cloud-l" width="145" height="72" viewBox="0 0 140 72" fill="none" aria-hidden="true">
            <path
              d="M24 62h92c11 0 20-8.5 20-19s-8.5-18.8-19.2-19C112 10.5 99 2 84 2 69.8 2 57.6 10 52 21.8 48.2 19.6 43.8 18.4 39 18.4 24.6 18.4 13 30 13 44.2c0 2.5.4 4.9 1 7.1C6 53.3 0 58.6 0 62h24z"
              fill="#FFFFFF"
              fillOpacity="0.82"
            />
          </svg>
          <svg className="landing-safety-cloud-r" width="160" height="80" viewBox="0 0 160 80" fill="none" aria-hidden="true">
            <path
              d="M26 70h108c13 0 24-9.5 24-21.5S148 27 135 27c-5.5-15.5-20.5-26-38-26-17 0-31.5 10-38 24.5-4.5-2.5-9.5-3.8-15-3.8-16.5 0-30 13.5-30 30 0 2.8.4 5.5 1.2 8C6 61.5 0 66.5 0 70h26z"
              fill="#FFFFFF"
              fillOpacity="0.86"
            />
          </svg>

          {/* Decorative Bottom-Left Pastel Leaves & Bottom-Right School Building */}
          <svg className="landing-safety-leaves-l" width="140" height="175" viewBox="0 0 140 175" fill="none" aria-hidden="true">
            <path d="M-12 175 C8 122 36 86 64 56 C70 98 52 142 18 175 Z" fill="#93C5FD" fillOpacity="0.55" />
            <path d="M-8 175 C26 146 66 130 108 122 C88 152 54 170 10 175 Z" fill="#BFDBFE" fillOpacity="0.72" />
          </svg>

          <svg className="landing-safety-school-r" width="185" height="165" viewBox="0 0 175 150" fill="none" aria-hidden="true">
            <rect x="26" y="76" width="124" height="62" rx="4" fill="#DCEBFF" />
            <rect x="64" y="48" width="48" height="90" rx="3" fill="#FFFFFF" />
            <path d="M56 50L88 26L120 50H56Z" fill="#60A5FA" />
            <path d="M18 78L44 60L64 78H18Z" fill="#93C5FD" />
            <path d="M112 78L132 60L158 78H112Z" fill="#93C5FD" />
            <circle cx="88" cy="64" r="10" fill="#EFF6FF" stroke="#F87171" strokeWidth="2.5" />
            <path d="M88 64V58M88 64H92" stroke="#1E3A8A" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="78" y="108" width="20" height="30" rx="3" fill="#3B82F6" />
            <rect x="36" y="88" width="16" height="22" rx="2" fill="#93C5FD" />
            <rect x="124" y="88" width="16" height="22" rx="2" fill="#93C5FD" />
          </svg>

          {/* Soft Rolling Bottom Cloud Mist transitioning cleanly to Footer */}
          <svg
            className="landing-safety-bottom-waves"
            viewBox="0 0 1440 96"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 54 C240 16 520 82 840 44 C1120 12 1300 46 1440 34 V96 H0 Z"
              fill="#FFFFFF"
              fillOpacity="0.55"
            />
            <path
              d="M0 72 C360 40 720 88 1080 62 C1260 49 1360 66 1440 60 V96 H0 Z"
              fill="#F8FAFC"
            />
          </svg>

          <div className="landing-container" style={{ position: 'relative', zIndex: 3 }}>
            <div className="landing-section-head landing-safety-head">
              <h2 className="landing-h2 landing-safety-h2">
                <span>วางใจได้ในทุกบาท ทุกขั้นตอน</span>
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 28 28"
                  fill="none"
                  className="landing-safety-sparkles"
                  aria-hidden="true"
                >
                  <path d="M5 10L11 4" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M8 16L19 14" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M7 22L15 24" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
                </svg>
              </h2>

              <p className="landing-lead landing-safety-lead">
                ออกแบบกฎทางธุรกิจและระบบตรวจสอบจากฐานข้อมูลจริง ป้องกันยอดติดลบและการใช้งานผิดเงื่อนไข
              </p>
            </div>

            <div className="landing-safety-grid">
              {SAFETY_PILLARS.map((item) => (
                <div key={item.title} className="landing-safety-card">
                  <div className="landing-safety-deco">{item.cornerIllustration}</div>
                  <h3 className="landing-safety-title">{item.title}</h3>
                  <p className="landing-safety-desc">{item.desc}</p>
                </div>
              ))}
            </div>

            {/* Bottom CTA Banner with Student Mascot */}
            <div className="landing-cta-banner-wrap">
              <div className="landing-cta-banner">
                <div className="landing-cta-mascot-slot">
                  <img
                    src="/admin/mascot-hero.png"
                    alt="มาสคอต School Coupon"
                    className="landing-cta-mascot-img"
                  />
                </div>

                <div className="landing-cta-copy">
                  <h2 className="landing-cta-title">พร้อมจัดการระบบคูปองโรงเรียนแล้วหรือยัง?</h2>
                  <p className="landing-cta-sub">
                    เจ้าหน้าที่และผู้ดูแลระบบสามารถเข้าสู่หน้า Web Admin เพื่อจัดการนักเรียน บัตร RFID ร้านค้า และรอบโอนเงินได้ทันที
                  </p>
                </div>

                <div className="landing-cta-actions">
                  <Link href="/admin/login" className="landing-cta-white-btn">
                    <span>เข้าสู่ระบบเจ้าหน้าที่</span>
                    <span className="landing-cta-chevron" aria-hidden="true">
                      ›
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Multi-Column Footer */}
      <footer className="landing-footer">
        <div className="landing-container landing-footer-grid">
          <div>
            <div className="landing-brand" style={{ marginBottom: '0.75rem' }}>
              <BrandForkSpoonLogo />
              <div>
                <div className="landing-brand-name">School Coupon</div>
                <div className="landing-brand-sub">ระบบคูปองดิจิทัลสำหรับโรงเรียน</div>
              </div>
            </div>
            <p className="landing-footer-copy">
              แพลตฟอร์มการชำระเงินแบบไร้เงินสดสำหรับโรงเรียน ผู้ปกครอง และร้านค้าในโรงอาหาร เพื่อความสะดวก ปลอดภัย และตรวจสอบได้
            </p>
          </div>

          <div>
            <div className="landing-footer-head">ส่วนประกอบระบบ</div>
            <ul className="landing-footer-links">
              <li>
                <a href="#audiences">สำหรับผู้ปกครอง</a>
              </li>
              <li>
                <a href="#roles">สำหรับร้านค้า (POS)</a>
              </li>
              <li>
                <a href="#safety">ระบบควบคุมความปลอดภัย</a>
              </li>
            </ul>
          </div>

          <div>
            <div className="landing-footer-head">การเข้าใช้งาน</div>
            <ul className="landing-footer-links">
              <li>
                <Link href="/admin/login">เข้าสู่ระบบเจ้าหน้าที่</Link>
              </li>
              <li>
                <Link href="/admin">แดชบอร์ดจัดการระบบ</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="landing-container landing-footer-bottom">
          <span>© 2026 School Coupon System • โรงเรียนและโรงอาหารดิจิทัล</span>
          <span>ภาษาไทย (TH Sarabun)</span>
        </div>
      </footer>
    </div>
  );
}
