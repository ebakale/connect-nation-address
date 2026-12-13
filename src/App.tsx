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

// Protected Route wrapper - now defined as a separate component that uses hooks properly
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, loading } = useUnifiedAuth();
  
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }
  
  return <>{children}</>;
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
        <Route path="/police" element={<ProtectedRoute><PoliceDashboard /></ProtectedRoute>} />
        <Route path="/units-profiles" element={<ProtectedRoute><UnitsAndProfilesPage /></ProtectedRoute>} />
        <Route path="/business/register" element={<ProtectedRoute><BusinessAddressRegistrationForm /></ProtectedRoute>} />
        <Route path="/my-businesses" element={<ProtectedRoute><MyBusinesses /></ProtectedRoute>} />
        <Route path="/postal" element={<ProtectedRoute><PostalPage /></ProtectedRoute>} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </div>
  );
};

export default App;
