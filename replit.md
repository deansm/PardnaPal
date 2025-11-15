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
Pardna implements AES-256-GCM encryption for sensitive financial data, an immutable audit trail with SHA-256 hash chaining, and database triggers for automatic audit logging. It includes documented backup and recovery procedures, TOTP-based Two-Factor Authentication (2FA), and ensures GDPR/CCPA compliance with data export, erasure, and consent management. Automated security audits are performed daily, and a Trust Score System is in place.

### Feature Specifications
- **Group Management**: Creation, configuration, and banker rotation for pardna groups.
- **Invitation System**: Workflow for inviting and managing multi-group memberships.
- **Digital Agreements**: Enforced acceptance for transparency.
- **Financial Tracking**: Contribution tracking, reminders, and flexible payout scheduling.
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

## External Dependencies

- **Cloud Infrastructure**: Replit hosting, Neon serverless PostgreSQL.
- **Authentication**: Replit OIDC provider, Passport.js, express-session, connect-pg-simple.
- **Communications**: Twilio (SMS and Video), WebSockets.
- **Development Tools**: Vite, Drizzle Kit, ESBuild, TypeScript.
- **Design System**: Shadcn/ui, Radix UI, Tailwind CSS, Google Fonts.
- **Payment Processing**: Stripe for subscription billing and revenue collection.