import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Download, Trash2, AlertTriangle, Shield, FileText, Info, UserX } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useLocation } from 'wouter';

interface PrivacyRights {
  rights: {
    gdpr: Record<string, string>;
    ccpa: Record<string, string>;
  };
  dataCollected: string[];
  retentionPeriod: string;
  contactInfo: {
    email: string;
    dpo: string;
  };
}

export function DataPrivacySettings() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteOption, setDeleteOption] = useState<'delete' | 'anonymize'>('anonymize');
  const [deleteReason, setDeleteReason] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Fetch privacy rights information
  const { data: privacyRights } = useQuery<PrivacyRights>({
    queryKey: ['/api/user/privacy-rights'],
  });

  // Handle data export
  const handleDataExport = async () => {
    try {
      setIsExporting(true);
      const response = await fetch('/api/user/data-export', {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to export data');
      }

      // Get the filename from the Content-Disposition header
      const contentDisposition = response.headers.get('Content-Disposition');
      const filenameMatch = contentDisposition?.match(/filename="(.+)"/);
      const filename = filenameMatch ? filenameMatch[1] : 'data-export.zip';

      // Download the file
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Success',
        description: 'Your data has been exported successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to export your data',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Handle account deletion
  const deletionMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/user/data-deletion-request', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: deleteReason,
          anonymizeInstead: deleteOption === 'anonymize',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to process deletion request');
      }

      return response.json();
    },
    onSuccess: (data) => {
      if (data.action === 'deleted') {
        // Full deletion - redirect to login
        toast({
          title: 'Account Deleted',
          description: data.message,
        });
        setTimeout(() => {
          window.location.href = '/';
        }, 2000);
      } else {
        // Anonymization - stay on page
        toast({
          title: 'Account Anonymized',
          description: data.message,
        });
        setDeleteDialogOpen(false);
        // Refresh the page to show updated data
        setTimeout(() => {
          window.location.reload();
        }, 2000);
      }
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to process your request',
        variant: 'destructive',
      });
    },
  });

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Data Privacy Rights
          </CardTitle>
          <CardDescription>
            Manage your personal data in compliance with GDPR and CCPA
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Data Export Section */}
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Data Portability</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Download a copy of all your personal data stored in our system. 
                This includes your profile, groups, payments, messages, and activity logs.
              </p>
              <Button 
                onClick={handleDataExport}
                disabled={isExporting}
                variant="outline"
                data-testid="button-export-data"
              >
                <Download className="h-4 w-4 mr-2" />
                {isExporting ? 'Preparing Export...' : 'Export My Data'}
              </Button>
            </div>
          </div>

          {/* Privacy Rights Information */}
          <div className="space-y-4">
            <h3 className="font-semibold">Your Privacy Rights</h3>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="gdpr">
                <AccordionTrigger data-testid="accordion-gdpr">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">GDPR</Badge>
                    European Privacy Rights
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2 text-sm">
                    {privacyRights?.rights?.gdpr && Object.entries(privacyRights.rights.gdpr).map(([key, value]) => (
                      <div key={key} className="flex items-start gap-2">
                        <Info className="h-4 w-4 mt-0.5 text-muted-foreground" />
                        <div>
                          <span className="font-medium capitalize">{key}:</span> {value as string}
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
              
              <AccordionItem value="ccpa">
                <AccordionTrigger data-testid="accordion-ccpa">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">CCPA</Badge>
                    California Privacy Rights
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2 text-sm">
                    {privacyRights?.rights?.ccpa && Object.entries(privacyRights.rights.ccpa).map(([key, value]) => (
                      <div key={key} className="flex items-start gap-2">
                        <Info className="h-4 w-4 mt-0.5 text-muted-foreground" />
                        <div>
                          <span className="font-medium capitalize">{key}:</span> {value as string}
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="data-collected">
                <AccordionTrigger data-testid="accordion-data">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    What Data We Collect
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2 text-sm">
                    {privacyRights?.dataCollected?.map((item: string, index: number) => (
                      <div key={index} className="flex items-start gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-muted-foreground mt-1.5" />
                        <span>{item}</span>
                      </div>
                    ))}
                    <div className="mt-4 p-3 bg-muted rounded-lg">
                      <p className="text-xs">
                        <strong>Retention Period:</strong> {privacyRights?.retentionPeriod}
                      </p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>

          {/* Account Deletion Section */}
          <div className="space-y-4 pt-4 border-t">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>Account Deletion:</strong> You have the right to delete your account and all associated data. 
                This action is permanent and cannot be undone.
              </AlertDescription>
            </Alert>
            <Button 
              variant="destructive"
              onClick={() => setDeleteDialogOpen(true)}
              data-testid="button-delete-account-request"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete My Account
            </Button>
          </div>

          {/* Contact Information */}
          {privacyRights?.contactInfo && (
            <div className="pt-4 border-t">
              <h4 className="text-sm font-medium mb-2">Privacy Contact</h4>
              <div className="text-sm text-muted-foreground space-y-1">
                <p>Email: {privacyRights.contactInfo.email}</p>
                <p>{privacyRights.contactInfo.dpo}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Account Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete Account</DialogTitle>
            <DialogDescription>
              This action cannot be undone. Please choose how you'd like to proceed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <RadioGroup value={deleteOption} onValueChange={(value: 'delete' | 'anonymize') => setDeleteOption(value)}>
              <div className="flex items-start space-x-2">
                <RadioGroupItem value="anonymize" id="anonymize" data-testid="radio-anonymize" />
                <div className="grid gap-1.5 leading-none">
                  <Label htmlFor="anonymize" className="font-medium cursor-pointer">
                    <UserX className="inline h-4 w-4 mr-1" />
                    Anonymize My Data (Recommended)
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Removes all personal information while preserving system integrity for other group members.
                    Your contributions will remain but be attributed to "Deleted User".
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <RadioGroupItem value="delete" id="delete" data-testid="radio-delete" />
                <div className="grid gap-1.5 leading-none">
                  <Label htmlFor="delete" className="font-medium cursor-pointer">
                    <Trash2 className="inline h-4 w-4 mr-1" />
                    Completely Delete Everything
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Permanently removes all your data from the system. 
                    This may affect groups you're a member of.
                  </p>
                </div>
              </div>
            </RadioGroup>

            <div className="space-y-2">
              <Label htmlFor="reason">Reason for leaving (optional)</Label>
              <Textarea
                id="reason"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Help us improve by sharing why you're leaving..."
                rows={3}
                data-testid="textarea-delete-reason"
              />
            </div>

            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                {deleteOption === 'delete' 
                  ? 'This will permanently delete your account, all your data, and remove you from all groups. This cannot be undone.'
                  : 'This will remove all your personal information but preserve your contributions anonymously.'}
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setDeleteReason('');
              }}
              data-testid="button-cancel-delete"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletionMutation.mutate()}
              disabled={deletionMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deletionMutation.isPending ? 'Processing...' : `Confirm ${deleteOption === 'delete' ? 'Deletion' : 'Anonymization'}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}