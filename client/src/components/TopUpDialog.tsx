import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { Button, Dialog } from "@/components/ui";
import { Jincoin } from "@/components/Logo";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { cn, money } from "@/lib/utils";

/** Pick a Jincoin pack, then continue to the (simulated) checkout page. */
export function TopUpDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { data } = useAsync(() => api.plans(), []);
  const [selected, setSelected] = useState("pack-250");

  return (
    <Dialog open={open} onClose={onClose} title="Buy Jincoins" description="Jincoins unlock exclusive leads. Unused coins never expire.">
      <div className="grid gap-2">
        {data?.packs.map((p) => (
          <button
            key={p.id}
            onClick={() => setSelected(p.id)}
            className={cn(
              "flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors",
              selected === p.id ? "border-primary bg-primary/10" : "hover:bg-muted",
            )}
          >
            <span className="flex items-center gap-2 font-mono text-lg">
              <Jincoin /> {p.jincoins}
            </span>
            <span className="flex items-center gap-3 text-sm">
              <span className="text-muted-foreground">{money(p.priceUsd)}</span>
              <span className={cn("grid h-5 w-5 place-items-center rounded-full border", selected === p.id && "border-primary bg-primary text-primary-foreground")}>
                {selected === p.id && <Check className="h-3 w-3" />}
              </span>
            </span>
          </button>
        ))}
      </div>
      <Button
        className="mt-5 w-full"
        onClick={() => {
          onClose();
          navigate(`/checkout?pack=${selected}`);
        }}
      >
        Continue to checkout
      </Button>
    </Dialog>
  );
}
