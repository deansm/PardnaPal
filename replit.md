# Pardner - Jamaican Savings Circle Management App

## Overview
Pardner is a mobile-first web application designed to manage Jamaican-style pardner groups (Rotating Savings and Credit Associations/ROSCAs). The platform aims to facilitate secure, transparent money pooling among trusted individuals by providing features for contribution tracking, automated reminders, and flexible payout scheduling. It supports multiple concurrent groups and offers comprehensive financial oversight, focusing on cultural relevance and building financial trust within communities.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Changes (November 10, 2025)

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
The project uses PostgreSQL (Neon serverless) with a schema including `users`, `groups`, `group_members`, `payments`, `payouts`, and `sessions` tables. Drizzle Kit manages migrations, and the schema is designed for type inference and compile-time safety. Key features include the tracking of group definitions, member roles, payment records, payout distributions, and user sessions.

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
- **Security Model**: Robust authorization checks ensure users can only access groups they own or are members of, preventing unauthorized data exposure and ensuring data integrity.

## External Dependencies

- **Cloud Infrastructure**: Replit hosting, Neon serverless PostgreSQL.
- **Authentication**: Replit OIDC provider for user authentication, Passport.js, express-session, connect-pg-simple.
- **Development Tools**: Vite, Drizzle Kit, ESBuild, TypeScript.
- **Design System**: Shadcn/ui, Radix UI, Tailwind CSS, Google Fonts (Inter, Space Grotesk).
- **Planned Integrations**: PayPal, Venmo, Cash App, Zelle, bank transfers (for payments); third-party services for SMS and email notifications.