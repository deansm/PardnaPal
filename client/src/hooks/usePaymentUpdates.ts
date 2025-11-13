import { useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { queryClient } from '@/lib/queryClient';

interface PaymentUpdateData {
  paymentId: number;
  status: string;
  memberId?: number;
  amount?: number;
  paidDate?: string;
  confirmed?: boolean;
}

export function usePaymentUpdates(groupId: number | string) {
  const { toast } = useToast();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const reconnectAttempts = useRef(0);

  useEffect(() => {
    const connectWebSocket = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/groups/${groupId}`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log(`Connected to payment updates for group ${groupId}`);
          reconnectAttempts.current = 0;
        };

        ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            
            switch (message.type) {
              case 'payment_update':
                handlePaymentUpdate(message.data);
                break;
              
              case 'payout_notification':
                handlePayoutNotification(message.data);
                break;
              
              case 'cycle_complete':
                handleCycleComplete(message.data);
                break;
            }
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
        };

        ws.onclose = () => {
          console.log(`Disconnected from payment updates for group ${groupId}`);
          wsRef.current = null;

          // Reconnect with exponential backoff
          if (reconnectAttempts.current < 5) {
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
            reconnectAttempts.current++;
            
            reconnectTimeoutRef.current = setTimeout(() => {
              console.log(`Reconnecting to payment updates... (attempt ${reconnectAttempts.current})`);
              connectWebSocket();
            }, delay);
          }
        };
      } catch (error) {
        console.error('Failed to connect to payment updates:', error);
      }
    };

    const handlePaymentUpdate = (data: PaymentUpdateData) => {
      // Invalidate relevant queries to refresh the UI
      queryClient.invalidateQueries({ queryKey: ['/api/groups', groupId.toString(), 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payments'] });

      // Show toast notification for confirmed payments
      if (data.confirmed) {
        toast({
          title: "Payment Confirmed",
          description: `A payment of $${data.amount} has been confirmed.`,
        });
      } else if (data.status === 'paid') {
        toast({
          title: "Payment Received",
          description: `A new payment has been received.`,
        });
      }
    };

    const handlePayoutNotification = (data: any) => {
      // Invalidate payout-related queries
      queryClient.invalidateQueries({ queryKey: ['/api/groups', groupId.toString(), 'payouts'] });
      
      toast({
        title: "Payout Processed",
        description: data.message || "A payout has been distributed.",
      });
    };

    const handleCycleComplete = (data: any) => {
      // Invalidate all group-related queries
      queryClient.invalidateQueries({ queryKey: ['/api/groups', groupId.toString()] });
      
      toast({
        title: "Cycle Complete",
        description: `Cycle ${data.cycleNumber} has been completed. Starting new cycle.`,
      });
    };

    // Connect to WebSocket
    connectWebSocket();

    // Cleanup function
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, [groupId, toast]);

  return null;
}