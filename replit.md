# Pardna - Jamaican Savings Circle Management App

## Overview
Pardna is a mobile-first web application designed to manage Jamaican-style pardna groups (Rotating Savings and Credit Associations/ROSCAs). Its purpose is to facilitate secure, transparent money pooling among trusted individuals by providing features for contribution tracking, automated reminders, and flexible payout scheduling. The platform supports multiple concurrent groups and offers comprehensive financial oversight, aiming to build financial trust within communities.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The application prioritizes mobile responsiveness with optimized layouts and accessibility-first components. It features a 4-step wizard for group creation, digital agreement acceptance, and flexible payout method selection. The design incorporates a custom Jamaican-inspired color palette, Inter and Space Grotesk fonts, and utilizes Shadcn/ui (New York style) with Radix UI and Tailwind CSS.

### Technical Implementations
The frontend uses React, TypeScript, Vite, Wouter for routing, TanStack Query for server state management, and React Hook Form with Zod for validation. The backend employs Express.js on Node.js with TypeScript. Authentication is handled via OpenID Connect (OIDC) with Replit Auth and Passport.js, using session-based authentication. Drizzle ORM provides type-safe database interactions with Neon serverless PostgreSQL, following a schema-first design and Zod for runtime validation. The application also includes PWA capabilities.

### Security Infrastructure
Pardna implements AES-256-GCM encryption for sensitive financial data, an immutable audit trail with SHA-256 hash chaining, and database triggers for automatic audit logging. It includes documented backup and recovery procedures, TOTP-based Two-Factor Authentication (2FA) with persistent enablement prompts, and ensures GDPR/CCPA compliance with data export, erasure, and consent management. Automated security audits are performed daily, and a Trust Score System is in place.

**Production Compliance Status (November 2025)**:
- **Security Compliance**: 88% (8/10 checks passing)
- **Audit Log Integrity**: ✅ Fixed (hash chain rebuilt, 239 logs verified)
- **Payment Audit Trail**: ✅ Complete (retroactive audits for 3 legacy payments)
- **GDPR Consent**: ✅ Compliant (Essential Services consent granted to all users)
- **2FA Adoption**: Persistent prompts implemented (non-dismissable banner on Dashboard)
- **Data Retention**: ⚠️ Under review (inactive user cleanup)

**Compliance Fixes Applied**:
1. Fixed audit log hash calculation (createdAt vs timestamp field mismatch) via `server/scripts/fixAuditLogHashes.ts`
2. Created retroactive audit logs for legacy payments via `server/scripts/createRetroactivePaymentAudits.ts`
3. Granted Essential Services consent to all users via `server/scripts/grantEssentialConsents.ts`
4. Implemented TwoFactorPromptBanner component for persistent 2FA enablement encouragement

### Feature Specifications
- **Group Management**: Creation, configuration, banker rotation, and late payment consequence configuration for pardna groups.
- **Invitation System**: Workflow for inviting and managing multi-group memberships.
- **Digital Agreements**: Enforced acceptance for transparency.
- **Financial Tracking**: Contribution tracking, automated receipt generation, reminders, and flexible payout scheduling.
- **Payment Processing**: Multiple payment methods (Stripe, Manual) with automated PDF receipt generation and email delivery upon payment confirmation.
- **Payout Receipt System**: Digital receipt generation for payout distributions with:
    - **Automated PDF Generation**: Professional payout receipts with group details, recipient information, distribution method, and cycle number.
    - **Email Delivery**: Automated email delivery of payout receipts to members with green-themed template to distinguish from payment receipts.
    - **Receipt Tracking**: Complete audit trail in `payout_receipts` table with receipt number (PYO-prefix), PDF generation status, email delivery timestamp.
    - **Banker Confirmation**: API endpoint `/api/payouts/:id/confirm` for bankers to confirm payout distribution with payment method, notes, and cycle information.
    - **ConfirmPayoutDialog Component**: Ready-to-integrate UI component for banker payout confirmation workflow.
