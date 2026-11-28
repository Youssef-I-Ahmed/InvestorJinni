import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button, Card, Field, Input } from "@/components/ui";
import { AuthShell } from "@/components/layout/AuthShell";
import { useAuth } from "@/context/AuthContext";

const DEMO = [
  { label: "Investor", email: "investor@demo.test" },
  { label: "Realtor", email: "realtor@demo.test" },
  { label: "Admin", email: "admin@demo.test" },
];

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await signIn(email, password);
      toast.success(`Welcome back, ${user.firstName}`);
      navigate(user.plan === "none" && user.role !== "admin" ? "/plans" : from ?? "/dashboard", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <Card className="p-6 shadow-2xl shadow-black/40">
        <h1 className="text-xl font-semibold">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in to continue to your dashboard</p>

        {import.meta.env.DEV && (
        <div className="mt-5 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-3">
          <p className="text-[11px] font-medium text-primary-glow">Demo accounts (password: demo1234)</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {DEMO.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => {
                  setEmail(d.email);
                  setPassword("demo1234");
                }}
                className="rounded-md border px-2 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
        )}

        <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
          <Field label="Email">
            <Input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field
            label="Password"
            hint={<span className="cursor-not-allowed text-[11px] font-normal text-primary-glow/70" title="Not wired up in the demo">Forgot password?</span>}
          >
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
          <Button type="submit" className="w-full" loading={busy}>
            Sign in
          </Button>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          Need an account?{" "}
          <Link to="/signup" className="font-medium text-primary-glow hover:underline">
            Sign up
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
