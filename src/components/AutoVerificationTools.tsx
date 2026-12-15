import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Zap, FileText, Clock, Target, Shield, CheckSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { formatPlace } from '@/lib/addressPlace';
import type { CheckLevel } from '@/lib/addressCheck';

type ResultLevel = CheckLevel | 'error';

interface BatchResult {
  checked: number;
  ok: number;
  review: number;
  problem: number;
  results: Array<{ requestId: string; level: ResultLevel }>;
}

interface PendingRequest {
  id: string;
  street: string | null;
  neighbourhood?: string | null;
  landmark?: string | null;
  city: string;
  region: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  justification: string;
}

interface AutoVerificationToolsProps {
  onUpdate?: () => void;
}

export function AutoVerificationTools({ onUpdate }: AutoVerificationToolsProps) {
  const { t } = useTranslation('address');
  const [batchProcessing, setBatchProcessing] = useState(false);
  const [batchResult, setBatchResult] = useState<BatchResult | null>(null);
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);


  const loadPendingRequests = async () => {
    setLoadingRequests(true);
    try {
      const { data, error } = await supabase
        .from('address_requests')
        .select('id, street, neighbourhood, landmark, city, region, country, latitude, longitude, created_at, justification')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(20);

      if (error) throw error;
      setPendingRequests(data || []);
    } catch (error) {
      console.error('Failed to load pending requests:', error);
      toast.error(t('failedToLoadPendingRequests'));
    } finally {
      setLoadingRequests(false);
    }
  };

  useEffect(() => {
    loadPendingRequests();
  }, []);

  const handleBatchVerification = async () => {
    setBatchProcessing(true);
    try {
      const requestIds = selectedRequests.length > 0 ? selectedRequests : undefined;
      const { data, error } = await supabase.functions.invoke('auto-verify-address', {
        body: { mode: 'batch', requestIds }
      });

      if (error) throw error;

      setBatchResult(data);
      toast.success(t('addressCheck.tools.done', { checked: data.checked, ok: data.ok, review: data.review, problem: data.problem }));
      setSelectedRequests([]);
      loadPendingRequests();
      onUpdate?.();
    } catch (error) {
      console.error('Batch verification failed:', error);
      toast.error(t('addressCheck.tools.failed'));
    } finally {
      setBatchProcessing(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedRequests.length === pendingRequests.length) {
      setSelectedRequests([]);
    } else {
      setSelectedRequests(pendingRequests.map(req => req.id));
    }
  };

  const handleSelectRequest = (requestId: string) => {
    setSelectedRequests(prev => 
      prev.includes(requestId) 
        ? prev.filter(id => id !== requestId)
        : [...prev, requestId]
    );
  };

  const levelBadge = (level: ResultLevel) => {
    if (level === 'error') return <Badge variant="outline">{t('addressCheck.tools.errors')}</Badge>;
    const variant = level === 'ok' ? 'default' : level === 'review' ? 'secondary' : 'destructive';
    return <Badge variant={variant}>{t(`addressCheck.levels.${level}`)}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Auto-Verification Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-5 w-5 text-primary" />
            {t('addressCheck.tools.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              onClick={handleBatchVerification}
              disabled={batchProcessing || (pendingRequests.length === 0)}
              className="flex items-center gap-2 text-xs whitespace-normal text-wrap h-auto py-2"
            >
              {batchProcessing ? (
                <>
                  <Clock className="h-4 w-4 animate-spin" />
                  {t('addressCheck.tools.running')}
                </>
              ) : (
                <>
                  <Target className="h-4 w-4" />
                  {selectedRequests.length > 0 ? t('addressCheck.tools.runSelected', { count: selectedRequests.length }) : t('addressCheck.tools.run')}
                </>
              )}
            </Button>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="h-4 w-4" />
              <span>
                {selectedRequests.length > 0 
                  ? t('addressCheck.tools.scopeSelected', { count: selectedRequests.length })
                  : t('addressCheck.tools.scopeAll')
                }
              </span>
            </div>
          </div>

          <div className="p-3 bg-primary/5 border border-primary/20 rounded-lg text-xs">
            <p className="text-primary">{t('addressCheck.tools.explain')}</p>
          </div>
        </CardContent>
      </Card>

      {/* Request Selection */}
      {pendingRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>
              <div className="flex items-center gap-2 text-base">
                <CheckSquare className="h-5 w-5 text-primary" />
                {t('selectRequestsForAutoVerification')}
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
                disabled={loadingRequests}
                className="text-xs"
              >
                {selectedRequests.length === pendingRequests.length ? t('deselectAll') : t('selectAll')}
              </Button>
            </div>
            {loadingRequests ? (
              <div className="flex items-center justify-center py-8">
                <Clock className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">{t('loadingPendingRequests')}</span>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {pendingRequests.map((request) => (
                  <div 
                    key={request.id} 
                    className="flex flex-col gap-3 p-3 border rounded-lg hover:bg-muted/50"
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={selectedRequests.includes(request.id)}
                        onCheckedChange={() => handleSelectRequest(request.id)}
                        className="mt-1 flex-shrink-0 h-3 w-3 sm:h-4 sm:w-4 rounded-full aspect-square"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {formatPlace(request)}, {request.city}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {request.region}, {request.country}
                            </p>
                          </div>
                          <div className="flex flex-col sm:items-end gap-1">
                            <Badge variant="outline" className="text-xs w-fit">
                              {request.id.slice(0, 8)}...
                            </Badge>
                            <p className="text-xs text-muted-foreground">
                              {new Date(request.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground break-all">
                            {t('coordinates')}: {request.latitude}, {request.longitude}
                          </p>
                          {request.justification && (
                            <p className="text-xs text-muted-foreground line-clamp-2 break-words">
                              {request.justification}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {pendingRequests.length === 0 && !loadingRequests && (
              <div className="text-center py-8 text-muted-foreground">
                {t('noPendingRequestsAvailable')}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Batch Results */}
      {batchResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {t('addressCheck.tools.results')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              {([['ok', 'text-green-600'], ['review', 'text-yellow-600'], ['problem', 'text-red-600']] as const).map(([level, tone]) => (
                <div key={level} className="text-center">
                  <div className={`text-2xl font-bold ${tone}`}>{batchResult[level]}</div>
                  <div className="text-sm text-muted-foreground">{t(`addressCheck.levels.${level}`)}</div>
                </div>
              ))}
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{batchResult.checked}</div>
                <div className="text-sm text-muted-foreground">{t('addressCheck.tools.checked')}</div>
              </div>
            </div>

            {batchResult.results.length > 0 && (
              <div className="max-h-40 overflow-y-auto space-y-1">
                {batchResult.results.map((result) => (
                  <div key={result.requestId} className="flex items-center justify-between text-sm p-2 bg-muted rounded">
                    <span className="font-mono text-xs">{result.requestId.slice(0, 8)}...</span>
                    {levelBadge(result.level)}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
