import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Bell, Check, CheckCheck, DollarSign, Target, MessageCircle, Megaphone } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";

interface Notification {
  id: number;
  userId: string;
  groupId: number | null;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  actionUrl: string | null;
  metadata: any;
  createdAt: string;
}

interface NotificationCenterProps {
  onClose?: () => void;
  compact?: boolean;
}

export default function NotificationCenter({ onClose, compact = false }: NotificationCenterProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: notifications, isLoading } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
  });

  const { data: unreadCountData } = useQuery<{ count: number }>({
    queryKey: ['/api/notifications/unread-count'],
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      await apiRequest("PATCH", `/api/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", '/api/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/unread-count'] });
      toast({
        title: "All notifications marked as read",
      });
    },
  });

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      markAsReadMutation.mutate(notification.id);
    }
    if (notification.actionUrl) {
      setLocation(notification.actionUrl);
      onClose?.();
    }
  };

  const handleMarkAllAsRead = () => {
    markAllAsReadMutation.mutate();
  };

  const getNotificationIcon = (type: string) => {
    const iconClass = "h-5 w-5";
    switch (type) {
      case 'payment_reminder':
      case 'payment_late':
        return <DollarSign className={iconClass} />;
      case 'payout_upcoming':
      case 'cycle_complete':
        return <Target className={iconClass} />;
      case 'group_message':
        return <MessageCircle className={iconClass} />;
      case 'announcement':
        return <Megaphone className={iconClass} />;
      default:
        return <Bell className={iconClass} />;
    }
  };

  const unreadNotifications = notifications?.filter(n => !n.isRead) || [];
  const readNotifications = notifications?.filter(n => n.isRead) || [];

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3 p-3">
            <Skeleton className="h-10 w-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!notifications || notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center" data-testid="empty-notifications">
        <Bell className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">No notifications yet</h3>
        <p className="text-sm text-muted-foreground">
          We'll notify you when something important happens
        </p>
      </div>
    );
  }

  return (
    <div className={compact ? "w-full max-w-md" : "w-full"}>
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="text-lg font-semibold" data-testid="text-notifications-title">
          Notifications
        </h2>
        {unreadNotifications.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleMarkAllAsRead}
            disabled={markAllAsReadMutation.isPending}
            data-testid="button-mark-all-read"
          >
            <CheckCheck className="h-4 w-4 mr-2" />
            Mark all as read
          </Button>
        )}
      </div>

      <div className={compact ? "max-h-[400px] overflow-y-auto" : "space-y-2"}>
        {unreadNotifications.length > 0 && (
          <div className="space-y-1" data-testid="section-unread-notifications">
            {!compact && (
              <div className="px-4 py-2 text-sm font-medium text-muted-foreground">
                Unread
              </div>
            )}
            {unreadNotifications.map((notification) => (
              <Card
                key={notification.id}
                className="p-4 cursor-pointer bg-accent/50 hover-elevate active-elevate-2"
                onClick={() => handleNotificationClick(notification)}
                data-testid={`notification-item-${notification.id}`}
              >
                <div className="flex gap-3">
                  <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10 flex-shrink-0">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="font-semibold text-sm" data-testid={`notification-title-${notification.id}`}>
                        {notification.title}
                      </h4>
                      <Badge variant="secondary" className="text-xs flex-shrink-0">
                        New
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2" data-testid={`notification-message-${notification.id}`}>
                      {notification.message}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground" data-testid={`notification-time-${notification.id}`}>
                        {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsReadMutation.mutate(notification.id);
                        }}
                        disabled={markAsReadMutation.isPending}
                        data-testid={`button-mark-read-${notification.id}`}
                      >
                        <Check className="h-3 w-3 mr-1" />
                        Mark as read
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {readNotifications.length > 0 && (
          <div className="space-y-1" data-testid="section-read-notifications">
            {!compact && unreadNotifications.length > 0 && (
              <div className="px-4 py-2 text-sm font-medium text-muted-foreground">
                Earlier
              </div>
            )}
            {readNotifications.map((notification) => (
              <Card
                key={notification.id}
                className="p-4 cursor-pointer hover-elevate active-elevate-2"
                onClick={() => handleNotificationClick(notification)}
                data-testid={`notification-item-${notification.id}`}
              >
                <div className="flex gap-3">
                  <div className="flex items-center justify-center h-10 w-10 rounded-full bg-muted flex-shrink-0 opacity-60">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm mb-1" data-testid={`notification-title-${notification.id}`}>
                      {notification.title}
                    </h4>
                    <p className="text-sm text-muted-foreground mb-2" data-testid={`notification-message-${notification.id}`}>
                      {notification.message}
                    </p>
                    <span className="text-xs text-muted-foreground" data-testid={`notification-time-${notification.id}`}>
                      {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function NotificationBell() {
  const { data: unreadCountData } = useQuery<{ count: number }>({
    queryKey: ['/api/notifications/unread-count'],
  });

  const unreadCount = unreadCountData?.count || 0;

  return (
    <div className="relative" data-testid="notification-bell">
      <Bell className="h-4 w-4" />
      {unreadCount > 0 && (
        <Badge
          variant="destructive"
          className="absolute -top-2 -right-2 h-5 min-w-5 flex items-center justify-center p-0 text-xs"
          data-testid="notification-badge-count"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      )}
    </div>
  );
}
