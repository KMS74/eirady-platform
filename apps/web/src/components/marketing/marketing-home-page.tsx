import { CapabilitiesAndReportsSection } from './capabilities-and-reports-section';
import { FinancialEngineDiagrams } from './financial-engine-diagrams';
import { HeroLedgerShowcase } from './hero-ledger-showcase';
import { HomeFaqPreviewSection } from './home-faq-preview-section';
import { MarketingFooter } from './marketing-footer';
import { MarketingNavbar } from './marketing-navbar';
import { OperationalLifecycleDiagram } from './operational-lifecycle-diagram';
import { PricingSection } from './pricing-section';

export interface MarketingHomePageProps {
  isAuthenticated: boolean;
}

export function MarketingHomePage({
  isAuthenticated,
}: MarketingHomePageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-foreground">
      <MarketingNavbar isAuthenticated={isAuthenticated} />
      <main id="main-content" className="flex-1">
        <HeroLedgerShowcase isAuthenticated={isAuthenticated} />
        <OperationalLifecycleDiagram />
        <FinancialEngineDiagrams />
        <CapabilitiesAndReportsSection />
        <PricingSection isAuthenticated={isAuthenticated} />
        <HomeFaqPreviewSection />
      </main>
      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
