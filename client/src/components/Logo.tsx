import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Logo({ className, to = "/", size = "md" }: { className?: string; to?: string; size?: "sm" | "md" }) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <img src="/investorlamp.svg" alt="" className={cn(size === "sm" ? "h-4" : "h-5")} />
      <span className={size === "sm" ? "text-sm" : "text-[15px]"}>Investor Jinni</span>
    </Link>
  );
}

/** Jincoin glyph used in prices and the wallet. */
export function Jincoin({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid h-4 w-4 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-[9px] font-bold text-amber-950 shadow-[0_0_10px_-2px_rgba(251,191,36,0.7)]",
        className,
      )}
    >
      J
    </span>
  );
}
