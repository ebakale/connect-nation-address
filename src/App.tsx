import React, { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { UnifiedAuthProvider } from "@/hooks/useUnifiedAuth";
import { ThemeProvider } from "next-themes";

import { useUnifiedAuth } from "./hooks/useUnifiedAuth";
import { OfflineIndicator } from "./components/OfflineIndicator";
import NotFound from "./pages/NotFound";
import { lazyWithRetry } from "./lib/lazyWithRetry";
import { ROUTE_ROLES } from "./lib/routeAccess";
import { useUserRole, type UserRole } from "./hooks/useUserRole";
import { AccessDenied } from "./components/AccessDenied";

// Each page is its own file, downloaded only when someone opens it.
const Index = lazyWithRetry(() => import("./pages/Index"));
const UnifiedAuth = lazyWithRetry(() => import("./pages/UnifiedAuth"));
const Portal = lazyWithRetry(() => import("./pages/Portal"));
const UnifiedDashboard = lazyWithRetry(() => import("./pages/UnifiedDashboard"));
const PoliceDashboard = lazyWithRetry(() => import("./pages/PoliceDashboard"));
const Documentation = lazyWithRetry(() => import("./pages/Documentation"));
const TrackDelivery = lazyWithRetry(() => import("./pages/TrackDelivery"));
const UnitsAndProfilesPage = lazyWithRetry(() =>
  import("./pages/UnitsAndProfilesPage").then((m) => ({ default: m.UnitsAndProfilesPage })));
const CitizenPortalUnified = lazyWithRetry(() => import("./pages/CitizenPortalUnified"));
const DemoPresentationPage = lazyWithRetry(() =>
  import("./pages/DemoPresentationPage").then((m) => ({ default: m.DemoPresentationPage })));
const DemoScriptPage = lazyWithRetry(() =>
  import("./pages/DemoScriptPage").then((m) => ({ default: m.DemoScriptPage })));
const ModulePresentationPage = lazyWithRetry(() =>
  import("./pages/ModulePresentationPage").then((m) => ({ default: m.ModulePresentationPage })));
const BusinessAddressRegistrationForm = lazyWithRetry(() =>
  import("./components/BusinessAddressRegistrationForm").then((m) => ({ default: m.BusinessAddressRegistrationForm })));
const MyBusinesses = lazyWithRetry(() => import("./pages/MyBusinesses"));
const PostalPage = lazyWithRetry(() => import("./pages/PostalPage"));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center" role="status" aria-label="Loading">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);

const queryClient = new QueryClient();

const App = () => {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <UnifiedAuthProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
            </TooltipProvider>
          </UnifiedAuthProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

const RouteLoading = () => <div className="min-h-screen flex items-center justify-center">Loading...</div>;

// Shows the page only to users holding one of `roles` (any of their roles counts)
const RoleGate = ({ roles, children }: { roles: readonly NonNullable<UserRole>[]; children: React.ReactNode }) => {
  const { rolesReady, hasAnyRole } = useUserRole();

  if (!rolesReady) {
    return <RouteLoading />;
  }

  if (!hasAnyRole(roles)) {
    return <AccessDenied />;
  }

  return <>{children}</>;
};

// Requires a signed-in user and, when `roles` is given, one of those roles.
// The page's code is only downloaded once both checks pass.
const ProtectedRoute = ({ children, roles }: { children: React.ReactNode; roles?: readonly NonNullable<UserRole>[] }) => {
  const { isAuthenticated, loading } = useUnifiedAuth();
  
  if (loading) {
    return <RouteLoading />;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  
  return roles ? <RoleGate roles={roles}>{children}</RoleGate> : <>{children}</>;
};

// Routes component that can use hooks safely
const AppRoutes = () => {
  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/auth" element={<UnifiedAuth />} />
        <Route path="/portal" element={<Portal />} />
        <Route path="/citizen" element={<CitizenPortalUnified />} />
        <Route path="/demo-presentation" element={<DemoPresentationPage />} />
        <Route path="/demo-script" element={<DemoScriptPage />} />
        <Route path="/module-presentation" element={<ModulePresentationPage />} />
        <Route path="/documentation" element={<Documentation />} />
        <Route path="/track" element={<TrackDelivery />} />
        
        <Route path="/dashboard" element={<ProtectedRoute><UnifiedDashboard /></ProtectedRoute>} />
        <Route path="/police" element={<ProtectedRoute roles={ROUTE_ROLES.police}><PoliceDashboard /></ProtectedRoute>} />
        <Route path="/units-profiles" element={<ProtectedRoute roles={ROUTE_ROLES.unitsProfiles}><UnitsAndProfilesPage /></ProtectedRoute>} />
        <Route path="/business/register" element={<ProtectedRoute><BusinessAddressRegistrationForm /></ProtectedRoute>} />
        <Route path="/my-businesses" element={<ProtectedRoute><MyBusinesses /></ProtectedRoute>} />
        <Route path="/postal" element={<ProtectedRoute roles={ROUTE_ROLES.postal}><PostalPage /></ProtectedRoute>} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </div>
  );
};

export default App;
