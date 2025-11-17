# Week 1-2 Rollout - Manual Testing Guide

## Overview
This guide provides step-by-step manual testing procedures to verify all 5 critical bug fixes before the Week 1-2 beta rollout. Manual testing is recommended because it validates end-to-end workflows with real authentication and user interactions.

---

## Pre-Testing Setup

### 1. Start the Application
```bash
npm run dev
```
**Verify**: Application runs without errors on `http://localhost:5000`

### 2. Ensure Admin Access
**Check**: Your email is in the `ADMIN_EMAILS` environment variable

**Test**: Navigate to `http://localhost:5000/admin`
- ✅ Should display admin dashboard
- ❌ If you see "Unauthorized", add your email to `ADMIN_EMAILS`

### 3. Database Connection
**Verify**: PostgreSQL database is running and connected
```bash
psql $DATABASE_URL -c "SELECT COUNT(*) FROM users"
```

---

## Test Suite

### Test #1: TypeScript/CreateGroup Form (Bug Fix #1)

**What We Fixed**: Checkbox type mismatch causing TypeScript compilation error

**Testing Steps**:

1. **Compile Check**:
   ```bash
   npm run check
   ```
   **Expected**: No TypeScript errors in `client/src/pages/CreateGroup.tsx`
   
2. **Runtime Verification**:
   - Navigate to `/groups/create`
   - Check browser console (F12)
   - **Expected**: No React rendering errors
   
3. **Checkbox Interaction**:
   - Try toggling "Enable late payment fees" checkbox
   - Try toggling "Send automated reminders" checkbox
   - **Expected**: Checkboxes respond without console errors

**Pass Criteria**: ✅ TypeScript compiles, checkboxes work smoothly

---

### Test #2: Failed Payment Notifications (Bug Fix #2)

**What We Fixed**: Users weren't notified when Stripe payments failed

**Prerequisites**:
- Stripe test mode configured
- Have Stripe CLI installed: `brew install stripe/stripe-cli/stripe`

**Testing Steps**:

1. **Start Stripe Webhook Listener**:
   ```bash
   stripe login
   stripe listen --forward-to localhost:5000/api/stripe/webhook
   ```
   **Note**: Copy the webhook signing secret to `STRIPE_WEBHOOK_SECRET` env var

2. **Create a Test Payment**:
   - Create a pardna group as banker
   - Add yourself as a member
   - Navigate to payment page
   - Click "Pay with Stripe"
   
3. **Simulate Payment Failure**:
   ```bash
   # In another terminal
   stripe trigger charge.failed
   ```
   
4. **Verify Notification Created**:
   - Go to notification center (bell icon in header)
   - **Expected**: See notification about payment failure
   
5. **Check Database**:
   ```sql
   SELECT * FROM notifications 
   WHERE type = 'payment_failed' 
   ORDER BY created_at DESC 
   LIMIT 5;
   ```
   **Expected**: Recent notification exists with payment failure details

**Pass Criteria**: ✅ Failed payment creates in-app notification

---

### Test #3: SMS Retry Mechanism (Bug Fix #3)

**What We Fixed**: SMS messages lost on transient Twilio failures; now retries 3 times with exponential backoff (1s, 2s, 4s)

**Prerequisites**:
- Twilio credentials configured
- Test phone number available

**Testing Steps**:

1. **Code Review** (Quick Validation):
   ```bash
   grep -A 20 "export async function sendSMS" server/twilio.ts
   ```
   **Verify presence of**:
   - `for (let attempt = 0; attempt < maxRetries`
   - `Math.pow(2, attempt) * 1000`
   - `maxRetries: number = 3`

2. **Trigger SMS Send**:
   - Create a payment reminder scenario:
     - Join a pardna group
     - Set a contribution due date to today
     - Wait for automated reminder cron (runs every hour)
   - OR trigger manually via payment notification

