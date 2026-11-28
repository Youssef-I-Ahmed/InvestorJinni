import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, animate, motion, useInView } from "framer-motion";
import {
  BarChart3, BadgeCheck, Building2, Check, FileText, GitBranch, Heart, Home, Lock, PhoneCall, RefreshCw, Sparkles,
  Store, TrendingUp, Users, Zap, type LucideIcon,
} from "lucide-react";
import { Jincoin } from "@/components/Logo";
import { PlanCards } from "@/components/PlanCards";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { SectionHeading } from "./Backdrop";

const reveal = {
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
} as const;

// ---- By the numbers --------------------------------------------------------------
function Counter({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, to, { duration: 1.6, ease: "easeOut", onUpdate: (v) => setValue(Math.round(v)) });
    return () => controls.stop();
  }, [inView, to]);
  return (
    <span ref={ref} className="tabular-nums">
      {value}
      <span className="text-primary-glow">{suffix}</span>
    </span>
  );
}

export function Numbers() {
  const items: [number, string, string][] = [
    [85, "%", "Motivated Sellers"],
    [24, "hrs", "Avg. Response Time"],
    [40, "%", "Below Market Value"],
    [92, "%", "Contact Success"],
  ];
  return (
    <section className="container py-28">
      <SectionHeading eyebrow="By the numbers" title="Real results for" accent="real investors." />
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([n, s, l], i) => (
          <motion.div key={l} {...reveal} transition={{ ...reveal.transition, delay: i * 0.08 }} className="glass rounded-2xl p-6 text-white">
            <div className="font-display text-5xl font-black"><Counter to={n} suffix={s} /></div>
            <div className="mt-2 text-sm text-white/55">{l}</div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ---- Four-step process with mini product mocks ----------------------------------------
function MockCreateAccount() {
  return (
    <div className="space-y-2.5 text-left">
      <p className="font-mono text-[10px] tracking-[0.25em] text-white/40">CREATE ACCOUNT</p>
      {["Full Name", "Email Address", "Password"].map((f) => (
        <div key={f} className="rounded-md border border-white/10 bg-black/20 px-3 py-2 text-xs text-white/40">{f}</div>
      ))}
      <div className="rounded-md bg-primary py-2 text-center text-xs font-semibold text-primary-foreground">Get Started Free →</div>
    </div>
  );
}
function MockLead() {
  return (
    <div className="text-left">
      <div className="flex items-center justify-between text-[10px]">
        <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 font-semibold text-emerald-300">HIGH MOTIVATION</span>
        <span className="text-white/40">2 min ago</span>
      </div>
      <div className="mt-3 h-20 rounded-lg bg-[url('https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=600&q=70&auto=format&fit=crop')] bg-cover bg-center" />
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[86%] bg-emerald-400" /></div>
      <div className="mt-3 flex items-center gap-2">
        <div className="flex-1 rounded-md bg-primary py-1.5 text-center text-xs font-semibold text-primary-foreground">Unlock Lead</div>
        <Heart className="h-4 w-4 text-white/40" />
      </div>
    </div>
  );
}
function MockPurchase() {
  return (
    <div className="text-center">
      <Jincoin className="mx-auto h-9 w-9 text-base" />
      <div className="mt-2 font-display text-3xl font-black">25</div>
      <div className="text-xs text-white/50">Jincoins</div>
      <p className="mt-1 text-[11px] text-white/40">to unlock this exclusive lead</p>
      <div className="mt-3 rounded-md bg-primary py-2 text-xs font-semibold text-primary-foreground">Purchase Lead</div>
      <p className="mt-2 text-[10px] text-white/40">This lead will be exclusively yours</p>
    </div>
  );
}
function MockDeal() {
  return (
    <div className="text-left">
      <div className="text-center">
        <BadgeCheck className="mx-auto h-8 w-8 text-emerald-400" />
        <div className="mt-1 font-semibold">Deal Closed!</div>
        <div className="text-[11px] text-white/45">Congratulations</div>
      </div>
      <dl className="mt-3 space-y-1.5 text-[11px]">
        {[["Property", "123 Oak Street"], ["Seller Motivation", "Very High"], ["Purchase Price", "$285,000"], ["Lead Source", "Investor Jinni"]].map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-white/5 pb-1.5"><dt className="text-white/45">{k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
    </div>
  );
}

const STEPS: [string, string, () => ReactNode][] = [
  ["Create Account", "Sign up and set your investment criteria and target market.", MockCreateAccount],
  ["Browse Leads", "Access AI-scored leads that match your exact investment profile.", MockLead],
  ["Purchase Lead", "Use Jincoins to unlock only the leads you want — pay per lead.", MockPurchase],
  ["Close Deals", "Connect directly with motivated sellers and close more deals.", MockDeal],
];

export function Process() {
  return (
    <section id="how-it-works" className="container scroll-mt-24 py-28">
      <SectionHeading eyebrow="The process" title="Four steps to your" accent="next deal." center={false} />
      <div className="mt-16 space-y-24">
        {STEPS.map(([title, body, Mock], i) => (
          <motion.div key={title} {...reveal} className={cn("grid items-center gap-10 md:grid-cols-2", i % 2 === 1 && "md:[&>*:first-child]:order-2")}>
            <div className="relative text-white">
              <span aria-hidden className="absolute -top-14 left-0 font-display text-[120px] font-black leading-none text-white/[0.04]">0{i + 1}</span>
              <p className="font-mono text-sm text-primary-glow">0{i + 1}</p>
              <h3 className="mt-2 font-display text-4xl font-black">{title}</h3>
              <p className="mt-3 max-w-sm text-white/60">{body}</p>
            </div>
            <div className="glass mx-auto w-full max-w-xs rounded-2xl p-5 text-white shadow-[0_30px_80px_-30px_hsl(var(--primary)/0.5)]">
              <Mock />
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ---- Audiences ---------------------------------------------------------------------
const AUDIENCES: [LucideIcon, string, string, string, string[]][] = [
  [TrendingUp, "For investors", "Fill your pipeline with deals, not busywork.",
    "Stop chasing cold lists. Get exclusive, AI-scored motivated-seller leads delivered the moment they're verified — so your capital is always working.",
    ["Exclusive leads — never resold to a competitor", "AI motivation scoring on every opportunity", "Buy only what fits your buy-box with Jincoins"]],
  [Building2, "For wholesalers", "More contracts, less marketing spend.",
    "Skip the dialer marathons. Tap a verified marketplace of motivated sellers, lock spreads with PriceLock, and move from lead to assignment faster.",
    ["Verified, skip-traced seller contacts", "PriceLock — guaranteed fixed-rate leads", "Built-in pipeline + call analysis to close"]],
  [Home, "For realtors", "Win listings before they ever hit the MLS.",
    "Reach homeowners who need to sell — divorce, relocation, inherited property — with off-market intelligence your competition simply doesn't have.",
    ["Off-market homeowner intelligence", "County & city-level targeting", "Be the first agent in the door"]],
];

export function Audiences() {
  return (
    <section id="who-its-for" className="container scroll-mt-24 py-28">
      <SectionHeading eyebrow="Built for you" title="One platform." accent="Three ways to win." />
      <div className="mt-14 space-y-5">
        {AUDIENCES.map(([Icon, kicker, title, body, points]) => (
          <motion.div key={kicker} {...reveal} className="glass grid gap-8 rounded-3xl p-8 text-white md:grid-cols-[1.3fr_1fr] md:p-10">
            <div>
              <p className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.25em] text-white/50">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/5"><Icon className="h-4 w-4 text-primary-glow" /></span>
                {kicker}
              </p>
              <h3 className="mt-5 font-display text-3xl font-black sm:text-4xl">{title}</h3>
              <p className="mt-3 text-white/60">{body}</p>
            </div>
            <ul className="space-y-3 self-center">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-primary/20"><Check className="h-3 w-3 text-primary-glow" /></span>
                  {p}
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ---- Why choose us ------------------------------------------------------------------
const FEATURES: [LucideIcon, string, string][] = [
  [Sparkles, "AI-Powered Leads", "Our intelligent system analyzes and scores leads based on motivation level, property type, and investment potential."],
  [Zap, "Instant Delivery", "Get leads delivered to your dashboard in real-time. No waiting, no delays — just immediate access to opportunities."],
  [BadgeCheck, "Verified Quality", "Every lead goes through our rigorous verification process to ensure accuracy and genuine seller motivation."],
  [BarChart3, "Market Insights", "Access detailed market analytics and property valuations to make informed investment decisions."],
  [Lock, "Exclusive Access", "Leads are never resold. When you purchase a lead, it's exclusively yours with no competition."],
  [RefreshCw, "Fresh Leads Daily", "Our network constantly generates new opportunities, giving you access to the freshest leads in your market."],
];

export function Features() {
  return (
    <section id="features" className="container scroll-mt-24 py-28">
      <SectionHeading eyebrow="Why choose us" title="Built for" accent="serious investors." sub="The most advanced pay-per-lead platform built specifically for real estate investors." />
      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(([Icon, title, body], i) => (
          <motion.div key={title} {...reveal} transition={{ ...reveal.transition, delay: (i % 3) * 0.08 }} className="glass group rounded-2xl p-6 text-white transition-colors hover:border-primary/40">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 transition-transform group-hover:scale-110"><Icon className="h-5 w-5 text-primary-glow" /></span>
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">{body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ---- Opportunities gallery ------------------------------------------------------------
const HOMES = [
  "photo-1600596542815-ffad4c1539a9",
  "photo-1600585154340-be6161a56a0c",
  "photo-1600607687939-ce8a6c25118c",
  "photo-1600566753086-00f18fb6b3ea",
  "photo-1605276374104-dee2a0ed3cd6",
  "photo-1582268611958-ebfd161ef9cf",
  "photo-1568605114967-8130f3a36994",
];

export function Opportunities() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setActive((a) => (a + 1) % HOMES.length), 4200);
    return () => clearInterval(t);
  }, []);
  return (
    <section className="py-28">
      <div className="container">
        <SectionHeading eyebrow="The opportunities" title="Dive into your next" accent="deal." sub="Premium, motivated-seller properties — scored, verified, and waiting in your market." />
      </div>
      <div className="relative mx-auto mt-14 h-[420px] max-w-6xl overflow-hidden sm:h-[520px]">
        {HOMES.map((id, i) => {
          const offset = ((i - active + HOMES.length) % HOMES.length + 3) % HOMES.length - 3; // -3..3
          return (
            <motion.button
              key={id}
              onClick={() => setActive(i)}
              aria-label={`Show property ${i + 1}`}
              className="absolute left-1/2 top-1/2 h-[80%] w-[78%] overflow-hidden rounded-3xl sm:w-[52%]"
              animate={{
                x: `calc(-50% + ${offset * 62}%)`,
                y: "-50%",
                scale: offset === 0 ? 1 : 0.78,
                opacity: Math.abs(offset) > 1 ? 0 : offset === 0 ? 1 : 0.55,
                zIndex: 10 - Math.abs(offset),
              }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              <img src={`https://images.unsplash.com/${id}?w=1200&q=75&auto=format&fit=crop`} alt="" loading="lazy" className="h-full w-full object-cover" />
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

// ---- Platform tools tabs --------------------------------------------------------------
const TOOLS: [LucideIcon, string, string, string][] = [
  [Store, "Marketplace", "Discover", "Browse exclusive, AI-scored leads and pick only what you want."],
  [GitBranch, "Pipeline", "Manage", "Track opportunities from first touch to closed deal."],
  [PhoneCall, "Call Analysis", "Analyze", "Turn conversations into insights you can act on."],
  [Users, "Agents", "Connect", "Connect with a network focused on real deals and real speed."],
  [FileText, "Submit Lead", "Contribute", "Share opportunities into the system with structured details."],
  [Sparkles, "AI Lead Scoring", "Analyze", "Qualify faster with motivation signals and verification."],
];
const GROUPS = ["All", "Discover", "Manage", "Analyze", "Connect", "Contribute"];

export function Tools() {
  const [group, setGroup] = useState("All");
  const shown = TOOLS.filter((t) => group === "All" || t[2] === group);
  return (
    <section className="container py-28">
      <SectionHeading eyebrow="Platform tools" title="Everything" accent="you need." center={false} />
      <div className="mt-8 flex flex-wrap gap-2" role="tablist">
        {GROUPS.map((g) => (
          <button
            key={g}
            role="tab"
            aria-selected={group === g}
            onClick={() => setGroup(g)}
            className={cn("rounded-full border px-4 py-1.5 text-sm transition-colors", group === g ? "border-primary bg-primary text-primary-foreground" : "border-white/10 text-white/60 hover:text-white")}
          >
            {g}
          </button>
        ))}
      </div>
      <motion.div layout className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {shown.map(([Icon, title, tag, body]) => (
            <motion.div key={title} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="glass rounded-2xl p-5 text-white">
              <div className="flex items-start gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white/5"><Icon className="h-4 w-4 text-primary-glow" /></span>
                <div>
                  <h3 className="flex items-center gap-2 font-semibold">
                    {title}
                    <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-normal text-white/50">{tag}</span>
                  </h3>
                  <p className="mt-1.5 text-sm text-white/55">{body}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}

// ---- Pricing ---------------------------------------------------------------------
export function Pricing() {
  const { data } = useAsync(() => api.plans(), []);
  return (
    <section id="pricing" className="container max-w-5xl scroll-mt-24 py-28">
      <SectionHeading eyebrow="Plans & pricing" title="Plans &" accent="Pricing" sub="Choose pay-as-you-go or a package that fits your deal volume." />
      <div className="mt-14 text-white">
        {data ? (
          <PlanCards plans={data.plans} tone="landing" onSelect={() => (window.location.href = "/signup")} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2"><div className="glass h-[460px] rounded-2xl" /><div className="glass h-[460px] rounded-2xl" /></div>
        )}
      </div>
    </section>
  );
}

// ---- Testimonials ------------------------------------------------------------------
const QUOTES = [
  ["Investor Jinni transformed my business. The lead quality is exceptional and the AI scoring saves me hours of qualification time.", "Michael R.", "Real Estate Investor"],
  ["The exclusivity is the difference. I'm the only one calling the seller, so conversations start warm instead of defensive.", "Danielle K.", "Wholesaler"],
  ["I picked up two listings in my first month from homeowners who never planned to call an agent.", "Andre P.", "Realtor"],
];

export function Testimonials() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % QUOTES.length), 6000);
    return () => clearInterval(t);
  }, []);
  const [quote, name, role] = QUOTES[i]!;
  return (
    <section className="container max-w-3xl py-28">
      <SectionHeading eyebrow="Social proof" title="What investors say." />
      <div className="glass relative mt-12 min-h-[240px] rounded-3xl p-10 text-center text-white">
        <span aria-hidden className="absolute left-8 top-4 font-display text-7xl text-primary/40">“</span>
        <AnimatePresence mode="wait">
          <motion.figure key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
            <blockquote className="text-lg leading-relaxed text-white/85">{quote}</blockquote>
            <figcaption className="mt-6 flex items-center justify-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-primary/25 font-semibold">{name[0]}</span>
              <span className="text-left">
                <span className="block text-sm font-semibold">{name}</span>
                <span className="block text-xs text-white/50">{role}</span>
              </span>
            </figcaption>
          </motion.figure>
        </AnimatePresence>
        <div className="mt-6 flex justify-center gap-1.5">
          {QUOTES.map((_, d) => (
            <button key={d} onClick={() => setI(d)} aria-label={`Quote ${d + 1}`} className={cn("h-1.5 rounded-full transition-all", d === i ? "w-6 bg-primary" : "w-1.5 bg-white/20")} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ---- Final CTA + footer -------------------------------------------------------------
export function FinalCta() {
  return (
    <section className="container max-w-4xl py-20">
      <motion.div {...reveal} className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-primary/25 to-white/[0.03] px-8 py-16 text-center text-white">
        <h2 className="font-display text-4xl font-black sm:text-5xl">Ready to Transform Your Investing?</h2>
        <p className="mx-auto mt-4 max-w-xl text-white/65">Join Investor Jinni today and start receiving exclusive, high-quality leads directly to your dashboard.</p>
        <Link to="/signup" className="mt-8 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3 font-semibold text-night transition hover:bg-white/90">
          Start Your Free Trial →
        </Link>
      </motion.div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10">
      <div className="container grid gap-10 py-14 text-sm text-white/60 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Link to="/" className="flex items-center gap-2 font-semibold text-white">
            <img src="/investorlamp.svg" alt="" className="h-5" /> Investor Jinni
          </Link>
          <p className="mt-3 max-w-xs">Exclusive, verified real estate leads with AI-powered scoring and instant delivery.</p>
        </div>
        <div>
          <p className="font-mono text-[11px] tracking-[0.25em] text-white/40">EXPLORE</p>
          <ul className="mt-4 space-y-2">
            {[["How it works", "#how-it-works"], ["Who it's for", "#who-its-for"], ["Features", "#features"], ["Pricing", "#pricing"]].map(([l, h]) => (
              <li key={h}><a href={h} className="hover:text-white">{l}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-mono text-[11px] tracking-[0.25em] text-white/40">LEGAL</p>
          <ul className="mt-4 space-y-2">
            {[["Terms of Service", "/terms"], ["Privacy Policy", "/privacy"], ["SMS Terms", "/sms-terms"]].map(([l, h]) => (
              <li key={h}><Link to={h} className="hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="container border-t border-white/5 py-6 text-xs text-white/40">
        © {new Date().getFullYear()} Investor Jinni — portfolio rebuild. All brand assets belong to their owners.
      </div>
    </footer>
  );
}
