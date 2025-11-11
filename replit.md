# Pardner - Jamaican Savings Circle Management App

## Overview
Pardner is a mobile-first web application designed to manage Jamaican-style pardner groups (Rotating Savings and Credit Associations/ROSCAs). Its purpose is to facilitate secure, transparent money pooling among trusted individuals by providing features for contribution tracking, automated reminders, and flexible payout scheduling. The platform supports multiple concurrent groups and offers comprehensive financial oversight, aiming to build financial trust within communities.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The application features a 4-step wizard for group creation with digital agreement acceptance, and flexible payout method selection (Fixed Rotation, Random Draw, Bidding). Invitation acceptance also includes digital agreement review. Mobile responsiveness is prioritized with optimized grid layouts, touch targets, and typography. The design incorporates a custom Jamaican-inspired color palette, Inter and Space Grotesk fonts, and accessibility-first components using Shadcn/ui (New York style) with Radix UI and Tailwind CSS.

### Technical Implementations
The frontend is built with React and TypeScript, using Vite for bundling, Wouter for routing, TanStack Query for server state management, and React Hook Form with Zod for form validation.

The backend uses Express.js on Node.js with TypeScript. Authentication is managed via OpenID Connect (OIDC) with Replit Auth and Passport.js, using session-based authentication. Drizzle ORM provides type-safe database interactions with Neon serverless PostgreSQL, employing a schema-first design and Zod for runtime validation.

### Feature Specifications
- **Group Management**: Creation and configuration of pardner groups, including end dates, payout methods, and banker rotation.
- **Invitation System**: Workflow for inviting members, accepting/declining invitations, and managing multi-group memberships.
- **Digital Agreements**: Enforced agreement acceptance for transparency and compliance.
- **Financial Tracking**: Contribution tracking, automated reminders, and flexible payout scheduling.
- **User Profiles**: Displays trust scores, participation metrics, and group history.
- **Dashboard & Groups Pages**: Unified view of all user groups with search and filtering.
- **Activity Page**: Displays payment statistics, total contributions, and payment history.
- **Payout Calendar**: Enhanced visual timeline with dual-view toggle (timeline/calendar grid), global countdown banner, live countdown timers (60-second updates), per-member countdown badges, and mobile-responsive design. Includes NextPayoutWidget on dashboard showing next payout across all groups with live countdown and click-to-navigate functionality.
- **Contribution Calculator**: Public affordability planning tool at `/calculator` for exploring different group scenarios. Integrated into AcceptInvitationDialog with tabbed interface showing personalized financial breakdown before joining. Shows per-cycle costs, total commitment, monthly budget impact, payout timing, and net-zero messaging with educational content about ROSCAs vs. savings/loans.
- **Export Functionality**: CSV export capabilities for financial records including group summaries, member rosters, payout schedules, payment history, and all-groups list. Export buttons integrated into GroupDetails and Groups pages with dropdown menus for different export types.
- **In-App Messaging**: Real-time group chat with WebSocket integration, separate channels for messages and creator-only announcements, and profile avatars.
- **Notification Center**: In-app notification system with a navbar bell, popover dropdown, and dedicated full-page view with back button navigation. Features unread/read segmentation, mark-as-read functionality, and navigation to action URLs. Includes a critical fix to auto-add group creators as members for proper notification fan-out.
- **Video Meetings**: Scheduling and management of video meetings with type-safe date handling, platform-agnostic URLs, status-based grouping, and automatic notifications.
- **Settings Page**: Allows users to update profile information (first name, last name), view account details, and integrates into both desktop and mobile navigation.
- **Security Model**: Robust authorization checks ensure data integrity and prevent unauthorized access, with creator-only restrictions for sensitive operations.

## External Dependencies

- **Cloud Infrastructure**: Replit hosting, Neon serverless PostgreSQL.
- **Authentication**: Replit OIDC provider, Passport.js, express-session, connect-pg-simple.
- **Development Tools**: Vite, Drizzle Kit, ESBuild, TypeScript.
- **Design System**: Shadcn/ui, Radix UI, Tailwind CSS, Google Fonts.
- **Planned Integrations**: PayPal, Venmo, Cash App, Zelle, bank transfers (for payments).