import { FAQSection } from "@/components/landing/FAQSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { FinalCTASection } from "@/components/landing/FinalCTASection";
import { HeroSection } from "@/components/landing/HeroSection";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingNav } from "@/components/landing/LandingNav";
import { MatchScoreSection } from "@/components/landing/MatchScoreSection";
import { StoryCardsSection } from "@/components/landing/StoryCardsSection";
import { WorkflowSection } from "@/components/landing/WorkflowSection";

export function LandingPage() {
  const { search } = useLocation();

  useEffect(() => {
    const sectionId = new URLSearchParams(search).get("section");
    if (!sectionId) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [search]);

  return (
    <div className="min-h-[100dvh] bg-landing-bg">
      <LandingNav />
      <HeroSection />
      <FeaturesSection />
      <WorkflowSection />
      <MatchScoreSection />
      <StoryCardsSection />
      <FAQSection />
      <FinalCTASection />
      <LandingFooter />
    </div>
  );
}
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
