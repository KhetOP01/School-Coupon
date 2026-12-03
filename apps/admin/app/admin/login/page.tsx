import LoginForm from './login-form';

const FEATURE_ITEMS = [
  {
    text: 'จัดการคูปองดิจิทัลและยอดเงินนักเรียน',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <rect x="4" y="13" width="3.5" height="7" rx="1" />
        <rect x="10.25" y="8" width="3.5" height="12" rx="1" />
        <rect x="16.5" y="4" width="3.5" height="16" rx="1" />
      </svg>
    ),
  },
  {
    text: 'ตรวจสอบธุรกรรม ร้านค้า & โรงอาหาร',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 3C7.58 3 4 4.79 4 7v10c0 2.21 3.58 4 8 4s8-1.79 8-4V7c0-2.21-3.58-4-8-4zm0 2c3.87 0 6 1.24 6 2s-2.13 2-6 2-6-1.24-6-2 2.13-2 6-2zm0 14c-3.87 0-6-1.24-6-2v-2.23c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23V17c0 .76-2.13 2-6 2zm0-5c-3.87 0-6-1.24-6-2V9.77c1.61.78 3.72 1.23 6 1.23s4.39-.45 6-1.23V12c0 .76-2.13 2-6 2z" />
      </svg>
    ),
  },
  {
    text: 'รายงานยอดขายและเติมเงินแบบเรียลไทม์',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm1 16H9v-2h6v2zm0-4H9v-2h6v2zm-2-5V3.5L18.5 9H13z" />
      </svg>
    ),
  },
  {
    text: 'ตั้งค่าระบบและดูแลการใช้งานร้านค้า',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
      </svg>
    ),
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const hasError = params.error;

  return (
    <div className="admin-login-shell">
      {/* Full-bleed Background Photograph */}
      <img
        src="/admin/login-bg.jpg"
        alt=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center bottom',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Focused Upper-Left Royal-Blue Wash (keeps bottom desk & center items bright and natural) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: [
            'radial-gradient(ellipse 58% 72% at 15% 28%, rgba(21, 92, 192, 0.88) 0%, rgba(33, 110, 210, 0.62) 48%, rgba(33, 110, 210, 0) 84%)',
            'linear-gradient(90deg, rgba(18, 84, 178, 0.72) 0%, rgba(26, 102, 200, 0.28) 28%, rgba(255, 255, 255, 0) 52%)',
          ].join(', '),
          zIndex: 1,
        }}
      />

      {/* Main Responsive 2-Column Layout */}
      <div className="admin-login-grid">
        {/* Left Hero Brand & Feature Bullets */}
        <aside className="admin-login-hero">
          {/* Top Brand Lockup */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                filter: 'drop-shadow(0 3px 8px rgba(10, 28, 76, 0.35))',
              }}
            >
              <svg width="40" height="40" viewBox="0 0 64 64" fill="none">
                <path d="M32 7V17" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M32 7H43L40 11L43 15H32V7Z" fill="#ef4444" />
                <path d="M18 28L32 18L46 28V52H18V28Z" fill="#ffffff" />
                <path d="M8 34L18 28V52H8V34Z" fill="#dbeafe" />
                <path d="M56 34L46 28V52H56V34Z" fill="#dbeafe" />
                <circle cx="32" cy="27" r="3.2" fill="#1e3a8a" />
                <rect x="28" y="38" width="8" height="14" rx="1.5" fill="#1e3a8a" />
                <rect x="22" y="33" width="4" height="5" rx="0.8" fill="#3b82f6" />
                <rect x="38" y="33" width="4" height="5" rx="0.8" fill="#3b82f6" />
              </svg>
            </div>
            <div>
              <div
                style={{
                  fontSize: '1.18rem',
                  fontWeight: 700,
                  lineHeight: 1.25,
                  color: '#ffffff',
                  textShadow: '0 2px 8px rgba(12, 36, 86, 0.35)',
                }}
              >
                ระบบจัดการคูปองดิจิทัลโรงเรียน
              </div>
              <div
                style={{
                  fontSize: '0.8rem',
                  color: 'rgba(219, 234, 254, 0.95)',
                  fontWeight: 500,
                  marginTop: '0.12rem',
                  textShadow: '0 1px 6px rgba(12, 36, 86, 0.3)',
                }}
              >
                School Digital Coupon Management System
              </div>
            </div>
          </div>

          {/* Large Hero Headline */}
          <div>
            <h1
              style={{
                fontSize: 'clamp(2.1rem, 3.6vw, 3.05rem)',
                fontWeight: 800,
                lineHeight: 1.18,
                margin: 0,
                color: '#ffffff',
                letterSpacing: '-0.01em',
                textShadow: '0 4px 18px rgba(10, 32, 82, 0.35)',
              }}
            >
              ระบบจัดการคูปองดิจิทัล
              <br />
              โรงเรียน &amp; โรงอาหาร
            </h1>
            <p
              style={{
                margin: '0.75rem 0 0 0',
                fontSize: '1.08rem',
                color: 'rgba(241, 245, 249, 0.96)',
                fontWeight: 600,
                textShadow: '0 2px 10px rgba(10, 32, 82, 0.35)',
              }}
            >
              สำหรับผู้ดูแลระบบและเจ้าหน้าที่ (Admin &amp; Staff)
            </p>
          </div>

          {/* 4 Feature Bullet Items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {FEATURE_ITEMS.map((item) => (
              <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <span
                  style={{
                    width: '24px',
                    height: '24px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    filter: 'drop-shadow(0 2px 6px rgba(10, 32, 82, 0.4))',
                  }}
                >
                  {item.icon}
                </span>
                <span
                  style={{
                    fontSize: '0.96rem',
                    color: '#ffffff',
                    fontWeight: 600,
                    textShadow: '0 2px 8px rgba(10, 32, 82, 0.4)',
                  }}
                >
                  {item.text}
                </span>
              </div>
            ))}
          </div>
        </aside>

        {/* Right Frosted White Login Card */}
        <section className="admin-login-card">
          <div style={{ marginBottom: '1.5rem' }}>
            <h2
              style={{
                fontSize: '1.68rem',
                margin: '0 0 0.4rem 0',
                color: '#0f172a',
                fontWeight: 800,
                lineHeight: 1.25,
              }}
            >
              เข้าสู่ระบบสำหรับ
              <span style={{ color: '#1d63ed' }}>เจ้าหน้าที่</span>
            </h2>
            <p
              style={{
                margin: '0 0 0.85rem 0',
                fontSize: '0.86rem',
                color: '#475569',
                lineHeight: 1.45,
              }}
            >
              กรุณาเข้าสู่ระบบเพื่อจัดการระบบคูปองดิจิทัลของโรงเรียน
            </p>
            <div
              style={{
                width: '56px',
                height: '3.5px',
                borderRadius: '999px',
                background: 'linear-gradient(90deg, #1d63ed 0%, #60a5fa 100%)',
              }}
            />
          </div>

          <LoginForm hasSessionError={Boolean(hasError)} />

          <div
            style={{
              marginTop: '1.65rem',
              paddingTop: '1rem',
              borderTop: '1px solid rgba(203, 213, 225, 0.75)',
              textAlign: 'center',
              fontSize: '0.78rem',
              color: '#64748b',
              fontWeight: 500,
            }}
          >
            ระบบจัดการคูปองโรงเรียน • ติดต่อฝ่ายไอที / งานโภชนาการ
          </div>
        </section>
      </div>
    </div>
  );
}
