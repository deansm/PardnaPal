import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Smartphone, MessageSquare, Save, AlertCircle } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import type { UserSmsPreferences } from '@shared/schema';

export function SMSPreferences() {
  const [phone, setPhone] = useState('');
  const [smsEnabled, setSmsEnabled] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();

  // Fetch current SMS preferences
  const { data: preferences, isLoading } = useQuery<UserSmsPreferences>({
    queryKey: ['/api/user/sms-preferences'],
    enabled: true
  });

  useEffect(() => {
    if (preferences) {
      setPhone(preferences.phone || '');
      setSmsEnabled(preferences.smsNotificationsEnabled || false);
    }
  }, [preferences]);

  // Update SMS preferences mutation
  const updatePreferences = useMutation({
    mutationFn: async (data: { phone: string; smsNotificationsEnabled: boolean }) => {
      const response = await apiRequest('POST', '/api/user/sms-preferences', data);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Preferences Updated",
        description: "Your SMS notification preferences have been saved.",
      });
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ['/api/user/sms-preferences'] });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update SMS preferences.",
        variant: "destructive"
      });
    }
  });

  const handleSave = () => {
    // Basic phone validation
    if (!phone.match(/^\+?[1-9]\d{1,14}$/)) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid phone number with country code (e.g., +1234567890).",
        variant: "destructive"
      });
      return;
    }

    updatePreferences.mutate({
      phone,
      smsNotificationsEnabled: smsEnabled
    });
  };

  const formatPhoneDisplay = (phoneNumber: string) => {
    if (!phoneNumber) return 'Not set';
    // Hide middle digits for privacy
    if (phoneNumber.length > 6) {
      return phoneNumber.slice(0, 3) + '****' + phoneNumber.slice(-4);
    }
    return phoneNumber;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/3"></div>
            <div className="h-10 bg-muted rounded"></div>
            <div className="h-4 bg-muted rounded w-1/2"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-primary" />
            <CardTitle>SMS Notifications</CardTitle>
          </div>
          {!isEditing && phone && (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              Edit
            </Button>
          )}
        </div>
        <CardDescription>
          Receive payment reminders and important updates via SMS
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isEditing || !phone ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+1234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="font-mono"
                data-testid="input-phone"
              />
              <p className="text-xs text-muted-foreground">
                Include country code (e.g., +1 for US, +44 for UK, +876 for Jamaica)
              </p>
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div className="space-y-0.5">
                <Label htmlFor="sms-enabled" className="text-base font-medium">
                  Enable SMS Notifications
                </Label>
                <p className="text-sm text-muted-foreground">
                  Get reminders for payments and payouts
                </p>
              </div>
              <Switch
                id="sms-enabled"
                checked={smsEnabled}
                onCheckedChange={setSmsEnabled}
                data-testid="switch-sms-enabled"
              />
            </div>

            {smsEnabled && (
              <div className="flex items-start gap-2 p-3 bg-muted rounded-lg">
                <AlertCircle className="h-4 w-4 text-muted-foreground mt-0.5" />
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium mb-1">You'll receive SMS for:</p>
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    <li>Payment due reminders (2 days before)</li>
                    <li>Overdue payment alerts</li>
                    <li>Upcoming payout notifications</li>
                    <li>Critical group announcements</li>
                  </ul>
                  <p className="mt-2 text-xs">Standard SMS rates may apply</p>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Button
                onClick={handleSave}
                disabled={updatePreferences.isPending || !phone}
                data-testid="button-save-sms"
              >
                {updatePreferences.isPending ? (
                  <>Saving...</>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Save Preferences
                  </>
                )}
              </Button>
              {phone && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setPhone(preferences?.phone || '');
                    setSmsEnabled(preferences?.smsNotificationsEnabled || false);
                    setIsEditing(false);
                  }}
                  data-testid="button-cancel-sms"
                >
                  Cancel
                </Button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Phone Number</p>
                <p className="font-medium font-mono" data-testid="text-phone-display">
                  {formatPhoneDisplay(phone)}
                </p>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-1">SMS Notifications</p>
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  <span className="font-medium" data-testid="text-sms-status">
                    {smsEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
              </div>

              {smsEnabled && (
                <div className="p-3 bg-primary/5 rounded-lg">
                  <p className="text-sm text-primary font-medium mb-1">Active Notifications</p>
                  <p className="text-xs text-muted-foreground">
                    You'll receive SMS alerts for payment reminders, overdue notices, and payout notifications
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}