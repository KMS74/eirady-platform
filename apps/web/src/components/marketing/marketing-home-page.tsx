import { BeforeAfterRealitySection } from './before-after-reality-section';
import { CapabilitiesAndReportsSection } from './capabilities-and-reports-section';
import { FinancialEngineDiagrams } from './financial-engine-diagrams';
import { HeroLedgerShowcase } from './hero-ledger-showcase';
import { HomeFaqPreviewSection } from './home-faq-preview-section';
import { MarketingFooter } from './marketing-footer';
import { MarketingNavbar } from './marketing-navbar';
import { OperationalLifecycleDiagram } from './operational-lifecycle-diagram';
import { PdfGuideSection } from './pdf-guide-section';
import { PricingSection } from './pricing-section';
import { RoadmapAndTrustSection } from './roadmap-and-trust-section';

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
        <BeforeAfterRealitySection />
        <OperationalLifecycleDiagram />
        <FinancialEngineDiagrams />
        <CapabilitiesAndReportsSection />
        <PricingSection isAuthenticated={isAuthenticated} />
        <RoadmapAndTrustSection />
        <HomeFaqPreviewSection />
        <PdfGuideSection />
      </main>
      <MarketingFooter isAuthenticated={isAuthenticated} />
    </div>
  );
}
