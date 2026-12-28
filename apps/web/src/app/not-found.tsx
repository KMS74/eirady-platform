import type { Metadata } from 'next';
import { NotFoundView } from '@/components/system/not-found-view';

export const metadata: Metadata = {
  title: '404',
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return <NotFoundView />;
}
