import { useEffect } from "react";
import Lenis from "lenis";
import { MotionConfig, motion, useScroll, useSpring } from "framer-motion";
import Navbar from "../../components/landing/Navbar";
import HeroSection from "../../components/landing/HeroSection";
import PainPointsSection from "../../components/landing/PainPointsSection";
import FeaturesSection from "../../components/landing/FeaturesSection";
import HowItWorksSection from "../../components/landing/HowItWorksSection";
import ShopDemoSection from "../../components/landing/ShopDemoSection";
import TestimonialsSection from "../../components/landing/TestimonialsSection";
import FaqSection from "../../components/landing/FaqSection";
import CtaBannerSection from "../../components/landing/CtaBannerSection";
import Footer from "../../components/landing/Footer";

const SECTION_TRANSITION = {
  duration: 0.55,
  ease: [0.22, 1, 0.36, 1],
};

function RevealSection({ children, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ ...SECTION_TRANSITION, delay }}
    >
      {children}
    </motion.div>
  );
}

function LandingPage() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) return undefined;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    let rafId = 0;
    const raf = (time) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        style={{ scaleX }}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-50 h-0.5 origin-left bg-vendix-brand"
      />
      <Navbar />
      <main>
        <HeroSection />
        <RevealSection>
          <PainPointsSection />
        </RevealSection>
        <RevealSection>
          <FeaturesSection />
        </RevealSection>
        <RevealSection>
          <HowItWorksSection />
        </RevealSection>
        <RevealSection>
          <ShopDemoSection />
        </RevealSection>
        <RevealSection>
          <TestimonialsSection />
        </RevealSection>
        <RevealSection>
          <FaqSection />
        </RevealSection>
        <RevealSection>
          <CtaBannerSection />
        </RevealSection>
      </main>
      <Footer />
    </MotionConfig>
  );
}

export default LandingPage;
