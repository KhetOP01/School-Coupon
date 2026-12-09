type RoleKey = 'admin' | 'parent' | 'merchant';

interface RoleShowcaseData {
  key: RoleKey;
  label: string;
  accent: string;
  mascotSrc: string;
  mascotAlt: string;
  description: string;
  highlights: string[];
}

const ROLE_DATA: RoleShowcaseData[] = [
  {
    key: 'admin',
    label: 'นักเรียน',
    accent: '#1D63ED',
    mascotSrc: '/admin/mascot-hero.png',
    mascotAlt: 'มาสคอตนักเรียน School Coupon',
    description:
      'แตะบัตร RFID ชำระค่าอาหารและเครื่องดื่มในโรงอาหารได้ทันที ช่วยฝึกบริหารการเงินได้ดีขึ้นทุกวัน',
    highlights: [
      'ใช้จ่ายสะดวก',
      'ปลอดภัย ไม่พกเงินสด',
      'บริหารการเงินได้ดีขึ้น',
    ],
  },
  {
    key: 'parent',
    label: 'ผู้ปกครอง',
    accent: '#059669',
    mascotSrc: '/admin/mascot-parent.png',
    mascotAlt: 'มาสคอตผู้ปกครอง School Coupon',
    description:
      'เติมเงินผ่าน PromptPay QR และตรวจสอบประวัติการซื้อของลูกได้สะดวก มั่นใจในความปลอดภัยทุกยอด',
    highlights: [
      'เติมเงินง่าย',
      'ควบคุมการใช้จ่ายได้',
      'มั่นใจในความปลอดภัย',
    ],
  },
  {
    key: 'merchant',
    label: 'ร้านค้าในโรงเรียน',
    accent: '#D97706',
    mascotSrc: '/admin/mascot-merchant.png',
    mascotAlt: 'มาสคอตร้านค้า School Coupon',
    description:
      'รับชำระผ่านบัตร RFID รวดเร็วช่วงพักเที่ยง ลดปัญหาเงินทอน และจัดการยอดขายได้ทันที',
    highlights: [
      'รับชำระง่าย',
      'ลดการใช้เงินสด',
      'จัดการยอดได้ทันที',
    ],
  },
];

export default function LandingShowcase() {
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
            ประโยชน์ที่คุณจะได้รับ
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
            เลือกดูประโยชน์ที่แต่ละฝ่ายได้รับ ทั้งนักเรียน ผู้ปกครอง และร้านค้าในโรงเรียน
          </p>
        </div>

        <div className="landing-roles-grid">
          {ROLE_DATA.map((item) => (
            <article key={item.key} className="landing-role-card">
              <div className="landing-role-card-mascot-wrap">
                <img
                  src={item.mascotSrc}
                  alt={item.mascotAlt}
                  className="landing-role-card-mascot"
                />
              </div>

              <h3 className="landing-role-card-title">{item.label}</h3>
              <p className="landing-role-card-desc">{item.description}</p>

              <ul className="landing-check-list">
                {item.highlights.map((text) => (
                  <li key={text} className="landing-check-item">
                    <span
                      className="landing-check-bullet"
                      style={{ color: item.accent }}
                      aria-hidden="true"
                    >
                      •
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
