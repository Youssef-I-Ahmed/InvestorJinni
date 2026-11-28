import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Logo } from "@/components/Logo";

const PERKS = [
  "Exclusive leads for their first 72 hours",
  "Pay per lead with Jincoins",
  "Motivation score and seller comments on each lead",
  "Track purchased leads through your pipeline",
];

export function AuthShell({ children, tagline = true, width = "max-w-md" }: { children: ReactNode; tagline?: boolean; width?: string }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center overflow-hidden bg-background px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      <div className="relative text-center">
        <Logo />
        {tagline && <p className="mt-1 text-xs text-muted-foreground">Where Investing Feels Magical</p>}
      </div>
      <div className={`relative mt-6 w-full ${width}`}>{children}</div>
      <ul className="relative mt-6 grid w-full max-w-md grid-cols-1 gap-x-6 gap-y-2 text-xs text-muted-foreground sm:grid-cols-2">
        {PERKS.map((p) => (
          <li key={p} className="flex items-start gap-2">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary-glow" />
            {p}
          </li>
        ))}
      </ul>
      <p className="relative mt-5 text-[11px] text-muted-foreground">
        By signing in, you agree to our{" "}
        <Link to="/terms" className="underline underline-offset-2 hover:text-foreground">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link to="/privacy" className="underline underline-offset-2 hover:text-foreground">
          Privacy Policy
        </Link>
      </p>
    </div>
  );
}
