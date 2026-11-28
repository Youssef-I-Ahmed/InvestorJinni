import { useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, Coins, Flame, ShoppingBag, Store } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Badge, Button, Card, Dialog, EmptyState, ErrorBanner, PageHeader, Stat, Textarea } from "@/components/ui";
import { Jincoin } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import type { PipelineItem, Stage } from "@/lib/types";
import { cn, STAGE_COLOR, STAGE_LABEL, scoreTone, timeAgo } from "@/lib/utils";

const STAGE_ORDER: Stage[] = ["new", "contacted", "in_conversation", "proposal_sent", "negotiation", "closed_won", "closed_lost"];

function lastSixMonths(rows: { month: string; spent: number }[]) {
  const out: { label: string; spent: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    out.push({ label: d.toLocaleString("en", { month: "short" }), spent: rows.find((r) => r.month === key)?.spent ?? 0 });
  }
  return out;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.dashboard(), [user?.jincoins]);
  const [refundFor, setRefundFor] = useState<PipelineItem | null>(null);

  if (error) return <ErrorBanner message={`Couldn't load your dashboard — ${error}`} onRetry={reload} />;

  const stageTotal = data?.stages.reduce((s, x) => s + x.n, 0) ?? 0;
  const monthly = data ? lastSixMonths(data.monthly) : [];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Welcome back, ${user?.firstName}. Here's what's moving in your pipeline.`}
        actions={
          <Link to="/marketplace">
            <Button><Store className="h-4 w-4" />Browse marketplace</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading && !data ? (
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-[104px] rounded-xl" />)
        ) : (
          <>
            <Stat label="Jincoin balance" icon={<Coins className="h-4 w-4" />} value={<span className="flex items-center gap-2"><Jincoin className="h-5 w-5" />{data!.stats.jincoins}</span>} />
            <Stat label="Leads purchased" icon={<ShoppingBag className="h-4 w-4" />} value={data!.stats.leadsPurchased} sub={`${data!.stats.availableLeads} available now`} />
            <Stat label="Spent this week" icon={<Activity className="h-4 w-4" />} value={data!.stats.spentThisWeek} sub="Jincoins" />
            <Stat label="Average motivation" icon={<Flame className="h-4 w-4" />} value={<span className={scoreTone(data!.stats.averageMotivation).text}>{data!.stats.averageMotivation}</span>} sub="across purchased leads" />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Monthly Jincoin spend</h2>
            <span className="text-xs text-muted-foreground">Last 6 months</span>
          </div>
          <div className="mt-4 h-60">
            {monthly.some((m) => m.spent > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ left: -20, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted))" }}
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 10, fontSize: 12 }}
                    formatter={(v: number) => [`${v} Jincoins`, "Spent"]}
                  />
                  <Bar dataKey="spent" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-sm text-muted-foreground">No Jincoins spent in the last 6 months</div>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Pipeline status</h2>
            <Link to="/pipeline" className="text-xs text-primary-glow hover:underline">View pipeline</Link>
          </div>
          {stageTotal > 0 && (
            <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-muted">
              {STAGE_ORDER.map((s) => {
                const n = data?.stages.find((x) => x.stage === s)?.n ?? 0;
                return n ? <div key={s} className={STAGE_COLOR[s]} style={{ width: `${(n / stageTotal) * 100}%` }} title={`${STAGE_LABEL[s]}: ${n}`} /> : null;
              })}
            </div>
          )}
          <ul className="mt-4 space-y-2.5 text-sm">
            {STAGE_ORDER.map((s) => (
              <li key={s} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className={cn("h-2 w-2 rounded-full", STAGE_COLOR[s])} /> {STAGE_LABEL[s]}
                </span>
                <span className="font-mono">{data?.stages.find((x) => x.stage === s)?.n ?? 0}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-semibold">Recent purchases</h2>
          </div>
          {data && data.recent.length === 0 ? (
            <div className="p-5 pt-0">
              <EmptyState icon={<ShoppingBag className="h-5 w-5" />} title="No purchases yet" body="Leads you unlock will show up here." action={<Link to="/marketplace"><Button size="sm">Browse marketplace</Button></Link>} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-y bg-muted/40 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2 font-medium">Lead</th>
                    <th className="px-3 py-2 font-medium">State</th>
                    <th className="px-3 py-2 font-medium">Motivation</th>
                    <th className="px-3 py-2 font-medium">Stage</th>
                    <th className="px-3 py-2 font-medium">Price</th>
                    <th className="px-5 py-2 text-right font-medium">Refund</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.recent.map((p) => (
                    <tr key={p.purchaseId} className="border-b last:border-0">
                      <td className="px-5 py-3">
                        <div className="font-medium">{p.lead.ownerName}</div>
                        <div className="text-xs text-muted-foreground">{p.lead.city} · {timeAgo(p.purchasedAt)}</div>
                      </td>
                      <td className="px-3 py-3 font-mono text-xs">{p.lead.state}</td>
                      <td className={cn("px-3 py-3 font-mono", scoreTone(p.lead.motivationScore).text)}>{p.lead.motivationScore}</td>
                      <td className="px-3 py-3"><Badge>{STAGE_LABEL[p.stage]}</Badge></td>
                      <td className="px-3 py-3 font-mono">{p.price}</td>
                      <td className="px-5 py-3 text-right">
                        {p.refundStatus ? (
                          <Badge tone={p.refundStatus === "approved" ? "success" : p.refundStatus === "rejected" ? "danger" : "warning"}>
                            Refund {p.refundStatus}
                          </Badge>
                        ) : (
                          <Button size="sm" variant="ghost" onClick={() => setRefundFor(p)}>Refund</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold">Purchases by state</h2>
          <ul className="mt-4 space-y-3">
            {data?.byState.length ? (
              data.byState.map((s) => {
                const max = Math.max(...data.byState.map((x) => x.n));
                return (
                  <li key={s.state} className="text-sm">
                    <div className="flex justify-between text-xs"><span className="font-mono">{s.state}</span><span className="text-muted-foreground">{s.n}</span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary/80" style={{ width: `${(s.n / max) * 100}%` }} /></div>
                  </li>
                );
              })
            ) : (
              <li className="text-sm text-muted-foreground">No purchases recorded yet</li>
            )}
          </ul>
          <Link to="/marketplace" className="mt-6 flex items-center gap-1 text-xs text-primary-glow hover:underline">Find more leads <ArrowRight className="h-3 w-3" /></Link>
        </Card>
      </div>

      <RefundDialog item={refundFor} onClose={() => setRefundFor(null)} onDone={reload} />
    </>
  );
}

function RefundDialog({ item, onClose, onDone }: { item: PipelineItem | null; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!item) return;
    if (reason.trim().length < 10) return toast.error("Reason required — tell us a bit more (10+ characters)");
    setBusy(true);
    try {
      await api.requestRefund(item.purchaseId, reason);
      toast.success("Refund requested — an admin will review it shortly");
      setReason("");
      onClose();
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't request a refund");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={!!item} onClose={onClose} title="Request a lead refund" description="Refunds are available within 7 days of purchase for bad contact data or duplicate leads.">
      <label className="block text-xs font-semibold">Reason for refund (required)</label>
      <Textarea className="mt-1.5" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. The phone number is disconnected and the email bounced." />
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button loading={busy} onClick={submit}>Request refund</Button>
      </div>
    </Dialog>
  );
}
