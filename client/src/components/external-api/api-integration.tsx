import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  RefreshCw, 
  Database, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Play, 
  Stop, 
  Settings,
  Cloud,
  Download,
  Upload,
  Clock,
  Info
} from 'lucide-react';

interface ApiStatus {
  name: string;
  available: boolean;
  connected?: boolean;
  isDemo?: boolean;
}

interface SyncStatus {
  isRunning: boolean;
  currentSync: {
    apiName: string;
    syncType: 'policies' | 'claims';
    userId: number;
  } | null;
}

interface SyncResult {
  success: boolean;
  totalProcessed: number;
  inserted: number;
  updated: number;
  errors: string[];
  apiName: string;
  syncType: 'policies' | 'claims';
  startTime: string;
  endTime: string;
}

export function ApiIntegration() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedApi, setSelectedApi] = useState<string>('');
  const [syncType, setSyncType] = useState<'policies' | 'claims'>('policies');
  const [dryRun, setDryRun] = useState(false);
  const [filters, setFilters] = useState({
    fromDate: '',
    toDate: '',
    status: '',
    policyNumber: '',
    claimNumber: ''
  });

  // Fetch available APIs
  const { data: apis = [] } = useQuery<ApiStatus[]>({
    queryKey: ['/api/external/apis'],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Fetch sync status
  const { data: syncStatus } = useQuery<SyncStatus>({
    queryKey: ['/api/external/sync-status'],
    refetchInterval: 2000, // Refetch every 2 seconds when sync is running
  });

  // Test API connections
  const connectionTestMutation = useMutation({
    mutationFn: () => apiRequest('/api/external/test-connections'),
    onSuccess: (data) => {
      toast({
        title: "Connection Test Complete",
        description: "All API connections tested successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/external/apis'] });
    },
    onError: (error) => {
      toast({
        title: "Connection Test Failed",
        description: "Failed to test API connections",
        variant: "destructive",
      });
    }
  });

  // Sync policies mutation
  const syncPoliciesMutation = useMutation({
    mutationFn: (data: { apiName: string; filters: any; dryRun: boolean }) => 
      apiRequest('/api/external/sync-policies', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: (result: SyncResult) => {
      toast({
        title: "Policy Sync Complete",
        description: `${result.inserted} policies inserted, ${result.updated} updated`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/life-insurance'] });
    },
    onError: (error) => {
      toast({
        title: "Policy Sync Failed",
        description: "Failed to sync policies",
        variant: "destructive",
      });
    }
  });

  // Sync claims mutation
  const syncClaimsMutation = useMutation({
    mutationFn: (data: { apiName: string; filters: any; dryRun: boolean }) => 
      apiRequest('/api/external/sync-claims', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: (result: SyncResult) => {
      toast({
        title: "Claims Sync Complete",
        description: `${result.inserted} claims inserted, ${result.updated} updated`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/hospicase'] });
    },
    onError: (error) => {
      toast({
        title: "Claims Sync Failed",
        description: "Failed to sync claims",
        variant: "destructive",
      });
    }
  });

  // Cancel sync mutation
  const cancelSyncMutation = useMutation({
    mutationFn: () => apiRequest('/api/external/cancel-sync', { method: 'POST' }),
    onSuccess: () => {
      toast({
        title: "Sync Cancelled",
        description: "Sync operation cancelled successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/external/sync-status'] });
    },
    onError: (error) => {
      toast({
        title: "Cancel Failed",
        description: "Failed to cancel sync operation",
        variant: "destructive",
      });
    }
  });

  const handleSync = () => {
    if (!selectedApi) {
      toast({
        title: "API Required",
        description: "Please select an API to sync from",
        variant: "destructive",
      });
      return;
    }

    const syncData = {
      apiName: selectedApi,
      filters: Object.fromEntries(
        Object.entries(filters).filter(([_, value]) => value !== '')
      ),
      dryRun,
    };

    if (syncType === 'policies') {
      syncPoliciesMutation.mutate(syncData);
    } else {
      syncClaimsMutation.mutate(syncData);
    }
  };

  const availableApis = apis.filter(api => api.available);
  const isLoading = syncPoliciesMutation.isPending || syncClaimsMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">External API Integration</h2>
          <p className="text-gray-600">Sync data from external insurance APIs</p>
        </div>
        <Button
          onClick={() => connectionTestMutation.mutate()}
          disabled={connectionTestMutation.isPending}
        >
          <RefreshCw className={`w-4 h-4 mr-2 ${connectionTestMutation.isPending ? 'animate-spin' : ''}`} />
          Test Connections
        </Button>
      </div>

      {/* API Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {apis.map((api) => (
          <Card key={api.name} className="relative">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center">
                  <Database className="w-5 h-5 mr-2" />
                  {api.name}
                </span>
                <div className="flex gap-2">
                  {api.isDemo && (
                    <Badge variant="outline" className="text-orange-600 border-orange-600">
                      Demo
                    </Badge>
                  )}
                  <Badge variant={api.available ? "default" : "secondary"}>
                    {api.available ? "Available" : "Not Configured"}
                  </Badge>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2">
                {api.available ? (
                  <CheckCircle className="w-4 h-4 text-green-500" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-500" />
                )}
                <span className="text-sm text-gray-600">
                  {api.available ? (api.isDemo ? "Demo data ready" : "Ready for sync") : "API key required"}
                </span>
              </div>
              {api.isDemo && (
                <div className="mt-2 text-xs text-orange-600 bg-orange-50 p-2 rounded">
                  Using demo data. Configure API keys for live integration.
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Sync Status */}
      {syncStatus?.isRunning && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <span>
                Sync in progress: {syncStatus.currentSync?.apiName} - {syncStatus.currentSync?.syncType}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => cancelSyncMutation.mutate()}
                disabled={cancelSyncMutation.isPending}
              >
                <Stop className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Sync Configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Settings className="w-5 h-5 mr-2" />
            Sync Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={syncType} onValueChange={(value) => setSyncType(value as 'policies' | 'claims')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="policies">Life Insurance Policies</TabsTrigger>
              <TabsTrigger value="claims">Hospicase Claims</TabsTrigger>
            </TabsList>

            <TabsContent value="policies" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="api-select">Select API</Label>
                  <Select value={selectedApi} onValueChange={setSelectedApi}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an API" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableApis.map((api) => (
                        <SelectItem key={api.name} value={api.name}>
                          {api.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="policy-status">Policy Status</Label>
                  <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All statuses</SelectItem>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="lapsed">Lapsed</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="policy-number">Policy Number</Label>
                  <Input
                    id="policy-number"
                    placeholder="Enter policy number"
                    value={filters.policyNumber}
                    onChange={(e) => setFilters(prev => ({ ...prev, policyNumber: e.target.value }))}
                  />
                </div>

                <div>
                  <Label htmlFor="from-date">From Date</Label>
                  <Input
                    id="from-date"
                    type="date"
                    value={filters.fromDate}
                    onChange={(e) => setFilters(prev => ({ ...prev, fromDate: e.target.value }))}
                  />
                </div>

                <div>
                  <Label htmlFor="to-date">To Date</Label>
                  <Input
                    id="to-date"
                    type="date"
                    value={filters.toDate}
                    onChange={(e) => setFilters(prev => ({ ...prev, toDate: e.target.value }))}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="claims" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="api-select">Select API</Label>
                  <Select value={selectedApi} onValueChange={setSelectedApi}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose an API" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableApis.map((api) => (
                        <SelectItem key={api.name} value={api.name}>
                          {api.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="claim-status">Claim Status</Label>
                  <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All statuses</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="settled">Settled</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="claim-number">Claim Number</Label>
                  <Input
                    id="claim-number"
                    placeholder="Enter claim number"
                    value={filters.claimNumber}
                    onChange={(e) => setFilters(prev => ({ ...prev, claimNumber: e.target.value }))}
                  />
                </div>

                <div>
                  <Label htmlFor="from-date">From Date</Label>
                  <Input
                    id="from-date"
                    type="date"
                    value={filters.fromDate}
                    onChange={(e) => setFilters(prev => ({ ...prev, fromDate: e.target.value }))}
                  />
                </div>

                <div>
                  <Label htmlFor="to-date">To Date</Label>
                  <Input
                    id="to-date"
                    type="date"
                    value={filters.toDate}
                    onChange={(e) => setFilters(prev => ({ ...prev, toDate: e.target.value }))}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          {/* Dry Run Toggle */}
          <div className="flex items-center space-x-2">
            <Switch
              id="dry-run"
              checked={dryRun}
              onCheckedChange={setDryRun}
            />
            <Label htmlFor="dry-run">Dry Run (Preview only, no data changes)</Label>
          </div>

          {/* Sync Actions */}
          <div className="flex items-center space-x-2">
            <Button
              onClick={handleSync}
              disabled={isLoading || !selectedApi || syncStatus?.isRunning}
            >
              {isLoading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Play className="w-4 h-4 mr-2" />
              )}
              Start Sync
            </Button>

            {syncStatus?.isRunning && (
              <Button
                variant="outline"
                onClick={() => cancelSyncMutation.mutate()}
                disabled={cancelSyncMutation.isPending}
              >
                <Stop className="w-4 h-4 mr-2" />
                Cancel Sync
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Help Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Info className="w-5 h-5 mr-2" />
            How to Use External API Integration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Setup Requirements:</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
                <li>Currently using demo APIs with sample data for testing</li>
                <li>Configure API keys in environment variables (LIC_API_KEY, HDFC_LIFE_API_KEY) for live integration</li>
                <li>Ensure API endpoints are accessible and authentication is working</li>
                <li>Test connections before running sync operations</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Sync Process:</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
                <li>Select the API source you want to sync from</li>
                <li>Choose between policies or claims synchronization</li>
                <li>Apply filters to sync specific data ranges</li>
                <li>Use dry run to preview changes before applying them</li>
                <li>Monitor sync progress through real-time notifications</li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Data Mapping:</h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
                <li>External data is automatically mapped to your database schema</li>
                <li>Duplicate records are updated based on policy/claim numbers</li>
                <li>Sync history is maintained for audit purposes</li>
                <li>Real-time progress updates are sent via WebSocket</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}