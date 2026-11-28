import { SmokeBackdrop } from "@/components/landing/Backdrop";
import { ChatWidget } from "@/components/landing/ChatWidget";
import { GenieSequence } from "@/components/landing/GenieSequence";
import { LandingHeader } from "@/components/landing/Header";
import { Hero } from "@/components/landing/Hero";
import { Audiences, Features, FinalCta, Footer, Numbers, Opportunities, Pricing, Process, Testimonials, Tools } from "@/components/landing/Sections";

export default function Landing() {
  return (
    <div className="relative isolate overflow-x-clip bg-night text-white">
      <SmokeBackdrop />
      <LandingHeader />
      <main>
        <Hero />
        <GenieSequence />
        <Numbers />
        <Process />
        <Audiences />
        <Features />
        <Opportunities />
        <Tools />
        <Pricing />
        <Testimonials />
        <FinalCta />
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
