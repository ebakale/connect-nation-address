import { useState, useEffect, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  Users, Database, MapPin, CheckCircle, Clock, AlertTriangle,
  TrendingUp, Activity, BarChart3, Shield, Building2
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { CitizenAddressSearch } from "./CitizenAddressSearch";
import { CARVerifierDirectory } from "./CARVerifierDirectory";
import { CARPersonRecordManager } from "./CARPersonRecordManager";
import { useTranslation } from 'react-i18next';
import * as XLSX from 'xlsx';

interface CARStats {
  totalAddresses: number;
  activeAddresses: number;
  pendingVerifications: number;
  confirmedAddresses: number;
  rejectedAddresses: number;
  totalPersons: number;
  primaryAddresses: number;
  secondaryAddresses: number;
  addressesByRegion: { region: string; count: number }[];
  recentActivity: number;
  verificationRate: number;
}

// Worked out from the registry's own data; null when there is nothing to measure yet
interface SystemHealth {
  /** Days from a residency request to its decision */
  averageProcessingTime: number | null;
  /** Share of current citizen addresses with no problem found (see fetchCARStatistics) */
  dataIntegrity: number | null;
  /** Share of current citizen addresses whose national address is verified */
  narLinkage: number | null;
}

/** A tab another page adds to this row, placed before Management */
export interface CarAdminExtraTab {
  value: string;
  label: string;
  content: ReactNode;
}

const OWN_TABS = ['overview', 'search', 'persons', 'verifiers', 'health', 'management'];

// CAR administration in one row of tabs. The open tab is in the page address
// (?tab=...), so a reload or a shared link opens the same tab.
export function CARAdministrativeOverview({ extraTabs = [] }: { extraTabs?: CarAdminExtraTab[] }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabs = [...OWN_TABS.slice(0, -1), ...extraTabs.map((x) => x.value), 'management'];
  const requestedTab = searchParams.get('tab');
  const activeTab = requestedTab && tabs.includes(requestedTab) ? requestedTab : 'overview';
  const openTab = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'overview') next.delete('tab'); else next.set('tab', value);
    setSearchParams(next, { replace: true });
  };
  const { toast } = useToast();
  const { t } = useTranslation(['admin']);
  const [stats, setStats] = useState<CARStats>({
    totalAddresses: 0,
    activeAddresses: 0,
    pendingVerifications: 0,
    confirmedAddresses: 0,
    rejectedAddresses: 0,
    totalPersons: 0,
    primaryAddresses: 0,
    secondaryAddresses: 0,
    addressesByRegion: [],
    recentActivity: 0,
    verificationRate: 0
  });
  
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    averageProcessingTime: null,
    dataIntegrity: null,
    narLinkage: null
  });
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCARStatistics();
    fetchSystemHealth();
  }, []);

  const fetchCARStatistics = async () => {
    try {
      // Get total addresses and status breakdown from citizen_address
      const { data: addressStats, error: addressError } = await supabase
        .from('citizen_address')
        .select('status, address_kind, effective_to, created_at');

      if (addressError) throw addressError;

      // Get verification statuses from residency_ownership_verifications
      const { data: verificationStats, error: verificationError } = await supabase
        .from('residency_ownership_verifications')
        .select('status, created_at');

      if (verificationError) throw verificationError;

      // Get total persons
      const { data: personStats, error: personError } = await supabase
        .from('person')
        .select('id', { count: 'exact' });

      if (personError) throw personError;

      // Get addresses with NAR details for verification stats
      const { data: detailedAddresses, error: detailError } = await supabase
        .from('citizen_address_with_details')
        .select('status, nar_verified, region, address_kind, created_at, person_id');

      if (detailError) throw detailError;

      // Calculate statistics
      const totalAddresses = addressStats?.length || 0;
      const activeAddresses = addressStats?.filter(addr => !addr.effective_to).length || 0;
      const pendingVerifications = addressStats?.filter(addr => addr.status === 'SELF_DECLARED').length || 0;
      
      // Calculate verification stats from residency_ownership_verifications table
      const confirmedAddresses = verificationStats?.filter(v => v.status === 'approved').length || 0;
      const rejectedAddresses = verificationStats?.filter(v => v.status === 'rejected').length || 0;
      
      const primaryAddresses = addressStats?.filter(addr => addr.address_kind === 'PRIMARY').length || 0;
      const secondaryAddresses = addressStats?.filter(addr => addr.address_kind === 'SECONDARY').length || 0;

      // Calculate regional distribution
      const regionCounts = detailedAddresses?.reduce((acc, addr) => {
        const region = addr.region || 'Unknown';
        acc[region] = (acc[region] || 0) + 1;
        return acc;
      }, {} as Record<string, number>) || {};

      const addressesByRegion = Object.entries(regionCounts).map(([region, count]) => ({
        region,
        count
      }));

      // Calculate recent activity (last 7 days) - include both address creation and verification activity
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const recentAddressActivity = addressStats?.filter(addr => 
        !!addr.created_at && new Date(addr.created_at) > sevenDaysAgo
      ).length || 0;
      const recentVerificationActivity = verificationStats?.filter(v => 
        new Date(v.created_at) > sevenDaysAgo
      ).length || 0;
      const recentActivity = recentAddressActivity + recentVerificationActivity;

      // Calculate verification rate
      const verifiedCount = detailedAddresses?.filter(addr => addr.nar_verified).length || 0;
      const verificationRate = totalAddresses > 0 ? Math.round((verifiedCount / totalAddresses) * 100) : 0;

      // Health of the current addresses (the view lists only current ones; an address
      // whose code is not in the national registry has no nar_verified value)
      const current = detailedAddresses ?? [];
      const primariesPerPerson = current
        .filter((a) => a.address_kind === 'PRIMARY' && a.person_id)
        .reduce((acc, a) => acc.set(a.person_id!, (acc.get(a.person_id!) ?? 0) + 1), new Map<string, number>());
      const sound = current.filter((a) =>
        a.nar_verified !== null && a.nar_verified !== undefined &&
        !(a.address_kind === 'PRIMARY' && a.person_id && (primariesPerPerson.get(a.person_id) ?? 0) > 1)
      ).length;
      const share = (n: number) => (current.length ? Math.round((n / current.length) * 100) : null);
      setSystemHealth((prev) => ({
        ...prev,
        dataIntegrity: share(sound),
        narLinkage: share(current.filter((a) => a.nar_verified === true).length),
      }));

      setStats({
        totalAddresses,
        activeAddresses,
        pendingVerifications,
        confirmedAddresses,
        rejectedAddresses,
        totalPersons: personStats?.length || 0,
        primaryAddresses,
        secondaryAddresses,
        addressesByRegion: addressesByRegion.slice(0, 5), // Top 5 regions
        recentActivity,
        verificationRate
      });

    } catch (error) {
      console.error('Error fetching CAR statistics:', error);
      toast({
        title: t('admin:carAdministrativeOverview.errorTitle'),
        description: t('admin:carAdministrativeOverview.failedToLoadStatistics'),
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchSystemHealth = async () => {
    try {
      // Get recent verification requests for processing time calculation
      const { data: recentVerifications } = await supabase
        .from('residency_ownership_verifications')
        .select('created_at, verified_at')
        .not('verified_at', 'is', null)
        .order('created_at', { ascending: false })
        .limit(50);

      if (recentVerifications && recentVerifications.length > 0) {
        const processingTimes = recentVerifications.map(v => {
          const created = new Date(v.created_at).getTime();
          const verified = new Date(v.verified_at!).getTime();
          return (verified - created) / (1000 * 60 * 60 * 24); // days
        });
        
        const avgProcessingTime = processingTimes.reduce((a, b) => a + b, 0) / processingTimes.length;
        
        setSystemHealth(prev => ({
          ...prev,
          averageProcessingTime: Math.round(avgProcessingTime * 10) / 10
        }));
      }
    } catch (error) {
      console.error('Error fetching system health:', error);
    }
  };

  const getHealthColor = (percentage: number) => {
    if (percentage >= 95) return "text-green-600";
    if (percentage >= 85) return "text-yellow-600";
    return "text-red-600";
  };

  const getHealthStatus = (percentage: number) => {
    if (percentage >= 95) return t('admin:carAdministrativeOverview.excellent');
    if (percentage >= 85) return t('admin:carAdministrativeOverview.good');
    return t('admin:carAdministrativeOverview.needsAttention');
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-8 bg-muted rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={openTab} className="space-y-4">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
          <TabsTrigger value="overview">{t('admin:carAdministrativeOverview.systemOverview')}</TabsTrigger>
          <TabsTrigger value="search">{t('admin:carAdministrativeOverview.citizenSearch')}</TabsTrigger>
          <TabsTrigger value="persons">{t('admin:carAdministrativeOverview.persons')}</TabsTrigger>
          <TabsTrigger value="verifiers">{t('admin:carAdministrativeOverview.verifiers')}</TabsTrigger>
          <TabsTrigger value="health">{t('admin:carAdministrativeOverview.systemHealth')}</TabsTrigger>
          {extraTabs.map((x) => <TabsTrigger key={x.value} value={x.value}>{x.label}</TabsTrigger>)}
          <TabsTrigger value="management">{t('admin:carAdministrativeOverview.managementTools')}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="space-y-4">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('admin:carAdministrativeOverview.totalCitizenAddresses')}</CardTitle>
                  <Database className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalAddresses}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats.activeAddresses} {t('admin:carAdministrativeOverview.currentlyActive')}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('admin:carAdministrativeOverview.registeredPersons')}</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.totalPersons}</div>
                  <p className="text-xs text-muted-foreground">
                    {t('admin:carAdministrativeOverview.inCarSystem')}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('admin:carAdministrativeOverview.pendingVerifications')}</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.pendingVerifications}</div>
                  <p className="text-xs text-muted-foreground">
                    {t('admin:carAdministrativeOverview.awaitingVerification')}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('admin:carAdministrativeOverview.narVerificationRate')}</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.verificationRate}%</div>
                  <p className="text-xs text-muted-foreground">
                    {t('admin:carAdministrativeOverview.linkedToNar')}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Status Distribution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.addressStatusDistribution')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                      <span className="text-sm">{t('admin:carAdministrativeOverview.verifiedApproved')}</span>
                    </div>
                    <Badge variant="outline">{stats.confirmedAddresses}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                      <span className="text-sm">{t('admin:carAdministrativeOverview.unverifiedSelfDeclared')}</span>
                    </div>
                    <Badge variant="outline">{stats.pendingVerifications}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-sm">{t('admin:carAdministrativeOverview.verificationRejected')}</span>
                    </div>
                    <Badge variant="outline">{stats.rejectedAddresses}</Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.addressTypes')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-primary" />
                      <span className="text-sm">{t('admin:carAdministrativeOverview.primaryAddresses')}</span>
                    </div>
                    <Badge variant="outline">{stats.primaryAddresses}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-gold" />
                      <span className="text-sm">{t('admin:carAdministrativeOverview.secondaryAddresses')}</span>
                    </div>
                    <Badge variant="outline">{stats.secondaryAddresses}</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.regionalDistribution')}</CardTitle>
                <CardDescription>{t('admin:carAdministrativeOverview.topRegionsByAddressCount')}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.addressesByRegion.map((region, index) => (
                    <div key={region.region} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs flex items-center justify-center font-medium">
                          {index + 1}
                        </div>
                        <span className="text-sm font-medium">{region.region}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress 
                          value={(region.count / stats.totalAddresses) * 100} 
                          className="w-20" 
                        />
                        <Badge variant="secondary">{region.count}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.recentActivity')}</CardTitle>
                  <CardDescription>{t('admin:carAdministrativeOverview.lastSevenDays')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600">{stats.recentActivity}</div>
                  <p className="text-sm text-muted-foreground">{t('admin:carAdministrativeOverview.newAddressesAdded')}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.activeRatio')}</CardTitle>
                  <CardDescription>{t('admin:carAdministrativeOverview.activeVsTotalAddresses')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-gold">
                    {stats.totalAddresses > 0 ? Math.round((stats.activeAddresses / stats.totalAddresses) * 100) : 0}%
                  </div>
                  <Progress 
                    value={stats.totalAddresses > 0 ? (stats.activeAddresses / stats.totalAddresses) * 100 : 0} 
                    className="mt-2" 
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="search">
          <CitizenAddressSearch />
        </TabsContent>

        <TabsContent value="verifiers">
          <CARVerifierDirectory />
        </TabsContent>

        <TabsContent value="persons">
          <CARPersonRecordManager />
        </TabsContent>

        <TabsContent value="health">
          <div className="space-y-4">
            <Alert>
              <Activity className="h-4 w-4" />
              <AlertDescription>
                {t('admin:carAdministrativeOverview.systemHealthMonitoring')}
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.systemPerformance')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{t('admin:carAdministrativeOverview.averageProcessingTime')}</span>
                    <Badge variant="outline">
                      {systemHealth.averageProcessingTime === null ? '—' : `${systemHealth.averageProcessingTime} ${t('admin:carAdministrativeOverview.days')}`}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.dataIntegrity')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">{t('admin:carAdministrativeOverview.dataIntegrity')}</span>
                      <span className={`text-sm font-medium ${systemHealth.dataIntegrity === null ? 'text-muted-foreground' : getHealthColor(systemHealth.dataIntegrity)}`}>
                        {systemHealth.dataIntegrity === null ? '—' : `${systemHealth.dataIntegrity}% · ${getHealthStatus(systemHealth.dataIntegrity)}`}
                      </span>
                    </div>
                    <Progress value={systemHealth.dataIntegrity ?? 0} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">{t('admin:carAdministrativeOverview.narLinkageHealth')}</span>
                      <span className={`text-sm font-medium ${systemHealth.narLinkage === null ? 'text-muted-foreground' : getHealthColor(systemHealth.narLinkage)}`}>
                        {systemHealth.narLinkage === null ? '—' : `${systemHealth.narLinkage}% · ${getHealthStatus(systemHealth.narLinkage)}`}
                      </span>
                    </div>
                    <Progress value={systemHealth.narLinkage ?? 0} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {extraTabs.map((x) => (
          <TabsContent key={x.value} value={x.value}>{x.content}</TabsContent>
        ))}

        <TabsContent value="management">
          <div className="space-y-4">
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                {t('admin:carAdministrativeOverview.administrativeTools')}
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.dataManagement')}</CardTitle>
                  <CardDescription>{t('admin:carAdministrativeOverview.bulkOperationsDataManagement')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full" onClick={() => fetchCARStatistics()}>
                    <BarChart3 className="h-4 w-4 mr-2" />
                    {t('admin:carAdministrativeOverview.refreshStatistics')}
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={async () => {
                      try {
                        // Fetch CAR data
                        const { data: carData, error: carError } = await supabase
                          .from('citizen_address_with_details')
                          .select('*');
                        
                        if (carError) throw carError;
                        
                        // Get unique person IDs
                        const personIds = [...new Set(carData?.map(r => r.person_id).filter((id): id is string => !!id))];
                        
                        // Fetch person and profile data separately
                        const { data: persons, error: personError } = await supabase
                          .from('person')
                          .select('id, auth_user_id, national_id')
                          .in('id', personIds);
                        
                        if (personError) throw personError;
                        
                        // Get auth user IDs
                        const authUserIds = persons?.map(p => p.auth_user_id).filter((id): id is string => !!id) || [];
                        
                        // Fetch profiles
                        const { data: profiles, error: profileError } = await supabase
                          .from('profiles')
                          .select('user_id, full_name, email, phone')
                          .in('user_id', authUserIds);
                        
                        if (profileError) throw profileError;
                        
                        // Create lookup maps
                        const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
                        const personMap = new Map(
                          persons?.map(p => {
                            const profile = p.auth_user_id ? profileMap.get(p.auth_user_id) : undefined;
                            return [
                              p.id,
                              {
                                full_name: profile?.full_name || 'N/A',
                                email: profile?.email || 'N/A',
                                phone: profile?.phone || 'N/A',
                                national_id: p.national_id || 'N/A'
                              }
                            ];
                          }) || []
                        );
                        
                        // Enrich CAR data with person names
                        const enrichedData = carData?.map(record => {
                          const person = record.person_id ? personMap.get(record.person_id) : undefined;
                          return {
                          person_name: person?.full_name || 'Unknown',
                          email: person?.email || 'N/A',
                          phone: person?.phone || 'N/A',
                          national_id: person?.national_id || 'N/A',
                          uac: record.uac,
                          unit_uac: record.unit_uac || 'N/A',
                          address_kind: record.address_kind,
                          scope: record.scope,
                          occupant: record.occupant || 'N/A',
                          status: record.status,
                          street: record.street || 'N/A',
                          city: record.city || 'N/A',
                          region: record.region || 'N/A',
                          country: record.country || 'N/A',
                          building: record.building || 'N/A',
                          latitude: record.latitude || 'N/A',
                          longitude: record.longitude || 'N/A',
                          nar_verified: record.nar_verified ? 'Yes' : 'No',
                          nar_public: record.nar_public ? 'Yes' : 'No',
                          effective_from: record.effective_from || 'N/A',
                          effective_to: record.effective_to || 'Active',
                          source: record.source || 'N/A',
                          notes: record.notes || 'N/A',
                          created_at: record.created_at ? new Date(record.created_at).toLocaleString() : '',
                          };
                        }) || [];
                        
                        // Create worksheet from enriched data
                        const worksheet = XLSX.utils.json_to_sheet(enrichedData);
                        
                        // Set column widths for better readability
                        worksheet['!cols'] = [
                          { wch: 25 }, // person_name
                          { wch: 30 }, // email
                          { wch: 15 }, // phone
                          { wch: 15 }, // national_id
                          { wch: 20 }, // uac
                        ];
                        
                        // Create workbook
                        const workbook = XLSX.utils.book_new();
                        XLSX.utils.book_append_sheet(workbook, worksheet, 'CAR Data');
                        
                        // Generate Excel file and download
                        const fileName = `car-export-${new Date().toISOString().split('T')[0]}.xlsx`;
                        XLSX.writeFile(workbook, fileName);
                        
                        toast({
                          title: t('admin:carAdministrativeOverview.exportDone'),
                          description: t('admin:carAdministrativeOverview.exportDoneCount', { count: enrichedData.length })
                        });
                      } catch (error: any) {
                        console.error('Export error:', error);
                        toast({
                          title: t('admin:carAdministrativeOverview.exportFailed'),
                          description: t('admin:carAdministrativeOverview.exportFailedDetail'),
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    <Database className="h-4 w-4 mr-2" />
                    {t('admin:carAdministrativeOverview.exportCarData')}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.systemMaintenance')}</CardTitle>
                  <CardDescription>{t('admin:carAdministrativeOverview.systemMaintenanceOptimization')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={async () => {
                      try {
                        // Check for duplicate person records
                        const { data: duplicates, error } = await supabase
                          .rpc('update_car_quality_metrics');
                        
                        if (error) throw error;
                        
                        await fetchCARStatistics();
                        
                        toast({
                          title: t('admin:carAdministrativeOverview.integrityDone'),
                          description: t('admin:carAdministrativeOverview.integrityDoneDetail')
                        });
                      } catch (error) {
                        toast({
                          title: t('admin:carAdministrativeOverview.integrityFailed'),
                          description: t('admin:carAdministrativeOverview.integrityFailedDetail'),
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    <Activity className="h-4 w-4 mr-2" />
                    {t('admin:carAdministrativeOverview.runIntegrityCheck')}
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={async () => {
                      try {
                        // Calculate coverage analytics
                        const { error } = await supabase
                          .rpc('calculate_coverage_analytics');
                        
                        if (error) throw error;
                        
                        toast({
                          title: t('admin:carAdministrativeOverview.optimizeDone'),
                          description: t('admin:carAdministrativeOverview.optimizeDoneDetail')
                        });
                      } catch (error) {
                        toast({
                          title: t('admin:carAdministrativeOverview.optimizeFailed'),
                          description: t('admin:carAdministrativeOverview.optimizeFailedDetail'),
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    <TrendingUp className="h-4 w-4 mr-2" />
                    {t('admin:carAdministrativeOverview.optimizePerformance')}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t('admin:carAdministrativeOverview.verificationTools')}</CardTitle>
                  <CardDescription>{t('admin:carAdministrativeOverview.addressVerificationManagement')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={async () => {
                      try {
                        // Auto-approve addresses that reference verified NAR addresses
                        const { error } = await supabase
                          .rpc('auto_approve_verified_citizen_addresses');
                        
                        if (error) throw error;
                        
                        await fetchCARStatistics();
                        
                        toast({
                          title: t('admin:carAdministrativeOverview.bulkVerifyDone'),
                          description: t('admin:carAdministrativeOverview.bulkVerifyDoneDetail')
                        });
                      } catch (error) {
                        toast({
                          title: t('admin:carAdministrativeOverview.bulkVerifyFailed'),
                          description: t('admin:carAdministrativeOverview.bulkVerifyFailedDetail'),
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    {t('admin:carAdministrativeOverview.bulkVerification')}
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={async () => {
                      try {
                        const { data, error } = await supabase
                          .from('citizen_address_manual_review_queue')
                          .select('*');
                        
                        if (error) throw error;
                        
                        toast({
                          title: t('admin:carAdministrativeOverview.reviewQueueTitle'),
                          description: t('admin:carAdministrativeOverview.reviewQueueCount', { count: data?.length || 0 })
                        });
                      } catch (error) {
                        toast({
                          title: t('admin:carAdministrativeOverview.reviewQueueTitle'),
                          description: t('admin:carAdministrativeOverview.reviewQueueFailed'),
                          variant: "destructive"
                        });
                      }
                    }}
                  >
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    {t('admin:carAdministrativeOverview.reviewFlaggedItems')}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default CARAdministrativeOverview;