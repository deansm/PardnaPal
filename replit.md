# Pardner - Jamaican Savings Circle Management App

## Overview

Pardner is a mobile-first web application for managing Jamaican-style pardner groups (Rotating Savings and Credit Associations/ROSCAs). The platform facilitates secure, transparent money pooling among trusted friends and family, with features for contribution tracking, automated reminders, and flexible payout scheduling. Built with a focus on cultural relevance and financial trust-building, the app supports multiple concurrent groups and provides comprehensive financial oversight.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes (November 10, 2025)

### Complete Invitation Workflow Implementation
Successfully implemented and tested the complete user invitation and multi-group membership system:

**Backend Implementation (Phase 1):**
1. **Extended Database Schema**: Added user_profiles, invitations, member_metrics, and payment_events tables with proper constraints and indexes
2. **Storage Interface**: Implemented 30+ new methods for profiles, invitations, metrics, and payment events
3. **API Routes**: Created comprehensive REST endpoints for:
   - User profiles (GET/PATCH /api/profile/me)
   - Invitations (GET /api/invitations, POST /api/groups/:id/invitations, POST /api/invitations/:id/accept, POST /api/invitations/:id/decline)
   - Metrics (GET /api/users/me/metrics with "me" alias support)
   - Multi-group access (GET /api/my-groups returns all groups user created OR is member of)

**Frontend Implementation:**
1. **User Profile Page**: Displays trust scores, participation metrics (groups joined/created, on-time payment rate, total contributions), and group history
2. **Invitations Page**: Lists pending invitations with accept/decline actions, proper cache invalidation
3. **Enhanced Dashboard**: Shows ALL user groups (created + member of) instead of just owned groups
4. **Updated InviteMemberDialog**: Creates real invitation records instead of direct member additions
5. **Navigation Integration**: Added invitations link in Navbar with clickable avatar access

**Security Fixes:**
- Profile PATCH endpoint explicitly omits userId from updates to prevent user ID hijacking
- Metrics endpoint handles "me" as alias for current user's ID to prevent 403 errors

**Cache Invalidation Strategy:**
- Sending invitations: invalidates ["/api/invitations"], ["/api/groups", groupId, "invitations"]
- Accepting invitations: invalidates ["/api/invitations"], ["/api/my-groups"], ["/api/dashboard/stats"], ["/api/groups", groupId], ["/api/groups", groupId, "members"]
- Declining invitations: invalidates ["/api/invitations"]

**End-to-End Testing Results:**
- ✅ Group creation flow verified
- ✅ Invitation sending flow verified
- ✅ Invitation acceptance flow verified
- ✅ Dashboard updates immediately after invitation acceptance
- ✅ Group details page shows new members without manual refresh
- ✅ Profile page displays correct metrics
- ✅ All cache invalidations work correctly
- ✅ Multi-user flows tested with OIDC auth switching

**Database Design:**
- invitations table enforces at least one contact method (email OR phone)
- member_metrics has unique index on (userId, groupId) to prevent duplicates
- All tables properly reference users and groups with foreign keys
- Invitation status tracked: pending → accepted/declined/expired

### Mobile Responsiveness Improvements
Comprehensive mobile optimization across all pages to ensure excellent user experience on mobile devices (tested on iPhone 12 viewport: 390x844):

**Grid Layout Optimizations:**
- Stats cards: Changed from `md:grid-cols-2 lg:grid-cols-4` to `grid-cols-2 lg:grid-cols-4` for consistent 2-column mobile layout
- Group/member cards: Standardized to `sm:grid-cols-2 lg:grid-cols-3` for proper single-column mobile, 2-column tablet, 3-column desktop
- Hero features: Updated to `grid-cols-1 sm:grid-cols-3` to stack features vertically on mobile
- Reduced gaps: Changed from `gap-4` or `gap-6` to `gap-3 sm:gap-4` for tighter mobile spacing

**Touch Target Improvements:**
- Icon sizes: Reduced to `h-3 w-3 sm:h-4 sm:w-4` for better mobile proportions
- Form step indicators: Optimized to `h-8 w-8 sm:h-10 sm:w-10` for mobile-friendly touch targets
- Buttons: Added `w-full sm:w-auto` for full-width mobile buttons that adapt to desktop

