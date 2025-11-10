import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import type { Message, User } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Send, Megaphone } from "lucide-react";
import { format } from "date-fns";

interface GroupChatProps {
  groupId: number;
  creatorId: string;
}

interface MessageWithUser extends Message {
  user?: User;
}

export default function GroupChat({ groupId, creatorId }: GroupChatProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");
  const [activeTab, setActiveTab] = useState("messages");
  const messagesTabRef = useRef<HTMLDivElement>(null);
  const announcementsTabRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const isCreator = user?.id === creatorId;

  const { data: messages = [], isLoading } = useQuery<MessageWithUser[]>({
    queryKey: ["/api/groups", groupId, "messages"],
    queryFn: async () => {
      const response = await fetch(`/api/groups/${groupId}/messages`, {
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to fetch messages');
      return response.json();
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { content: string; messageType: string }) => {
      return await apiRequest("POST", `/api/groups/${groupId}/messages`, data);
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "messages"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    },
  });

  // Set up WebSocket connection for real-time messages
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws/groups/${groupId}`);
    
    ws.onopen = () => {
      console.log('WebSocket connected to group', groupId);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'new_message') {
        queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "messages"] });
      } else if (data.type === 'message_updated') {
        queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "messages"] });
      } else if (data.type === 'message_deleted') {
        queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "messages"] });
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected from group', groupId);
    };

    wsRef.current = ws;

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [groupId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    const currentRef = activeTab === "messages" ? messagesTabRef.current : announcementsTabRef.current;
    if (currentRef) {
      currentRef.scrollTop = currentRef.scrollHeight;
    }
  }, [messages, activeTab]);

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;

    sendMessageMutation.mutate({
      content: newMessage.trim(),
      messageType: activeTab === "announcements" ? "announcement" : "message",
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getUserInitials = (firstName?: string | null, lastName?: string | null) => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    return "?";
  };

  const filteredMessages = messages.filter(msg => 
    activeTab === "announcements" ? msg.messageType === "announcement" : msg.messageType === "message"
  );

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-muted-foreground">Loading messages...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col h-[600px]">
      <CardHeader>
        <CardTitle>Group Chat</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 overflow-hidden p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="messages" data-testid="tab-messages">
              Messages
            </TabsTrigger>
            <TabsTrigger value="announcements" data-testid="tab-announcements">
              Announcements
            </TabsTrigger>
          </TabsList>

          <TabsContent value="messages" className="flex-1 overflow-y-auto space-y-4 mt-0" ref={messagesTabRef}>
            {filteredMessages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No messages yet. Start the conversation!
              </div>
            ) : (
              filteredMessages.map((message) => (
                <div 
                  key={message.id} 
                  className={`flex gap-3 ${message.userId === user?.id ? 'flex-row-reverse' : ''}`}
                  data-testid={`message-${message.id}`}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={message.user?.profileImageUrl || undefined} />
                    <AvatarFallback>
                      {getUserInitials(message.user?.firstName, message.user?.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`flex flex-col ${message.userId === user?.id ? 'items-end' : 'items-start'} max-w-[70%]`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">
                        {message.userId === user?.id ? 'You' : `${message.user?.firstName || 'User'} ${message.user?.lastName || ''}`}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(message.createdAt!), 'h:mm a')}
                      </span>
                      {message.isEdited && (
                        <Badge variant="outline" className="text-xs">Edited</Badge>
                      )}
                    </div>
                    <div className={`rounded-lg px-4 py-2 ${
                      message.userId === user?.id 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-muted'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="announcements" className="flex-1 overflow-y-auto space-y-4 mt-0" ref={announcementsTabRef}>
            {filteredMessages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No announcements yet.
              </div>
            ) : (
              filteredMessages.map((message) => (
                <div key={message.id} className="flex gap-3" data-testid={`announcement-${message.id}`}>
                  <div className="flex-shrink-0">
                    <Megaphone className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">
                        {message.user?.firstName || 'User'} {message.user?.lastName || ''}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(message.createdAt!), 'MMM d, h:mm a')}
                      </span>
                      <Badge variant="secondary">Announcement</Badge>
                    </div>
                    <div className="bg-muted rounded-lg px-4 py-3">
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>

        <div className="mt-4 flex gap-2">
          <Textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={
              activeTab === "announcements" && !isCreator
                ? "Only group creators can send announcements"
                : activeTab === "announcements"
                ? "Type an announcement..."
                : "Type a message..."
            }
            disabled={
              sendMessageMutation.isPending || 
              (activeTab === "announcements" && !isCreator)
            }
            className="resize-none"
            rows={2}
            data-testid="input-message"
          />
          <Button
            onClick={handleSendMessage}
            disabled={
              !newMessage.trim() || 
              sendMessageMutation.isPending ||
              (activeTab === "announcements" && !isCreator)
            }
            size="icon"
            className="h-auto"
            data-testid="button-send-message"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
