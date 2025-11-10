import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format, isPast, isFuture, parseISO } from "date-fns";
import { Video, Calendar, ExternalLink, Copy, Plus, Clock } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { VideoMeeting } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertVideoMeetingSchema } from "@shared/schema";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

interface VideoMeetingsProps {
  groupId: number;
}

const createMeetingFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional().nullable(),
  scheduledAt: z.string().min(1, "Meeting date and time is required"),
  meetingUrl: z.string().url("Must be a valid URL"),
  status: z.string().default("scheduled"),
});

type CreateMeetingForm = z.infer<typeof createMeetingFormSchema>;

export default function VideoMeetings({ groupId }: VideoMeetingsProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: meetings = [], isLoading } = useQuery<VideoMeeting[]>({
    queryKey: ["/api/groups", groupId, "meetings"],
  });

  const createMeetingMutation = useMutation({
    mutationFn: async (data: CreateMeetingForm) => {
      return await apiRequest("POST", `/api/groups/${groupId}/meetings`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "meetings"] });
      toast({
        title: "Meeting Scheduled",
        description: "Group members have been notified.",
      });
      setDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Schedule Meeting",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const form = useForm<CreateMeetingForm>({
    resolver: zodResolver(createMeetingFormSchema),
    defaultValues: {
      title: "",
      description: "",
      scheduledAt: "",
      meetingUrl: "",
      status: "scheduled",
    },
  });

  const onSubmit = (data: CreateMeetingForm) => {
    createMeetingMutation.mutate(data);
  };

  const copyMeetingUrl = (url: string, title: string) => {
    navigator.clipboard.writeText(url);
    toast({
      title: "Link Copied",
      description: `Meeting link for "${title}" copied to clipboard.`,
    });
  };

  const joinMeeting = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      scheduled: "outline",
      in_progress: "default",
      completed: "secondary",
      cancelled: "destructive",
    };
    return (
      <Badge variant={variants[status] || "outline"} className="capitalize">
        {status.replace("_", " ")}
      </Badge>
    );
  };

  const groupedMeetings = {
    upcoming: meetings.filter((m) => m.status === "scheduled" && m.scheduledAt && isFuture(new Date(m.scheduledAt))),
    inProgress: meetings.filter((m) => m.status === "in_progress"),
    past: meetings.filter((m) => m.status === "completed" || m.status === "cancelled" || (m.scheduledAt && isPast(new Date(m.scheduledAt)) && m.status === "scheduled")),
  };

  const nextMeeting = [...groupedMeetings.inProgress, ...groupedMeetings.upcoming][0];

  if (isLoading) {
    return (
      <div className="text-center py-8 text-muted-foreground" data-testid="text-loading-meetings">
        Loading meetings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h2 className="text-lg sm:text-xl font-semibold">Video Meetings</h2>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-schedule-meeting" className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Schedule Meeting
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Schedule Video Meeting</DialogTitle>
              <DialogDescription>
                Create a video meeting for group members. Use any platform (Google Meet, Zoom, Whereby, etc.)
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meeting Title</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Monthly Check-in"
                          {...field}
                          data-testid="input-meeting-title"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Discuss contributions and upcoming payouts"
                          {...field}
                          value={field.value || ""}
                          data-testid="input-meeting-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="scheduledAt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date & Time</FormLabel>
                      <FormControl>
                        <Input
                          type="datetime-local"
                          {...field}
                          data-testid="input-meeting-datetime"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="meetingUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meeting Link</FormLabel>
                      <FormControl>
                        <Input
                          type="url"
                          placeholder="https://meet.google.com/abc-defg-hij"
                          {...field}
                          data-testid="input-meeting-url"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                    className="flex-1"
                    data-testid="button-cancel-meeting"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={createMeetingMutation.isPending}
                    data-testid="button-create-meeting"
                  >
                    {createMeetingMutation.isPending ? "Scheduling..." : "Schedule Meeting"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {nextMeeting && (
        <Card className="border-primary/50 bg-primary/5" data-testid="card-next-meeting">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Video className="h-5 w-5 text-primary" />
                {nextMeeting.status === "in_progress" ? "Meeting In Progress" : "Upcoming Meeting"}
              </CardTitle>
              {getStatusBadge(nextMeeting.status)}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <h3 className="font-semibold" data-testid="text-next-meeting-title">{nextMeeting.title}</h3>
              {nextMeeting.description && (
                <p className="text-sm text-muted-foreground mt-1">{nextMeeting.description}</p>
              )}
            </div>
            {nextMeeting.scheduledAt && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>{format(new Date(nextMeeting.scheduledAt), "PPP 'at' p")}</span>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                onClick={() => joinMeeting(nextMeeting.meetingUrl)}
                className="flex-1"
                data-testid="button-join-meeting"
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Join Meeting
              </Button>
              <Button
                variant="outline"
                onClick={() => copyMeetingUrl(nextMeeting.meetingUrl, nextMeeting.title)}
                data-testid="button-copy-meeting-link"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {groupedMeetings.upcoming.length > (nextMeeting && groupedMeetings.upcoming.includes(nextMeeting) ? 1 : 0) && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Scheduled Meetings</h3>
          <div className="space-y-3">
            {groupedMeetings.upcoming
              .filter((m) => m !== nextMeeting)
              .map((meeting) => (
                <Card key={meeting.id} data-testid={`card-meeting-${meeting.id}`}>
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold">{meeting.title}</h4>
                          {getStatusBadge(meeting.status)}
                        </div>
                        {meeting.description && (
                          <p className="text-sm text-muted-foreground">{meeting.description}</p>
                        )}
                        {meeting.scheduledAt && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            <span>{format(new Date(meeting.scheduledAt), "PPP 'at' p")}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => joinMeeting(meeting.meetingUrl)}
                          data-testid={`button-join-${meeting.id}`}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyMeetingUrl(meeting.meetingUrl, meeting.title)}
                          data-testid={`button-copy-${meeting.id}`}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </div>
      )}

      {groupedMeetings.past.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Past Meetings</h3>
          <div className="space-y-3">
            {groupedMeetings.past.map((meeting) => (
              <Card key={meeting.id} className="opacity-60" data-testid={`card-past-meeting-${meeting.id}`}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold">{meeting.title}</h4>
                        {getStatusBadge(meeting.status)}
                      </div>
                      {meeting.description && (
                        <p className="text-sm text-muted-foreground">{meeting.description}</p>
                      )}
                      {meeting.scheduledAt && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>{format(new Date(meeting.scheduledAt), "PPP 'at' p")}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {meetings.length === 0 && (
        <Card data-testid="card-no-meetings">
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <Video className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="font-semibold mb-2">No Meetings Scheduled</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Schedule a video meeting to discuss group activities with members.
              </p>
              <Button onClick={() => setDialogOpen(true)} data-testid="button-schedule-first-meeting">
                <Plus className="h-4 w-4 mr-2" />
                Schedule Your First Meeting
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
