import { useEffect } from "react";
import useUiStyle from "../hooks/useUiStyle";
import LandingNav from "../components/landing/LandingNav";
import HeroSection from "../components/landing/HeroSection";
import FeaturesSection from "../components/landing/FeaturesSection";
import HowItWorksSection from "../components/landing/HowItWorksSection";
import FinalCtaSection from "../components/landing/FinalCtaSection";
import LandingFooter from "../components/landing/LandingFooter";

function Landing() {
  const { uiStyle } = useUiStyle();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("scroll-smooth");
    return () => root.classList.remove("scroll-smooth");
  }, []);

  // Trang giới thiệu luôn tối: gắn lại cặp thuộc tính để token màu tính lại cục bộ theo phong cách đang chọn
  return (
    <div id="top" data-style={uiStyle} data-theme="dark" className="dark min-h-screen bg-gg-bg text-white">
      <LandingNav />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <FinalCtaSection />
      <LandingFooter />
    </div>
  );
}

export default Landing;
