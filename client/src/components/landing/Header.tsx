import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Mail, MapPin, Menu, Phone, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";

const LINKS = [
  ["How It Works", "#how-it-works"],
  ["Who It's For", "#who-its-for"],
  ["Features", "#features"],
  ["Pricing", "#pricing"],
];

export function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className="hidden border-b border-white/5 bg-black/30 text-[11px] text-white/60 backdrop-blur md:block">
        <div className="container flex h-8 items-center gap-6">
          <span className="flex items-center gap-1.5"><Mail className="h-3 w-3" /> hello@investorjinni.demo</span>
          <span className="flex items-center gap-1.5"><Phone className="h-3 w-3" /> +1 (555) 010-2026</span>
          <span className="flex items-center gap-1.5"><MapPin className="h-3 w-3" /> Sheridan, Wyoming</span>
          <span className="ml-auto font-mono tracking-[0.25em]">FOLLOW US</span>
        </div>
      </div>

      <nav className={cn("transition-colors duration-300", scrolled ? "border-b border-white/5 bg-night/80 backdrop-blur-xl" : "bg-transparent")}>
        <div className="container flex h-16 items-center justify-between text-white">
          <Logo />
          <ul className="hidden items-center gap-8 text-sm text-white/70 md:flex">
            {LINKS.map(([label, href]) => (
              <li key={href}>
                <a href={href} className="transition-colors hover:text-white">{label}</a>
              </li>
            ))}
          </ul>
          <div className="hidden items-center gap-3 md:flex">
            <Link to="/login" className="px-3 py-2 text-sm font-medium text-white/80 hover:text-white">Sign In</Link>
            <Link to="/signup" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary-glow">
              Start Free Trial <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <button className="rounded-md p-2 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden border-t border-white/5 bg-night/95 md:hidden">
              <div className="container flex flex-col gap-1 py-4 text-white/80">
                {LINKS.map(([label, href]) => (
                  <a key={href} href={href} onClick={() => setOpen(false)} className="rounded-md px-2 py-2 hover:bg-white/5">{label}</a>
                ))}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link to="/login" className="rounded-lg border border-white/15 py-2 text-center text-sm">Sign In</Link>
                  <Link to="/signup" className="rounded-lg bg-primary py-2 text-center text-sm font-semibold text-primary-foreground">Start Free Trial</Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
