import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AppLayout } from "@/components/layout/AppLayout";
import Landing from "@/pages/Landing";

// Route-level code splitting: the landing page ships alone, the app loads on demand.
const Login = lazy(() => import("@/pages/Login"));
const Signup = lazy(() => import("@/pages/Signup"));
const Plans = lazy(() => import("@/pages/Plans"));
const Checkout = lazy(() => import("@/pages/Checkout"));
const BillingSuccess = lazy(() => import("@/pages/BillingSuccess"));
const Legal = lazy(() => import("@/pages/Legal"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Dashboard = lazy(() => import("@/pages/app/Dashboard"));
const Marketplace = lazy(() => import("@/pages/app/Marketplace"));
const Pipeline = lazy(() => import("@/pages/app/Pipeline"));
const SubmitLead = lazy(() => import("@/pages/app/SubmitLead"));
const Profile = lazy(() => import("@/pages/app/Profile"));
const AdminPanel = lazy(() => import("@/pages/admin/AdminPanel"));

function FullscreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-background">
      <Loader2 className="h-6 w-6 animate-spin text-primary" />
    </div>
  );
}

/** Signed-in users only; users without a plan are sent to /plans first. */
function RequireAuth({ children, admin, allowNoPlan }: { children: ReactNode; admin?: boolean; allowNoPlan?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullscreenLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (admin && user.role !== "admin") return <Navigate to="/dashboard" replace />;
  if (!allowNoPlan && user.plan === "none" && user.role !== "admin") return <Navigate to="/plans" replace />;
  return <>{children}</>;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullscreenLoader />;
  return user ? <Navigate to="/dashboard" replace /> : <>{children}</>;
}

export default function App() {
  return (
    <Suspense fallback={<FullscreenLoader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/landing" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
        <Route path="/signup" element={<GuestOnly><Signup /></GuestOnly>} />
        <Route path="/plans" element={<RequireAuth allowNoPlan><Plans /></RequireAuth>} />
        <Route path="/checkout" element={<RequireAuth allowNoPlan><Checkout /></RequireAuth>} />
        <Route path="/billing/success" element={<RequireAuth allowNoPlan><BillingSuccess /></RequireAuth>} />
        <Route path="/terms" element={<Legal kind="terms" />} />
        <Route path="/privacy" element={<Legal kind="privacy" />} />
        <Route path="/sms-terms" element={<Legal kind="sms" />} />

        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/submit-lead" element={<SubmitLead />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin" element={<RequireAuth admin><AdminPanel /></RequireAuth>} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
