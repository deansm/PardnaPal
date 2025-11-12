import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Video, VideoOff, Mic, MicOff, Phone, PhoneOff, Users, Monitor, MonitorOff } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface VideoCallProps {
  groupId: number;
  meetingId: number;
  roomName?: string;
  onEnd?: () => void;
}

export function VideoCall({ groupId, meetingId, roomName: initialRoomName, onEnd }: VideoCallProps) {
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [roomName, setRoomName] = useState(initialRoomName || '');
  const [localVideoEnabled, setLocalVideoEnabled] = useState(true);
  const [localAudioEnabled, setLocalAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [participants, setParticipants] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideosRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!initialRoomName) {
      initializeRoom();
    } else {
      connectToRoom();
    }

    return () => {
      if (roomRef.current) {
        roomRef.current.disconnect();
      }
    };
  }, []);

  const initializeRoom = async () => {
    try {
      setIsConnecting(true);
      const response = await apiRequest('POST', '/api/video/room', {
        groupId,
        meetingId
      });
      
      const roomData = await response.json();
      setRoomName(roomData.name);
      await connectToRoom(roomData.name);
    } catch (error) {
      console.error('Error creating room:', error);
      setError('Failed to create video room');
      toast({
        title: "Connection Error",
        description: "Failed to create video room. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const connectToRoom = async (room?: string) => {
    try {
      setIsConnecting(true);
      const targetRoom = room || roomName;
      
      // Get access token from backend
      const tokenResponse = await apiRequest('POST', '/api/video/token', {
        roomName: targetRoom,
        groupId
      });
      const { token, identity } = await tokenResponse.json();

      // Dynamically import Twilio Video SDK
      const Video = await import('twilio-video');
      
      // Get local media
      const localTracks = await Video.createLocalTracks({
        audio: localAudioEnabled,
        video: { width: 640 }
      });

      // Connect to room
      const connectedRoom = await Video.connect(token, {
        name: targetRoom,
        tracks: localTracks
      });

      roomRef.current = connectedRoom;
      setIsConnected(true);
      
      // Display local video
      const localParticipant = connectedRoom.localParticipant;
      localParticipant.videoTracks.forEach((publication: any) => {
        if (localVideoRef.current && publication.track) {
          publication.track.attach(localVideoRef.current);
        }
      });

      // Handle connected participants
      connectedRoom.participants.forEach((participant: any) => {
        handleParticipantConnected(participant);
      });

      // Listen for participant events
      connectedRoom.on('participantConnected', handleParticipantConnected);
      connectedRoom.on('participantDisconnected', handleParticipantDisconnected);
      connectedRoom.on('disconnected', handleRoomDisconnected);
      
      toast({
        title: "Connected",
        description: `Joined video call as ${identity}`,
      });
    } catch (error) {
      console.error('Error connecting to room:', error);
      setError('Failed to connect to video room');
      toast({
        title: "Connection Error",
        description: "Failed to join video call. Please check your camera/microphone permissions.",
        variant: "destructive"
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleParticipantConnected = (participant: any) => {
    setParticipants(prev => [...prev, participant.identity]);
    
    // Subscribe to participant's tracks
    participant.on('trackSubscribed', (track: any) => {
      if (remoteVideosRef.current && track.kind === 'video') {
        const videoElement = track.attach();
        videoElement.dataset.identity = participant.identity;
        remoteVideosRef.current.appendChild(videoElement);
      }
      if (track.kind === 'audio') {
        const audioElement = track.attach();
        document.body.appendChild(audioElement);
      }
    });

    participant.on('trackUnsubscribed', (track: any) => {
      track.detach().forEach((element: HTMLElement) => element.remove());
    });
  };

  const handleParticipantDisconnected = (participant: any) => {
    setParticipants(prev => prev.filter(p => p !== participant.identity));
    
    // Remove participant's video elements
    if (remoteVideosRef.current) {
      const videos = remoteVideosRef.current.querySelectorAll(`[data-identity="${participant.identity}"]`);
      videos.forEach(video => video.remove());
    }
  };

  const handleRoomDisconnected = () => {
    setIsConnected(false);
    setParticipants([]);
    
    // Clean up video elements
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideosRef.current) {
      remoteVideosRef.current.innerHTML = '';
    }
  };

  const toggleVideo = () => {
    if (!roomRef.current) return;
    
    const enabled = !localVideoEnabled;
    roomRef.current.localParticipant.videoTracks.forEach((publication: any) => {
      if (enabled) {
        publication.track.enable();
      } else {
        publication.track.disable();
      }
    });
    setLocalVideoEnabled(enabled);
  };

  const toggleAudio = () => {
    if (!roomRef.current) return;
    
    const enabled = !localAudioEnabled;
    roomRef.current.localParticipant.audioTracks.forEach((publication: any) => {
      if (enabled) {
        publication.track.enable();
      } else {
        publication.track.disable();
      }
    });
    setLocalAudioEnabled(enabled);
  };

  const toggleScreenShare = async () => {
    if (!roomRef.current) return;
    
    try {
      if (!isScreenSharing) {
        // Start screen share
        const Video = await import('twilio-video');
        const stream = await navigator.mediaDevices.getDisplayMedia();
        const screenTrack = new Video.LocalVideoTrack(stream.getTracks()[0]);
        
        await roomRef.current.localParticipant.publishTrack(screenTrack);
        setIsScreenSharing(true);
        
        // Stop sharing when user stops from browser UI
        stream.getTracks()[0].onended = () => {
          roomRef.current.localParticipant.unpublishTrack(screenTrack);
          setIsScreenSharing(false);
        };
      } else {
        // Stop screen share
        roomRef.current.localParticipant.videoTracks.forEach((publication: any) => {
          if (publication.track.name === 'screen') {
            roomRef.current.localParticipant.unpublishTrack(publication.track);
          }
        });
        setIsScreenSharing(false);
      }
    } catch (error) {
      console.error('Error sharing screen:', error);
      toast({
        title: "Screen Share Error",
        description: "Failed to share screen",
        variant: "destructive"
      });
    }
  };

  const endCall = () => {
    if (roomRef.current) {
      roomRef.current.disconnect();
    }
    if (onEnd) {
      onEnd();
    }
  };

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <CardTitle>Video Call</CardTitle>
          {isConnected && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Users className="h-4 w-4" />
              <span data-testid="participant-count">{participants.length + 1}</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={localVideoEnabled ? "outline" : "destructive"}
            size="icon"
            onClick={toggleVideo}
            disabled={!isConnected}
            data-testid="toggle-video"
          >
            {localVideoEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          </Button>
          <Button
            variant={localAudioEnabled ? "outline" : "destructive"}
            size="icon"
            onClick={toggleAudio}
            disabled={!isConnected}
            data-testid="toggle-audio"
          >
            {localAudioEnabled ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </Button>
          <Button
            variant={isScreenSharing ? "secondary" : "outline"}
            size="icon"
            onClick={toggleScreenShare}
            disabled={!isConnected}
            data-testid="toggle-screenshare"
          >
            {isScreenSharing ? <MonitorOff className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
          </Button>
          <Button
            variant="destructive"
            size="icon"
            onClick={endCall}
            data-testid="end-call"
          >
            <PhoneOff className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        {error && (
          <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md">
            {error}
          </div>
        )}
        
        {isConnecting && (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Connecting to video call...</p>
            </div>
          </div>
        )}
        
        {isConnected && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Local video */}
            <div className="relative">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                className="w-full h-full bg-muted rounded-md"
                data-testid="local-video"
              />
              <div className="absolute bottom-2 left-2 bg-background/80 px-2 py-1 rounded text-sm">
                You
              </div>
            </div>
            
            {/* Remote videos */}
            <div
              ref={remoteVideosRef}
              className="grid grid-cols-1 gap-2"
              data-testid="remote-videos"
            />
          </div>
        )}
        
        {!isConnecting && !isConnected && !error && (
          <div className="flex items-center justify-center h-96">
            <Button onClick={() => connectToRoom()} size="lg" data-testid="join-call">
              <Phone className="mr-2 h-4 w-4" />
              Join Video Call
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}