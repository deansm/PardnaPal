# Pardner - Jamaican Savings Circle Management App

## Overview
Pardner is a mobile-first web application designed to manage Jamaican-style pardner groups (Rotating Savings and Credit Associations/ROSCAs). The platform aims to facilitate secure, transparent money pooling among trusted individuals by providing features for contribution tracking, automated reminders, and flexible payout scheduling. It supports multiple concurrent groups and offers comprehensive financial oversight, focusing on cultural relevance and building financial trust within communities.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Changes (November 10, 2025)

### Automated Reminder System Implementation
Implemented a complete automated reminder system for in-app notifications:

**Features:**
1. **Payment Reminders**: Automated notifications for overdue and upcoming payments
   - Overdue payments: 7-day lookback, sends 'payment_late' notifications
   - Upcoming payments: 2-day lookahead, sends 'payment_reminder' notifications
   - Deduplication: Checks last 50 notifications to prevent spam (24-48h window)
2. **Payout Reminders**: Automated notifications for upcoming payouts
   - 3-day lookahead for scheduled payouts
   - Sends 'payout_upcoming' notifications
   - Only triggers for 'scheduled' status payouts
3. **Trigger Endpoint**: POST `/api/reminders/check`
   - Authenticated endpoint for manual or scheduled triggering
   - Returns count of reminders sent
   - Can be integrated with external schedulers/cron jobs

**Technical Details:**
- Storage Layer: Added `getPaymentsDueBetween` and `getPayoutsScheduledBetween` methods
  - Payment method: Date range query from (now-7 days) to (now+2 days)
  - Payout method: Date range query with 'scheduled' status filter
- ReminderService (server/reminders.ts):
  - Typed metadata: PaymentReminderMetadata, PayoutReminderMetadata
  - Safe date handling with null checks on createdAt
  - Accurate reminder counting (returns actual numbers sent)
- Notification Types:
  - payment_late: "Payment Overdue" with DollarSign icon
  - payment_reminder: "Payment Due Soon" with DollarSign icon
  - payout_upcoming: "Payout Coming Soon" with Target icon

**Testing:**
- Code reviewed and approved by architect
- Manual verification with SQL-seeded test fixtures
- Test data created: overdue payment (-5 days), upcoming payment (+1 day), upcoming payout (+2 days)

**Future Enhancements:**
- Add role-based authorization (banker-only or scheduler token)
- Implement rate limiting to prevent abuse
- Consider adjusting 7-day lookback based on production usage patterns
- Integration with external schedulers (e.g., cron jobs, Replit Deployments scheduled tasks)

## Recent Changes (November 10, 2025)

### In-App Messaging System Implementation
Implemented a complete real-time messaging system for group communication:

**Features:**
1. **Group Chat**: Real-time messaging for group members with WebSocket integration
   - Messages appear instantly for all connected users
   - Separate tabs for regular messages and announcements
   - Auto-scroll to latest messages
   - Profile avatars with fallback to initials
2. **Announcements Channel**: Creator-only broadcast channel
   - Only group creators can send announcements
   - Backend enforces creator restriction
   - Visual distinction with badge and megaphone icon
   - Separate view from regular messages
3. **Message Management**: Complete CRUD operations for messages
   - Create messages/announcements via API
   - Retrieve message history
   - Real-time notification fan-out to all group members

**Technical Details:**
- Database: `messages` table with groupId, userId, content, isAnnouncement, createdAt
- Indexes on (groupId, createdAt) for efficient queries
- Backend API: POST/GET `/api/groups/:id/messages` with Zod validation
- WebSocket: Authenticated connections, per-group broadcasting, cache invalidation
- Frontend: GroupChat component with TanStack Query + WebSocket hooks
- Authorization: Backend enforces group membership for messages, creator-only for announcements
- Auto-scroll: Separate refs for Messages and Announcements tabs
- Profile images: AvatarImage with AvatarFallback for better UX

**UI/UX:**
- Integrated into GroupDetails page as "Chat" tab
- Two-tab interface: Messages and Announcements
- Mobile-responsive design
- Keyboard support (Enter to send)
- Loading states and error handling
- Disabled input for non-creators on Announcements tab

**Testing:**
- End-to-end Playwright test passed
- Verified message sending/receiving
- Confirmed announcement creator restriction
- Tested tab separation (messages vs announcements)
- Real-time updates working correctly