3. **Monitor Application Logs**:
   ```bash
   tail -f /tmp/logs/Start_application_*.log | grep "SMS"
   ```
   
4. **Expected Log Output** (on first success):
   ```
   SMS sent successfully: SM1234567890
   ```
   
5. **Expected Log Output** (if transient failure):
   ```
   Error sending SMS (attempt 1/3): [error message]
   Retrying in 1000ms...
   Error sending SMS (attempt 2/3): [error message]
   Retrying in 2000ms...
   SMS sent successfully: SM1234567890 (after 2 retries)
   ```

6. **Verify Bulk SMS**:
   - Check `sendBulkSMS` function calls `sendSMS`:
   ```bash
   grep -A 10 "export async function sendBulkSMS" server/twilio.ts
   ```
   **Expected**: See `await sendSMS(notification)`

**Pass Criteria**: 
- ✅ Code contains retry loop with 3 attempts
- ✅ Exponential backoff: 1s, 2s, 4s delays
- ✅ Bulk SMS delegates to retry logic
- ✅ SMS sends successfully in logs

---

### Test #4: Beta Code Race Condition (Bug Fix #4)

**What We Fixed**: 
- Multiple users could redeem same code simultaneously
- Validation errors returned 500 instead of specific 4xx errors

**Testing Steps**:

1. **Generate Beta Code**:
   - Go to `/admin/beta`
   - Click "Generate Beta Codes"
   - Set `maxUses = 5`
   - Copy the generated code (e.g., `BETA-ABC123XY`)

2. **Test Validation Errors Return Proper Codes**:

   **Test 2a: Invalid Code (404)**
   - Open browser DevTools Network tab
   - Try to redeem code `INVALID-CODE-999`
   - **Expected Response**: 
     - Status: `404 Not Found`
     - Body: `{"message": "Invalid beta code"}`
     - **NOT 500 Internal Server Error**

   **Test 2b: Expired Code (400)**
   - In database, create expired code:
     ```sql
     INSERT INTO beta_invite_codes (code, created_by, max_uses, expires_at, is_active)
     VALUES ('EXPIRED-TEST', 'test-admin', 1, '2024-01-01', true);
     ```
   - Try to redeem `EXPIRED-TEST`
   - **Expected Response**:
     - Status: `400 Bad Request`
     - Body: `{"message": "This beta code has expired"}`

   **Test 2c: Usage Limit Reached (400)**
   - Create code with maxUses=1, usedCount=1:
     ```sql
     INSERT INTO beta_invite_codes (code, created_by, max_uses, used_count, is_active)
     VALUES ('FULL-TEST', 'test-admin', 1, 1, true);
     ```
   - Try to redeem `FULL-TEST`
   - **Expected Response**:
     - Status: `400 Bad Request`
     - Body: `{"message": "This beta code has reached its usage limit"}`

3. **Test Race Condition Prevention** (Requires Multiple Sessions):
   
   **Setup**:
   - Generate code with `maxUses = 3`
   - Open 5 different browsers/incognito windows
   - Create 5 different test users (or use 5 real test accounts)
   
   **Execute**:
   - Have all 5 users attempt to redeem the SAME code simultaneously (within ~1 second)
   
   **Expected Results**:
   - Exactly 3 users successfully redeem (become beta users)
   - Exactly 2 users receive error: "This beta code has reached its usage limit"
   
   **Verify in Database**:
   ```sql
   SELECT code, used_count, max_uses FROM beta_invite_codes WHERE code = 'BETA-ABC123XY';
   -- used_count should be exactly 3
   
   SELECT COUNT(*) FROM beta_code_redemptions WHERE code = 'BETA-ABC123XY';
   -- Should be exactly 3 redemptions
   ```

4. **Code Review - Verify Row-Level Locking**:
   ```bash
   grep -A 5 "\.for('update')" server/routes.ts
   ```
   **Expected**: See `.for('update')` in beta code redemption endpoint

