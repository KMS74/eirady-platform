import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'إيرادي | Eirady — Financial-First Property Management',
    short_name: 'إيرادي',
    description:
      'منصة إدارة العقارات الإيجارية الأولى مالياً لملاك العقارات في مصر — متابعة التحصيل، المتأخرات، المصروفات، وصافي التدفق النقدي.',
    start_url: '/dashboard',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F5F7F9',
    theme_color: '#0F2D27',
    lang: 'ar',
    dir: 'rtl',
    categories: ['finance', 'business', 'productivity'],
    icons: [
      {
        src: '/brand/eirady-icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/eirady-icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
