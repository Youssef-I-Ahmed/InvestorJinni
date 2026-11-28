import { Check, X } from "lucide-react";
import { Button } from "@/components/ui";
import { cn, money } from "@/lib/utils";
import type { Plan } from "@/lib/types";

export function PlanCards({ plans, onSelect, current, tone = "app" }: {
  plans: Plan[];
  onSelect: (plan: Plan) => void;
  current?: string;
  tone?: "app" | "landing";
}) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {plans.map((plan) => (
        <div
          key={plan.id}
          className={cn(
            "relative flex flex-col rounded-2xl border p-6 transition-colors",
            tone === "landing" ? "glass" : "bg-card",
            plan.popular && "border-primary/50 shadow-[0_0_60px_-20px_hsl(var(--primary)/0.6)]",
          )}
        >
          {plan.popular && (
            <span className="absolute right-5 top-5 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-medium text-primary-glow">Most popular</span>
          )}
          <h3 className="font-semibold">{plan.name}</h3>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="font-mono text-4xl font-medium">{money(plan.priceUsd)}</span>
            <span className="text-sm text-muted-foreground">/month</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{plan.tagline}</p>

          <p className="mt-6 text-xs font-semibold">Includes:</p>
          <ul className="mt-3 flex-1 space-y-2.5 text-sm">
            {plan.features.map((f) => (
              <li key={f} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary-glow" /> {f}
              </li>
            ))}
            {plan.excluded.map((f) => (
              <li key={f} className="flex gap-2 text-muted-foreground">
                <X className="mt-0.5 h-4 w-4 shrink-0" /> {f}
              </li>
            ))}
          </ul>
          <Button
            className="mt-6 w-full"
            variant={plan.popular ? "primary" : "outline"}
            disabled={current === plan.id}
            onClick={() => onSelect(plan)}
          >
            {current === plan.id ? "Current plan" : "Get started"}
          </Button>
        </div>
      ))}
    </div>
  );
}