**Typography Adjustments:**
- Card titles: Reduced to `text-xs sm:text-sm` for mobile readability
- Stat values: Scaled to `text-xl sm:text-2xl` to prevent overflow on small screens
- Tab labels: Sized to `text-xs sm:text-sm` for compact mobile tabs
- Hero headings: Responsive sizing with proper breakpoints

**Layout Refinements:**
- Tabs: Full-width on mobile with `w-full grid grid-cols-3`
- Header sections: Flex-column on mobile, flex-row on desktop using `flex-col sm:flex-row`
- Stat card labels: Shortened text on mobile (e.g., "Contributed" vs "Total Contributed")
- Icon containers: Added `flex-shrink-0` to prevent icon compression
- Text truncation: Added `truncate` class where needed to prevent overflow

**Pages Optimized:**
1. Landing page (Hero.tsx) - Responsive grid and CTAs
2. Dashboard (Dashboard.tsx, DashboardStats.tsx) - Stats cards and group grid
3. Create Group (CreateGroup.tsx) - Multi-step form wizard
4. Group Details (GroupDetails.tsx) - Stats cards, tabs, member cards, payout calendar
5. Groups (Groups.tsx) - Search, filters, and group cards grid
6. Activity (Activity.tsx) - Stats cards and payment timeline

**Testing Results:**
- End-to-end mobile testing passed on iPhone 12 viewport
- All grids adapt properly to mobile breakpoints
- Touch targets meet accessibility standards
- No layout overflow or clipping issues
- All interactive elements accessible on mobile devices

## Recent Changes (November 9, 2025)

### Security Fixes
1. **Authorization on Member Routes**: Added group ownership verification to GET/POST `/api/groups/:id/members` - now checks if user owns the group before allowing access
2. **Authorization on Payment Routes**: Added group ownership verification to GET `/api/groups/:id/payments` and POST `/api/payments` - prevents cross-tenant data access
3. **Payment Update Security**: Created dedicated `updatePaymentSchema` that excludes `groupId` and `memberId` fields to prevent mass-assignment attacks and payment reassignment
4. **Payment Patch Authorization**: PATCH `/api/payments/:id` now verifies group ownership before allowing updates

### Bug Fixes
1. **API Request Parameter Order**: Fixed `apiRequest` call in CreateGroup.tsx - was calling `apiRequest(url, method, data)` instead of correct order `apiRequest(method, url, data)`
2. **Date Validation**: Updated `insertGroupSchema` to use `z.coerce.date()` for `startDate` and `endDate` fields to properly accept ISO date strings from frontend
3. **Storage Interface**: Added `getPayment(id)` method to storage interface for fetching individual payments
4. **Landing Page CTA 404 Error**: Fixed "Get Started Free" buttons in Hero and LandingPage components - changed from navigating to `/dashboard` (causing 404 for unauthenticated users) to redirecting to `/api/login` to initiate Replit Auth flow
5. **Navigation Tab Functionality**: Created separate Groups and Activity pages - all three navigation tabs (Dashboard, Groups, Activity) were pointing to the same Dashboard component, making it appear that navigation wasn't working

### New Features
1. **Groups Page**: Created dedicated Groups.tsx page with search functionality and status filtering (all/active/completed/paused) to view and manage all pardner groups
2. **Activity Page**: Created dedicated Activity.tsx page displaying payment statistics, total contributions, pending payments, and payment history timeline with group filtering
3. **Invite Member Dialog**: Created InviteMemberDialog component that allows group owners to invite members with name (required), email (optional), and phone (optional). Dialog validates capacity and prevents invites when group is full
4. **Real Data in Group Details**: Updated GroupDetails page to fetch real group and member data from API instead of using mock data. Shows accurate member counts and group information
5. **Payout Calendar**: Implemented dynamic payout schedule generation that:
   - Calculates payout dates based on group start date and payment frequency (weekly, bi-weekly, monthly)
   - Assigns payouts to members in rotation order based on position
   - Shows only confirmed members (no duplicates when roster is partial)
   - Displays progressive status banners ("X of Y spots filled" vs "Roster complete!")
   - Auto-expands as new members join
   - Respects group end date boundary
   - Marks past payouts as completed and identifies next upcoming payout
   - Payout amounts remain anchored to totalMembers (handAmount × totalMembers)

