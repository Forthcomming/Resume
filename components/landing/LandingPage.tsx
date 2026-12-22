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
import { ScrollReveal } from "./ScrollReveal";
import { LandingMotionStyles } from "./LandingMotionStyles";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-landing-bg">
      <ScrollReveal />
      <LandingMotionStyles />
      <LandingNav />
      <HeroSection />
      <StoryCardsSection />
      <ProblemSection />
      <InsightSection />
      <FeaturesSection />
      <WorkflowSection />
      <FAQSection />
      <FinalCTASection />
      <LandingFooter />
    </div>
  );
}
