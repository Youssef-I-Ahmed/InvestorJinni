import { useState } from "react";
import { Check, Coins, Inbox, Undo2, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, EmptyState, ErrorBanner, PageHeader, Stat } from "@/components/ui";
import { Jincoin } from "@/components/Logo";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { cn, money, scoreTone, timeAgo, titleCase } from "@/lib/utils";

const TABS = ["Submissions", "Refunds", "Users"] as const;
type Tab = (typeof TABS)[number];

export default function AdminPanel() {
  const [tab, setTab] = useState<Tab>("Submissions");
  const overview = useAsync(() => api.adminOverview(), []);
  const o = overview.data;

  return (
    <>
      <PageHeader title="Admin Panel" description="Review submitted leads and refund requests, and manage users." />
      {overview.error && <ErrorBanner message={overview.error} onRetry={overview.reload} />}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Users" icon={<Users className="h-4 w-4" />} value={o?.users ?? "—"} sub={o ? `${o.activeSubscribers} subscribed` : undefined} />
        <Stat label="Leads available" icon={<Inbox className="h-4 w-4" />} value={o?.availableLeads ?? "—"} sub={o ? `${o.soldLeads} sold` : undefined} />
        <Stat label="Pending review" icon={<Undo2 className="h-4 w-4" />} value={o ? o.pendingSubmissions + o.pendingRefunds : "—"} sub={o ? `${o.pendingSubmissions} leads · ${o.pendingRefunds} refunds` : undefined} />
        <Stat label="Revenue (demo)" icon={<Coins className="h-4 w-4" />} value={o ? money(o.revenueUsd) : "—"} />
      </div>

      <div className="mt-8 flex gap-1 border-b" role="tablist">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("-mb-px border-b-2 px-4 py-2 text-sm transition-colors", tab === t ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {t}
          </button>
        ))}
      </div>
      <div className="mt-6">
        {tab === "Submissions" && <Submissions onChange={overview.reload} />}
        {tab === "Refunds" && <Refunds onChange={overview.reload} />}
        {tab === "Users" && <UsersTab />}
      </div>
    </>
  );
}

function Submissions({ onChange }: { onChange: () => void }) {
  const { data, loading, reload } = useAsync(() => api.adminSubmissions(), []);
  const [busy, setBusy] = useState<number | null>(null);
  async function review(id: number, d: "approve" | "reject") {
    setBusy(id);
    try {
      await api.adminReviewSubmission(id, d);
      toast.success(d === "approve" ? "Lead published to the marketplace" : "Submission rejected");
      void reload();
      onChange();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(null);
    }
  }
  if (loading && !data) return <div className="skeleton h-40 rounded-xl" />;
  if (!data?.submissions.length) return <EmptyState icon={<Inbox className="h-5 w-5" />} title="Queue is clear" body="New lead submissions will appear here for review." />;
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {data.submissions.map((s) => (
        <Card key={s.id} className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-semibold">{s.address}</div>
              <div className="text-sm text-muted-foreground">{s.city}, {s.state} {s.zip} · {s.propertyType}</div>
            </div>
            <span className={cn("font-mono text-lg", scoreTone(s.motivationScore).text)}>{s.motivationScore}</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge>{titleCase(s.reason)}</Badge>
            <Badge>{titleCase(s.timeline)}</Badge>
            <Badge>{money(s.askingPrice)} ask</Badge>
            <Badge>{money(s.estimatedValue)} value</Badge>
            <Badge tone="primary"><Jincoin className="h-3 w-3 text-[7px]" />{s.priceJincoins}</Badge>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Submitted by {s.submitter ?? "unknown"} · {timeAgo(s.createdAt)}</p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" loading={busy === s.id} onClick={() => review(s.id, "approve")}><Check className="h-3.5 w-3.5" />Approve</Button>
            <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => review(s.id, "reject")}><X className="h-3.5 w-3.5" />Reject</Button>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Refunds({ onChange }: { onChange: () => void }) {
  const { data, loading, reload } = useAsync(() => api.adminRefunds(), []);
  async function review(id: number, d: "approve" | "reject") {
    try {
      await api.adminReviewRefund(id, d);
      toast.success(d === "approve" ? "Refund approved — Jincoins returned" : "Refund rejected");
      void reload();
      onChange();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    }
  }
  if (loading && !data) return <div className="skeleton h-40 rounded-xl" />;
  if (!data?.refunds.length) return <EmptyState icon={<Undo2 className="h-5 w-5" />} title="No refund requests" />;
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
          <tr><th className="px-4 py-2 font-medium">User</th><th className="px-4 py-2 font-medium">Lead</th><th className="px-4 py-2 font-medium">Reason</th><th className="px-4 py-2 font-medium">Jincoins</th><th className="px-4 py-2 text-right font-medium">Status</th></tr>
        </thead>
        <tbody>
          {data.refunds.map((r) => (
            <tr key={r.id} className="border-b last:border-0 align-top">
              <td className="px-4 py-3"><div className="font-medium">{r.user_name}</div><div className="text-xs text-muted-foreground">{r.email}</div></td>
              <td className="px-4 py-3 text-muted-foreground">#{r.lead_id} · {r.city}, {r.state}</td>
              <td className="max-w-xs px-4 py-3 text-muted-foreground">{r.reason}</td>
              <td className="px-4 py-3 font-mono">{r.price}</td>
              <td className="px-4 py-3 text-right">
                {r.status === "pending" ? (
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" onClick={() => review(r.id, "approve")}>Approve</Button>
                    <Button size="sm" variant="outline" onClick={() => review(r.id, "reject")}>Reject</Button>
                  </div>
                ) : (
                  <Badge tone={r.status === "approved" ? "success" : "danger"} className="capitalize">{r.status}</Badge>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function UsersTab() {
  const { data, loading, reload } = useAsync(() => api.adminUsers(), []);
  async function grant(id: number) {
    try {
      await api.adminGrant(id, 50);
      toast.success("Granted 50 Jincoins");
      void reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    }
  }
  if (loading && !data) return <div className="skeleton h-40 rounded-xl" />;
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
          <tr><th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Role</th><th className="px-4 py-2 font-medium">Plan</th><th className="px-4 py-2 font-medium">Jincoins</th><th className="px-4 py-2 font-medium">Purchases</th><th className="px-4 py-2" /></tr>
        </thead>
        <tbody>
          {data?.users.map((u) => (
            <tr key={u.id} className="border-b last:border-0">
              <td className="px-4 py-3"><div className="font-medium">{u.firstName} {u.lastName}</div><div className="text-xs text-muted-foreground">{u.email}</div></td>
              <td className="px-4 py-3 capitalize">{u.role}</td>
              <td className="px-4 py-3"><Badge tone={u.plan === "none" ? "default" : "primary"}>{u.plan === "payg" ? "Pay As You Go" : u.plan === "beginner" ? "Beginner" : "None"}</Badge></td>
              <td className="px-4 py-3 font-mono">{u.jincoins}</td>
              <td className="px-4 py-3 font-mono">{u.purchases}</td>
              <td className="px-4 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => grant(u.id)}>+50 <Jincoin /></Button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
