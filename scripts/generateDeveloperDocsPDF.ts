import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

const outputPath = path.join(process.cwd(), 'Pardna_Developer_Documentation.pdf');

// Pardna brand colors
const COLORS = {
  gold: '#FCD116',
  green: '#009B3A',
  darkGreen: '#006B2A',
  black: '#000000',
  gray: '#666666',
  lightGray: '#999999',
  white: '#FFFFFF',
  codeGray: '#F5F5F5',
};

const doc = new PDFDocument({
  size: 'LETTER',
  margins: { top: 50, bottom: 50, left: 60, right: 60 }
});

doc.pipe(fs.createWriteStream(outputPath));

// Helper function for section headers
function addSectionHeader(title: string) {
  doc.fillColor(COLORS.green)
     .fontSize(18)
     .font('Helvetica-Bold')
     .text(title);
  doc.moveDown(0.5);
}

// Helper function for subsection headers
function addSubsectionHeader(title: string) {
  doc.fillColor(COLORS.darkGreen)
     .fontSize(14)
     .font('Helvetica-Bold')
     .text(title);
  doc.moveDown(0.3);
}

// Helper function for code blocks
function addCodeBlock(code: string) {
  const codeY = doc.y;
  doc.roundedRect(60, codeY, 480, 15 + (code.split('\n').length * 11), 3)
     .fillAndStroke(COLORS.codeGray, '#DDDDDD');
  
  doc.fillColor(COLORS.black)
     .fontSize(9)
     .font('Courier')
     .text(code, 70, codeY + 8);
  
  doc.moveDown(code.split('\n').length * 0.15);
}

// Cover Page
doc.fillColor(COLORS.green)
   .fontSize(36)
   .font('Helvetica-Bold')
   .text('PARDNA', { align: 'center' });

doc.moveDown(0.5);
doc.fillColor(COLORS.gold)
   .fontSize(14)
   .font('Helvetica')
   .text('Jamaican Savings Circle Management', { align: 'center' });

doc.moveDown(2.5);

doc.fillColor(COLORS.black)
   .fontSize(28)
   .font('Helvetica-Bold')
   .text('Developer Documentation', { align: 'center' });

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(12)
   .font('Helvetica')
   .text('Technical Architecture & API Reference', { align: 'center' });

doc.moveDown(3);

// Version info box
const boxY = doc.y;
doc.roundedRect(100, boxY, 400, 100, 5)
   .fillAndStroke(COLORS.green, COLORS.green);

doc.fillColor(COLORS.white)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Version: 1.0 (Week 1-2)', 110, boxY + 15)
   .font('Helvetica')
   .text('Target: Production-ready ROSCA app', 110, boxY + 35)
   .text('Stack: React + TypeScript + Express + PostgreSQL', 110, boxY + 55)
   .text('Last Updated: November 2025', 110, boxY + 75);

doc.moveDown(5);

doc.fillColor(COLORS.lightGray)
   .fontSize(9)
   .font('Helvetica-Oblique')
   .text('This document contains comprehensive technical specifications,', { align: 'center' })
   .text('API endpoints, database schemas, and architecture details.', { align: 'center' });

// Page 2 - Table of Contents
doc.addPage();
addSectionHeader('Table of Contents');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica');

const contents = [
  { section: '1', title: 'System Overview', page: 3 },
  { section: '2', title: 'Technology Stack', page: 4 },
  { section: '3', title: 'Architecture', page: 5 },
  { section: '4', title: 'Database Schema', page: 7 },
  { section: '5', title: 'Authentication & Authorization', page: 10 },
  { section: '6', title: 'API Endpoints', page: 12 },
  { section: '7', title: 'Payment Processing (Stripe)', page: 18 },
  { section: '8', title: 'SMS Notifications (Twilio)', page: 20 },
  { section: '9', title: 'Receipt Generation & Email', page: 21 },
  { section: '10', title: 'Security Infrastructure', page: 22 },
  { section: '11', title: 'Beta Access System', page: 24 },
  { section: '12', title: 'Subscription & Monetization', page: 25 },
  { section: '13', title: 'Trust & Verification System', page: 26 },
  { section: '14', title: 'Feature Specifications', page: 27 },
  { section: '15', title: 'Development Guidelines', page: 30 },
  { section: '16', title: 'Testing & QA', page: 31 },
  { section: '17', title: 'Deployment & DevOps', page: 32 },
];

contents.forEach(item => {
  doc.text(`${item.section}. ${item.title}`, 80)
     .text(`${item.page}`, 500, doc.y - 11, { align: 'right' });
  doc.moveDown(0.4);
});

// Page 3 - System Overview
doc.addPage();
addSectionHeader('1. System Overview');

doc.fillColor(COLORS.black)
   .fontSize(11)
   .font('Helvetica')
   .text('Pardna is a production-ready, mobile-first web application designed to manage Jamaican-style pardna groups (ROSCAs - Rotating Savings and Credit Associations).');

doc.moveDown(1);

addSubsectionHeader('Purpose');
doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('Facilitate secure, transparent money pooling among trusted individuals with:');

doc.moveDown(0.3);
doc.list([
  'Contribution tracking with automated reminders',
  'Flexible payout scheduling and management',
  'Multiple concurrent group support',
  'Comprehensive financial oversight',
  'Community trust building through verification'
], { bulletRadius: 2 });

doc.moveDown(1);

addSubsectionHeader('Key Metrics');
doc.fontSize(10)
   .font('Helvetica')
   .text('Week 1-2 Target: 10-50 beta users');
doc.text('Group Size: 2-20 members per pardna');
doc.text('Payment Frequency: Weekly, bi-weekly, or monthly');
doc.text('Payment Methods: Stripe (cards) + Manual (cash/transfer)');

doc.moveDown(1);

addSubsectionHeader('Design Philosophy');
doc.list([
  'Mobile-first responsive design',
  'Accessibility-first components (Radix UI)',
  'Progressive Web App (PWA) capabilities',
  'Jamaican cultural authenticity (flag colors: #FCD116, #009B3A)'
], { bulletRadius: 2 });

// Page 4 - Technology Stack
doc.addPage();
addSectionHeader('2. Technology Stack');

addSubsectionHeader('Frontend');
doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• React 18 with TypeScript');
doc.text('• Vite (build tool & dev server)');
doc.text('• Wouter (lightweight routing)');
doc.text('• TanStack Query v5 (server state management)');
doc.text('• React Hook Form + Zod (form validation)');
doc.text('• Shadcn/ui + Radix UI (component library)');
doc.text('• Tailwind CSS (styling)');
doc.text('• Framer Motion (animations)');

