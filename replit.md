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

### Security Infrastructure
- **Encryption Service**: AES-256-GCM encryption for sensitive financial data with master key management (ENCRYPTION_MASTER_KEY required)
- **Audit Logging**: Immutable audit trail with SHA-256 hash chaining for tamper detection, capturing all financial transactions and user actions
- **Database Triggers**: Automatic audit logging for payments, payouts, and insurance operations with hash chain integrity
- **Backup & Recovery**: Documented procedures with RPO of 1 hour and RTO of 4 hours, including disaster recovery scenarios
- **Two-Factor Authentication (2FA)**: TOTP-based authentication with QR codes, backup codes, and encrypted secret storage
- **GDPR/CCPA Compliance**: Full data export (ZIP), right to erasure (anonymize/delete), data transparency, and user privacy rights
- **Consent Management**: Purpose-based consent tracking with history, required/optional categories, and compliance monitoring
- **Automated Security Audits**: Daily security checks at 3 AM with comprehensive metrics, vulnerability detection, and compliance scoring (63% current compliance)
- **Trust Score System**: Bug fixed, now properly calculates scores based on payment history, references, and participation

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
- **Video Meetings**: Scheduling and management of video meetings with type-safe date handling, platform-agnostic URLs, status-based grouping, and automatic notifications. Integrated with Twilio Video for multi-participant calls (up to 50), screen sharing, and secure room creation.
- **SMS Notifications**: Twilio-powered SMS alerts for payment reminders, late payment notifications, and payout reminders. Users opt-in via Settings with phone number masking for privacy.
- **Settings Page**: Allows users to update profile information (first name, last name), view account details, manage identity verification, and integrates into both desktop and mobile navigation.
- **Trust & Verification System**: Comprehensive 5-feature trust infrastructure designed to build confidence in pardner groups:
  - **Trust Score Calculation**: Algorithmic scoring (0-100) based on payment punctuality (40%), participation rate (25%), completion rate (20%), community references (10%), with blacklist penalty (-50%). Displayed with visual breakdown showing component metrics, on-time payment percentage, completed groups count, and total references received. Available in full and compact modes across Profile and member views.
  - **Member Verification**: Optional identity verification system for high-value groups. Members can upload government-issued ID, proof of address, and employment verification via URL. Documents are reviewed with approved/rejected/pending status tracking. Verification history displayed with timestamps and rejection reasons. Privacy-protected: users see full details for own verifications, simplified verified badge for others. Integrated into Profile and Settings pages.
  - **Blacklist System**: Community-driven reporting for problematic members. Users can file reports with severity levels (low/medium/high/critical), evidence URLs, and detailed reasons. Reports can flag for platform-wide ban or group-specific warnings. Privacy-filtered display prevents exposure of sensitive reporter information. Resolution tracking included. Integrated into Profile page with active flags visible to all users (limited details), full reporting interface for own profile.
  - **Reference System**: Multi-dimensional peer endorsement system. Members can give references with star ratings (1-5) across four dimensions: overall rating, trustworthiness, communication quality, and reliability. Optional comment text for detailed feedback. Average ratings calculated and displayed with visual breakdown. Self-reference prevention enforced. Reference history shows all received endorsements with timestamps. Integrated into dedicated References tab on Profile page.
  - **Insurance/Guarantee Fund**: Group-level optional insurance pool for default protection. Group creators can configure fund with contribution percentage (% of hand amount per cycle). Fund tracks balance, total contributions, and claim history. Members make contributions with optional notes. Claims can be submitted with amount, reason, and evidence URL. Status workflow: pending → approved/rejected → paid (if approved). Claim approval and fund management restricted to group creators. Fund balance visible to all members, detailed breakdowns in tabbed interface (Overview/Contributions/Claims). Integrated into GroupDetails Insurance tab.
- **Security Model**: Robust authorization checks ensure data integrity and prevent unauthorized access, with creator-only restrictions for sensitive operations. Trust features include privacy filtering (own vs. others' views), verification status checks, and role-based claim approvals.

## Communication Infrastructure

### Implemented Communication Tools
1. **In-App Messaging** ✓ - WebSocket real-time chat with separate channels for regular messages and banker announcements
2. **Announcement System** ✓ - Creator-only broadcast channel for important group updates
3. **Automated Reminders** ✓ - Hourly cron job checking for:
   - Upcoming contribution deadlines (2 days before)
   - Missed payments (overdue alerts)
   - Payout distributions (3 days before)
   - Cycle completion notifications
4. **Video Call Integration** ✓ - Twilio Video with up to 50 participants, screen sharing, and secure room access
5. **Push Notifications** (partial) - SMS notifications via Twilio for critical events, native mobile push not implemented

## Financial Tools

### Implemented Features
1. **Contribution Calculator** ✓ - Affordability estimator with monthly budget impact analysis
2. **Payout Schedule Calendar** ✓ - Visual timeline with live countdown timers
3. **Emergency Fund** ✓ - Optional insurance pool with claims management
4. **Financial Projections** (partial) - Basic calculations in contribution calculator
5. **Export Financial Data** ✓ - CSV export for all financial records, PDF export not implemented

## Security Features

### Application Security
1. **Secure API** ✓ - OIDC authentication with Passport.js, session-based auth, isAuthenticated middleware on all protected routes
2. **Database Encryption** ✓ - AES-256-GCM encryption service for sensitive fields (requires ENCRYPTION_MASTER_KEY)
3. **Automated Scheduling** ✓ - Cron jobs for reminders running every hour
4. **Payment Gateway** (pending) - Stripe integration prepared but not activated (requires API keys)
5. **Audit Logging** ✓ - Comprehensive immutable audit trail with hash chaining
6. **Backup & Recovery** ✓ - Documented procedures with Neon PITR, RPO 1hr/RTO 4hrs

### Database Security
- Hash-chained audit logs preventing tampering
- Database triggers for automatic audit logging
- Encryption keys table for key rotation support
- Role-based access controls on sensitive operations

## External Dependencies

- **Cloud Infrastructure**: Replit hosting, Neon serverless PostgreSQL.
- **Authentication**: Replit OIDC provider, Passport.js, express-session, connect-pg-simple.
- **Communications**: Twilio (SMS and Video), WebSockets (real-time messaging).
- **Development Tools**: Vite, Drizzle Kit, ESBuild, TypeScript.
- **Design System**: Shadcn/ui, Radix UI, Tailwind CSS, Google Fonts.
- **Planned Integrations**: Stripe (payment processing ready but not activated), native mobile push notifications.

## Recent Updates (November 2024)

### Security Updates
- Added comprehensive audit logging system with tamper-proof hash chaining
- Implemented AES-256-GCM encryption for sensitive financial data
- Created database triggers for automatic audit trail
- Documented backup and disaster recovery procedures
- Fixed audit trigger hash population issue
- Required ENCRYPTION_MASTER_KEY for production security

### Legal Compliance Implementation
- **Age Verification**: Users must be 18+ years old to use the platform
- **Terms of Service**: Comprehensive legal document with user agreements, financial disclaimers, and liability limitations (v1.0)
- **Privacy Policy**: Detailed privacy document covering data collection, GDPR/CCPA rights, and security measures (v1.0)
- **Compliance Onboarding**: Multi-step wizard that gates financial features until legal requirements are met
- **AML Monitoring**: Automatic Anti-Money Laundering reviews triggered for groups exceeding $10,000 total value
- **Legal Agreement Tracking**: Database tracking of ToS/Privacy Policy acceptance with versioning support
- **Financial Risk Disclaimers**: Clear warnings about ROSCA risks, non-FDIC insured funds, and member accountability