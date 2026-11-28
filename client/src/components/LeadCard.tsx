import { motion } from "framer-motion";
import { Bath, BedDouble, Clock, Lock, MapPin, Ruler } from "lucide-react";
import { Badge, Button, ScoreMeter } from "@/components/ui";
import { Jincoin } from "@/components/Logo";
import type { Lead } from "@/lib/types";
import { cn, compactMoney, scoreTone, timeAgo, titleCase } from "@/lib/utils";

export function LeadCard({ lead, onOpen, index = 0 }: { lead: Lead; onOpen: (lead: Lead) => void; index?: number }) {
  const tone = scoreTone(lead.motivationScore);
  const discount = Math.round(((lead.estimatedValue - lead.askingPrice) / lead.estimatedValue) * 100);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.04 }}
      className="group flex flex-col rounded-xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_20px_40px_-24px_hsl(var(--primary)/0.6)]"
    >
      <div className="flex items-center justify-between">
        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", tone.bg, tone.text)}>
          {lead.motivationLevel} motivation
        </span>
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Clock className="h-3 w-3" /> {timeAgo(lead.createdAt)}
        </span>
      </div>

      <h3 className="mt-3 flex items-center gap-1.5 font-semibold">
        <MapPin className="h-4 w-4 text-primary-glow" /> {lead.city}, {lead.state}
      </h3>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {lead.streetPreview} · {lead.county} County · {lead.zip}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge>{lead.propertyType}</Badge>
        <Badge tone={lead.leadType === "exclusive" ? "primary" : "default"}>{lead.leadType === "exclusive" ? "Exclusive" : "Non-exclusive"}</Badge>
        <Badge>{titleCase(lead.reason)}</Badge>
      </div>

      {lead.bedrooms !== null && (
        <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{lead.bedrooms} bd</span>
          <span className="flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{lead.bathrooms} ba</span>
          <span className="flex items-center gap-1"><Ruler className="h-3.5 w-3.5" />{lead.sqft?.toLocaleString()} sqft</span>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg bg-muted/50 p-3 text-xs">
        <div>
          <div className="text-muted-foreground">Asking</div>
          <div className="font-mono font-medium">{compactMoney(lead.askingPrice)}</div>
        </div>
        <div>
          <div className="text-muted-foreground">Est. value</div>
          <div className="font-mono font-medium">
            {compactMoney(lead.estimatedValue)}
            {discount > 0 && <span className="ml-1 text-emerald-300">−{discount}%</span>}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <ScoreMeter score={lead.motivationScore} compact />
      </div>

      <div className="mt-4 flex items-center justify-between border-t pt-4">
        <span className="flex items-center gap-1.5 font-mono text-sm">
          <Jincoin /> {lead.priceJincoins}
        </span>
        <Button size="sm" onClick={() => onOpen(lead)}>
          <Lock className="h-3.5 w-3.5" /> Unlock lead
        </Button>
      </div>
    </motion.article>
  );
}

export function LeadGridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-xl border bg-card p-4">
          <div className="skeleton h-4 w-28" />
          <div className="skeleton mt-4 h-5 w-40" />
          <div className="skeleton mt-2 h-3 w-52" />
          <div className="skeleton mt-4 h-14 w-full" />
          <div className="skeleton mt-4 h-2 w-full" />
          <div className="skeleton mt-6 h-8 w-full" />
        </div>
      ))}
    </div>
  );
}