doc.moveDown(1);

addSubsectionHeader('Backend');
doc.text('• Express.js (Node.js framework)');
doc.text('• TypeScript (type safety)');
doc.text('• Passport.js (authentication middleware)');
doc.text('• OpenID Connect (OIDC) via Replit Auth');
doc.text('• Express-session (session management)');

doc.moveDown(1);

addSubsectionHeader('Database');
doc.text('• PostgreSQL (Neon serverless)');
doc.text('• Drizzle ORM (type-safe queries)');
doc.text('• Drizzle-Zod (runtime validation)');
doc.text('• Connect-pg-simple (session store)');

doc.moveDown(1);

addSubsectionHeader('External Services');
doc.text('• Stripe (payment processing & subscriptions)');
doc.text('• Twilio (SMS notifications & video meetings)');
doc.text('• Nodemailer (email delivery for receipts)');
doc.text('• PDFKit (receipt PDF generation)');

doc.moveDown(1);

addSubsectionHeader('Security');
doc.text('• AES-256-GCM encryption (sensitive data)');
doc.text('• SHA-256 hash chaining (audit trail)');
doc.text('• TOTP-based 2FA (Speakeasy)');
doc.text('• QR code generation (2FA setup)');

doc.moveDown(1);

addSubsectionHeader('Development Tools');
doc.text('• ESBuild (fast bundling)');
doc.text('• Drizzle Kit (schema migrations)');
doc.text('• TSX (TypeScript execution)');

// Page 5 - Architecture
doc.addPage();
addSectionHeader('3. Architecture');

addSubsectionHeader('Application Structure');

addCodeBlock(`pardna/
├── client/               # Frontend React application
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Route components
│   │   ├── lib/         # Utilities & query client
│   │   └── App.tsx      # Route configuration
├── server/              # Backend Express application
│   ├── routes.ts        # Main API routes
│   ├── subscriptionRoutes.ts  # Stripe webhooks
│   ├── storage.ts       # Database abstraction layer
│   ├── auth.ts          # OIDC authentication
│   ├── twilio.ts        # SMS & video services
│   ├── receiptService.ts # PDF generation
│   ├── encryptionService.ts  # AES-256 encryption
│   └── scripts/         # Database maintenance scripts
├── shared/
│   └── schema.ts        # Shared TypeScript types
└── db/
    └── schema.ts        # Drizzle database schema`);

doc.moveDown(1);

addSubsectionHeader('Request Flow');
doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('1. Client makes authenticated request');
doc.text('2. Express middleware checks session');
doc.text('3. Route handler validates request (Zod)');
doc.text('4. Storage layer interacts with database (Drizzle)');
doc.text('5. Business logic processes data');
doc.text('6. Response sent to client (JSON)');
doc.text('7. TanStack Query caches & updates UI');

doc.moveDown(1);

addSubsectionHeader('Data Flow Patterns');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('Schema-First Design:');
doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('1. Define database schema (db/schema.ts)');
doc.text('2. Generate Zod schemas (createInsertSchema)');
doc.text('3. Infer TypeScript types from schemas');
doc.text('4. Share types between frontend & backend');

doc.moveDown(0.8);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('State Management:');
doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Server state: TanStack Query (caching, invalidation)');
doc.text('• Local state: React useState/useReducer');
doc.text('• Form state: React Hook Form');
doc.text('• Session state: Express-session + PostgreSQL');

// Page 6 - Architecture (continued)
doc.addPage();

addSubsectionHeader('Security Layers');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('Layer 1: Authentication (OIDC)');
doc.text('  └─ Replit Auth → Passport.js → Express Session');

doc.moveDown(0.3);
doc.text('Layer 2: Authorization (Role-based)');
doc.text('  └─ isAuthenticated → isGroupMember → isCreator/Banker');

doc.moveDown(0.3);
doc.text('Layer 3: Data Encryption');
doc.text('  └─ AES-256-GCM for sensitive fields (encryptionService)');

doc.moveDown(0.3);
doc.text('Layer 4: Audit Trail');
doc.text('  └─ SHA-256 hash chain for immutability');

doc.moveDown(0.3);
doc.text('Layer 5: Input Validation');
doc.text('  └─ Zod schemas validate all inputs');

doc.moveDown(1);

addSubsectionHeader('Scalability Considerations');

doc.list([
  'Neon serverless PostgreSQL (auto-scaling)',
  'Stateless backend (horizontal scaling)',
  'Session store in database (multi-instance support)',
  'TanStack Query caching (reduced API calls)',
  'Optimistic updates (perceived performance)',
  'Database indexes on frequently queried columns'
], { bulletRadius: 2 });

// Page 7 - Database Schema
doc.addPage();
addSectionHeader('4. Database Schema');

addSubsectionHeader('Core Tables');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('users');

