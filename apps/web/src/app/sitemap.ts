import type { MetadataRoute } from 'next';
import { getSiteUrl, OG_IMAGE_PATH } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const socialPreviewImage = `${baseUrl}${OG_IMAGE_PATH}`;

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
    includeImage?: boolean;
  }> = [
    { path: '', changeFrequency: 'weekly', priority: 1.0, includeImage: true },
    {
      path: '/pricing',
      changeFrequency: 'weekly',
      priority: 0.9,
      includeImage: true,
    },
    {
      path: '/about',
      changeFrequency: 'monthly',
      priority: 0.8,
      includeImage: true,
    },
    {
      path: '/faq',
      changeFrequency: 'weekly',
      priority: 0.85,
      includeImage: true,
    },
    {
      path: '/contact',
      changeFrequency: 'monthly',
      priority: 0.8,
      includeImage: true,
    },
    {
      path: '/guide',
      changeFrequency: 'monthly',
      priority: 0.75,
      includeImage: true,
    },
    { path: '/terms', changeFrequency: 'yearly', priority: 0.4 },
    { path: '/privacy', changeFrequency: 'yearly', priority: 0.4 },
    { path: '/refund-policy', changeFrequency: 'yearly', priority: 0.4 },
  ];

  const lastModified = '2026-12-21';

  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
    ...(route.includeImage ? { images: [socialPreviewImage] } : {}),
  }));
}
