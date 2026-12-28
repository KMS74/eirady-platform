import { ScrollProgressBar } from '@/components/motion/motion-primitives';
import { CapabilitiesAndReportsSection } from './capabilities-and-reports-section';
import { DashboardShowcaseSection } from './dashboard-showcase-section';
import { FinancialEngineDiagrams } from './financial-engine-diagrams';
import { HeroLedgerShowcase } from './hero-ledger-showcase';
import { HomeFaqPreviewSection } from './home-faq-preview-section';
import { MarketingFooter } from './marketing-footer';
import { MarketingNavbar } from './marketing-navbar';
import { MobileAppComingSoonSection } from './mobile-app-coming-soon-section';
import { OperationalLifecycleDiagram } from './operational-lifecycle-diagram';
import { PricingSection } from './pricing-section';
import { WhyEiradySection } from './why-eirady-section';

export interface MarketingHomePageProps {
  isAuthenticated: boolean;
}

export function MarketingHomePage({
  isAuthenticated,
}: MarketingHomePageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <ScrollProgressBar />
      <MarketingNavbar isAuthenticated={isAuthenticated} />
      <main id="main-content" className="flex-1">
        <HeroLedgerShowcase isAuthenticated={isAuthenticated} />
        <DashboardShowcaseSection isAuthenticated={isAuthenticated} />
        <OperationalLifecycleDiagram />
        <WhyEiradySection isAuthenticated={isAuthenticated} />
        <FinancialEngineDiagrams />
        <CapabilitiesAndReportsSection />
        <PricingSection isAuthenticated={isAuthenticated} />
        <MobileAppComingSoonSection />
        <HomeFaqPreviewSection />
      </main>
      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
