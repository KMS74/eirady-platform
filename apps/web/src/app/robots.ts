import type { MetadataRoute } from 'next';

const BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
).replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/pricing',
          '/about',
          '/faq',
          '/contact',
          '/guide',
          '/terms',
          '/privacy',
          '/refund-policy',
        ],
        disallow: [
          '/dashboard',
          '/properties',
          '/units',
          '/tenants',
          '/leases',
          '/rent-schedules',
          '/payments',
          '/expenses',
          '/reports',
          '/settings',
          '/billing',
          '/api/',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
