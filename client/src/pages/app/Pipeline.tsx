import { useMemo, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { GitBranch, GripVertical, MapPin, Phone, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, EmptyState, ErrorBanner, PageHeader, ScoreMeter, Select, Textarea } from "@/components/ui";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import type { PipelineItem, Stage } from "@/lib/types";
import { cn, money, STAGE_COLOR, STAGE_LABEL, timeAgo, titleCase } from "@/lib/utils";

type Sort = "newest" | "oldest" | "az" | "za";

export default function Pipeline() {
  const { data, setData, error, loading, reload } = useAsync(() => api.pipeline(), []);
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<Stage | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>("newest");

  const items = data?.items ?? [];
  const open = items.find((i) => i.purchaseId === openId) ?? null;
  const won = items.filter((i) => i.stage === "closed_won").length;
  const closed = won + items.filter((i) => i.stage === "closed_lost").length;

  const sorted = useMemo(() => {
    const copy = [...items];
    const name = (i: PipelineItem) => i.lead.ownerName ?? "";
    copy.sort((a, b) =>
      sort === "az" ? name(a).localeCompare(name(b))
      : sort === "za" ? name(b).localeCompare(name(a))
      : sort === "oldest" ? a.purchasedAt.localeCompare(b.purchasedAt)
      : b.purchasedAt.localeCompare(a.purchasedAt),
    );
    return copy;
  }, [items, sort]);

  /** Optimistic stage move: update UI first, roll back if the API refuses. */
  async function move(purchaseId: number, stage: Stage) {
    const prev = data;
    setData((d) => d && { ...d, items: d.items.map((i) => (i.purchaseId === purchaseId ? { ...i, stage } : i)) });
    try {
      await api.updatePipeline(purchaseId, { stage });
      if (stage === "closed_won") toast.success("Deal closed — congratulations! 🎉");
    } catch (e) {
      setData(prev);
      toast.error(e instanceof Error ? e.message : "Couldn't move the lead");
    }
  }

  async function saveNotes(item: PipelineItem, notes: string) {
    try {
      const { item: updated } = await api.updatePipeline(item.purchaseId, { notes });
      setData((d) => d && { ...d, items: d.items.map((i) => (i.purchaseId === updated.purchaseId ? updated : i)) });
      toast.success("Notes saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save notes");
    }
  }

  const onDrop = (stage: Stage) => (e: DragEvent) => {
    e.preventDefault();
    const id = Number(e.dataTransfer.getData("text/plain"));
    setOver(null);
    setDragging(null);
    const item = items.find((i) => i.purchaseId === id);
    if (item && item.stage !== stage) void move(id, stage);
  };

  if (error) return <ErrorBanner message={`Couldn't load your pipeline — ${error}`} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title="Sales Pipeline"
        description="Drag leads between stages as deals progress."
        actions={
          <Select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by" className="w-44">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="az">Name, A to Z</option>
            <option value="za">Name, Z to A</option>
          </Select>
        }
      />

      <div className="mb-5 grid grid-cols-3 gap-3 sm:max-w-md">
        {[["Active", items.length - closed], ["Won", won], ["Win rate", closed ? `${Math.round((won / closed) * 100)}%` : "—"]].map(([k, v]) => (
          <div key={k} className="rounded-xl border bg-card px-4 py-3">
            <div className="text-[11px] text-muted-foreground">{k}</div>
            <div className="font-mono text-lg">{v}</div>
          </div>
        ))}
      </div>

      {loading && !data ? (
        <div className="flex gap-4 overflow-hidden">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-96 w-72 shrink-0 rounded-xl" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={<GitBranch className="h-5 w-5" />} title="Your pipeline is empty" body="Purchase a lead from the marketplace and it lands here as a new lead." action={<Link to="/marketplace"><Button size="sm">Browse marketplace</Button></Link>} />
      ) : (
        <>
          <p className="mb-2 text-xs text-muted-foreground lg:hidden">Scroll sideways to see every stage</p>
          <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4">
            {data!.stages.map((stage) => {
              const col = sorted.filter((i) => i.stage === stage);
              return (
                <section
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOver(stage);
                  }}
                  onDragLeave={() => setOver((o) => (o === stage ? null : o))}
                  onDrop={onDrop(stage)}
                  className={cn(
                    "flex w-72 shrink-0 snap-start flex-col rounded-xl border bg-card/50 transition-colors",
                    over === stage && "border-primary/60 bg-primary/5",
                  )}
                  aria-label={STAGE_LABEL[stage]}
                >
                  <header className="flex items-center justify-between border-b px-3 py-2.5">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <span className={cn("h-2 w-2 rounded-full", STAGE_COLOR[stage])} />
                      {STAGE_LABEL[stage]}
                    </span>
                    <span className="rounded-md bg-muted px-1.5 font-mono text-xs text-muted-foreground">{col.length}</span>
                  </header>
                  <div className="flex min-h-[220px] flex-1 flex-col gap-2 p-2">
                    <AnimatePresence initial={false}>
                      {col.map((item) => (
                        <motion.div layout layoutId={`card-${item.purchaseId}`} key={item.purchaseId}>
                        {/* Native HTML5 drag events live on the inner button; the motion wrapper only animates layout. */}
                        <button
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData("text/plain", String(item.purchaseId));
                            setDragging(item.purchaseId);
                          }}
                          onDragEnd={() => setDragging(null)}
                          onClick={() => setOpenId(item.purchaseId)}
                          className={cn(
                            "group w-full cursor-grab rounded-lg border bg-card p-3 text-left text-sm transition-shadow hover:border-primary/40 active:cursor-grabbing",
                            dragging === item.purchaseId && "opacity-40",
                          )}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-medium">{item.lead.ownerName}</span>
                            <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground" />
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" /> {item.lead.city}, {item.lead.state}
                          </div>
                          <div className="mt-3"><ScoreMeter score={item.lead.motivationScore} compact /></div>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>{timeAgo(item.updatedAt)}</span>
                            {item.refundStatus && <Badge tone="warning">Refund {item.refundStatus}</Badge>}
                            {item.stage === "closed_won" && <Trophy className="h-3.5 w-3.5 text-amber-300" />}
                          </div>
                        </button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {col.length === 0 && (
                      <div className="grid flex-1 place-items-center rounded-lg border border-dashed text-xs text-muted-foreground">Drop leads here</div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}

      <LeadDrawer item={open} stages={data?.stages ?? []} onClose={() => setOpenId(null)} onMove={move} onSaveNotes={saveNotes} />
    </>
  );
}

function LeadDrawer({ item, stages, onClose, onMove, onSaveNotes }: {
  item: PipelineItem | null;
  stages: Stage[];
  onClose: () => void;
  onMove: (id: number, s: Stage) => void;
  onSaveNotes: (item: PipelineItem, notes: string) => Promise<void>;
}) {
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastId, setLastId] = useState<number | null>(null);
  if (item && item.purchaseId !== lastId) {
    setLastId(item.purchaseId);
    setNotes(item.notes);
  }

  return (
    <AnimatePresence>
      {item && (
        <div className="fixed inset-0 z-50">
          <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-label="Lead details"
            className="absolute inset-y-0 right-0 w-full max-w-md overflow-y-auto border-l bg-card p-6"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 40 }}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Lead details</p>
                <h2 className="mt-1 text-xl font-semibold">{item.lead.ownerName}</h2>
                <p className="text-sm text-muted-foreground">{item.lead.address}, {item.lead.city}, {item.lead.state} {item.lead.zip}</p>
              </div>
              <button onClick={onClose} className="rounded-md p-1 hover:bg-muted" aria-label="Close"><X className="h-4 w-4" /></button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`tel:${item.lead.phone}`}><Button size="sm" variant="outline"><Phone className="h-3.5 w-3.5" />{item.lead.phone}</Button></a>
              {item.lead.email && <a href={`mailto:${item.lead.email}`}><Button size="sm" variant="ghost">{item.lead.email}</Button></a>}
            </div>

            <label className="mt-6 block text-xs font-semibold">Move to stage</label>
            <Select className="mt-1.5" value={item.stage} onChange={(e) => onMove(item.purchaseId, e.target.value as Stage)}>
              {stages.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
            </Select>

            <div className="mt-6"><ScoreMeter score={item.lead.motivationScore} /></div>

            <h3 className="mt-6 text-sm font-semibold">Property and deal</h3>
            <dl className="mt-2 divide-y rounded-lg border text-sm">
              {[
                ["Property type", item.lead.propertyType],
                ["Asking price", money(item.lead.askingPrice)],
                ["Market value", money(item.lead.estimatedValue)],
                ["Closing timeline", titleCase(item.lead.timeline)],
                ["Occupancy", titleCase(item.lead.occupancy)],
                ["Listed with an agent", item.lead.listedWithAgent ? "Yes" : "No"],
                ["Lead type", item.lead.leadType === "exclusive" ? "Exclusive" : "Non-exclusive"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between px-3 py-2"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>

            <h3 className="mt-6 text-sm font-semibold">Reason for selling</h3>
            <p className="mt-1 text-sm text-muted-foreground">{titleCase(item.lead.reason)} · condition: {item.lead.condition}</p>

            <h3 className="mt-6 text-sm font-semibold">Notes</h3>
            <Textarea className="mt-1.5" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call outcomes, offers, follow-ups…" />
            <Button
              className="mt-2"
              size="sm"
              loading={saving}
              disabled={notes === item.notes}
              onClick={async () => {
                setSaving(true);
                await onSaveNotes(item, notes);
                setSaving(false);
              }}
            >
              Save notes
            </Button>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
