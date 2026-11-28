import { useState, type FormEvent } from "react";
import { FileCheck2, Send } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, Field, Input, PageHeader, Select } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import type { SubmitLeadInput } from "@/lib/types";
import { cn, compactMoney, scoreTone, timeAgo, titleCase, US_STATES } from "@/lib/utils";

const EMPTY = {
  ownerName: "", phone: "", email: "", address: "", city: "", county: "", state: "FL", zip: "",
  propertyType: "Single Family", bedrooms: "", bathrooms: "", sqft: "", askingPrice: "", estimatedValue: "",
  reason: "divorce", timeline: "30 days", condition: "needs work", occupancy: "owner occupied",
  listedWithAgent: false, leadType: "exclusive" as const,
};

const STATUS_TONE = { pending: "warning", available: "success", sold: "primary", rejected: "danger" } as const;

export default function SubmitLead() {
  const { data: meta } = useAsync(() => api.leadMeta(), []);
  const mine = useAsync(() => api.mySubmissions(), []);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ score: number; level: string } | null>(null);
  const set = (k: keyof typeof EMPTY, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const num = (v: string) => (v === "" ? undefined : Number(v));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.askingPrice || !form.estimatedValue) return toast.error("Asking price and market value are required");
    setBusy(true);
    try {
      const payload: SubmitLeadInput = {
        ...form,
        bedrooms: num(form.bedrooms),
        bathrooms: num(form.bathrooms),
        sqft: num(form.sqft),
        askingPrice: Number(form.askingPrice),
        estimatedValue: Number(form.estimatedValue),
      };
      const res = await api.submitLead(payload);
      setResult({ score: res.motivationScore, level: res.motivationLevel });
      toast.success("Lead submitted for review");
      setForm(EMPTY);
      void mine.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't submit the lead");
    } finally {
      setBusy(false);
    }
  }

  const opts = (list?: string[]) => list?.map((o) => <option key={o} value={o}>{titleCase(o)}</option>);

  return (
    <>
      <PageHeader title="Submit Lead" description="Share an off-market opportunity. It's scored automatically and published after admin review." />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="p-6">
          <form onSubmit={submit} className="space-y-8">
            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 text-sm font-semibold">Owner</legend>
              <Field label="Owner name"><Input required value={form.ownerName} onChange={(e) => set("ownerName", e.target.value)} /></Field>
              <Field label="Phone"><Input required value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="(555) 555-0100" /></Field>
              <Field label="Email (optional)" className="sm:col-span-2"><Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
            </fieldset>

            <fieldset className="grid gap-4 sm:grid-cols-6">
              <legend className="mb-3 text-sm font-semibold">Property</legend>
              <Field label="Street address" className="sm:col-span-6"><Input required value={form.address} onChange={(e) => set("address", e.target.value)} /></Field>
              <Field label="City" className="sm:col-span-2"><Input required value={form.city} onChange={(e) => set("city", e.target.value)} /></Field>
              <Field label="County" className="sm:col-span-2"><Input required value={form.county} onChange={(e) => set("county", e.target.value)} /></Field>
              <Field label="State"><Select value={form.state} onChange={(e) => set("state", e.target.value)}>{US_STATES.map((s) => <option key={s}>{s}</option>)}</Select></Field>
              <Field label="ZIP"><Input required inputMode="numeric" maxLength={5} value={form.zip} onChange={(e) => set("zip", e.target.value)} /></Field>
              <Field label="Property type" className="sm:col-span-3"><Select value={form.propertyType} onChange={(e) => set("propertyType", e.target.value)}>{meta?.propertyTypes.map((t) => <option key={t}>{t}</option>)}</Select></Field>
              <Field label="Beds"><Input type="number" min={0} value={form.bedrooms} onChange={(e) => set("bedrooms", e.target.value)} /></Field>
              <Field label="Baths"><Input type="number" min={0} step={0.5} value={form.bathrooms} onChange={(e) => set("bathrooms", e.target.value)} /></Field>
              <Field label="Sq ft"><Input type="number" min={0} value={form.sqft} onChange={(e) => set("sqft", e.target.value)} /></Field>
            </fieldset>

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-3 text-sm font-semibold">Seller situation</legend>
              <Field label="Asking price ($)"><Input required type="number" min={1} value={form.askingPrice} onChange={(e) => set("askingPrice", e.target.value)} /></Field>
              <Field label="Estimated market value ($)"><Input required type="number" min={1} value={form.estimatedValue} onChange={(e) => set("estimatedValue", e.target.value)} /></Field>
              <Field label="Reason for selling"><Select value={form.reason} onChange={(e) => set("reason", e.target.value)}>{opts(meta?.reasons)}</Select></Field>
              <Field label="Closing timeline"><Select value={form.timeline} onChange={(e) => set("timeline", e.target.value)}>{opts(meta?.timelines)}</Select></Field>
              <Field label="Condition"><Select value={form.condition} onChange={(e) => set("condition", e.target.value)}>{opts(meta?.conditions)}</Select></Field>
              <Field label="Occupancy"><Select value={form.occupancy} onChange={(e) => set("occupancy", e.target.value)}>{opts(meta?.occupancies)}</Select></Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="accent-[hsl(var(--primary))]" checked={form.listedWithAgent} onChange={(e) => set("listedWithAgent", e.target.checked)} />
                Currently listed with an agent
              </label>
              <Field label="Lead type">
                <Select value={form.leadType} onChange={(e) => set("leadType", e.target.value)}>
                  <option value="exclusive">Exclusive</option>
                  <option value="non_exclusive">Non-exclusive</option>
                </Select>
              </Field>
            </fieldset>

            <div className="flex justify-end">
              <Button type="submit" loading={busy}><Send className="h-4 w-4" />Submit for review</Button>
            </div>
          </form>
        </Card>

        <div className="space-y-6">
          {result && (
            <Card className={cn("p-5 ring-1", scoreTone(result.score).ring)}>
              <FileCheck2 className="h-5 w-5 text-emerald-400" />
              <h3 className="mt-2 font-semibold">Submitted for review</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Scored <span className={cn("font-mono", scoreTone(result.score).text)}>{result.score}/100</span> — {result.level} motivation.
              </p>
            </Card>
          )}
          <Card className="p-5">
            <h3 className="font-semibold">Your submissions</h3>
            <ul className="mt-3 divide-y text-sm">
              {mine.data?.submissions.length ? (
                mine.data.submissions.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{s.address}</div>
                      <div className="text-xs text-muted-foreground">{s.city}, {s.state} · {compactMoney(s.askingPrice)} · {timeAgo(s.createdAt)}</div>
                    </div>
                    <Badge tone={STATUS_TONE[s.status as keyof typeof STATUS_TONE] ?? "default"} className="capitalize">{s.status}</Badge>
                  </li>
                ))
              ) : (
                <li className="py-3 text-muted-foreground">No submissions yet.</li>
              )}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