### Video Meetings Feature Implementation
Implemented a complete video meeting scheduling and management system:

**Features:**
1. **Meeting Scheduling**: Create video meetings with title, description, date/time, and platform-agnostic URL
   - Support for any video platform (Google Meet, Zoom, Whereby, etc.)
   - Type-safe date handling with z.coerce.date() and validation
   - Backend rejects invalid dates with proper error messages
2. **Meeting Management**: View upcoming and past meetings
   - Status-based grouping (upcoming vs past)
   - Next meeting banner with quick actions
   - Join meeting and copy link functionality
3. **Notification System**: Automatic notifications to all group members when meetings are scheduled
   - Fan-out notifications to all members
   - Links to group page for easy access

**Technical Details:**
- Database: `video_meetings` table with scheduledAt as timestamp, proper indexes
- Schema: Uses z.coerce.date() with Invalid Date validation for type safety
- Backend API: POST/GET `/api/groups/:id/meetings` with strong typing
- Storage: Type-safe createVideoMeeting and updateVideoMeeting methods
- Frontend: VideoMeetings component with dialog form and meeting lists
- Authorization: Backend enforces group membership for viewing/creating meetings
- Validation: Server-side validation rejects invalid dates (returns 400)

**UI/UX:**
- Integrated into GroupDetails page as "Meetings" tab
- Empty state with call-to-action
- Next meeting banner for quick access
- Status badges (Upcoming, Completed)
- Copy to clipboard functionality
- Open meeting in new window
- Mobile-responsive design

**Testing:**
- End-to-end Playwright test passed
- Verified meeting creation via UI
- Confirmed invalid date validation (400 error)
- Tested Join/Copy functionality
- Real-time UI updates working correctly

### Notification Center Implementation
Implemented a complete in-app notification system with UI and critical backend fix:

**Features:**
1. **Notification Center Component**: Full notification management interface
   - Compact mode for popover dropdown in navbar
   - Full-page mode at /notifications route
   - Unread/read segmentation with visual distinction
   - Mark as read (individual and all)
   - Click to navigate to action URLs
   - Loading states with skeletons
   - Empty state handling
2. **Notification Bell**: Badge with real-time unread count
   - Integrated into navbar with Popover
   - Auto-updates when notifications change
   - Desktop and mobile support
3. **Notification Icons**: Lucide React icons for visual distinction
   - payment_reminder/late: DollarSign icon
   - payout_upcoming/cycle_complete: Target icon
   - group_message: MessageCircle icon
   - announcement: Megaphone icon
   - Circular icon backgrounds (primary/10 for unread, muted for read)

**Critical Backend Fix:**
- **Auto-add creator as group member**: When a group is created, the creator is now automatically added to the group_members table in a transaction
- Creator added as first member with: position=1, role='banker', status='active'
- Uses user profile data for name/email
- Fixes notification fan-out bug that prevented creators from receiving notifications

**Technical Details:**
- Database: Uses existing `notifications` table
- Backend API: GET/PATCH endpoints for notifications
- Transaction-based group creation ensures data consistency
- Frontend: NotificationCenter component with TanStack Query
- Real-time updates via query invalidation
- Proper authorization (users only see their own notifications)

**UI/UX:**
- Popover in navbar for quick access
- Dedicated /notifications page for full view
- Time-relative formatting (formatDistanceToNow)
- Responsive design for mobile and desktop
- Consistent with app design system

**Testing:**
- End-to-end Playwright tests passed
- Verified notification creation and delivery
- Confirmed creator auto-add fix
- Tested mark as read functionality
- Validated navigation flows

### Settings Page Implementation
Created a comprehensive Settings page for user account management:

**Features:**
1. **Profile Information Editor**: Users can update their first name and last name
   - Email is read-only (linked to OIDC authentication)
   - Edit mode with save/cancel functionality
   - Real-time validation
2. **Account Information Display**: Shows user ID and account creation date
3. **Danger Zone**: Placeholder for future account deletion functionality
4. **Navigation Integration**: 
   - Settings icon button added to desktop navbar (next to profile avatar and logout)
   - Settings button added to mobile menu
   - Accessible from both desktop and mobile views

**Technical Details:**
- Uses existing PATCH `/api/profile/me` endpoint
- Proper cache invalidation after profile updates
- Error handling with toast notifications
- Unauthorized access redirects to login
- Form validation for required fields
- Loading states during save operations