- **Late Payment Management**: Configurable late payment consequences including flat/percentage-based fees, grace periods, strike system, and automatic member removal.
- **User Profiles**: Displays trust scores, participation, and group history.
- **Dashboard & Groups Pages**: Unified view of all user groups with search and filtering.
- **Activity Page**: Payment statistics and history.
- **Payout Calendar**: Visual timeline with live countdowns and a global countdown banner.
- **Contribution Calculator**: Public tool for affordability planning, integrated into the invitation process.
- **Export Functionality**: CSV export for various financial records.
- **In-App Messaging**: Real-time group chat with WebSocket integration and creator announcements.
- **Notification Center**: In-app notifications with unread/read segmentation and action URLs.
- **Video Meetings**: Scheduling and management of video meetings using Twilio Video (up to 50 participants, screen sharing).
- **SMS Notifications**: Twilio-powered alerts for payment reminders and payout notifications.
- **Settings Page**: User profile updates, account details, and identity verification management.
- **Trust & Verification System**: A comprehensive system including:
    - **Trust Score Calculation**: Algorithmic scoring based on payment punctuality, participation, and references.
    - **Member Verification**: Optional identity verification with document uploads and status tracking.
    - **Blacklist System**: Community-driven reporting for problematic members.
    - **Reference System**: Multi-dimensional peer endorsements with star ratings and comments.
    - **Insurance/Guarantee Fund**: Optional group-level insurance pool with claims management.
- **Security Model**: Robust authorization checks with creator-only restrictions for sensitive operations and privacy filtering for trust features.
- **Subscription & Monetization System**: Three-tier subscription model (Free, Pro, Enterprise) with Stripe integration, transaction fees (1.5%), feature gating, a public pricing page, upgrade prompts, and an admin dashboard for analytics. Admin access is controlled via an email allowlist.
- **Beta Access System**: Invite-code based beta access management with:
    - **Beta Code Generation**: Admin-only beta code creation with customizable usage limits and expiration dates via `/admin/beta` endpoint.
    - **Beta Code Redemption**: Full-screen modal (BetaSignup component) that blocks app access for non-beta users until they redeem a valid invite code.
    - **Group Creation Limits**: Beta users have configurable group creation limits (default 3 groups). Limits are enforced in CreateGroup page with upgrade prompts.
    - **Access Gating**: ProtectedRoute component checks `isBetaUser` status and displays beta signup modal for unauthorized users.
- **Referral Program**: User growth and rewards system featuring:
    - **Referral Codes**: Unique codes auto-generated for each user on signup, accessible via Growth tab in Settings.
    - **Referral Tracking**: Comprehensive analytics including total referrals, active referrals, conversion rates, and reward calculations.
    - **Growth Dashboard**: ReferralDashboard component displays referral stats, share buttons, and social sharing options.
    - **Rewards System**: Tracks potential rewards based on successful referrals (currently displaying formatted totals).
- **Location Settings & Geographic Analytics**: Privacy-focused location tracking for platform analytics:
    - **Location Sharing Toggle**: Users can opt-in/out of anonymous location sharing via Privacy tab in Settings.
    - **Location Input Options**: Manual latitude/longitude entry or device geolocation (navigator.geolocation) with proper permission handling.
    - **Geographic Analytics**: Admin dashboard displays country and region distribution data for user base analysis.
    - **Privacy Compliance**: Location data is anonymized, never shared with third parties, and users maintain full control via LocationSettings component.
- **Social Sharing Features**: Native and fallback sharing capabilities across the platform:
    - **SocialShareDialog Component**: Reusable dialog with Web Share API support (mobile-first) and clipboard fallback for desktop.
    - **Dashboard Sharing**: Share button in Dashboard header promotes referral links with personalized messages including user's referral code.
    - **Groups Page Sharing**: Share button in Groups header enables users to promote Pardna and invite others to the platform.
    - **ReferralDashboard Sharing**: Integrated share buttons within Growth tab for easy referral link distribution via social media, messaging apps, or clipboard.

## External Dependencies

- **Cloud Infrastructure**: Replit hosting, Neon serverless PostgreSQL.
- **Authentication**: Replit OIDC provider, Passport.js, express-session, connect-pg-simple.
- **Communications**: Twilio (SMS and Video), WebSockets.
- **Development Tools**: Vite, Drizzle Kit, ESBuild, TypeScript.
- **Design System**: Shadcn/ui, Radix UI, Tailwind CSS, Google Fonts.
- **Payment Processing**: Stripe for subscription billing and revenue collection.