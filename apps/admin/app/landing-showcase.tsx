'use client';

import { useState } from 'react';

type RoleKey = 'parent' | 'merchant' | 'admin';

interface RoleShowcaseData {
  key: RoleKey;
  label: string;
  accent: string;
  softBg: string;
  mascotSrc: string;
  mascotAlt: string;
  title: string;
  description: string;
  highlights: string[];
}

const ROLE_DATA: RoleShowcaseData[] = [
  {
    key: 'parent',
    label: 'แอปผู้ปกครอง',
    accent: '#059669',
    softBg: '#ECFDF5',
    mascotSrc: '/admin/mascot-parent.png',
    mascotAlt: 'มาสคอตผู้ปกครอง School Coupon',
    title: 'ดูแลค่าขนมและสุขภาพการกินของลูกได้จากมือถือทุกที่',
    description:
      'ควบคุมวงเงินรายวัน ดูประวัติการซื้อของลูก และเติมเงินผ่าน PromptPay QR ได้สะดวกในบัญชีเดียวแม้มีบุตรหลายคน',
    highlights: [
      'เพิ่มบุตรหลายคนในบัญชีเดียว สลับดูยอดคงเหลือได้ทุกหน้าจอ',
      'เติมเงิน PromptPay QR ทันที ไม่มีค่าธรรมเนียมเพิ่มเติม',
      'ตั้งวงเงินใช้จ่ายสูงสุดต่อวัน (มีผลวันถัดไปตามกฎโรงเรียน)',
      'กดอายัดบัตร RFID ได้ทันทีหากลูกทำบัตรหาย พร้อมขอออกบัตรใหม่',
    ],
  },
  {
    key: 'merchant',
    label: 'แอปแม่ค้า (POS)',
    accent: '#D97706',
    softBg: '#FFFBEB',
    mascotSrc: '/admin/mascot-merchant.png',
    mascotAlt: 'มาสคอตแม่ค้า School Coupon',
    title: 'รับชำระเงินหน้าเคาน์เตอร์รวดเร็ว ขายต่อได้แม้สัญญาณเน็ตหลุด',
    description:
      'ออกแบบเพื่อช่วงพักเที่ยงในโรงอาหาร กดยอดแล้วแตะบัตร RFID จ่ายทันที พร้อมโหมดออฟไลน์ที่ซิงก์อัตโนมัติ',
    highlights: [
      'กดคิดเงินไว แตะบัตร RFID ตัดยอดสำเร็จในเสี้ยววินาที',
      'รองรับโหมดออฟไลน์ (ไม่เกิน 100 บาท/รายการ และไม่เกิน 12 ชม.)',
      'ยกเลิกรายการที่กดผิดภายในวันเดียวกัน (Same-Day Void)',
      'สรุปยอดขายสุทธิประจำวันชัดเจน รับยอดโอนเต็ม 100%',
    ],
  },
  {
    key: 'admin',
    label: 'Web Admin โรงเรียน',
    accent: '#1D63ED',
    softBg: '#EFF6FF',
    mascotSrc: '/admin/mascot-hero.png',
    mascotAlt: 'มาสคอตเจ้าหน้าที่โรงเรียน School Coupon',
    title: 'ศูนย์กลางบริหารจัดการบัตร นักเรียน ร้านค้า และสรุปยอดโอน',
    description:
      'ระบบหลังบ้านสำหรับเจ้าหน้าที่และฝ่ายการเงิน จัดการนักเรียน ออกบัตร RFID ทดแทน และอนุมัติโอนยอดร้านค้าอย่างโปร่งใส',
    highlights: [
      'จัดการข้อมูลนักเรียน บัตร RFID และการออกบัตรใหม่แทนใบเก่าที่หาย',
      'ปิดยอดคืนเงินคงเหลือกรณีนักเรียนย้ายออกได้ในหน้าเดียว',
      'จัดการล็อคร้านค้าในโรงอาหารและสิทธิ์ผู้ใช้งาน (Admin / Staff)',
      'ตรวจสอบสรุปยอดขายประจำวันและกดอนุมัติโอนยอด',
    ],
  },
];

