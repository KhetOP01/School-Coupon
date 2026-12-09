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
    title: 'ปลอดภัย มั่นใจได้',
    desc: 'ด้วยระบบที่ได้มาตรฐาน',
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path
          d="M24 4L8 10.5v11.8c0 10.2 6.8 19.6 16 22.7 9.2-3.1 16-12.5 16-22.7V10.5L24 4z"
          fill="#2563EB"
        />
        <path
          d="M17.5 24.5l4.5 4.5 9-9"
          stroke="#FFFFFF"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    title: 'เติมเงินง่าย',
    desc: 'ผ่านช่องทางที่หลากหลาย',
    icon: (
      <svg width="52" height="48" viewBox="0 0 52 48" fill="none" aria-hidden="true">
        <rect x="6" y="11" width="32" height="24" rx="5" fill="#2563EB" />
        <path d="M10 11l20-5a3 3 0 0 1 3.7 2.2L35 11H10z" fill="#60A5FA" />
        <rect x="26" y="20" width="12" height="7" rx="3" fill="#93C5FD" />
        <circle cx="38" cy="34" r="9" fill="#65A30D" stroke="#FFFFFF" strokeWidth="2.2" />
        <path d="M38 30v8M34 34h8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'ใช้คูปองสะดวก',
    desc: 'แค่มีบัตร ก็ใช้ได้ทันที',
    icon: (
      <svg width="52" height="48" viewBox="0 0 52 48" fill="none" aria-hidden="true">
        <rect x="6" y="10" width="34" height="24" rx="5" fill="#2563EB" />
        <rect x="6" y="15" width="34" height="5" fill="#93C5FD" />
        <rect x="11" y="24" width="10" height="4" rx="1.5" fill="#DBEAFE" />
        <circle cx="39" cy="33" r="9" fill="#65A30D" stroke="#FFFFFF" strokeWidth="2.2" />
        <path d="M39 29v8M35 33h8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'ตรวจสอบยอดได้ทันที',
    desc: 'ผ่านเว็บไซต์หรือแอปพลิเคชัน',
    icon: (
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="6" y="29" width="6.5" height="12" rx="3.2" fill="#60A5FA" />
        <rect x="16" y="22" width="6.5" height="19" rx="3.2" fill="#3B82F6" />
        <rect x="26" y="15" width="6.5" height="26" rx="3.2" fill="#2563EB" />
        <rect x="36" y="8" width="6.5" height="33" rx="3.2" fill="#1D4ED8" />
      </svg>
    ),
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'ผู้ปกครองเติมเงิน',
    desc: 'ผ่านแอป เพื่อเติมเงินให้บุตรหลาน',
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
    title: 'นักเรียนใช้คูปอง',
    desc: 'นำบัตรคูปองจ่ายที่ร้านค้าในโรงเรียน',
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
    title: 'ร้านค้ารับชำระ',
    desc: 'ระบบจะตัดยอดอัตโนมัติอย่างรวดเร็ว',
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

        {/* Floating Stats Bar */}
        <section className="landing-stats-wrap" aria-label="สถิติการใช้งานระบบ">
          <div className="landing-container">
            <div className="landing-stats-bar">
              <div className="landing-stat-item">
                <div className="landing-stat-icon" aria-hidden="true">
                  <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
                    <path d="M21 5L7 13v3h28v-3L21 5z" fill="#1E5AE6" />
                    <rect x="10" y="16" width="22" height="19" rx="1.5" fill="#2563EB" />
                    <rect x="14" y="20" width="4" height="4" rx="0.8" fill="#FFFFFF" />
                    <rect x="24" y="20" width="4" height="4" rx="0.8" fill="#FFFFFF" />
                    <rect x="18" y="26" width="6" height="9" rx="1" fill="#FFFFFF" />
                    <path d="M21 5v4" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="landing-stat-text">
                  <div className="landing-stat-num">12+</div>
                  <div className="landing-stat-label">โรงเรียนที่ใช้งาน</div>
                </div>
              </div>

              <div className="landing-stat-divider" aria-hidden="true" />

              <div className="landing-stat-item">
                <div className="landing-stat-icon" aria-hidden="true">
                  <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
                    <circle cx="21" cy="14" r="5" fill="#2563EB" />
                    <circle cx="12" cy="17" r="3.8" fill="#60A5FA" />
                    <circle cx="30" cy="17" r="3.8" fill="#60A5FA" />
                    <path d="M12.5 32c0-4.7 3.8-8.5 8.5-8.5s8.5 3.8 8.5 8.5v2H12.5v-2z" fill="#1E5AE6" />
                    <path d="M6 32c0-3.3 2.7-6 6-6 1.2 0 2.3.3 3.2.9-1.7 1.4-2.7 3.4-2.7 5.7V34H6v-2z" fill="#60A5FA" />
                    <path d="M36 32c0-3.3-2.7-6-6-6-1.2 0-2.3.3-3.2.9 1.7 1.4 2.7 3.4 2.7 5.7V34H36v-2z" fill="#60A5FA" />
                  </svg>
                </div>
                <div className="landing-stat-text">
                  <div className="landing-stat-num">25,000+</div>
                  <div className="landing-stat-label">ผู้ใช้งานทั้งหมด</div>
                </div>
              </div>

              <div className="landing-stat-divider" aria-hidden="true" />

              <div className="landing-stat-item">
                <div className="landing-stat-icon" aria-hidden="true">
                  <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
                    <rect x="8" y="18" width="26" height="17" rx="2" fill="#2563EB" />
                    <path d="M6 12l2.5-5h25L36 12v5a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0v-5z" fill="#EF4444" />
                    <path d="M12 12v5a3 3 0 006 0v-5h-6zm12 0v5a3 3 0 006 0v-5h-6z" fill="#FFFFFF" />
                    <rect x="13" y="23" width="7" height="6" rx="1" fill="#BAE6FD" />
                    <rect x="23" y="23" width="6" height="12" rx="1" fill="#FDE047" />
                  </svg>
                </div>
                <div className="landing-stat-text">
                  <div className="landing-stat-num">150+</div>
                  <div className="landing-stat-label">ร้านค้าที่เข้าร่วม</div>
                </div>
              </div>

              <div className="landing-stat-divider" aria-hidden="true" />

              <div className="landing-stat-item">
                <div className="landing-stat-icon" aria-hidden="true">
                  <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
                    <path d="M13 8h16v10c0 4.4-3.6 8-8 8s-8-3.6-8-8V8z" fill="#F59E0B" />
                    <path d="M13 11H8.5c0 4.2 2 7 4.5 7.5V11zm16 0h4.5c0 4.2-2 7-4.5 7.5V11z" stroke="#FBBF24" strokeWidth="2.5" strokeLinejoin="round" />
                    <rect x="19" y="25" width="4" height="6" fill="#D97706" />
                    <rect x="14" y="31" width="14" height="4" rx="1.5" fill="#F59E0B" />
                    <path d="M21 12.5l1.1 2.2 2.4.3-1.7 1.7.4 2.4-2.2-1.1-2.2 1.1.4-2.4-1.7-1.7 2.4-.3 1.1-2.2z" fill="#FEF3C7" />
                  </svg>
                </div>
                <div className="landing-stat-text">
                  <div className="landing-stat-num">500,000+</div>
                  <div className="landing-stat-label">รายการธุรกรรม</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features & How It Works Section */}
        <section className="landing-how-section" style={{ marginTop: 0, paddingTop: '2.5rem' }}>
          <div className="landing-container" style={{ position: 'relative', zIndex: 2 }}>
            <div className="landing-features-head">
              <span className="landing-features-line" aria-hidden="true" />
              <h2 className="landing-how-title">จุดเด่นของระบบ</h2>
              <span className="landing-features-line" aria-hidden="true" />
            </div>

            <div className="landing-features-grid">
              {HERO_TRUST_ITEMS.map((item) => (
                <article key={item.title} className="landing-feature-card">
                  <div className="landing-feature-icon">{item.icon}</div>
                  <h3 className="landing-feature-title">{item.title}</h3>
                  <p className="landing-feature-desc">{item.desc}</p>
                </article>
              ))}
            </div>

            <div className="landing-how-heading" style={{ flexDirection: 'column', gap: '0.25rem', marginTop: '3.25rem' }}>
              <h2 className="landing-how-title">วิธีการใช้งาน</h2>
              <p className="landing-lead" style={{ fontSize: '0.98rem' }}>
                ง่าย ๆ เพียง 3 ขั้นตอน
              </p>
            </div>

            <div className="landing-how-grid">
              {HOW_IT_WORKS_STEPS.map((item, idx) => (
                <div key={item.step} className="landing-how-step-slot">
                  <article className="landing-how-card landing-how-card-split">
                    <div className="landing-how-illus-col">{item.illustration}</div>
                    <div className="landing-how-text-col">
                      <span className="landing-how-num">{item.step}</span>
                      <h3 className="landing-how-card-title">{item.title}</h3>
                      <p className="landing-how-card-desc">{item.desc}</p>
                    </div>
                  </article>

                  {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                    <span className="landing-how-arrow" aria-hidden="true">
                      ›
                    </span>
                  )}
                </div>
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

          {/* Bottom Rolling Royal-Blue Waves before Footer */}
          <svg
            className="landing-safety-bottom-waves"
            viewBox="0 0 1440 160"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 78 C240 20 520 120 820 74 C1090 32 1280 54 1440 82 V160 H0 Z"
              fill="#93C5FD"
              fillOpacity="0.45"
            />
            <path
              d="M0 105 C320 68 620 140 960 95 C1190 66 1340 84 1440 102 V160 H0 Z"
              fill="#2563EB"
            />
            <path
              d="M0 128 C380 104 740 152 1140 118 C1280 106 1380 112 1440 120 V160 H0 Z"
              fill="#1D4ED8"
            />
            <path
              d="M0 146 C360 122 740 162 1140 132 C1290 121 1380 128 1440 136 V160 H0 Z"
              fill="#F8FAFC"
            />
          </svg>

          <div className="landing-container" style={{ position: 'relative', zIndex: 3 }}>
            <div className="landing-schools-wrap">
              <h2 className="landing-schools-title">โรงเรียนที่ไว้วางใจในระบบของเรา</h2>

              <div className="landing-schools-box">
                <div className="landing-schools-marquee" aria-label="รายชื่อโรงเรียนที่ใช้งานระบบ">
                  <div className="landing-schools-track">
                    {[0, 1].map((dup) => (
                      <div key={dup} className="landing-schools-group" aria-hidden={dup === 1}>
                        <div className="landing-school-crest" title="โรงเรียนสาธิตตัวอย่าง">
                          <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                            <circle cx="28" cy="33" r="21" fill="#FCE7F3" stroke="#16A34A" strokeWidth="2.5" />
                            <circle cx="28" cy="33" r="15" fill="#FFFFFF" stroke="#EC4899" strokeWidth="1.8" />
                            <path d="M28 19l5 9h-10l5-9z" fill="#16A34A" />
                            <path d="M22 31h12l-6 10-6-10z" fill="#F59E0B" />
                            <path d="M21 10l7-5 7 5-3 4h-8l-3-4z" fill="#FBBF24" />
                          </svg>
                        </div>
                        <span className="landing-school-sep" />
                        <div className="landing-school-crest" title="โรงเรียนมัธยมตัวอย่าง">
                          <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                            <path d="M28 11c11 0 20 9 20 21s-9 21-20 21S8 44 8 32s9-21 20-21z" fill="#FEF3C7" stroke="#15803D" strokeWidth="2.5" />
                            <circle cx="28" cy="33" r="13" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2" />
                            <path d="M28 23v16M22 29l6-6 6 6" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M22 9h12l-2 5h-8l-2-5z" fill="#F59E0B" />
                          </svg>
                        </div>
                        <span className="landing-school-sep" />
                        <div className="landing-school-crest" title="โรงเรียนประถมตัวอย่าง">
                          <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                            <path d="M28 8l18 11v15c0 11-7.5 18.5-18 22C17.5 52.5 10 45 10 34V19L28 8z" fill="#FEE2E2" stroke="#1E3A8A" strokeWidth="2.4" />
                            <circle cx="28" cy="31" r="11" fill="#FEF08A" stroke="#DC2626" strokeWidth="1.8" />
                            <path d="M28 23l3.5 6h-7L28 23z" fill="#15803D" />
                            <path d="M22 37h12" stroke="#1E3A8A" strokeWidth="2.2" strokeLinecap="round" />
                          </svg>
                        </div>
                        <span className="landing-school-sep" />
                        <div className="landing-school-crest" title="โรงเรียนวิทยาตัวอย่าง">
                          <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                            <path d="M28 10l16 14-5 24H17l-5-24L28 10z" fill="#FFEDD5" stroke="#EA580C" strokeWidth="2.4" />
                            <circle cx="28" cy="33" r="11" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2" />
                            <path d="M23 33l5-6 5 6-5 6-5-6z" fill="#F97316" />
                            <path d="M24 8h8l-4 4-4-4z" fill="#F59E0B" />
                          </svg>
                        </div>
                        <span className="landing-school-sep" />
                        <div className="landing-school-crest" title="โรงเรียนศึกษาตัวอย่าง">
                          <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                            <path d="M28 10c10 8 17 16 17 26 0 9-7.5 16-17 16s-17-7-17-16c0-10 7-18 17-26z" fill="#FCE7F3" stroke="#2563EB" strokeWidth="2.4" />
                            <circle cx="28" cy="35" r="11" fill="#FFFFFF" stroke="#EC4899" strokeWidth="1.8" />
                            <path d="M28 26v14M24 34c0-2.5 4-5 4-5s4 2.5 4 5" stroke="#1D4ED8" strokeWidth="2.2" strokeLinecap="round" />
                          </svg>
                        </div>
                        <span className="landing-school-sep" />
                        <div className="landing-school-crest" title="โรงเรียนเทคโนโลยีตัวอย่าง">
                          <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                            <circle cx="28" cy="33" r="20" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
                            <circle cx="28" cy="33" r="14" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2" />
                            <path d="M21 36c3-6 11-6 14 0" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
                            <circle cx="28" cy="27" r="3.5" fill="#16A34A" />
                            <path d="M23 9l5-4 5 4-2.5 4h-5L23 9z" fill="#F59E0B" />
                          </svg>
                        </div>
                        <span className="landing-school-sep" />
                        <div className="landing-school-crest" title="โรงเรียนนานาชาติตัวอย่าง">
                          <svg width="56" height="62" viewBox="0 0 56 62" fill="none">
                            <path d="M28 9l15 13v16c0 9-6.5 15-15 18-8.5-3-15-9-15-18V22L28 9z" fill="#FEE2E2" stroke="#B91C1C" strokeWidth="2.4" />
                            <circle cx="28" cy="32" r="10" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.8" />
                            <path d="M24 35l4-9 4 9h-8z" fill="#15803D" />
                          </svg>
                        </div>
                        <span className="landing-school-sep" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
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