**Pass Criteria**:
- ✅ Invalid/expired/full codes return specific 4xx errors (not 500)
- ✅ Race condition prevented: exactly maxUses redemptions succeed
- ✅ Row-level locking exists in code

---

### Test #5: Group Creation Limit Backend Enforcement (Bug Fix #5)

**What We Fixed**: Group creation limits only checked in middleware; added storage layer validation

**Testing Steps**:

1. **Create Test Beta User with Limit**:
   ```sql
   UPDATE users 
   SET is_beta_user = true, group_creation_limit = 2
   WHERE email = 'your-test-email@example.com';
   ```

2. **Test Frontend Validation**:
   - Log in as the test user
   - Navigate to `/groups/create`
   - Create 2 groups successfully
   - Attempt to create 3rd group
   - **Expected**: UI shows error "You have reached your group creation limit (2 groups)"

3. **Test Backend Validation** (Bypass Frontend):
   
   Using curl or Postman:
   ```bash
   # Attempt to create group via API (with valid session cookie)
   curl -X POST http://localhost:5000/api/groups \
     -H "Content-Type: application/json" \
     -H "Cookie: connect.sid=YOUR_SESSION_COOKIE" \
     -d '{
       "name": "Test Group Bypass",
       "contributionAmount": 100,
       "paymentFrequency": "weekly",
       "totalMembers": 10
     }'
   ```
   
   **Expected Response**:
   - Status: `403 Forbidden`
   - Body: `{"message": "You have reached your group creation limit"}`

4. **Code Review - Verify Storage Layer Check**:
   ```bash
   grep -B 5 -A 10 "groupCreationLimit" server/storage.ts
   ```
   **Expected**: See validation in `createGroup` function:
   ```typescript
   if (userGroups.length >= user.groupCreationLimit) {
     throw new Error('You have reached your group creation limit');
   }
   ```

**Pass Criteria**:
- ✅ Frontend prevents creation at limit
- ✅ Backend/storage layer also prevents creation (can't bypass)
- ✅ Error message is clear and actionable

---

## Summary Checklist

Before Week 1-2 rollout, verify:

- [ ] **Bug #1**: TypeScript compiles, CreateGroup form loads without errors
- [ ] **Bug #2**: Failed Stripe payments create in-app notifications
- [ ] **Bug #3**: SMS retry logic exists, logs show retry attempts
- [ ] **Bug #4**: Beta codes return proper error codes (not 500s)
- [ ] **Bug #4**: Race condition prevented (tested with concurrent users)
- [ ] **Bug #5**: Group creation limits enforced on backend

**All Checks Passed?** → ✅ **READY FOR WEEK 1-2 ROLLOUT**

**Any Failures?** → ❌ **DO NOT PROCEED** - Fix failing tests first

---

## Quick Verification Commands

```bash
# 1. Check TypeScript compilation
npm run check

# 2. Check application running
curl http://localhost:5000/api/auth/user

# 3. Check database connection
psql $DATABASE_URL -c "SELECT COUNT(*) FROM users"

# 4. Check beta code validation logic
grep -A 20 "export async function sendSMS" server/twilio.ts
grep "ValidationError" server/routes.ts
grep "\.for('update')" server/routes.ts
grep "groupCreationLimit" server/storage.ts

# 5. Monitor application logs
tail -f /tmp/logs/Start_application_*.log
```

---

## Troubleshooting

### "Cannot connect to database"
```bash
# Check DATABASE_URL is set
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL -c "SELECT 1"
```

### "Stripe webhook signature verification failed"
```bash
# Ensure webhook secret matches
stripe listen --print-secret

# Update .env
STRIPE_WEBHOOK_SECRET=whsec_...
```

### "SMS not sending"
**Check Twilio credentials**:
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_PHONE_NUMBER`

**Verify phone numbers are E.164 format**: `+1234567890`

---

**Last Updated**: November 17, 2025  
**For**: Week 1-2 Beta Rollout (10-50 users)
