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
import NotFound from "./pages/NotFound";
import { lazyWithRetry } from "./lib/lazyWithRetry";
import { ROUTE_ROLES } from "./lib/routeAccess";
import { useUserRole, type UserRole } from "./hooks/useUserRole";
import { AccessDenied } from "./components/AccessDenied";
import { MapWindowProvider } from "./components/MapWindowProvider";
import { OtherAppNotice, StaffAppGate } from "./components/OtherAppNotice";
import { isCitizenApp, isStaffApp, startPath } from "./lib/appTarget";

// Each page is its own file, downloaded only when someone opens it.
// The public website (web build only)
const HomePage = lazyWithRetry(() => import("./pages/site/HomePage"));
const AboutPage = lazyWithRetry(() => import("./pages/site/AboutPage"));
const SearchPage = lazyWithRetry(() => import("./pages/site/SearchPage"));
const EmergencyPage = lazyWithRetry(() => import("./pages/site/EmergencyPage"));
const HelpPage = lazyWithRetry(() => import("./pages/site/HelpPage"));
const UnifiedAuth = lazyWithRetry(() => import("./pages/UnifiedAuth"));
const UnifiedDashboard = lazyWithRetry(() => import("./pages/UnifiedDashboard"));
const PoliceDashboard = lazyWithRetry(() => import("./pages/PoliceDashboard"));
const Documentation = lazyWithRetry(() => import("./pages/Documentation"));
const TechnicalDocument = lazyWithRetry(() => import("./pages/TechnicalDocument"));
const TrackDelivery = lazyWithRetry(() => import("./pages/TrackDelivery"));
const UnitsAndProfilesPage = lazyWithRetry(() =>
  import("./pages/UnitsAndProfilesPage").then((m) => ({ default: m.UnitsAndProfilesPage })));
const CitizenApp = lazyWithRetry(() => import("./pages/citizen-app/CitizenApp"));
const RegisterOrganization = lazyWithRetry(() =>
  import("./pages/RegisterOrganization").then((m) => ({ default: m.RegisterOrganization })));
const PostalPage = lazyWithRetry(() => import("./pages/PostalPage"));
const MyWorkPage = lazyWithRetry(() => import("./pages/MyWorkPage"));
const MapPage = lazyWithRetry(() => import("./pages/MapPage"));
const FieldPage = lazyWithRetry(() => import("./pages/FieldPage"));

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
                <MapWindowProvider><AppRoutes /></MapWindowProvider>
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

// The citizen phone app ConEG has no staff pages: opening one says where staff work is.
const staffPage = (page: React.ReactNode) =>
  isCitizenApp ? <OtherAppNotice belongsTo="staff" /> : page;

// The public website's pages are the same in the phone apps: anyone can search
// an address, track a package or report an emergency without signing in.
// Only the home page differs: in an app, someone signed in opens on their own
// start page (src/lib/appTarget.ts). ConEG Staff lets only staff into the
// citizen pages.
const AppHome = () => {
  const { isAuthenticated, loading } = useUnifiedAuth();
  if (loading) return <RouteLoading />;
  return isAuthenticated ? <Navigate to={startPath()} replace /> : <HomePage />;
};
const homePage = isCitizenApp || isStaffApp ? <AppHome /> : <HomePage />;
const citizenApp = isStaffApp ? <StaffAppGate><CitizenApp /></StaffAppGate> : <CitizenApp />;

// Routes component that can use hooks safely
const AppRoutes = () => {
  return (
    <div className="w-full max-w-full overflow-x-hidden">
      <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={homePage} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/emergency" element={<EmergencyPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/auth" element={<UnifiedAuth />} />
        {/* Old module-picker page (made-up figures): signed-in users land on the dashboard instead */}
        <Route path="/portal" element={<Navigate to="/dashboard" replace />} />
        <Route path="/citizen/*" element={citizenApp} />
        {/* Demo and sales material is not part of the live app; the pages stay in src/pages for internal use */}
        <Route path="/demo-presentation" element={<Navigate to="/documentation" replace />} />
        <Route path="/demo-script" element={<Navigate to="/documentation" replace />} />
        <Route path="/module-presentation" element={<Navigate to="/documentation" replace />} />
        <Route path="/documentation" element={<Documentation />} />
        <Route path="/documentation/:name" element={<TechnicalDocument />} />
        <Route path="/track" element={<TrackDelivery />} />
        
        {/* In ConEG the citizen pages have their own profile and address book */}
        <Route path="/dashboard" element={isCitizenApp ? <Navigate to="/citizen" replace /> : <ProtectedRoute><UnifiedDashboard /></ProtectedRoute>} />
        <Route path="/work" element={staffPage(<ProtectedRoute><MyWorkPage /></ProtectedRoute>)} />
        <Route path="/map" element={staffPage(<ProtectedRoute><MapPage /></ProtectedRoute>)} />
        <Route path="/field" element={staffPage(<ProtectedRoute><FieldPage /></ProtectedRoute>)} />
        <Route path="/police" element={staffPage(<ProtectedRoute roles={ROUTE_ROLES.police}><PoliceDashboard /></ProtectedRoute>)} />
        <Route path="/units-profiles" element={staffPage(<ProtectedRoute roles={ROUTE_ROLES.unitsProfiles}><UnitsAndProfilesPage /></ProtectedRoute>)} />
        <Route path="/business/register" element={<ProtectedRoute><RegisterOrganization /></ProtectedRoute>} />
        <Route path="/my-businesses" element={<Navigate to="/citizen/addresses?show=businesses" replace />} />
        <Route path="/postal" element={staffPage(<ProtectedRoute roles={ROUTE_ROLES.postal}><PostalPage /></ProtectedRoute>)} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </div>
  );
};

export default App;
