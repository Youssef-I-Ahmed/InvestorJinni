import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Phone, Search, SearchX, SlidersHorizontal, Store } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Dialog, EmptyState, ErrorBanner, Input, PageHeader, ScoreMeter, Select } from "@/components/ui";
import { Jincoin } from "@/components/Logo";
import { LeadCard, LeadGridSkeleton } from "@/components/LeadCard";
import { TopUpDialog } from "@/components/TopUpDialog";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { ApiError, api } from "@/lib/api";
import type { Lead, LeadFilters } from "@/lib/types";
import { money, titleCase, US_STATES } from "@/lib/utils";

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function Marketplace() {
  const { user, setUser } = useAuth();
  const [filters, setFilters] = useState<LeadFilters>({ sort: "newest" });
  const [search, setSearch] = useState("");
  const q = useDebounced(search);
  const [page, setPage] = useState(1);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [purchased, setPurchased] = useState<Lead | null>(null);
  const [buying, setBuying] = useState(false);
  const [topUp, setTopUp] = useState(false);
  const { data: meta } = useAsync(() => api.leadMeta(), []);

  const query = useMemo(() => ({ ...filters, q, page }), [filters, q, page]);
  const { data, error, loading, reload } = useAsync(() => api.leads(query), [JSON.stringify(query)]);

  // Accumulate pages for "Load more"; reset when filters change.
  useEffect(() => {
    if (!data) return;
    setLeads((prev) => (data.page === 1 ? data.leads : [...prev, ...data.leads]));
  }, [data]);
  const update = (patch: Partial<LeadFilters>) => {
    setPage(1);
    setFilters((f) => ({ ...f, ...patch }));
  };
  useEffect(() => setPage(1), [q]);

  const activeFilters = Object.entries({ ...filters, q }).filter(([k, v]) => k !== "sort" && v !== undefined && v !== "").length;

  async function purchase() {
    if (!selected) return;
    setBuying(true);
    try {
      const res = await api.purchase(selected.id);
      setUser({ ...user!, jincoins: res.jincoins });
      setLeads((ls) => ls.filter((l) => l.id !== selected.id));
      setSelected(null);
      setPurchased(res.lead);
      toast.success("Lead Purchased Successfully!");
    } catch (err) {
      if (err instanceof ApiError && err.status === 402 && /Jincoins/.test(err.message)) {
        setSelected(null);
        setTopUp(true);
      }
      toast.error(err instanceof Error ? err.message : "Purchase Failed");
    } finally {
      setBuying(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Lead Marketplace"
        description={data ? `${data.total} verified leads available in your markets` : "Exclusive, AI-scored seller leads"}
        actions={
          <Button variant="outline" onClick={() => setTopUp(true)}>
            <Jincoin /> {user?.jincoins} · Buy Jincoins
          </Button>
        }
      />

      <div className="mb-6 flex flex-col gap-3 rounded-xl border bg-card p-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search city, county or ZIP" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search leads" />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex">
          <Select value={filters.state ?? ""} onChange={(e) => update({ state: e.target.value || undefined })} aria-label="State" className="lg:w-28">
            <option value="">All states</option>
            {US_STATES.map((s) => <option key={s}>{s}</option>)}
          </Select>
          <Select value={filters.propertyType ?? ""} onChange={(e) => update({ propertyType: e.target.value || undefined })} aria-label="Property type" className="lg:w-40">
            <option value="">All types</option>
            {meta?.propertyTypes.map((t) => <option key={t}>{t}</option>)}
          </Select>
          <Select value={filters.minScore ?? ""} onChange={(e) => update({ minScore: e.target.value ? Number(e.target.value) : undefined })} aria-label="Minimum motivation" className="lg:w-40">
            <option value="">Any motivation</option>
            <option value="40">Medium+ (40)</option>
            <option value="60">High+ (60)</option>
            <option value="80">Very high (80)</option>
          </Select>
          <Select value={filters.sort} onChange={(e) => update({ sort: e.target.value as LeadFilters["sort"] })} aria-label="Sort" className="lg:w-40">
            <option value="newest">Newest first</option>
            <option value="score">Highest motivation</option>
            <option value="price_low">Price: low to high</option>
            <option value="price_high">Price: high to low</option>
          </Select>
        </div>
        {activeFilters > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch("");
              setPage(1);
              setFilters({ sort: filters.sort });
            }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Clear filters ({activeFilters})
          </Button>
        )}
      </div>

      {error && <ErrorBanner message={`Couldn't load leads — ${error}`} onRetry={reload} />}
      {loading && page === 1 ? (
        <LeadGridSkeleton />
      ) : leads.length === 0 && !error ? (
        <EmptyState icon={<SearchX className="h-5 w-5" />} title="No leads found" body="Try widening your filters — new leads are verified and added daily." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {leads.map((lead, i) => (
              <LeadCard key={lead.id} lead={lead} index={i} onOpen={setSelected} />
            ))}
          </div>
          {data && leads.length < data.total && (
            <div className="mt-8 flex justify-center">
              <Button variant="outline" loading={loading} onClick={() => setPage((p) => p + 1)}>
                Load more leads
              </Button>
            </div>
          )}
        </>
      )}

      {/* Confirm purchase */}
      <Dialog open={!!selected} onClose={() => setSelected(null)} title="Unlock this lead?" description="Owner name, phone, email and full address are revealed after purchase." wide>
        {selected && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <dl className="space-y-2 text-sm">
                {[
                  ["Location", `${selected.city}, ${selected.state} ${selected.zip}`],
                  ["Property", `${selected.propertyType}${selected.bedrooms !== null ? ` · ${selected.bedrooms}bd/${selected.bathrooms}ba` : ""}`],
                  ["Asking price", money(selected.askingPrice)],
                  ["Market value", money(selected.estimatedValue)],
                  ["Reason for selling", titleCase(selected.reason)],
                  ["Closing timeline", titleCase(selected.timeline)],
                  ["Condition", titleCase(selected.condition)],
                  ["Occupancy", titleCase(selected.occupancy)],
                  ["Listed with an agent", selected.listedWithAgent ? "Yes" : "No"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-border/60 pb-1.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-col justify-between rounded-xl border bg-muted/40 p-4 text-center">
                <ScoreMeter score={selected.motivationScore} />
                <div className="my-4">
                  <Jincoin className="mx-auto h-9 w-9 text-base" />
                  <div className="mt-2 font-mono text-3xl">{selected.priceJincoins}</div>
                  <div className="text-xs text-muted-foreground">Jincoins to unlock this {selected.leadType === "exclusive" ? "exclusive " : ""}lead</div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Your balance: <span className="font-mono text-foreground">{user?.jincoins}</span>
                  {user && user.jincoins < selected.priceJincoins && <Badge tone="warning" className="ml-2">Not enough</Badge>}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
              <Button loading={buying} onClick={purchase}>Purchase lead</Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Revealed contact details */}
      <Dialog open={!!purchased} onClose={() => setPurchased(null)} title="Lead unlocked" description="It's been added to your pipeline as a new lead.">
        {purchased && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              <div className="mt-2 text-lg font-semibold">{purchased.ownerName}</div>
              <div className="text-sm text-muted-foreground">{purchased.address}, {purchased.city}, {purchased.state} {purchased.zip}</div>
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                <a href={`tel:${purchased.phone}`} className="flex items-center gap-1.5 text-primary-glow hover:underline"><Phone className="h-4 w-4" />{purchased.phone}</a>
                {purchased.email && <span className="text-muted-foreground">{purchased.email}</span>}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setPurchased(null)}>Keep browsing</Button>
              <Link to="/pipeline"><Button><Store className="h-4 w-4" />Open pipeline</Button></Link>
            </div>
          </div>
        )}
      </Dialog>

      <TopUpDialog open={topUp} onClose={() => setTopUp(false)} />
    </>
  );
}
