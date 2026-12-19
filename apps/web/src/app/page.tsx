import * as React from 'react';
import { AUTH_COOKIE_NAMES } from '@pms/shared';
import { cookies } from 'next/headers';
import { MarketingHomePage } from '@/components/marketing/marketing-home-page';

async function MarketingHomeAuthShell() {
  const cookieStore = await cookies();
  const isAuthenticated = Boolean(
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value,
  );

  return <MarketingHomePage isAuthenticated={isAuthenticated} />;
}

export default function HomePage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh bg-transparent" />}>
      <MarketingHomeAuthShell />
    </React.Suspense>
  );
}
