import { IntroLogoOverlay } from "@/components/IntroLogoOverlay";
import { LandingHero } from "@/components/LandingHero";
import { LandingJourneySection } from "@/components/LandingJourneySection";
import { LandingNav } from "@/components/LandingNav";
import { LandingProblemSection } from "@/components/LandingProblemSection";
import { LandingSmoothScroll } from "@/components/LandingSmoothScroll";
import {
  LandingClosingFooter,
  LandingTeacherControlSection,
} from "@/components/LandingTeacherControlSection";
import { LandingVerdictsSection } from "@/components/LandingVerdictsSection";

export default function OverviewPage() {
  return (
    <LandingSmoothScroll>
      <div className="relative min-h-screen overflow-x-clip bg-[#10261F]">
        <IntroLogoOverlay />
        <LandingNav />
        <main>
          <LandingHero />
          <LandingProblemSection />
          <LandingJourneySection />
          <LandingVerdictsSection />
          <LandingTeacherControlSection />
          <LandingClosingFooter />
        </main>
      </div>
    </LandingSmoothScroll>
  );
}
