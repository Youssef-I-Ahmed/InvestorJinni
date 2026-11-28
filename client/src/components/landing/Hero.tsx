import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

const STATS = [
  ["10K+", "Leads Delivered"],
  ["98%", "Accuracy Rate"],
  ["500+", "Active Investors"],
];

const TICKER = [
  "10K+ Leads Delivered",
  "98% Accuracy Rate",
  "500+ Active Investors",
  "AI-Powered Scoring",
  "Verified Quality",
  "Instant Delivery",
  "Zero Competition",
  "Real Motivated Sellers",
  "Pay Per Lead",
  "Exclusive Access",
];

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] },
});

export function Hero() {
  return (
    <>
      <section className="relative flex min-h-[100svh] flex-col items-center justify-center px-4 pb-24 pt-32 text-center text-white">
        <motion.img
          src="/investorlamp.svg"
          alt=""
          className="h-24 w-auto animate-float drop-shadow-[0_0_40px_rgba(196,181,253,0.45)] sm:h-32"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.p {...rise(0.2)} className="mt-10 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-white/75 backdrop-blur">
          <Sparkles className="h-3.5 w-3.5 text-primary-glow" /> The #1 Pay-Per-Lead Platform for Real Estate Investors
        </motion.p>
        <motion.h1 {...rise(0.3)} className="text-gradient mt-6 font-display text-6xl font-black tracking-tight sm:text-8xl lg:text-[120px] lg:leading-[1.05]">
          Investor Jinni
        </motion.h1>
        <motion.p {...rise(0.4)} className="mt-3 text-xl text-white/70 sm:text-2xl">Where Investing Feels Magical</motion.p>
        <motion.p {...rise(0.5)} className="mt-4 max-w-xl text-white/55">
          Get exclusive, verified real estate leads delivered directly to you. AI-powered scoring, instant delivery, and zero competition.
        </motion.p>
        <motion.div {...rise(0.6)} className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/signup" className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-[0_10px_40px_-10px_hsl(var(--primary))] transition hover:bg-primary-glow">
            Start Free Trial <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/login" className="rounded-lg bg-black px-8 py-3 font-semibold text-white ring-1 ring-white/10 transition hover:bg-black/70">
            Sign In
          </Link>
        </motion.div>
        <motion.dl {...rise(0.7)} className="mt-12 grid grid-cols-3 gap-8 sm:gap-14">
          {STATS.map(([v, l]) => (
            <div key={l}>
              <dt className="font-display text-3xl font-black">{v}</dt>
              <dd className="mt-1 text-xs text-white/50">{l}</dd>
            </div>
          ))}
        </motion.dl>
        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-white/40">
          SCROLL
          <span className="h-8 w-px animate-pulse bg-gradient-to-b from-white/40 to-transparent" />
        </div>
      </section>

      <div className="relative -rotate-1 border-y border-white/10 bg-primary/90 py-3 text-primary-foreground">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-semibold">
          {[...TICKER, ...TICKER].map((t, i) => (
            <span key={i} className="flex items-center gap-10">
              {t} <span aria-hidden>✦</span>
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
