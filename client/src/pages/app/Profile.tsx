import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge, Button, Card, Field, Input, PageHeader } from "@/components/ui";
import { Jincoin } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { cn, money, timeAgo, US_STATES } from "@/lib/utils";

const TYPES = ["Single Family", "Multi Family", "Condo", "Townhouse", "Mobile Home", "Land"];

export default function Profile() {
  const { user, setUser } = useAuth();
  const tx = useAsync(() => api.transactions(), [user?.jincoins]);
  const [form, setForm] = useState({
    firstName: user!.firstName,
    lastName: user!.lastName,
    states: user!.buyBox.states ?? [],
    propertyTypes: user!.buyBox.propertyTypes ?? [],
    minMotivation: user!.buyBox.minMotivation ?? 50,
  });
  const [busy, setBusy] = useState(false);
  const toggle = (k: "states" | "propertyTypes", v: string) =>
    setForm((f) => ({ ...f, [k]: f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v] }));

  async function save() {
    setBusy(true);
    try {
      const { user: u } = await api.updateMe({
        firstName: form.firstName,
        lastName: form.lastName,
        buyBox: { states: form.states, propertyTypes: form.propertyTypes, minMotivation: form.minMotivation },
      });
      setUser(u);
      toast.success("Profile updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Profile" description="Your account, buy box, and billing history." />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="space-y-6 p-6">
          <div>
            <h2 className="font-semibold">Profile information</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="First name"><Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></Field>
              <Field label="Last name"><Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></Field>
              <Field label="Email" className="sm:col-span-2"><Input value={user!.email} disabled /></Field>
            </div>
          </div>
          <div>
            <h2 className="font-semibold">Buy box</h2>
            <p className="text-sm text-muted-foreground">Used to highlight matching leads in the marketplace.</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {US_STATES.map((s) => (
                <button key={s} type="button" onClick={() => toggle("states", s)} className={cn("w-11 rounded-md border py-1 font-mono text-xs", form.states.includes(s) ? "border-primary bg-primary/15" : "text-muted-foreground hover:bg-muted")}>{s}</button>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {TYPES.map((t) => (
                <button key={t} type="button" onClick={() => toggle("propertyTypes", t)} className={cn("rounded-full border px-3 py-1 text-xs", form.propertyTypes.includes(t) ? "border-primary bg-primary/15" : "text-muted-foreground hover:bg-muted")}>{t}</button>
              ))}
            </div>
            <Field label={`Minimum motivation: ${form.minMotivation}`} className="mt-4">
              <input type="range" min={0} max={100} step={5} value={form.minMotivation} onChange={(e) => setForm({ ...form, minMotivation: Number(e.target.value) })} className="w-full accent-[hsl(var(--primary))]" />
            </Field>
          </div>
          <div className="flex justify-end"><Button loading={busy} onClick={save}>Save changes</Button></div>
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Plan</h2>
              <Link to="/plans" className="text-xs text-primary-glow hover:underline">Change plan</Link>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Badge tone="primary">{user!.plan === "payg" ? "Pay As You Go" : user!.plan === "beginner" ? "Beginner" : "No plan"}</Badge>
              <span className="flex items-center gap-1.5 font-mono text-sm"><Jincoin />{user!.jincoins}</span>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="font-semibold">Billing history</h2>
            <ul className="mt-3 divide-y text-sm">
              {tx.data?.transactions.length ? (
                tx.data.transactions.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate">{t.description}</div>
                      <div className="text-xs text-muted-foreground">{timeAgo(t.created_at)}{t.amount_usd ? ` · ${money(t.amount_usd)}` : ""}</div>
                    </div>
                    <span className={cn("font-mono text-xs", t.jincoins >= 0 ? "text-emerald-300" : "text-muted-foreground")}>
                      {t.jincoins >= 0 ? "+" : ""}{t.jincoins}
                    </span>
                  </li>
                ))
              ) : (
                <li className="py-3 text-muted-foreground">No transactions yet.</li>
              )}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
