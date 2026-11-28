import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { Jincoin } from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";

export default function BillingSuccess() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const isPlan = params.has("plan");

  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <Card className="w-full max-w-md p-8 text-center">
        <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
        </motion.div>
        <h1 className="mt-4 text-xl font-semibold">{isPlan ? "You're in!" : "Jincoins added"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isPlan ? "Your plan is active and the marketplace is unlocked." : "Your wallet has been topped up."}
        </p>
        <div className="mx-auto mt-6 flex w-fit items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-2 font-mono">
          <Jincoin /> {user?.jincoins ?? 0} Jincoins
        </div>
        <div className="mt-8 flex justify-center gap-2">
          <Link to="/marketplace">
            <Button>Browse marketplace</Button>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline">Dashboard</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
