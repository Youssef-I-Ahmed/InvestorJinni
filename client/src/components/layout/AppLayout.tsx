import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FilePlus2, GitBranch, LayoutDashboard, LogOut, Menu, Shield, Store, UserRound, X, type LucideIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Jincoin, Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";
import { TopUpDialog } from "@/components/TopUpDialog";

const NAV: { to: string; label: string; icon: LucideIcon; admin?: boolean }[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/marketplace", label: "Marketplace", icon: Store },
  { to: "/pipeline", label: "Pipeline", icon: GitBranch },
  { to: "/submit-lead", label: "Submit Lead", icon: FilePlus2 },
  { to: "/profile", label: "Profile", icon: UserRound },
  { to: "/admin", label: "Admin Panel", icon: Shield, admin: true },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [topUp, setTopUp] = useState(false);
  if (!user) return null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo to="/dashboard" />
      </div>

      <button
        onClick={() => setTopUp(true)}
        className="mx-3 mb-4 flex items-center justify-between rounded-xl border border-amber-400/20 bg-gradient-to-br from-amber-400/10 to-transparent px-3 py-2.5 text-left transition-colors hover:border-amber-400/40"
      >
        <span>
          <span className="block text-[11px] text-muted-foreground">Jincoin balance</span>
          <span className="flex items-center gap-1.5 font-mono text-lg font-medium tabular-nums">
            <Jincoin /> {user.jincoins}
          </span>
        </span>
        <span className="rounded-md bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-amber-200">Top up</span>
      </button>

      <nav className="flex-1 space-y-0.5 px-3" aria-label="App">
        {NAV.filter((n) => !n.admin || user.role === "admin").map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                isActive ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="nav-active" className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-primary" />}
                <Icon className={cn("h-4 w-4", isActive && "text-primary-glow")} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/20 text-xs font-semibold text-primary-glow">
            {user.firstName[0]}
            {user.lastName[0]}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">
              {user.firstName} {user.lastName}
            </div>
            <div className="truncate text-[11px] capitalize text-muted-foreground">
              {user.role} · {user.plan === "payg" ? "Pay As You Go" : user.plan === "beginner" ? "Beginner" : "No plan"}
            </div>
          </div>
          <button
            onClick={() => {
              signOut();
              navigate("/");
            }}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
      <TopUpDialog open={topUp} onClose={() => setTopUp(false)} />
    </div>
  );
}

export function AppLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-card/40 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile top bar + drawer */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/80 px-4 backdrop-blur lg:hidden">
        <Logo to="/dashboard" size="sm" />
        <button onClick={() => setOpen(true)} className="rounded-md p-2 hover:bg-muted" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </header>
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-72 border-r bg-card"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 400, damping: 40 }}
            >
              <button onClick={() => setOpen(false)} className="absolute right-3 top-4 rounded-md p-1.5 hover:bg-muted" aria-label="Close menu">
                <X className="h-4 w-4" />
              </button>
              <SidebarContent onNavigate={() => setOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