### Security Model
- All group/member/payment routes verify that `req.user.claims.sub` matches `group.createdById`
- Returns 403 Forbidden if user doesn't own the group
- Returns 404 if resource doesn't exist
- All write operations validated with Zod schemas before database operations
- Payment updates cannot change `groupId` or `memberId` to prevent data integrity issues

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool and development server.

**UI Component System**: Shadcn/ui component library (New York style) with Radix UI primitives for accessibility. Components are customizable through Tailwind CSS with support for light/dark themes via CSS variables.

**Routing**: Wouter for client-side routing, providing a lightweight alternative to React Router.

**State Management**: 
- TanStack Query (React Query) for server state management with custom query client configuration
- React hooks for local component state
- Query invalidation patterns for cache management after mutations

**Styling Approach**:
- Tailwind CSS with custom design tokens following Material Design principles adapted for fintech
- Custom color system using HSL values with CSS variables for theming
- Typography: Inter (primary) and Space Grotesk (accent) from Google Fonts
- Mobile-first responsive design with specific breakpoints (md: 768px, lg: 1024px)
- Custom utility classes for elevation effects (hover-elevate, active-elevate-2)

**Form Handling**: React Hook Form with Zod schema validation via @hookform/resolvers for type-safe form management.

### Backend Architecture

**Server Framework**: Express.js running on Node.js with TypeScript.

**Authentication**: 
- OpenID Connect (OIDC) integration with Replit Auth
- Passport.js for authentication strategy implementation
- Session-based authentication using express-session with PostgreSQL session store
- Session persistence with 7-day TTL
- Token refresh mechanism for maintaining user sessions

**API Design**:
- RESTful endpoints under `/api` prefix
- Authentication middleware (`isAuthenticated`) protecting all data routes
- User context injection via Passport (req.user.claims.sub for user ID)
- Structured error responses with HTTP status codes
- Request logging middleware for API endpoints

**Database Layer**:
- Drizzle ORM for type-safe database operations
- Neon serverless PostgreSQL adapter for connection pooling
- WebSocket-based connections for serverless compatibility
- Schema-first design with Zod integration for runtime validation

### Data Storage

**Database**: PostgreSQL (via Neon serverless) with the following schema structure:

**Core Tables**:
- `users`: User profiles with email, name, and profile image (Replit Auth integration)
- `groups`: Pardner group definitions with contribution amounts, frequency, member count, dates, status, and payout method
- `group_members`: Join table linking users to groups with role assignments (banker/member) and status tracking
- `payments`: Payment records with amounts, due dates, status (pending/paid/late), and optional transaction metadata
- `payouts`: Payout distribution records with recipient, amount, scheduled/actual dates, and status
- `sessions`: Session storage for authentication (connect-pg-simple)

**Indexes**: Session expiration index for efficient cleanup queries.

**Schema Management**: 
- Drizzle Kit for migrations (output to ./migrations)
- Push-based deployment via `db:push` script
- Type inference from schema for compile-time safety

### External Dependencies

**Payment Integrations** (Planned):
- PayPal, Venmo, Cash App, Zelle, bank transfer integrations
- Manual payment recording system as fallback

**Notification Systems** (Planned):
- Push notifications for payment reminders
- SMS notifications via third-party service (TBD)
- Email notifications

**Cloud Infrastructure**:
- Replit hosting environment with integrated development tools
- Neon serverless PostgreSQL for database hosting
- WebSocket support for real-time database connections

**Development Tools**:
- Vite plugins: React, runtime error overlay, Replit-specific plugins (cartographer, dev banner)
- ESBuild for production server bundling
- TypeScript compiler for type checking (noEmit mode)

**Authentication**:
- Replit OIDC provider for user authentication
- Session management via connect-pg-simple with PostgreSQL backing

**Design System**:
- Google Fonts API for Inter and Space Grotesk typography
- Custom Jamaican-inspired color palette with vibrant accents
- Accessibility-first components via Radix UI primitives