import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Shield, Info, History, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface ConsentPurpose {
  id: number;
  code: string;
  name: string;
  description: string;
  category: string;
  isRequired: boolean;
  legalBasis: string;
  dataRetentionDays: number | null;
}

interface UserConsent {
  id: number;
  userId: string;
  purposeId: number;
  consentGiven: boolean;
  consentMethod: string;
  consentedAt: string;
  withdrawnAt: string | null;
  expiresAt: string | null;
}

interface ConsentUpdate {
  purposeId: number;
  consentGiven: boolean;
}

export function ConsentManagement() {
  const { toast } = useToast();
  const [pendingChanges, setPendingChanges] = useState<Map<number, boolean>>(new Map());
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch user consents
  const { data: consentData, isLoading, refetch } = useQuery({
    queryKey: ['/api/consent/user-consents'],
    select: (data: any) => ({
      purposes: data.purposes as ConsentPurpose[],
      consents: data.consents as Record<number, UserConsent>,
    }),
  });

  // Fetch consent history
  const { data: history } = useQuery({
    queryKey: ['/api/consent/history'],
  });

  // Update single consent
  const updateConsentMutation = useMutation({
    mutationFn: async ({ purposeId, consentGiven }: ConsentUpdate) => {
      const response = await fetch('/api/consent/update', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purposeId, consentGiven }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/consent/user-consents'] });
      queryClient.invalidateQueries({ queryKey: ['/api/consent/history'] });
      toast({
        title: 'Success',
        description: 'Consent preference updated',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update consent',
        variant: 'destructive',
      });
    },
  });

  // Bulk update consents
  const bulkUpdateMutation = useMutation({
    mutationFn: async (consents: ConsentUpdate[]) => {
      const response = await fetch('/api/consent/bulk-update', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ consents }),
      });

      if (!response.ok) {
        throw new Error('Failed to update consents');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/consent/user-consents'] });
      queryClient.invalidateQueries({ queryKey: ['/api/consent/history'] });
      setPendingChanges(new Map());
      setHasChanges(false);
      toast({
        title: 'Success',
        description: 'All consent preferences saved',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to save consent preferences',
        variant: 'destructive',
      });
    },
  });

  // Initialize pending changes when data loads
  useEffect(() => {
    if (consentData) {
      const initialState = new Map<number, boolean>();
      consentData.purposes.forEach((purpose) => {
        const consent = consentData.consents[purpose.id];
        initialState.set(purpose.id, consent?.consentGiven ?? false);
      });
      setPendingChanges(initialState);
    }
  }, [consentData]);

  const handleToggleChange = (purposeId: number, checked: boolean) => {
    const newChanges = new Map(pendingChanges);
    newChanges.set(purposeId, checked);
    setPendingChanges(newChanges);

    // Check if there are any changes
    let changed = false;
    consentData?.purposes.forEach((purpose) => {
      const original = consentData.consents[purpose.id]?.consentGiven ?? false;
      const pending = newChanges.get(purpose.id) ?? false;
      if (original !== pending) {
        changed = true;
      }
    });
    setHasChanges(changed);
  };

  const handleSaveChanges = () => {
    const updates: ConsentUpdate[] = [];
    consentData?.purposes.forEach((purpose) => {
      const original = consentData.consents[purpose.id]?.consentGiven ?? false;
      const pending = pendingChanges.get(purpose.id) ?? false;
      if (original !== pending) {
        updates.push({ purposeId: purpose.id, consentGiven: pending });
      }
    });

    if (updates.length > 0) {
      bulkUpdateMutation.mutate(updates);
    }
  };

  const handleResetChanges = () => {
    if (consentData) {
      const resetState = new Map<number, boolean>();
      consentData.purposes.forEach((purpose) => {
        const consent = consentData.consents[purpose.id];
        resetState.set(purpose.id, consent?.consentGiven ?? false);
      });
      setPendingChanges(resetState);
      setHasChanges(false);
    }
  };

  const getCategoryBadgeVariant = (category: string) => {
    switch (category) {
      case 'necessary':
        return 'default';
      case 'functional':
        return 'secondary';
      case 'analytics':
        return 'outline';
      case 'marketing':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const getLegalBasisIcon = (legalBasis: string) => {
    switch (legalBasis) {
      case 'consent':
        return <CheckCircle className="h-4 w-4" />;
      case 'legitimate_interest':
        return <Info className="h-4 w-4" />;
      case 'contract':
        return <Shield className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return <Card><CardContent className="p-6">Loading consent preferences...</CardContent></Card>;
  }

  const groupedPurposes = consentData?.purposes.reduce((acc, purpose) => {
    if (!acc[purpose.category]) {
      acc[purpose.category] = [];
    }
    acc[purpose.category].push(purpose);
    return acc;
  }, {} as Record<string, ConsentPurpose[]>) ?? {};

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Consent Management
        </CardTitle>
        <CardDescription>
          Control how we use your data and what communications you receive
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="preferences" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="preferences" data-testid="tab-preferences">Preferences</TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="preferences" className="space-y-4">
            {Object.entries(groupedPurposes).map(([category, purposes]) => (
              <div key={category} className="space-y-3">
                <h3 className="font-semibold capitalize flex items-center gap-2">
                  {category.replace('_', ' ')} Consents
                  <Badge variant={getCategoryBadgeVariant(category)}>
                    {purposes.filter(p => pendingChanges.get(p.id) || consentData?.consents[p.id]?.consentGiven).length}/{purposes.length}
                  </Badge>
                </h3>
                
                <div className="space-y-2">
                  {purposes.map((purpose) => {
                    const isConsented = pendingChanges.get(purpose.id) ?? false;
                    const hasChanged = (consentData?.consents[purpose.id]?.consentGiven ?? false) !== isConsented;
                    
                    return (
                      <div
                        key={purpose.id}
                        className={`rounded-lg border p-4 space-y-3 ${hasChanged ? 'border-primary' : ''}`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-1 flex-1 mr-4">
                            <div className="flex items-center gap-2">
                              <Label htmlFor={`consent-${purpose.id}`} className="text-base font-medium">
                                {purpose.name}
                              </Label>
                              {purpose.isRequired && (
                                <Badge variant="secondary" className="text-xs">
                                  Required
                                </Badge>
                              )}
                              {hasChanged && (
                                <Badge variant="outline" className="text-xs">
                                  Modified
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {purpose.description}
                            </p>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                {getLegalBasisIcon(purpose.legalBasis)}
                                Legal basis: {purpose.legalBasis.replace('_', ' ')}
                              </span>
                              {purpose.dataRetentionDays && (
                                <span>
                                  Data retained: {purpose.dataRetentionDays} days
                                </span>
                              )}
                            </div>
                          </div>
                          <Switch
                            id={`consent-${purpose.id}`}
                            checked={isConsented}
                            onCheckedChange={(checked) => handleToggleChange(purpose.id, checked)}
                            disabled={purpose.isRequired}
                            data-testid={`switch-consent-${purpose.code}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {category === 'necessary' && (
                  <Alert className="mt-3">
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Essential services are required for the platform to function and cannot be disabled.
                      These include authentication, security, and core features necessary for your account.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            ))}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="space-y-2">
              {Array.isArray(history) && history.length > 0 ? (
                history.slice(0, 20).map((entry: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {entry.action === 'granted' ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : entry.action === 'withdrawn' ? (
                        <XCircle className="h-4 w-4 text-red-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-muted-foreground" />
                      )}
                      <div>
                        <p className="text-sm font-medium capitalize">
                          Consent {entry.action}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {entry.reason || 'User action'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(entry.timestamp), 'MMM d, yyyy HH:mm')}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No consent history available
                </p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      
      {hasChanges && (
        <CardFooter className="flex justify-between">
          <Button
            variant="outline"
            onClick={handleResetChanges}
            disabled={bulkUpdateMutation.isPending}
            data-testid="button-reset-consent"
          >
            Reset Changes
          </Button>
          <Button
            onClick={handleSaveChanges}
            disabled={bulkUpdateMutation.isPending}
            data-testid="button-save-consent"
          >
            {bulkUpdateMutation.isPending ? 'Saving...' : 'Save Preferences'}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}