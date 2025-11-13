import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Shield, ShieldOff, RefreshCw, AlertTriangle, CheckCircle, Copy, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';

export function TwoFactorSettings() {
  const { toast } = useToast();
  const [setupDialogOpen, setSetupDialogOpen] = useState(false);
  const [disableDialogOpen, setDisableDialogOpen] = useState(false);
  const [backupCodesDialogOpen, setBackupCodesDialogOpen] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [setupData, setSetupData] = useState<{
    secret: string;
    qrCode: string;
    backupCodes: string[];
  } | null>(null);
  const [newBackupCodes, setNewBackupCodes] = useState<string[]>([]);

  // Check 2FA status
  const { data: status, isLoading } = useQuery<{ enabled: boolean }>({
    queryKey: ['/api/user/2fa/status'],
  });

  // Generate 2FA secret
  const generateMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/user/2fa/generate', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to generate 2FA secret');
      return response.json() as Promise<{ secret: string; qrCode: string; backupCodes: string[]; message: string }>;
    },
    onSuccess: (data) => {
      setSetupData({
        secret: data.secret,
        qrCode: data.qrCode,
        backupCodes: data.backupCodes,
      });
      setSetupDialogOpen(true);
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to generate 2FA secret',
        variant: 'destructive',
      });
    },
  });

  // Verify and enable 2FA
  const verifyEnableMutation = useMutation({
    mutationFn: (token: string) => 
      apiRequest('/api/user/2fa/verify-enable', 'POST', { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/2fa/status'] });
      setSetupDialogOpen(false);
      setSetupData(null);
      setVerificationCode('');
      toast({
        title: 'Success',
        description: '2FA has been enabled successfully',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Invalid verification code',
        variant: 'destructive',
      });
    },
  });

  // Disable 2FA
  const disableMutation = useMutation({
    mutationFn: (token: string) => 
      apiRequest('/api/user/2fa/disable', 'POST', { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/2fa/status'] });
      setDisableDialogOpen(false);
      setVerificationCode('');
      toast({
        title: 'Success',
        description: '2FA has been disabled',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Invalid verification code',
        variant: 'destructive',
      });
    },
  });

  // Regenerate backup codes
  const regenerateBackupCodesMutation = useMutation({
    mutationFn: async (token: string) => {
      const response = await fetch('/api/user/2fa/backup-codes/regenerate', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!response.ok) throw new Error('Failed to regenerate backup codes');
      return response.json() as Promise<{ backupCodes: string[]; message: string }>;
    },
    onSuccess: (data) => {
      setNewBackupCodes(data.backupCodes);
      setBackupCodesDialogOpen(true);
      setVerificationCode('');
      toast({
        title: 'Success',
        description: 'New backup codes generated',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to regenerate backup codes',
        variant: 'destructive',
      });
    },
  });

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: 'Copied to clipboard',
    });
  };

  const downloadBackupCodes = (codes: string[]) => {
    const content = `Pardna Two-Factor Authentication Backup Codes\n${new Date().toLocaleString()}\n\n${codes.join('\n')}\n\nKeep these codes in a safe place. Each code can only be used once.`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pardna-2fa-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  const isEnabled = status?.enabled || false;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Two-Factor Authentication
            </CardTitle>
            <CardDescription>
              Add an extra layer of security to your account
            </CardDescription>
          </div>
          <Badge variant={isEnabled ? "default" : "secondary"}>
            {isEnabled ? 'Enabled' : 'Disabled'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isEnabled ? (
          <>
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Two-factor authentication adds an extra layer of security by requiring a verification code from your authenticator app when you sign in.
              </AlertDescription>
            </Alert>
            <Button 
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              data-testid="button-enable-2fa"
            >
              <Shield className="h-4 w-4 mr-2" />
              Enable Two-Factor Authentication
            </Button>
          </>
        ) : (
          <>
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Your account is protected with two-factor authentication.
              </AlertDescription>
            </Alert>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                onClick={() => setBackupCodesDialogOpen(true)}
                data-testid="button-regenerate-codes"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Regenerate Backup Codes
              </Button>
              <Button 
                variant="destructive"
                onClick={() => setDisableDialogOpen(true)}
                data-testid="button-disable-2fa"
              >
                <ShieldOff className="h-4 w-4 mr-2" />
                Disable 2FA
              </Button>
            </div>
          </>
        )}
      </CardContent>

      {/* Setup Dialog */}
      <Dialog open={setupDialogOpen} onOpenChange={setSetupDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Set Up Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              Scan this QR code with your authenticator app
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {setupData && (
              <>
                <div className="flex justify-center p-4 bg-white rounded-lg">
                  <img 
                    src={setupData.qrCode} 
                    alt="2FA QR Code"
                    className="max-w-full"
                    data-testid="img-2fa-qr"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Manual Entry Key</Label>
                  <div className="flex gap-2">
                    <Input 
                      value={setupData.secret}
                      readOnly
                      className="font-mono text-xs"
                      data-testid="input-2fa-secret"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => copyToClipboard(setupData.secret)}
                      data-testid="button-copy-secret"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <Alert>
                  <AlertDescription>
                    <strong>Backup Codes:</strong> Save these codes in a secure place. You can use them to access your account if you lose your authenticator device.
                  </AlertDescription>
                </Alert>
                <div className="grid grid-cols-2 gap-2">
                  {setupData.backupCodes.map((code, i) => (
                    <div key={i} className="font-mono text-sm p-2 bg-muted rounded">
                      {code}
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  onClick={() => downloadBackupCodes(setupData.backupCodes)}
                  className="w-full"
                  data-testid="button-download-codes"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download Backup Codes
                </Button>
                <div className="space-y-2">
                  <Label htmlFor="verify-code">Enter verification code</Label>
                  <Input
                    id="verify-code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="000000"
                    maxLength={6}
                    className="text-center text-lg font-mono"
                    data-testid="input-verification-code"
                  />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSetupDialogOpen(false);
                setSetupData(null);
                setVerificationCode('');
              }}
              data-testid="button-cancel-setup"
            >
              Cancel
            </Button>
            <Button
              onClick={() => verifyEnableMutation.mutate(verificationCode)}
              disabled={!verificationCode || verifyEnableMutation.isPending}
              data-testid="button-verify-enable"
            >
              Verify and Enable
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disable Dialog */}
      <Dialog open={disableDialogOpen} onOpenChange={setDisableDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Disable Two-Factor Authentication</DialogTitle>
            <DialogDescription>
              Enter your current verification code to disable 2FA
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Disabling 2FA will make your account less secure. Are you sure you want to continue?
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Label htmlFor="disable-code">Verification code</Label>
              <Input
                id="disable-code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                placeholder="000000"
                maxLength={6}
                className="text-center text-lg font-mono"
                data-testid="input-disable-code"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDisableDialogOpen(false);
                setVerificationCode('');
              }}
              data-testid="button-cancel-disable"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => disableMutation.mutate(verificationCode)}
              disabled={!verificationCode || disableMutation.isPending}
              data-testid="button-confirm-disable"
            >
              Disable 2FA
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Backup Codes Dialog */}
      <Dialog open={backupCodesDialogOpen} onOpenChange={setBackupCodesDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Regenerate Backup Codes</DialogTitle>
            <DialogDescription>
              {newBackupCodes.length > 0 
                ? "Your new backup codes have been generated. Save them in a secure place."
                : "Enter your verification code to generate new backup codes"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {newBackupCodes.length === 0 ? (
              <>
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    This will invalidate your existing backup codes. Make sure to save the new codes.
                  </AlertDescription>
                </Alert>
                <div className="space-y-2">
                  <Label htmlFor="backup-code">Verification code</Label>
                  <Input
                    id="backup-code"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    placeholder="000000"
                    maxLength={6}
                    className="text-center text-lg font-mono"
                    data-testid="input-backup-code"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {newBackupCodes.map((code, i) => (
                    <div key={i} className="font-mono text-sm p-2 bg-muted rounded" data-testid={`text-backup-code-${i}`}>
                      {code}
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  onClick={() => downloadBackupCodes(newBackupCodes)}
                  className="w-full"
                  data-testid="button-download-new-codes"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download Backup Codes
                </Button>
              </>
            )}
          </div>
          <DialogFooter>
            {newBackupCodes.length === 0 ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setBackupCodesDialogOpen(false);
                    setVerificationCode('');
                  }}
                  data-testid="button-cancel-regenerate"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => regenerateBackupCodesMutation.mutate(verificationCode)}
                  disabled={!verificationCode || regenerateBackupCodesMutation.isPending}
                  data-testid="button-regenerate"
                >
                  Regenerate Codes
                </Button>
              </>
            ) : (
              <Button
                onClick={() => {
                  setBackupCodesDialogOpen(false);
                  setNewBackupCodes([]);
                }}
                data-testid="button-close-codes"
              >
                Done
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}