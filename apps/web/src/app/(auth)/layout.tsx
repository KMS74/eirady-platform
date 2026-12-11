import { useTranslations } from 'next-intl';
import { LocaleSwitcher } from '@/components/layout/locale-switcher';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tApp = useTranslations('app');

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="flex h-16 items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 font-bold text-emerald-400">
            £
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            {tApp('brand')}
          </span>
        </div>
        <LocaleSwitcher />
      </header>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
