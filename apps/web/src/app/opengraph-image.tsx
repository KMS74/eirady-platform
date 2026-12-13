import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Eirady — Financial-First Property Management SaaS';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #0A1F1B 0%, #0F2D27 55%, #133B33 100%)',
          color: '#F4F7F6',
          padding: '64px 72px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        {/* Top brand badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '18px',
              background: '#0F2D27',
              border: '2px solid rgba(52, 211, 153, 0.45)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
              <path
                d="M12.5 24.5L32 12.5L51.5 24.5V28.6L32 16.6L12.5 28.6V24.5Z"
                fill="#F4F7F6"
              />
              <rect x="15.5" y="38" width="9.2" height="13.5" rx="1" fill="#10B981" />
              <rect x="27.4" y="33.5" width="9.2" height="18" rx="1" fill="#10B981" />
              <rect x="39.3" y="29" width="9.2" height="22.5" rx="1" fill="#10B981" />
              <path
                d="M29.7 51.5V46.6C29.7 45.3 30.73 44.3 32 44.3C33.27 44.3 34.3 45.3 34.3 46.6V51.5H29.7Z"
                fill="#0F2D27"
              />
            </svg>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontSize: '34px',
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: '#FFFFFF',
              }}
            >
              Eirady
            </span>
            <span
              style={{
                fontSize: '18px',
                color: '#6EE7B7',
                fontWeight: 500,
              }}
            >
              Financial-First Property Management
            </span>
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', maxWidth: '920px' }}>
          <div
            style={{
              fontSize: '54px',
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
            }}
          >
            Rental portfolios built on financial precision.
          </div>
          <div
            style={{
              fontSize: '24px',
              lineHeight: 1.4,
              color: 'rgba(244, 247, 246, 0.78)',
            }}
          >
            Track expected rent, FIFO & manual allocations, arrears, property expenses, and net cash flow in EGP.
          </div>
        </div>

        {/* Bottom strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255, 255, 255, 0.14)',
            paddingTop: '24px',
            fontSize: '18px',
            color: 'rgba(244, 247, 246, 0.65)',
          }}
        >
          <span>Financial-First Property Management</span>
          <span style={{ color: '#34D399', fontWeight: 600 }}>
            Arabic RTL & English LTR
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
