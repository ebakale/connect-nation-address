// Small components.
// Part of UnifiedDashboard (../UnifiedDashboard.tsx).
import { lazyWithRetry } from '@/lib/lazyWithRetry';

// Sections below are downloaded only when they are opened.
export const SystemIntegration = lazyWithRetry(() =>
  import("@/components/SystemIntegration").then((m) => ({ default: m.SystemIntegration })));

export const RegistrarDashboardView = lazyWithRetry(() =>
  import("@/components/RegistrarDashboardView").then((m) => ({ default: m.RegistrarDashboardView })));

export const BusinessDirectory = lazyWithRetry(() =>
  import("@/components/BusinessDirectory").then((m) => ({ default: m.BusinessDirectory })));

export const CARBulkOperations = lazyWithRetry(() =>
  import("@/components/CARBulkOperations").then((m) => ({ default: m.CARBulkOperations })));

export const CARQualityMetrics = lazyWithRetry(() =>
  import("@/components/CARQualityMetrics").then((m) => ({ default: m.CARQualityMetrics })));
export const CARCoverageAnalytics = lazyWithRetry(() =>
  import("@/components/CARCoverageAnalytics").then((m) => ({ default: m.CARCoverageAnalytics })));
export const CARPrivacyAnalytics = lazyWithRetry(() =>
  import("@/components/CARPrivacyAnalytics").then((m) => ({ default: m.CARPrivacyAnalytics })));

export const CARAdministrativeOverview = lazyWithRetry(() =>
  import("@/components/CARAdministrativeOverview").then((m) => ({ default: m.CARAdministrativeOverview })));

export const ResidencyVerificationManager = lazyWithRetry(() =>
  import("@/components/ResidencyVerificationManager").then((m) => ({ default: m.ResidencyVerificationManager })));

export const UniversalDashboardLocationMap = lazyWithRetry(() => import("@/components/UniversalDashboardLocationMap"));

export const RecentSearchesManager = lazyWithRetry(() =>
  import("@/components/RecentSearchesManager").then((m) => ({ default: m.RecentSearchesManager })));

export const SavedLocationsManager = lazyWithRetry(() =>
  import("@/components/SavedLocationsManager").then((m) => ({ default: m.SavedLocationsManager })));

export const UniversalFieldMap = lazyWithRetry(() =>
  import("@/components/UniversalFieldMap").then((m) => ({ default: m.UniversalFieldMap })));

export const DraftManager = lazyWithRetry(() => import("@/components/DraftManager"));

export const ProfileEditor = lazyWithRetry(() =>
  import("@/components/ProfileEditor").then((m) => ({ default: m.ProfileEditor })));

export const VerificationTools = lazyWithRetry(() =>
  import("@/components/VerificationTools").then((m) => ({ default: m.VerificationTools })));

export const AnalyticsReports = lazyWithRetry(() =>
  import("@/components/AnalyticsReports").then((m) => ({ default: m.AnalyticsReports })));

export const ProvinceManagement = lazyWithRetry(() =>
  import("@/components/ProvinceManagement").then((m) => ({ default: m.ProvinceManagement })));

export const AddressVerificationQueue = lazyWithRetry(() =>
  import("@/components/AddressVerificationQueue").then((m) => ({ default: m.AddressVerificationQueue })));

export const AddressCaptureForm = lazyWithRetry(() =>
  import("@/components/AddressCaptureForm").then((m) => ({ default: m.AddressCaptureForm })));

export const AddressRequestStatus = lazyWithRetry(() =>
  import("@/components/AddressRequestStatus").then((m) => ({ default: m.AddressRequestStatus })));

export const UnifiedAddressRequestFlow = lazyWithRetry(() =>
  import("@/components/UnifiedAddressRequestFlow").then((m) => ({ default: m.UnifiedAddressRequestFlow })));

export const AddressMapViewer = lazyWithRetry(() => import("@/components/AddressMapViewer"));

export const AddressSearch = lazyWithRetry(() => import("@/components/AddressSearch"));

export const AddressDataManager = lazyWithRetry(() =>
  import("@/components/AddressDataManager").then((m) => ({ default: m.AddressDataManager })));

export const AdminPanel = lazyWithRetry(() => import("@/components/AdminPanel"));

export const SectionLoader = () => (
  <div className="flex items-center justify-center py-16" role="status" aria-label="Loading">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);