export default function LandingShowcase() {
  const [selectedRole, setSelectedRole] = useState<RoleKey>('parent');
  const [animRun, setAnimRun] = useState(0);
  const active = ROLE_DATA.find((item) => item.key === selectedRole) ?? ROLE_DATA[0];

  function handleSelectRole(key: RoleKey) {
    if (key === selectedRole) return;
    setSelectedRole(key);
    setAnimRun((n) => n + 1);
  }

  return (
    <section id="roles" className="landing-roles-section">
      {/* Soft Pastel Clouds */}
      <svg className="landing-roles-cloud-l" width="140" height="72" viewBox="0 0 140 72" fill="none" aria-hidden="true">
        <path
          d="M24 62h92c11 0 20-8.5 20-19s-8.5-18.8-19.2-19C112 10.5 99 2 84 2 69.8 2 57.6 10 52 21.8 48.2 19.6 43.8 18.4 39 18.4 24.6 18.4 13 30 13 44.2c0 2.5.4 4.9 1 7.1C6 53.3 0 58.6 0 62h24z"
          fill="#FFFFFF"
          fillOpacity="0.82"
        />
      </svg>
      <svg className="landing-roles-cloud-r" width="160" height="80" viewBox="0 0 160 80" fill="none" aria-hidden="true">
        <path
          d="M26 70h108c13 0 24-9.5 24-21.5S148 27 135 27c-5.5-15.5-20.5-26-38-26-17 0-31.5 10-38 24.5-4.5-2.5-9.5-3.8-15-3.8-16.5 0-30 13.5-30 30 0 2.8.4 5.5 1.2 8C6 61.5 0 66.5 0 70h26z"
          fill="#FFFFFF"
          fillOpacity="0.86"
        />
      </svg>

      {/* Bottom Rolling Royal-Blue Waves */}
      <svg
        className="landing-roles-waves"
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
      </svg>

      {/* Pastel School Illustration on Bottom-Right */}
      <svg
        className="landing-roles-school-art"
        width="175"
        height="150"
        viewBox="0 0 175 150"
        fill="none"
        aria-hidden="true"
      >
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

      <div className="landing-container" style={{ position: 'relative', zIndex: 3 }}>
        <div className="landing-section-head landing-roles-head">
          <h2 className="landing-h2 landing-roles-h2">
            ประสบการณ์ใช้งานที่เชื่อมทุกฝ่ายเข้าด้วยกัน
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              style={{ verticalAlign: 'middle', marginLeft: '0.35rem' }}
              aria-hidden="true"
            >
              <path d="M5 10L11 4" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M8 16L19 14" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
              <path d="M7 22L15 24" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </h2>
          <p className="landing-lead landing-roles-lead">
            เลือกดูความสามารถของแต่ละแอปพลิเคชัน ตั้งแต่ผู้ปกครอง ร้านค้าโรงอาหาร ไปจนถึงผู้ดูแลระบบของโรงเรียน
          </p>
        </div>

        {/* Role Switcher Pills with Playful Side Sparkles */}
        <div className="landing-tabs-wrap">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="landing-tab-rays" aria-hidden="true">
            <path d="M18 7L11 4M17 12H8M18 17L11 20" stroke="#3B82F6" strokeWidth="2.2" strokeLinecap="round" />
          </svg>

          <div className="landing-tabs-bar" role="tablist" aria-label="บทบาทผู้ใช้งาน" style={{ marginBottom: 0 }}>
            {ROLE_DATA.map((item) => {
              const isActive = item.key === selectedRole;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectRole(item.key)}
                  className={`landing-tab-btn ${isActive ? 'is-active' : ''}`}
                  style={
                    isActive
                      ? {
                          backgroundColor: item.accent,
                          borderColor: item.accent,
                          color: '#ffffff',
                          boxShadow: `0 10px 22px ${item.accent}38`,
                        }
                      : undefined
                  }
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="landing-tab-rays" aria-hidden="true">
            <path d="M6 7L13 4M7 12H16M6 17L13 20" stroke="#3B82F6" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>

        {/* Main Showcase Card Wrapper (anchored with tilted Phone Mascot on Left) */}
        <div className="landing-showcase-stage">
          {/* Decorative Tilted Phone + Shield Illustration on Bottom-Left */}
          <div className="landing-showcase-phone-deco" aria-hidden="true">
            <svg width="176" height="225" viewBox="0 0 176 225" fill="none">
              {/* Shield Badge Floating Above Phone */}
              <g transform="translate(26, 4)">
                <path
                  d="M24 2L44 9v14c0 12.5-8.4 23.2-20 26.8C12.4 46.2 4 35.5 4 23V9L24 2z"
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <path
                  d="M16 24l5.5 5.5L32 19"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
              {/* Tilted Smartphone */}
              <g transform="translate(24, 48) rotate(-7)">
                <rect x="0" y="0" width="114" height="162" rx="20" fill="#2563EB" />
                <rect x="6" y="7" width="102" height="148" rx="15" fill="#EFF6FF" />
                <rect x="42" y="10" width="30" height="4" rx="2" fill="#BFDBFE" />
                {/* Student Avatar Circle */}
                <circle cx="57" cy="54" r="24" fill="#DBEAFE" stroke="#FFFFFF" strokeWidth="3" />
                <circle cx="57" cy="51" r="10" fill="#1E293B" />
                <circle cx="57" cy="54" r="9" fill="#FDE68A" />
                <circle cx="53.5" cy="53" r="1.4" fill="#0F172A" />
                <circle cx="60.5" cy="53" r="1.4" fill="#0F172A" />
                <path d="M54 57.5c1.8 1.8 4.2 1.8 6 0" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
                {/* Green Verified Circle */}
                <circle cx="80" cy="72" r="12" fill="#10B981" stroke="#FFFFFF" strokeWidth="2.5" />
                <path d="M75 72l3.5 3.5L85 69" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                {/* PromptPay Card Badge */}
                <rect x="16" y="96" width="82" height="34" rx="8" fill="#FFFFFF" stroke="#BFDBFE" strokeWidth="1.5" />
                <text
                  x="57"
                  y="117"
                  textAnchor="middle"
                  fill="#103E7E"
                  fontSize="12"
                  fontWeight="800"
                  fontFamily="sans-serif"
                >
                  PromptPay
                </text>
              </g>
              {/* Sparkles Left of Phone */}
              <path d="M4 150L15 154M2 164L14 164M6 176L17 172" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>

          <div
            key={`${selectedRole}-${animRun}`}
            className={`landing-showcase-card-v2 ${animRun > 0 ? 'is-pulling' : ''}`}
          >
            {/* Top-Right Yellow Card Sparkles */}
            <svg
              className="landing-card-corner-sparkles"
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
            >
              <path d="M10 14L14 4" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
              <path d="M17 19L26 11" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
              <path d="M21 26L30 23" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
            </svg>

            <div className="landing-showcase-left">
              <h3 className="landing-h3">{active.title}</h3>
              <p className="landing-body">{active.description}</p>

              <ul className="landing-check-list">
                {active.highlights.map((text) => (
                  <li key={text} className="landing-check-item">
                    <span
                      className="landing-check-bullet"
                      style={{ color: active.accent }}
                      aria-hidden="true"
                    >
                      •
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="landing-showcase-right-v2">
              {animRun > 0 && (
                <svg
                  className="landing-pull-fx"
                  width="92"
                  height="96"
                  viewBox="0 0 92 96"
                  fill="none"
                  aria-hidden="true"
                >
                  {/* Elastic Pull Ribbon Connecting Card to Running Mascot */}
                  <path
                    d="M4 50 Q 34 44, 72 52"
                    stroke={active.accent}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeDasharray="6 5"
                  />
                  {/* Motion Wind & Dust Streaks */}
                  <path d="M10 26H38" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
                  <path d="M2 38H30" stroke="#93C5FD" strokeWidth="2.6" strokeLinecap="round" />
                  <path d="M14 70H42" stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round" />
                  <circle cx="24" cy="80" r="3.5" fill="#FDE68A" />
                  <circle cx="38" cy="84" r="2.5" fill="#93C5FD" />
                </svg>
              )}
              <img
                src={active.mascotSrc}
                alt={active.mascotAlt}
                className="landing-mascot-img"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
