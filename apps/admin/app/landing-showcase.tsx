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
