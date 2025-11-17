import twilio from 'twilio';
import type { Twilio } from 'twilio';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=twilio',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.account_sid || !connectionSettings.settings.api_key || !connectionSettings.settings.api_key_secret)) {
    throw new Error('Twilio not connected');
  }
  return {
    accountSid: connectionSettings.settings.account_sid,
    apiKey: connectionSettings.settings.api_key,
    apiKeySecret: connectionSettings.settings.api_key_secret,
    phoneNumber: connectionSettings.settings.phone_number
  };
}

export async function getTwilioClient(): Promise<Twilio> {
  const { accountSid, apiKey, apiKeySecret } = await getCredentials();
  return twilio(apiKey, apiKeySecret, {
    accountSid: accountSid
  });
}

export async function getTwilioFromPhoneNumber(): Promise<string> {
  const { phoneNumber } = await getCredentials();
  return phoneNumber;
}

export interface SMSNotification {
  to: string;
  message: string;
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function sendSMS(notification: SMSNotification, maxRetries: number = 3): Promise<boolean> {
  let lastError: any;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const client = await getTwilioClient();
      const fromNumber = await getTwilioFromPhoneNumber();
      
      const message = await client.messages.create({
        body: notification.message,
        from: fromNumber,
        to: notification.to
      });
      
      console.log(`SMS sent successfully: ${message.sid}${attempt > 0 ? ` (after ${attempt} retries)` : ''}`);
      return true;
    } catch (error) {
      lastError = error;
      console.error(`Error sending SMS (attempt ${attempt + 1}/${maxRetries}):`, error);
      
      if (attempt < maxRetries - 1) {
        const backoffMs = Math.pow(2, attempt) * 1000;
        console.log(`Retrying in ${backoffMs}ms...`);
        await sleep(backoffMs);
      }
    }
  }
  
  console.error(`Failed to send SMS after ${maxRetries} attempts:`, lastError);
  return false;
}

export async function sendBulkSMS(notifications: SMSNotification[]): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  
  for (const notification of notifications) {
    const success = await sendSMS(notification);
    if (success) {
      sent++;
    } else {
      failed++;
    }
  }
  
  return { sent, failed };
}

// Twilio Video functionality
export interface VideoRoomOptions {
  uniqueName: string;
  type?: 'group' | 'peer-to-peer';
  maxParticipants?: number;
  recordParticipantsOnConnect?: boolean;
}

export async function createVideoRoom(options: VideoRoomOptions) {
  try {
    const client = await getTwilioClient();
    
    const room = await client.video.v1.rooms.create({
      uniqueName: options.uniqueName,
      type: options.type || 'group',
      maxParticipants: options.maxParticipants || 50,
      recordParticipantsOnConnect: options.recordParticipantsOnConnect || false,
      statusCallback: `${process.env.REPL_SLUG ? `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co` : 'http://localhost:5000'}/api/video/status`
    });
    
    return {
      sid: room.sid,
      name: room.uniqueName,
      status: room.status,
      url: room.url
    };
  } catch (error) {
    console.error('Error creating video room:', error);
    throw error;
  }
}

export async function generateVideoToken(identity: string, roomName: string): Promise<string> {
  try {
    const { accountSid, apiKey, apiKeySecret } = await getCredentials();
    const AccessToken = twilio.jwt.AccessToken;
    const VideoGrant = AccessToken.VideoGrant;
    
    const token = new AccessToken(
      accountSid,
      apiKey,
      apiKeySecret,
      { identity }
    );
    
    const videoGrant = new VideoGrant({
      room: roomName
    });
    
    token.addGrant(videoGrant);
    
    return token.toJwt();
  } catch (error) {
    console.error('Error generating video token:', error);
    throw error;
  }
}

export async function endVideoRoom(roomSid: string): Promise<void> {
  try {
    const client = await getTwilioClient();
    await client.video.v1.rooms(roomSid).update({ status: 'completed' });
  } catch (error) {
    console.error('Error ending video room:', error);
    throw error;
  }
}