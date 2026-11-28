import { Link, useNavigate } from "react-router-dom";
import { Button, ErrorBanner } from "@/components/ui";
import { Logo } from "@/components/Logo";
import { PlanCards } from "@/components/PlanCards";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";

export default function Plans() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { data, error, reload } = useAsync(() => api.plans(), []);
  const locked = user?.plan === "none";

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container flex h-14 items-center justify-between">
          <Logo size="sm" />
          <div className="flex items-center gap-2">
            {!locked && (
              <Button size="sm" variant="ghost" onClick={() => navigate("/dashboard")}>
                Back to dashboard
              </Button>
            )}
            <Link to="/" className="rounded-md px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">
              Back to landing
            </Link>
            <Button size="sm" variant="outline" onClick={signOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="container max-w-4xl py-12">
        <h1 className="text-2xl font-semibold">{locked ? "Choose a plan to continue" : "Plans & billing"}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {locked ? "Your account is created, but platform access is locked until you purchase a plan." : "Switch plans any time — changes apply immediately."}
        </p>
        <p className="mt-6 text-sm text-muted-foreground">Choose pay-as-you-go or a package that fits your deal volume.</p>

        <div className="mt-6">
          {error && <ErrorBanner message={error} onRetry={reload} />}
          {data ? (
            <PlanCards plans={data.plans} current={user?.plan} onSelect={(p) => navigate(`/checkout?plan=${p.id}`)} />
          ) : (
            !error && (
              <div className="grid gap-5 md:grid-cols-2">
                <div className="skeleton h-[440px]" />
                <div className="skeleton h-[440px]" />
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}
