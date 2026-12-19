import { Suspense } from "react";
import { HeroSection } from "./HeroSection";
import { LandingNav } from "./LandingNav";
import { FeaturesSection } from "./FeaturesSection";
import { ProblemSection } from "./ProblemSection";
import { InsightSection } from "./InsightSection";
import { WorkflowSection } from "./WorkflowSection";
import { StoryCardsSection } from "./StoryCardsSection";
import { FAQSection } from "./FAQSection";
import { FinalCTASection } from "./FinalCTASection";
import { LandingFooter } from "./LandingFooter";
import { ReturningUserRedirect } from "./ReturningUserRedirect";
import { ScrollReveal } from "./ScrollReveal";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-landing-bg">
      <Suspense fallback={null}>
        <ReturningUserRedirect />
      </Suspense>
      <ScrollReveal />
      <LandingNav />
      <HeroSection />
      <ProblemSection />
      <InsightSection />
      <FeaturesSection />
      <WorkflowSection />
      <StoryCardsSection />
      <FAQSection />
      <FinalCTASection />
      <LandingFooter />
    </div>
  );
}
