import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Home, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, Field, Input } from "@/components/ui";
import { AuthShell } from "@/components/layout/AuthShell";
import { useAuth } from "@/context/AuthContext";
import { cn, US_STATES } from "@/lib/utils";

const PROPERTY_TYPES = ["Single Family", "Multi Family", "Condo", "Townhouse", "Mobile Home", "Land"];
const STEPS = ["Account details", "Buy box", "Review"];

export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirm: "",
    role: "investor" as "investor" | "realtor",
    agreed: false,
    states: ["FL", "TX"] as string[],
    propertyTypes: ["Single Family"] as string[],
    minMotivation: 60,
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k: "states" | "propertyTypes", v: string) =>
    set(k, form[k].includes(v) ? form[k].filter((x) => x !== v) : [...form[k], v]);

  function validateAccount() {
    const e: Record<string, string> = {};
    if (!form.firstName.trim()) e.firstName = "Required";
    if (!form.lastName.trim()) e.lastName = "Required";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Enter a valid email";
    if (form.password.length < 8) e.password = "At least 8 characters";
    if (form.confirm !== form.password) e.confirm = "Passwords don't match";
    if (!form.agreed) e.agreed = "Please accept the terms to continue";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (step === 0) return validateAccount() && setStep(1);
    if (step === 1) {
      if (form.states.length === 0) return setErrors({ states: "Pick at least one state" });
      setErrors({});
      return setStep(2);
    }
    setBusy(true);
    try {
      await signUp({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        password: form.password,
        role: form.role,
        buyBox: { states: form.states, propertyTypes: form.propertyTypes, minMotivation: form.minMotivation },
      });
      toast.success("Account created — choose a plan to unlock the marketplace");
      navigate("/plans", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't create your account");
      setStep(0);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell tagline={false} width="max-w-lg">
      <Card className="p-6 shadow-2xl shadow-black/40">
        <h1 className="text-xl font-semibold">Create your account</h1>
        <p className="mt-1 text-sm text-muted-foreground">Start your real estate investment journey.</p>

        <div className="mt-5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold">Step {step + 1} of {STEPS.length}</span>
            <span className="text-muted-foreground">{STEPS[step]}</span>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
            <motion.div className="h-full bg-primary" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
          </div>
        </div>

        <form onSubmit={submit} className="mt-6" noValidate>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }} className="space-y-4">
              {step === 0 && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="First name" error={errors.firstName}>
                      <Input placeholder="John" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} autoComplete="given-name" />
                    </Field>
                    <Field label="Last name" error={errors.lastName}>
                      <Input placeholder="Doe" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} autoComplete="family-name" />
                    </Field>
                  </div>
                  <div>
                    <span className="text-xs font-semibold">
                      I am a… <span className="font-normal text-muted-foreground">(choose one or both)</span>
                    </span>
                    <div className="mt-1.5 grid grid-cols-2 gap-3">
                      {(
                        [
                          ["investor", TrendingUp, "Investor", "Wholesale, flip, or hold real estate deals"],
                          ["realtor", Home, "Realtor", "List and sell properties for homeowners"],
                        ] as const
                      ).map(([id, Icon, title, body]) => (
                        <button
                          type="button"
                          key={id}
                          onClick={() => set("role", id)}
                          className={cn(
                            "rounded-xl border p-3 text-left transition-colors",
                            form.role === id ? "border-primary bg-primary/10" : "hover:bg-muted",
                          )}
                        >
                          <Icon className="h-4 w-4 text-primary-glow" />
                          <div className="mt-2 text-sm font-semibold">{title}</div>
                          <div className="mt-0.5 text-xs text-muted-foreground">{body}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <Field label="Email" error={errors.email}>
                    <Input type="email" placeholder="you@example.com" value={form.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" />
                  </Field>
                  <Field label="Password" error={errors.password}>
                    <Input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} autoComplete="new-password" />
                  </Field>
                  <Field label="Confirm password" error={errors.confirm}>
                    <Input type="password" value={form.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" />
                  </Field>
                  <label className="flex items-start gap-2 text-xs text-muted-foreground">
                    <input type="checkbox" className="mt-0.5 accent-[hsl(var(--primary))]" checked={form.agreed} onChange={(e) => set("agreed", e.target.checked)} />
                    <span>
                      I agree to the <Link to="/terms" className="text-primary-glow">Terms of Service</Link> and acknowledge the{" "}
                      <Link to="/privacy" className="text-primary-glow">Privacy Policy</Link>
                    </span>
                  </label>
                  {errors.agreed && <p className="text-xs text-destructive">{errors.agreed}</p>}
                </>
              )}

              {step === 1 && (
                <>
                  <div>
                    <span className="text-xs font-semibold">Target states</span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {US_STATES.map((s) => (
                        <button
                          type="button"
                          key={s}
                          onClick={() => toggle("states", s)}
                          className={cn(
                            "w-11 rounded-md border py-1 font-mono text-xs transition-colors",
                            form.states.includes(s) ? "border-primary bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-muted",
                          )}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    {errors.states && <p className="mt-1 text-xs text-destructive">{errors.states}</p>}
                  </div>
                  <div>
                    <span className="text-xs font-semibold">Property types</span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {PROPERTY_TYPES.map((t) => (
                        <button
                          type="button"
                          key={t}
                          onClick={() => toggle("propertyTypes", t)}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs transition-colors",
                            form.propertyTypes.includes(t) ? "border-primary bg-primary/15" : "text-muted-foreground hover:bg-muted",
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Field label={`Minimum motivation score: ${form.minMotivation}`}>
                    <input type="range" min={0} max={100} step={5} value={form.minMotivation} onChange={(e) => set("minMotivation", Number(e.target.value))} className="w-full accent-[hsl(var(--primary))]" />
                  </Field>
                </>
              )}

              {step === 2 && (
                <dl className="divide-y rounded-xl border text-sm">
                  {[
                    ["Name", `${form.firstName} ${form.lastName}`],
                    ["Email", form.email],
                    ["Role", form.role === "investor" ? "Investor" : "Realtor"],
                    ["States", form.states.join(", ")],
                    ["Property types", form.propertyTypes.join(", ") || "Any"],
                    ["Min. motivation", `${form.minMotivation}/100`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 px-4 py-2.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="text-right font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-6 flex items-center justify-between">
            {step > 0 ? (
              <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" loading={busy}>
              {step === STEPS.length - 1 ? "Create account" : "Continue"} <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </form>
        <p className="mt-5 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-primary-glow hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
