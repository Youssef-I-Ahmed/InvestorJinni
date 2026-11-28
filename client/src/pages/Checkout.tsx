import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, Field, Input } from "@/components/ui";
import { Jincoin, Logo } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { money } from "@/lib/utils";

/**
 * Simulated hosted checkout. The production app redirected to Stripe Checkout;
 * here no card data is collected — the "Pay" button just confirms the order
 * against the API so the full flow can be demoed without any keys.
 */
export default function Checkout() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const { data } = useAsync(() => api.plans(), []);
  const [busy, setBusy] = useState(false);

  const planId = params.get("plan");
  const packId = params.get("pack");
  const plan = data?.plans.find((p) => p.id === planId);
  const pack = data?.packs.find((p) => p.id === packId);
  const item = plan
    ? { title: `${plan.name} plan`, sub: "Billed monthly · cancel anytime", price: plan.priceUsd, coins: plan.jincoins }
    : pack
      ? { title: `${pack.jincoins} Jincoins`, sub: "One-time purchase", price: pack.priceUsd, coins: pack.jincoins }
      : null;

  async function pay(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { user } = plan ? await api.subscribe(plan.id) : await api.topup(pack!.id);
      setUser(user);
      navigate(`/billing/success?${plan ? `plan=${plan.id}` : `pack=${pack!.id}`}`, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="flex flex-col border-b bg-card/40 p-8 lg:border-b-0 lg:border-r lg:p-16">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> <Logo size="sm" to="#" />
        </button>
        {item ? (
          <div className="mt-12 max-w-sm">
            <p className="text-sm text-muted-foreground">{item.title}</p>
            <p className="mt-1 font-mono text-4xl font-medium">{money(item.price)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{item.sub}</p>
            <div className="mt-8 space-y-3 border-t pt-6 text-sm">
              <div className="flex justify-between">
                <span>{item.title}</span>
                <span className="font-mono">{money(item.price)}</span>
              </div>
              {item.coins > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Jincoin /> Jincoins credited
                  </span>
                  <span className="font-mono">+{item.coins}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-3 font-semibold">
                <span>Total due today</span>
                <span className="font-mono">{money(item.price)}</span>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-12 text-sm text-muted-foreground">
            Nothing to check out. <Link to="/plans" className="text-primary-glow">Choose a plan</Link>
          </p>
        )}
      </section>

      <section className="flex items-center justify-center p-8">
        <Card className="w-full max-w-sm p-6">
          <div className="mb-5 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            Demo checkout — no card details are collected and no payment is made.
          </div>
          <form onSubmit={pay} className="space-y-4">
            <Field label="Card information">
              <Input value="4242 4242 4242 4242" disabled readOnly aria-readonly />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Input value="12 / 34" disabled readOnly aria-label="Expiry" />
              <Input value="123" disabled readOnly aria-label="CVC" />
            </div>
            <Button type="submit" className="w-full" size="lg" loading={busy} disabled={!item}>
              <Lock className="h-4 w-4" /> Pay {item ? money(item.price) : ""}
            </Button>
          </form>
        </Card>
      </section>
    </div>
  );
}
