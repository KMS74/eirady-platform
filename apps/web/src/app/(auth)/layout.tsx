import type { Metadata } from 'next';
import { AuthFormShell } from '@/components/auth/auth-form-shell';
import { AuthShowcasePanel } from '@/components/auth/auth-showcase-panel';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh bg-transparent lg:grid-cols-12">
      <AuthShowcasePanel />
      <AuthFormShell>{children}</AuthFormShell>
    </div>
  );
}
