import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CallToAction from "@/components/landing/CTA";
import Footer from "@/components/landing/Footer";
import HeroSection from "@/components/landing/Hero";
import HowItWorks from "@/components/landing/HowItWorks";
import Pricing from "@/components/landing/Pricing";
import Testimonials from "@/components/landing/Testimonials";

import { useAuth } from "@/hooks/useAuth";
import { useMeta } from "@/hooks/useMeta";
import { useTitle } from "@/hooks/useTitle";
import { isRunningStandalone } from "@/lib/shareTarget";

export default function LandingPage() {
  const { session, isInitialized } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isInitialized) return;

    if (session) {
      if (!import.meta.env.DEV || isRunningStandalone()) {
        navigate("/home", { replace: true });
      }
    }
  }, [isInitialized, session, navigate]);

  useTitle("Your AI Powered Video Library");
  useMeta({
    description:
      "Save any video from TikTok, Instagram, or YouTube and find it again instantly using AI-powered search and tagging.",
    keywords:
      "video library, bookmark videos, AI search, TikTok saver, Instagram saver, YouTube library, video tagging",
    canonical: "https://pocketed.app/",
  });

  return (
    <main className="min-h-screen bg-linear-to-b from-muted to-background">
      <HeroSection />
      <HowItWorks />
      <Pricing />
      <Testimonials />
      <CallToAction />
      <Footer />
    </main>
  );
}
