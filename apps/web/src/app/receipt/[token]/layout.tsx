import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Payment Receipt | إيصال دفع إيجار',
  robots: {
    index: false,
    follow: false,
  },
};

export default function PublicReceiptLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
