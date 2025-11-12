# Pardna - Jamaican Savings Circle Management App

## Overview
Pardna is a mobile-first web application designed to manage Jamaican-style pardna groups (Rotating Savings and Credit Associations/ROSCAs). Its purpose is to facilitate secure, transparent money pooling among trusted individuals by providing features for contribution tracking, automated reminders, and flexible payout scheduling. The platform supports multiple concurrent groups and offers comprehensive financial oversight, aiming to build financial trust within communities.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The application features a 4-step wizard for group creation with digital agreement acceptance, and flexible payout method selection (Fixed Rotation, Random Draw, Bidding). Invitation acceptance also includes digital agreement review. Mobile responsiveness is prioritized with optimized grid layouts, touch targets, and typography. The design incorporates a custom Jamaican-inspired color palette, Inter and Space Grotesk fonts, and accessibility-first components using Shadcn/ui (New York style) with Radix UI and Tailwind CSS.

### Technical Implementations
The frontend is built with React and TypeScript, using Vite for bundling, Wouter for routing, TanStack Query for server state management, and React Hook Form with Zod for form validation. The UI features authentic Jamaican flag colors (Gold #FCD116, Green #009B3A, Black) with PWA capabilities for offline access.

The backend uses Express.js on Node.js with TypeScript. Authentication is managed via OpenID Connect (OIDC) with Replit Auth and Passport.js, using session-based authentication. Drizzle ORM provides type-safe database interactions with Neon serverless PostgreSQL, employing a schema-first design and Zod for runtime validation.

### Feature Specifications
- **Group Management**: Creation and configuration of pardna groups, including end dates, payout methods, and banker rotation.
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
- **Settings Page**: Allows users to update profile information (first name, last name), view account details, manage identity verification, and integrates into both desktop and mobile navigation.
- **Trust & Verification System**: Comprehensive 5-feature trust infrastructure designed to build confidence in pardner groups:
  - **Trust Score Calculation**: Algorithmic scoring (0-100) based on payment punctuality (40%), participation rate (25%), completion rate (20%), community references (10%), with blacklist penalty (-50%). Displayed with visual breakdown showing component metrics, on-time payment percentage, completed groups count, and total references received. Available in full and compact modes across Profile and member views.
  - **Member Verification**: Optional identity verification system for high-value groups. Members can upload government-issued ID, proof of address, and employment verification via URL. Documents are reviewed with approved/rejected/pending status tracking. Verification history displayed with timestamps and rejection reasons. Privacy-protected: users see full details for own verifications, simplified verified badge for others. Integrated into Profile and Settings pages.
  - **Blacklist System**: Community-driven reporting for problematic members. Users can file reports with severity levels (low/medium/high/critical), evidence URLs, and detailed reasons. Reports can flag for platform-wide ban or group-specific warnings. Privacy-filtered display prevents exposure of sensitive reporter information. Resolution tracking included. Integrated into Profile page with active flags visible to all users (limited details), full reporting interface for own profile.
  - **Reference System**: Multi-dimensional peer endorsement system. Members can give references with star ratings (1-5) across four dimensions: overall rating, trustworthiness, communication quality, and reliability. Optional comment text for detailed feedback. Average ratings calculated and displayed with visual breakdown. Self-reference prevention enforced. Reference history shows all received endorsements with timestamps. Integrated into dedicated References tab on Profile page.
  - **Insurance/Guarantee Fund**: Group-level optional insurance pool for default protection. Group creators can configure fund with contribution percentage (% of hand amount per cycle). Fund tracks balance, total contributions, and claim history. Members make contributions with optional notes. Claims can be submitted with amount, reason, and evidence URL. Status workflow: pending → approved/rejected → paid (if approved). Claim approval and fund management restricted to group creators. Fund balance visible to all members, detailed breakdowns in tabbed interface (Overview/Contributions/Claims). Integrated into GroupDetails Insurance tab.
- **Security Model**: Robust authorization checks ensure data integrity and prevent unauthorized access, with creator-only restrictions for sensitive operations. Trust features include privacy filtering (own vs. others' views), verification status checks, and role-based claim approvals.

## External Dependencies

- **Cloud Infrastructure**: Replit hosting, Neon serverless PostgreSQL.
- **Authentication**: Replit OIDC provider, Passport.js, express-session, connect-pg-simple.
- **Development Tools**: Vite, Drizzle Kit, ESBuild, TypeScript.
- **Design System**: Shadcn/ui, Radix UI, Tailwind CSS, Google Fonts.
- **Planned Integrations**: PayPal, Venmo, Cash App, Zelle, bank transfers (for payments).