**UI/UX:**
- Clean card-based layout
- Consistent with app design system
- Responsive mobile layout
- Clear section separation with descriptive headers
- Read-only email field with explanation

## System Architecture

### Frontend Architecture
The frontend is built with React and TypeScript, using Vite for bundling. It leverages Shadcn/ui (New York style) with Radix UI for accessible components, styled using Tailwind CSS with custom themes and design tokens. Wouter handles client-side routing, while TanStack Query manages server state with a custom query client and invalidation patterns. Form handling is done with React Hook Form and Zod for validation. The design emphasizes mobile-first responsiveness with specific breakpoints and custom utility classes for UI effects.

### Backend Architecture
The backend uses Express.js on Node.js with TypeScript. Authentication is managed via OpenID Connect (OIDC) integration with Replit Auth and Passport.js, utilizing session-based authentication with a PostgreSQL session store. The API is RESTful, protected by authentication middleware, and provides structured error responses. Drizzle ORM is used for type-safe database interactions with Neon serverless PostgreSQL, employing a schema-first design and Zod for runtime validation.

### Data Storage
The project uses PostgreSQL (Neon serverless) with a schema including `users`, `groups`, `group_members`, `payments`, `payouts`, `messages`, `notifications`, `video_meetings`, and `sessions` tables. Drizzle Kit manages migrations, and the schema is designed for type inference and compile-time safety. Key features include the tracking of group definitions, member roles, payment records, payout distributions, real-time messaging, notifications, video meetings, and user sessions.

### UI/UX Decisions
The application features a 4-step wizard for group creation with digital agreement acceptance, flexible payout method selection (Fixed Rotation, Random Draw, Bidding), and an optional banker rotation toggle. Invitation acceptance also includes digital agreement review. Mobile responsiveness has been prioritized across all pages with optimized grid layouts, touch targets, and typography adjustments. The design incorporates a custom Jamaican-inspired color palette, Inter and Space Grotesk fonts, and accessibility-first components.

### Feature Specifications
Key features include:
- **Group Management**: Creation and management of pardner groups with detailed configurations, including end dates, payout methods, and banker rotation.
- **Invitation System**: Comprehensive workflow for inviting members, accepting/declining invitations, and managing multi-group memberships.
- **Digital Agreements**: Enforced agreement acceptance for both group creators and invited members for transparency and legal compliance.
- **Financial Tracking**: Contribution tracking, automated reminders, and flexible payout scheduling.
- **User Profiles**: Displays trust scores, participation metrics, and group history.
- **Dashboard & Groups Pages**: Unified view of all user groups (created and joined) with search and filtering capabilities.
- **Activity Page**: Displays payment statistics, total contributions, pending payments, and a payment history timeline.
- **Payout Calendar**: Dynamic generation of payout schedules based on group settings, showing progressive status and upcoming payouts.
- **In-App Messaging**: Real-time group chat with WebSocket integration, separate channels for messages and creator-only announcements, profile avatars, and auto-scroll functionality.
- **Notification Center**: Complete in-app notification system with navbar bell (unread badge), popover dropdown, and dedicated /notifications page. Includes Lucide icons for visual distinction, unread/read segmentation, mark-as-read functionality, and navigation to action URLs. Critical backend fix ensures group creators are automatically added as members for proper notification fan-out.
- **Video Meetings**: Complete video meeting scheduling and management with type-safe date handling, platform-agnostic URLs, status-based grouping, and automatic notifications to group members.
- **Security Model**: Robust authorization checks ensure users can only access groups they own or are members of, preventing unauthorized data exposure and ensuring data integrity. Creator-only restrictions enforced for announcements and sensitive operations.

## External Dependencies

- **Cloud Infrastructure**: Replit hosting, Neon serverless PostgreSQL.
- **Authentication**: Replit OIDC provider for user authentication, Passport.js, express-session, connect-pg-simple.
- **Development Tools**: Vite, Drizzle Kit, ESBuild, TypeScript.
- **Design System**: Shadcn/ui, Radix UI, Tailwind CSS, Google Fonts (Inter, Space Grotesk).
- **Planned Integrations**: PayPal, Venmo, Cash App, Zelle, bank transfers (for payments).
- **Note on SMS/Email**: Twilio SMS integration was considered but user opted for in-app notifications only. SMS reminders can be added later if needed.