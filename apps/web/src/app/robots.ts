import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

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
          '/notifications',
          '/settings',
          '/billing',
          '/login',
          '/register',
          '/forgot-password',
          '/reset-password',
          '/verify-email',
          '/handover',
          '/receipt',
          '/api/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
