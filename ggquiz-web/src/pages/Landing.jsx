import { useEffect } from "react";
import LandingNav from "../components/landing/LandingNav";
import HeroSection from "../components/landing/HeroSection";
import StatsBar from "../components/landing/StatsBar";
import FeaturesSection from "../components/landing/FeaturesSection";
import MiniDemo from "../components/landing/MiniDemo";
import HowItWorksSection from "../components/landing/HowItWorksSection";
import TestimonialsSection from "../components/landing/TestimonialsSection";
import FaqSection from "../components/landing/FaqSection";
import FinalCtaSection from "../components/landing/FinalCtaSection";
import SiteFooter from "../components/layout/SiteFooter";
import ScrollToTop from "../components/common/ScrollToTop";

/** Trang giới thiệu: theo phong cách (vòng tròn) và chế độ Sáng / Tối như phần còn lại của ứng dụng. */
function Landing() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("scroll-smooth");
    return () => root.classList.remove("scroll-smooth");
  }, []);

  return (
    <div id="top" className="gg-landing min-h-screen bg-gg-bg text-gg-text">
      <LandingNav />
      <main>
        <HeroSection />
        <StatsBar />
        <FeaturesSection />
        <MiniDemo />
        <HowItWorksSection />
        <TestimonialsSection />
        <FaqSection />
        <FinalCtaSection />
      </main>
      <SiteFooter />
      <ScrollToTop />
    </div>
  );
}

export default Landing;