addCodeBlock(`CREATE TABLE users (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  replit_id VARCHAR UNIQUE,
  username VARCHAR NOT NULL,
  email VARCHAR,
  phone VARCHAR,
  profile_picture_url TEXT,
  trust_score INTEGER DEFAULT 100,
  is_beta_user BOOLEAN DEFAULT false,
  beta_groups_created INTEGER DEFAULT 0,
  referral_code VARCHAR UNIQUE,
  referred_by VARCHAR REFERENCES users(id),
  location_sharing_enabled BOOLEAN DEFAULT false,
  latitude DECIMAL, longitude DECIMAL,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('groups');

addCodeBlock(`CREATE TABLE groups (
  id SERIAL PRIMARY KEY,
  name VARCHAR NOT NULL,
  description TEXT,
  creator_id VARCHAR REFERENCES users(id),
  member_count INTEGER NOT NULL,
  contribution_amount DECIMAL NOT NULL,
  frequency VARCHAR NOT NULL, -- weekly/biweekly/monthly
  payout_method VARCHAR NOT NULL, -- draw/fixed/flexible
  start_date TIMESTAMP,
  late_fee_type VARCHAR, -- flat/percentage/none
  late_fee_amount DECIMAL,
  grace_period_days INTEGER DEFAULT 0,
  strike_limit INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.addPage();

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('group_members');

addCodeBlock(`CREATE TABLE group_members (
  id SERIAL PRIMARY KEY,
  group_id INTEGER REFERENCES groups(id),
  user_id VARCHAR REFERENCES users(id),
  role VARCHAR NOT NULL, -- creator/banker/member
  payout_position INTEGER,
  has_received_payout BOOLEAN DEFAULT false,
  strikes INTEGER DEFAULT 0,
  joined_at TIMESTAMP DEFAULT NOW(),
  agreed_to_terms BOOLEAN DEFAULT false,
  UNIQUE(group_id, user_id)
);`);

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('payments');

addCodeBlock(`CREATE TABLE payments (
  id SERIAL PRIMARY KEY,
  group_id INTEGER REFERENCES groups(id),
  user_id VARCHAR REFERENCES users(id),
  amount DECIMAL NOT NULL,
  cycle_number INTEGER,
  due_date TIMESTAMP,
  payment_date TIMESTAMP,
  payment_method VARCHAR, -- stripe/manual
  stripe_payment_intent_id VARCHAR,
  status VARCHAR NOT NULL, -- pending/confirmed/failed
  late_fee DECIMAL DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('payouts');

addCodeBlock(`CREATE TABLE payouts (
  id SERIAL PRIMARY KEY,
  group_id INTEGER REFERENCES groups(id),
  recipient_id VARCHAR REFERENCES users(id),
  amount DECIMAL NOT NULL,
  cycle_number INTEGER,
  scheduled_date TIMESTAMP,
  distribution_date TIMESTAMP,
  distribution_method VARCHAR, -- bank/cash/mobile
  status VARCHAR NOT NULL, -- scheduled/distributed/confirmed
  notes TEXT
);`);

doc.addPage();

addSubsectionHeader('Financial Tracking Tables');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('receipts');

addCodeBlock(`CREATE TABLE receipts (
  id SERIAL PRIMARY KEY,
  receipt_number VARCHAR UNIQUE NOT NULL,
  payment_id INTEGER REFERENCES payments(id),
  user_id VARCHAR REFERENCES users(id),
  pdf_path VARCHAR,
  email_sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('payout_receipts');

addCodeBlock(`CREATE TABLE payout_receipts (
  id SERIAL PRIMARY KEY,
  receipt_number VARCHAR UNIQUE NOT NULL,
  payout_id INTEGER REFERENCES payouts(id),
  user_id VARCHAR REFERENCES users(id),
  pdf_path VARCHAR,
  email_sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(1);

addSubsectionHeader('Subscription & Monetization');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('user_subscriptions');

addCodeBlock(`CREATE TABLE user_subscriptions (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR REFERENCES users(id) UNIQUE,
  plan_id VARCHAR NOT NULL, -- free/pro/enterprise
  stripe_customer_id VARCHAR,
  stripe_subscription_id VARCHAR,
  status VARCHAR NOT NULL, -- active/past_due/canceled
  current_period_start TIMESTAMP,
  current_period_end TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.addPage();

addSubsectionHeader('Security & Audit Tables');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('audit_logs');

addCodeBlock(`CREATE TABLE audit_logs (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR REFERENCES users(id),
  action VARCHAR NOT NULL,
  entity_type VARCHAR NOT NULL,
  entity_id VARCHAR NOT NULL,
  changes JSONB,
  ip_address VARCHAR,
  user_agent TEXT,
  previous_hash VARCHAR,
  hash VARCHAR NOT NULL, -- SHA-256 of log + prev hash
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('encrypted_data');

addCodeBlock(`CREATE TABLE encrypted_data (
  id SERIAL PRIMARY KEY,
  entity_type VARCHAR NOT NULL,
  entity_id VARCHAR NOT NULL,
  field_name VARCHAR NOT NULL,
  encrypted_value TEXT NOT NULL, -- AES-256-GCM
  iv VARCHAR NOT NULL, -- Initialization vector
  auth_tag VARCHAR NOT NULL, -- Authentication tag
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(1);

addSubsectionHeader('Communication Tables');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('notifications');

addCodeBlock(`CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR REFERENCES users(id),
  type VARCHAR NOT NULL,
  title VARCHAR NOT NULL,
  message TEXT NOT NULL,
  action_url VARCHAR,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.addPage();

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('sms_logs');

addCodeBlock(`CREATE TABLE sms_logs (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR REFERENCES users(id),
  phone VARCHAR NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR NOT NULL, -- sent/failed/retry
  twilio_sid VARCHAR,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  sent_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('messages');

addCodeBlock(`CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  group_id INTEGER REFERENCES groups(id),
  sender_id VARCHAR REFERENCES users(id),
  content TEXT NOT NULL,
  is_announcement BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(1);

addSubsectionHeader('Beta & Access Control');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('beta_codes');

addCodeBlock(`CREATE TABLE beta_codes (
  id SERIAL PRIMARY KEY,
  code VARCHAR UNIQUE NOT NULL,
  usage_limit INTEGER NOT NULL,
  uses INTEGER DEFAULT 0,
  expires_at TIMESTAMP,
  created_by VARCHAR REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.addPage();

addSubsectionHeader('Trust & Verification');

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('identity_verifications');

addCodeBlock(`CREATE TABLE identity_verifications (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR REFERENCES users(id) UNIQUE,
  verification_type VARCHAR NOT NULL,
  document_url TEXT,
  status VARCHAR NOT NULL, -- pending/approved/rejected
  verified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('blacklist');

addCodeBlock(`CREATE TABLE blacklist (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR REFERENCES users(id),
  reported_by VARCHAR REFERENCES users(id),
  reason TEXT NOT NULL,
  evidence TEXT,
  severity VARCHAR NOT NULL, -- low/medium/high
  created_at TIMESTAMP DEFAULT NOW()
);`);

doc.moveDown(0.5);

doc.fillColor(COLORS.darkGreen)
   .fontSize(11)
   .font('Helvetica-Bold')
   .text('references');

addCodeBlock(`CREATE TABLE references (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR REFERENCES users(id),
  referrer_id VARCHAR REFERENCES users(id),
  rating INTEGER NOT NULL, -- 1-5 stars
  category VARCHAR NOT NULL, -- reliability/communication
  comment TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);`);

// Page 10 - Authentication & Authorization
doc.addPage();
addSectionHeader('5. Authentication & Authorization');

addSubsectionHeader('OIDC Authentication Flow');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('1. User clicks "Sign in with Replit"');
doc.text('2. Redirected to Replit OIDC provider');
doc.text('3. User authorizes application');
doc.text('4. Callback with authorization code');
doc.text('5. Exchange code for tokens (ID token, access token)');
doc.text('6. Extract user claims (sub, email, name)');
doc.text('7. Create/update user in database');
doc.text('8. Establish Express session');
doc.text('9. Redirect to dashboard');

doc.moveDown(1);

addSubsectionHeader('Session Management');

addCodeBlock(`// server/auth.ts
app.use(session({
  store: new PgStore({
    pool: db.pool,
    tableName: 'session'
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  }
}));`);

doc.moveDown(0.8);

addSubsectionHeader('Middleware Guards');

addCodeBlock(`// Authentication middleware
function isAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ message: 'Unauthorized' });
}

// Role-based authorization
function isGroupCreator(req, res, next) {
  const { groupId } = req.params;
  const member = await storage.getGroupMember(
    groupId, req.user.id
  );
  if (member?.role === 'creator') return next();
  res.status(403).json({ message: 'Forbidden' });
}`);

doc.addPage();

addSubsectionHeader('Two-Factor Authentication (2FA)');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('Implementation: TOTP (Time-based One-Time Password)');

doc.moveDown(0.5);

addCodeBlock(`// 2FA Setup Flow
1. User enables 2FA in settings
2. Server generates secret (Speakeasy)
3. Generate QR code for authenticator app
4. User scans QR code
5. User enters verification code
6. Server validates code
7. 2FA enabled, backup codes generated

// 2FA Login Flow
1. User enters username/password
2. Server validates credentials
3. Check if 2FA enabled
4. Request TOTP code
5. Validate code (30-second window)
6. Grant session access`);

doc.moveDown(0.8);

addSubsectionHeader('Authorization Patterns');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Public routes: /api/health, /api/pricing');
doc.text('• Authenticated routes: All user-specific endpoints');
doc.text('• Creator-only: Group settings, member removal, dissolution');
doc.text('• Banker-only: Payment confirmation, payout management');
doc.text('• Admin-only: Beta code generation, system analytics');

doc.moveDown(1);

addSubsectionHeader('Admin Access Control');

addCodeBlock(`// Admin check via email allowlist
const ADMIN_EMAILS = process.env.ADMIN_EMAILS.split(',');

function isAdmin(req, res, next) {
  if (ADMIN_EMAILS.includes(req.user.email)) {
    return next();
  }
  res.status(403).json({ message: 'Admin access required' });
}`);

// Page 12 - API Endpoints
doc.addPage();
addSectionHeader('6. API Endpoints');

addSubsectionHeader('Authentication Endpoints');

addCodeBlock(`GET  /api/auth/login
     → Initiates OIDC flow

GET  /api/auth/callback?code=...
     → Handles OIDC callback

POST /api/auth/logout
     → Destroys session

GET  /api/user
     → Returns current user
     Response: { id, username, email, isBetaUser, ... }`);

doc.moveDown(0.8);

addSubsectionHeader('User Management');

addCodeBlock(`PATCH /api/user
      Body: { username?, email?, phone?, ... }
      → Update user profile

POST  /api/user/2fa/enable
      → Generate 2FA secret & QR code
      Response: { secret, qrCode }

POST  /api/user/2fa/verify
      Body: { token }
      → Verify and enable 2FA

POST  /api/user/2fa/disable
      Body: { token }
      → Disable 2FA

GET   /api/user/referrals
      → Get referral statistics
      Response: { totalReferrals, activeReferrals, ... }`);

doc.addPage();

addSubsectionHeader('Group Management');

addCodeBlock(`GET  /api/groups
     → List all user's groups
     Response: Group[]

POST /api/groups
     Body: { name, memberCount, contributionAmount, ... }
     → Create new group (checks beta limit)
     Response: { groupId, inviteCode, ... }

GET  /api/groups/:id
     → Get group details
     Response: { group, members, schedule, ... }

PATCH /api/groups/:id
      Body: { name?, description?, ... }
      Auth: Creator only
      → Update group settings

DELETE /api/groups/:id
       Auth: Creator only
       → Dissolve group

POST /api/groups/:id/members
     Body: { userId }
     → Add member to group

DELETE /api/groups/:id/members/:userId
       Auth: Creator only
       → Remove member

PATCH /api/groups/:id/members/:userId
      Body: { role? }
      Auth: Creator only
      → Update member role`);

doc.addPage();

addSubsectionHeader('Payment Endpoints');

addCodeBlock(`GET  /api/payments?groupId=...
     → List payments for group
     Response: Payment[]

POST /api/payments
     Body: { 
       groupId, amount, cycleNumber, 
       paymentMethod: 'stripe' | 'manual'
     }
     → Submit payment
     Response: { paymentId, clientSecret?, ... }

GET  /api/payments/:id
     → Get payment details
     Response: Payment

PATCH /api/payments/:id/confirm
      Body: { notes? }
      Auth: Banker only (for manual payments)
      → Confirm manual payment

POST /api/payments/stripe/webhook
     Headers: { 'stripe-signature': ... }
     → Handle Stripe webhook events
     Events: charge.succeeded, charge.failed`);

doc.moveDown(0.8);

addSubsectionHeader('Payout Endpoints');

addCodeBlock(`GET  /api/payouts?groupId=...
     → List payouts for group
     Response: Payout[]

POST /api/payouts
     Body: { groupId, recipientId, amount, cycleNumber }
     Auth: Banker only
     → Create payout

PATCH /api/payouts/:id/confirm
      Body: { distributionMethod, notes }
      Auth: Banker only
      → Confirm payout distribution`);

doc.addPage();

addSubsectionHeader('Notification Endpoints');

addCodeBlock(`GET  /api/notifications
     Query: ?filter=unread|read
     → Get user notifications
     Response: Notification[]

PATCH /api/notifications/:id/read
      → Mark notification as read

DELETE /api/notifications/:id
       → Delete notification

PATCH /api/notifications/mark-all-read
      → Mark all as read`);

doc.moveDown(0.8);

addSubsectionHeader('Messaging Endpoints');

addCodeBlock(`GET  /api/groups/:groupId/messages
     → Get group messages
     Response: Message[]

POST /api/groups/:groupId/messages
     Body: { content, isAnnouncement? }
     → Send message (announcements: creator only)

WebSocket /ws
          → Real-time message delivery
          Events: message:new, message:read`);

doc.moveDown(0.8);

addSubsectionHeader('Video Meeting Endpoints');

addCodeBlock(`POST /api/groups/:groupId/meetings
     Body: { title, scheduledAt }
     Auth: Creator/Banker
     → Schedule video meeting
     Response: { meetingId, roomName, ... }

GET  /api/meetings/:id/token
     → Generate Twilio Video access token
     Response: { token, roomName }`);

doc.addPage();

addSubsectionHeader('Subscription Endpoints');

addCodeBlock(`GET  /api/subscription
     → Get user subscription status
     Response: { plan, status, currentPeriodEnd, ... }

POST /api/subscription/create-checkout
     Body: { planId }
     → Create Stripe checkout session
     Response: { sessionId }

POST /api/subscription/upgrade
     Body: { newPlanId }
     → Upgrade subscription plan

POST /api/subscription/cancel
     → Cancel subscription

POST /api/webhooks/stripe
     → Stripe webhook handler
     Events: customer.subscription.updated,
             customer.subscription.deleted,
             invoice.payment_failed,
             charge.failed`);

doc.moveDown(0.8);

addSubsectionHeader('Beta Access Endpoints');

addCodeBlock(`POST /api/beta/redeem
     Body: { code }
     → Redeem beta invite code
     Response: { success: true }

POST /api/admin/beta/codes
     Body: { usageLimit, expiresAt }
     Auth: Admin only
     → Generate beta code
     Response: { code, ... }`);

doc.addPage();

addSubsectionHeader('Trust & Verification Endpoints');

addCodeBlock(`POST /api/verification/submit
     Body: { verificationType, documentUrl }
     → Submit identity verification

GET  /api/verification/status
     → Check verification status
     Response: { status, verifiedAt, ... }

POST /api/references
     Body: { userId, rating, category, comment }
     → Submit reference for user

GET  /api/references/:userId
     → Get user references
     Response: Reference[]

POST /api/blacklist/report
     Body: { userId, reason, evidence, severity }
     → Report problematic user`);

doc.moveDown(0.8);

addSubsectionHeader('Analytics & Export');

addCodeBlock(`GET  /api/admin/analytics
     Auth: Admin only
     → Get platform analytics
     Response: { 
       totalUsers, activeGroups, 
       paymentVolume, geographicDistribution 
     }

GET  /api/groups/:groupId/export
     Query: ?format=csv
     → Export group financial records
     Response: CSV file download`);

// Page 18 - Payment Processing (Stripe)
doc.addPage();
addSectionHeader('7. Payment Processing (Stripe)');

addSubsectionHeader('Payment Flow');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('1. User submits payment via frontend');
doc.text('2. Backend creates Stripe PaymentIntent');
doc.text('3. Client receives clientSecret');
doc.text('4. Frontend uses Stripe.js to collect payment');
doc.text('5. Stripe processes payment');
doc.text('6. Webhook notifies backend of result');
doc.text('7. Update payment status in database');
doc.text('8. Generate & email PDF receipt');
doc.text('9. Send confirmation notification');

doc.moveDown(1);

addSubsectionHeader('Stripe Integration Code');

addCodeBlock(`// Create PaymentIntent
const paymentIntent = await stripe.paymentIntents.create({
  amount: Math.round(amount * 100), // cents
  currency: 'usd',
  metadata: {
    userId: req.user.id,
    groupId: groupId.toString(),
    paymentId: payment.id.toString()
  }
});

// Webhook signature verification
const sig = req.headers['stripe-signature'];
const event = stripe.webhooks.constructEvent(
  req.body, sig, process.env.STRIPE_WEBHOOK_SECRET
);`);

doc.moveDown(0.8);

addSubsectionHeader('Webhook Events Handled');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• charge.succeeded → Confirm payment, generate receipt');
doc.text('• charge.failed → Notify user, create retry notification');
doc.text('• customer.subscription.updated → Update subscription status');
doc.text('• customer.subscription.deleted → Cancel subscription');
doc.text('• invoice.payment_failed → Notify user, mark past_due');

doc.moveDown(1);

addSubsectionHeader('Metadata & Resilience');

addCodeBlock(`// All Stripe objects include userId metadata
subscription.metadata.userId = userId;

// Fallback for legacy subscriptions
if (!userId) {
  const userSub = await storage
    .getUserSubscriptionByStripeId(subscriptionId);
  userId = userSub?.userId;
  
  // Backfill metadata
  if (userId) {
    await stripe.subscriptions.update(subscriptionId, {
      metadata: { userId }
    });
  }
}`);

doc.addPage();

addSubsectionHeader('Subscription Plans');

addCodeBlock(`const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    price: 0,
    groupLimit: 1,
    stripePriceId: null
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    price: 9.99,
    groupLimit: 10,
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    price: 29.99,
    groupLimit: -1, // unlimited
    stripePriceId: process.env.STRIPE_ENTERPRISE_PRICE_ID
  }
};`);

doc.moveDown(0.8);

addSubsectionHeader('Transaction Fees');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('Platform Fee: 1.5% of contribution amount');
doc.text('Stripe Fee: ~2.9% + $0.30 per transaction');
doc.text('Calculation: totalCharge = contribution + (contribution * 0.015)');

// Page 20 - SMS Notifications (Twilio)
doc.addPage();
addSectionHeader('8. SMS Notifications (Twilio)');

addSubsectionHeader('SMS Types');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('1. Payment Reminders (3 days before, on due date, 1 day after)');
doc.text('2. Payout Notifications (upcoming, ready, distributed)');
doc.text('3. Group Invitations');
doc.text('4. Late Payment Warnings');

doc.moveDown(1);

addSubsectionHeader('Retry Mechanism (Week 1-2 Improvement)');

addCodeBlock(`async function sendSMS(to, message) {
  const MAX_RETRIES = 3;
  let attempt = 0;
  
  while (attempt < MAX_RETRIES) {
    try {
      const result = await twilioClient.messages.create({
        to, from: process.env.TWILIO_PHONE,
        body: message
      });
      
      await storage.logSMS({
        phone: to, message, status: 'sent',
        twilioSid: result.sid, retryCount: attempt
      });
      return result;
      
    } catch (error) {
      attempt++;
      await storage.logSMS({
        phone: to, message, status: 'retry',
        errorMessage: error.message, retryCount: attempt
      });
      
      if (attempt === MAX_RETRIES) {
        await storage.logSMS({
          phone: to, message, status: 'failed',
          errorMessage: error.message
        });
        throw error;
      }
      await new Promise(r => setTimeout(r, 1000 * attempt));
    }
  }
}`);

doc.moveDown(0.8);

addSubsectionHeader('SMS Template Examples');

addCodeBlock(`Payment Reminder:
"Reminder: Your $150.00 payment for Family Pardna is 
due in 3 days (Dec 15). Pay now: [link]"

Payout Notification:
"Your turn! You're receiving $3,000.00 from Family 
Pardna on Dec 20. Contact banker to arrange pickup."

Late Warning:
"Payment overdue! Your $150.00 payment for Family 
Pardna was due Dec 15. Late fee: $15. Pay now: [link]"`);

// Page 21 - Receipt Generation
doc.addPage();
addSectionHeader('9. Receipt Generation & Email');

addSubsectionHeader('PDF Generation with PDFKit');

addCodeBlock(`async function generatePaymentReceipt(payment) {
  const doc = new PDFDocument();
  const fileName = \`receipt_\${payment.receiptNumber}.pdf\`;
  const filePath = path.join('receipts', fileName);
  
  doc.pipe(fs.createWriteStream(filePath));
  
  // Header
  doc.fontSize(20).text('Payment Receipt');
  doc.fontSize(12).text(\`Receipt #: \${payment.receiptNumber}\`);
  
  // Details
  doc.text(\`Group: \${group.name}\`);
  doc.text(\`Amount: $\${payment.amount}\`);
  doc.text(\`Date: \${formatDate(payment.paymentDate)}\`);
  doc.text(\`Method: \${payment.paymentMethod}\`);
  
  // Footer with QR code for verification
  const qr = await QRCode.toDataURL(payment.receiptNumber);
  doc.image(qr, { width: 100 });
  
  doc.end();
  return filePath;
}`);

doc.moveDown(0.8);

addSubsectionHeader('Email Delivery');

addCodeBlock(`async function emailReceipt(user, receiptPath) {
  await transporter.sendMail({
    from: 'receipts@pardna.app',
    to: user.email,
    subject: 'Payment Receipt - Pardna',
    html: \`
      <h2>Payment Confirmed</h2>
      <p>Your payment has been processed.</p>
      <p>Please find your receipt attached.</p>
    \`,
    attachments: [{
      filename: path.basename(receiptPath),
      path: receiptPath
    }]
  });
  
  await storage.updateReceipt(receiptId, {
    emailSentAt: new Date()
  });
}`);

doc.moveDown(0.8);

addSubsectionHeader('Receipt Types');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Payment Receipts (blue theme, PAY-prefix)');
doc.text('• Payout Receipts (green theme, PYO-prefix)');
doc.text('• Both include: Group info, amount, date, QR verification code');

// Page 22 - Security Infrastructure
doc.addPage();
addSectionHeader('10. Security Infrastructure');

addSubsectionHeader('AES-256-GCM Encryption');

addCodeBlock(`// encryptionService.ts
function encrypt(plaintext) {
  const key = Buffer.from(
    process.env.ENCRYPTION_MASTER_KEY, 'hex'
  );
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(
    'aes-256-gcm', key, iv
  );
  
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final()
  ]);
  
  const authTag = cipher.getAuthTag();
  
  return {
    encryptedValue: encrypted.toString('hex'),
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex')
  };
}

// Encrypt sensitive fields
await storage.storeEncryptedData({
  entityType: 'user',
  entityId: userId,
  fieldName: 'bankAccount',
  ...encrypt(bankAccountNumber)
});`);

doc.moveDown(0.8);

addSubsectionHeader('Immutable Audit Trail');

addCodeBlock(`// SHA-256 hash chaining
function createAuditLog(action, entity, changes) {
  const prevLog = await getLatestAuditLog();
  const prevHash = prevLog?.hash || '0';
  
  const logData = {
    userId, action, entityType, entityId,
    changes, timestamp: Date.now(), prevHash
  };
  
  const hash = crypto.createHash('sha256')
    .update(JSON.stringify(logData))
    .digest('hex');
  
  await storage.createAuditLog({
    ...logData, hash
  });
}`);

doc.addPage();

addSubsectionHeader('Database Triggers (Auto-Audit)');

addCodeBlock(`-- Automatic audit log creation
CREATE OR REPLACE FUNCTION audit_payment_changes()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (
    user_id, action, entity_type, entity_id, changes
  ) VALUES (
    NEW.user_id,
    TG_OP,
    'payment',
    NEW.id,
    jsonb_build_object(
      'old', row_to_json(OLD),
      'new', row_to_json(NEW)
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER payment_audit_trigger
  AFTER INSERT OR UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION audit_payment_changes();`);

doc.moveDown(0.8);

addSubsectionHeader('GDPR/CCPA Compliance');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Data Export: Users can download all their data (JSON)');
doc.text('• Data Erasure: Soft delete with retention for legal compliance');
doc.text('• Consent Management: Tracked in consent_records table');
doc.text('• Privacy Controls: Location sharing toggle, data visibility settings');

doc.moveDown(1);

addSubsectionHeader('Security Audit System');

addCodeBlock(`// Daily automated security checks
async function runSecurityAudit() {
  const checks = [
    verifyAuditLogIntegrity(),
    checkPaymentAuditTrail(),
    validateGDPRConsent(),
    verify2FAAdoption(),
    checkDataRetention()
  ];
  
  const results = await Promise.all(checks);
  
  await storage.createSecurityAuditLog({
    timestamp: new Date(),
    checks: results,
    overallStatus: results.every(r => r.passed)
      ? 'PASS' : 'FAIL'
  });
}`);

// Page 24 - Beta Access System
doc.addPage();
addSectionHeader('11. Beta Access System');

addSubsectionHeader('Invite Code Flow');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('1. Admin generates beta code with usage limit & expiration');
doc.text('2. Code shared with prospective users');
doc.text('3. User enters code on BetaSignup modal');
doc.text('4. Backend validates: not expired, under usage limit');
doc.text('5. User marked as isBetaUser, granted access');
doc.text('6. Code usage incremented');

doc.moveDown(1);

addSubsectionHeader('Beta Code Generation (Admin Only)');

addCodeBlock(`POST /api/admin/beta/codes
Body: {
  usageLimit: 10,
  expiresAt: "2025-12-31T23:59:59Z"
}
Auth: Admin email in ADMIN_EMAILS env var

Response: {
  code: "BETA-ABC123",
  usageLimit: 10,
  uses: 0,
  expiresAt: "2025-12-31T23:59:59Z"
}`);

doc.moveDown(0.8);

addSubsectionHeader('Group Creation Limits');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Beta users: 3 groups maximum (configurable)');
doc.text('• Enforced in CreateGroup page before API call');
doc.text('• Tracked via beta_groups_created column');
doc.text('• Upgrade prompt shown when limit reached');

doc.moveDown(1);

addSubsectionHeader('Access Gating');

addCodeBlock(`// ProtectedRoute component checks beta status
function ProtectedRoute({ component: Component }) {
  const { data: user } = useQuery({ 
    queryKey: ['/api/user'] 
  });
  
  if (!user?.isBetaUser) {
    return <BetaSignupModal />;
  }
  
  return <Component />;
}`);

// Page 25 - Subscription & Monetization
doc.addPage();
addSectionHeader('12. Subscription & Monetization');

addSubsectionHeader('Subscription Tiers');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('Free: $0/month, 1 group, basic features');
doc.text('Pro: $9.99/month, 10 groups, advanced analytics, priority support');
doc.text('Enterprise: $29.99/month, unlimited groups, white-label, API access');

doc.moveDown(1);

addSubsectionHeader('Feature Gating');

addCodeBlock(`// Check feature access
function canCreateGroup(user, subscription) {
  const plan = PLANS[subscription.planId];
  const currentGroups = await storage
    .getGroupsCreatedBy(user.id);
  
  if (plan.groupLimit === -1) return true;
  return currentGroups.length < plan.groupLimit;
}

// Frontend upgrade prompt
if (!canCreateGroup) {
  return (
    <Alert>
      <p>Group limit reached. Upgrade to create more.</p>
      <Button onClick={openCheckout}>
        Upgrade to Pro
      </Button>
    </Alert>
  );
}`);

doc.moveDown(0.8);

addSubsectionHeader('Transaction Fees');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• 1.5% platform fee on all contributions');
doc.text('• Collected automatically via Stripe');
doc.text('• Transparent: shown on payment confirmation');
doc.text('• Tracked in transaction_fees table');

doc.moveDown(1);

addSubsectionHeader('Admin Dashboard Analytics');

addCodeBlock(`GET /api/admin/analytics
Response: {
  metrics: {
    totalUsers: 42,
    activeGroups: 15,
    paymentVolume: 12500.00,
    subscriptionRevenue: 419.58
  },
  subscriptionDistribution: {
    free: 30, pro: 10, enterprise: 2
  },
  geographicDistribution: {
    "Jamaica": 25, "United States": 12, ...
  }
}`);

// Page 26 - Trust & Verification
doc.addPage();
addSectionHeader('13. Trust & Verification System');

addSubsectionHeader('Trust Score Calculation');

addCodeBlock(`function calculateTrustScore(user) {
  let score = 100; // Base score
  
  // Payment punctuality (50% weight)
  const onTimeRate = getOnTimePaymentRate(user.id);
  score += (onTimeRate - 0.8) * 50;
  
  // Participation (30% weight)
  const completedGroups = getCompletedGroups(user.id);
  score += Math.min(completedGroups * 5, 30);
  
  // References (20% weight)
  const avgRating = getAverageReferenceRating(user.id);
  score += (avgRating - 3) * 10;
  
  // Penalties
  score -= getBlacklistReports(user.id).length * 10;
  score -= getLatePayments(user.id).length * 2;
  
  return Math.max(0, Math.min(100, score));
}`);

doc.moveDown(0.8);

addSubsectionHeader('Identity Verification');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Optional for all users, required for high-value groups');
doc.text('• Upload government ID, proof of address');
doc.text('• Manual review by admin or automated (future: Stripe Identity)');
doc.text('• Verified badge displayed on profile');

doc.moveDown(1);

addSubsectionHeader('Blacklist System');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Users can report problematic members');
doc.text('• Severity: low/medium/high');
doc.text('• Evidence: text description, screenshots');
doc.text('• Multiple reports trigger investigation');
doc.text('• Platform may suspend users with high-severity reports');

doc.moveDown(1);

addSubsectionHeader('Reference System');

addCodeBlock(`POST /api/references
Body: {
  userId: "user-123",
  rating: 5,
  category: "reliability",
  comment: "Always pays on time, great communicator"
}

Categories:
- reliability (payment punctuality)
- communication (responsiveness)
- trustworthiness (overall character)
- professionalism (group conduct)`);

// Page 27 - Feature Specifications
doc.addPage();
addSectionHeader('14. Feature Specifications');

addSubsectionHeader('Late Payment Management');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('Configuration (per group):');
doc.text('• Grace period: 0-7 days');
doc.text('• Late fee type: flat ($X) or percentage (X%)');
doc.text('• Strike system: warnings before removal');
doc.text('• Auto-removal threshold: configurable strikes');

doc.moveDown(0.5);
doc.text('Enforcement:');
doc.text('• Automated calculation on payment submission');
doc.text('• Late fees added to payment amount');
doc.text('• Strikes tracked in group_members table');
doc.text('• Removal triggers notification + group update');

doc.moveDown(1);

addSubsectionHeader('Payout Calendar');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Visual timeline of all upcoming payouts');
doc.text('• Live countdown to next payout');
doc.text('• Global countdown banner on dashboard');
doc.text('• Color-coded: scheduled (blue), ready (green), distributed (gray)');

doc.moveDown(1);

addSubsectionHeader('Contribution Calculator');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Public tool (no auth required)');
doc.text('• Input: contribution amount, frequency, members');
doc.text('• Output: total payout, time to receive, affordability score');
doc.text('• Embedded in invitation flow for transparency');

doc.moveDown(1);

addSubsectionHeader('In-App Messaging');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Real-time group chat via WebSockets');
doc.text('• Creator announcements (pinned messages)');
doc.text('• Message history stored in database');
doc.text('• Unread message indicators');
doc.text('• Mobile push notifications (future)');

doc.addPage();

addSubsectionHeader('Video Meetings (Twilio Video)');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Schedule meetings for group discussions');
doc.text('• Up to 50 participants per room');
doc.text('• Screen sharing enabled');
doc.text('• Creator/Banker can schedule');
doc.text('• Token-based access (generated per user)');

doc.moveDown(1);

addSubsectionHeader('Export Functionality');

addCodeBlock(`GET /api/groups/:groupId/export?format=csv

Exports:
- All payments (date, member, amount, status)
- Payouts (cycle, recipient, amount, distribution date)
- Member activity (join date, strikes, payments made)
- Financial summary (total collected, distributed, fees)

Format: CSV (Excel-compatible)
Use case: Tax records, auditing, offline analysis`);

doc.moveDown(1);

addSubsectionHeader('Referral Program');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Unique referral code per user (auto-generated)');
doc.text('• Track: total referrals, active referrals, conversion rate');
doc.text('• Rewards: potential earnings displayed (future: actual payouts)');
doc.text('• Social sharing: SocialShareDialog component');
doc.text('• Integrated in Dashboard, Groups page, Settings (Growth tab)');

doc.moveDown(1);

addSubsectionHeader('Location Settings & Analytics');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Privacy-focused: opt-in anonymous location sharing');
doc.text('• Input methods: manual lat/long or device geolocation');
doc.text('• Admin analytics: country & region distribution');
doc.text('• Compliance: location never shared with third parties');
doc.text('• User control: toggle in Settings → Privacy');

// Page 30 - Development Guidelines
doc.addPage();
addSectionHeader('15. Development Guidelines');

addSubsectionHeader('Code Organization');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Schema-first: Define db/schema.ts before implementation');
doc.text('• Type safety: Generate Zod schemas & TS types from Drizzle');
doc.text('• Validation: Use Zod for all request bodies');
doc.text('• Separation: Storage layer (storage.ts) isolates DB logic');
doc.text('• Thin routes: Business logic in services, not route handlers');

doc.moveDown(1);

addSubsectionHeader('Frontend Patterns');

addCodeBlock(`// TanStack Query usage
const { data: groups } = useQuery({
  queryKey: ['/api/groups']
});

// Mutations with cache invalidation
const createGroup = useMutation({
  mutationFn: (data) => apiRequest('POST', '/api/groups', data),
  onSuccess: () => {
    queryClient.invalidateQueries({ 
      queryKey: ['/api/groups'] 
    });
  }
});

// Form validation
const form = useForm({
  resolver: zodResolver(insertGroupSchema.extend({
    confirmTerms: z.boolean().refine(v => v === true)
  })),
  defaultValues: { name: '', memberCount: 5, ... }
});`);

doc.moveDown(1);

addSubsectionHeader('Database Migrations');

addCodeBlock(`# Never manually write SQL migrations
# Use Drizzle Kit for schema sync

# After editing db/schema.ts:
npm run db:push        # Safe schema sync
npm run db:push --force # Force sync (use cautiously)

# Generate migration files (advanced):
npm run db:generate
npm run db:migrate`);

doc.addPage();

addSubsectionHeader('Testing Strategy');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Manual testing guide: server/tests/MANUAL_TEST_GUIDE.md');
doc.text('• Week 1-2 verification: 5 critical bug fixes tested');
doc.text('• Unit tests: Not implemented (focus on manual QA)');
doc.text('• E2E tests: Playwright (future consideration)');
doc.text('• Regression: Test after each deployment');

doc.moveDown(1);

addSubsectionHeader('Environment Variables');

addCodeBlock(`# Authentication
SESSION_SECRET=...
REPLIT_CLIENT_ID=...
REPLIT_CLIENT_SECRET=...

# Database
DATABASE_URL=postgresql://...

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
VITE_STRIPE_PUBLIC_KEY=pk_test_...

# Twilio
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE=+1...

# Security
ENCRYPTION_MASTER_KEY=... # 64 hex chars
ADMIN_EMAILS=admin@pardna.app,admin2@pardna.app`);

// Page 31 - Testing & QA
doc.addPage();
addSectionHeader('16. Testing & QA');

addSubsectionHeader('Week 1-2 Test Checklist');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('✓ Test #1: TypeScript Compilation');
doc.text('  grep "error TS" output → 0 results');

doc.moveDown(0.3);
doc.text('✓ Test #2: SMS Retry Mechanism');
doc.text('  grep -r "MAX_RETRIES" server/twilio.ts');

doc.moveDown(0.3);
doc.text('✓ Test #3: Beta Code Validation');
doc.text('  grep "expiresAt\\|usageLimit" server/routes.ts');

doc.moveDown(0.3);
doc.text('✓ Test #4: Group Creation Limits');
doc.text('  grep "beta_groups_created\\|betaGroupLimit"');

doc.moveDown(0.3);
doc.text('✓ Test #5: Failed Payment Notifications');
doc.text('  grep "charge.failed\\|invoice.payment_failed"');
doc.text('  grep "createNotification.*payment.*failed"');

doc.moveDown(1);

addSubsectionHeader('Manual Testing Workflow');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('1. Authentication: Sign in/out, session persistence');
doc.text('2. Group Creation: Wizard flow, validation, limits');
doc.text('3. Payment Submission: Stripe test cards, manual payments');
doc.text('4. Receipt Generation: PDF creation, email delivery');
doc.text('5. Notifications: In-app display, mark as read');
doc.text('6. SMS: Payment reminders, payout alerts');
doc.text('7. Webhooks: Stripe test events, error handling');

doc.moveDown(1);

addSubsectionHeader('Stripe Test Cards');

addCodeBlock(`Success: 4242 4242 4242 4242
Decline: 4000 0000 0000 0002
Insufficient funds: 4000 0000 0000 9995
Charge declined: 4000 0000 0000 0341

Use any future expiry, any CVC, any ZIP`);

// Page 32 - Deployment & DevOps
doc.addPage();
addSectionHeader('17. Deployment & DevOps');

addSubsectionHeader('Deployment Platform');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Hosting: Replit');
doc.text('• Database: Neon serverless PostgreSQL');
doc.text('• Domain: *.replit.app (custom domains supported)');
doc.text('• TLS: Automatic HTTPS');

doc.moveDown(1);

addSubsectionHeader('Environment Setup');

addCodeBlock(`# Install dependencies
npm install

# Push database schema
npm run db:push

# Start development server (frontend + backend)
npm run dev

# Production build
npm run build
npm start`);

doc.moveDown(1);

addSubsectionHeader('Monitoring & Maintenance');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Audit Log Integrity: scripts/fixAuditLogHashes.ts');
doc.text('• Payment Audits: scripts/createRetroactivePaymentAudits.ts');
doc.text('• GDPR Consent: scripts/grantEssentialConsents.ts');
doc.text('• Daily security audits: automated checks');

doc.moveDown(1);

addSubsectionHeader('Rollback & Recovery');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Database backups: Neon automatic point-in-time recovery');
doc.text('• Code rollback: Git version control');
doc.text('• Session recovery: Session store persisted in PostgreSQL');

doc.moveDown(1);

addSubsectionHeader('Scaling Considerations');

doc.fillColor(COLORS.black)
   .fontSize(10)
   .font('Helvetica')
   .text('• Current capacity: 10-50 users (Week 1-2)');
doc.text('• Next tier: 100-500 users (optimize queries, add caching)');
doc.text('• Future: CDN for static assets, read replicas for analytics');

// Footer
doc.moveDown(3);
doc.fillColor(COLORS.green)
   .fontSize(12)
   .font('Helvetica-Bold')
   .text('End of Developer Documentation', { align: 'center' });

doc.moveDown(0.5);
doc.fillColor(COLORS.gray)
   .fontSize(9)
   .font('Helvetica')
   .text('© 2025 Pardna - Jamaican Savings Circle Management', { align: 'center' })
   .text('For technical inquiries: dev@pardna.app', { align: 'center' });

doc.end();

console.log(`✅ Developer Documentation PDF generated: ${outputPath}`);
