-- Database-level audit triggers for financial transactions
-- This script creates triggers that automatically log changes to financial tables

-- Create a function to audit payment changes
CREATE OR REPLACE FUNCTION audit_payment_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_action VARCHAR(100);
  v_metadata JSONB;
  v_user_id VARCHAR;
BEGIN
  -- Determine the action type
  IF TG_OP = 'INSERT' THEN
    v_action := 'payment.created';
    v_metadata := jsonb_build_object(
      'operation', 'INSERT',
      'new_data', to_jsonb(NEW),
      'timestamp', NOW()
    );
    v_user_id := NEW.member_id::text;
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'payment.updated';
    v_metadata := jsonb_build_object(
      'operation', 'UPDATE',
      'old_data', to_jsonb(OLD),
      'new_data', to_jsonb(NEW),
      'changes', to_jsonb(NEW) - to_jsonb(OLD),
      'timestamp', NOW()
    );
    v_user_id := NEW.member_id::text;
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'payment.deleted';
    v_metadata := jsonb_build_object(
      'operation', 'DELETE',
      'old_data', to_jsonb(OLD),
      'timestamp', NOW()
    );
    v_user_id := OLD.member_id::text;
  END IF;

  -- Insert audit log entry
  INSERT INTO audit_logs (
    user_id,
    action,
    entity_type,
    entity_id,
    metadata,
    created_at
  ) VALUES (
    v_user_id,
    v_action,
    'payment',
    COALESCE(NEW.id, OLD.id)::text,
    v_metadata,
    NOW()
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for payments table
DROP TRIGGER IF EXISTS audit_payments_trigger ON payments;
CREATE TRIGGER audit_payments_trigger
AFTER INSERT OR UPDATE OR DELETE ON payments
FOR EACH ROW
EXECUTE FUNCTION audit_payment_changes();

-- Create a function to audit payout changes
CREATE OR REPLACE FUNCTION audit_payout_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_action VARCHAR(100);
  v_metadata JSONB;
  v_user_id VARCHAR;
BEGIN
  -- Determine the action type
  IF TG_OP = 'INSERT' THEN
    v_action := 'payout.created';
    v_metadata := jsonb_build_object(
      'operation', 'INSERT',
      'new_data', to_jsonb(NEW),
      'timestamp', NOW()
    );
    v_user_id := NEW.member_id::text;
  ELSIF TG_OP = 'UPDATE' THEN
    v_action := 'payout.updated';
    v_metadata := jsonb_build_object(
      'operation', 'UPDATE',
      'old_data', to_jsonb(OLD),
      'new_data', to_jsonb(NEW),
      'changes', to_jsonb(NEW) - to_jsonb(OLD),
      'timestamp', NOW()
    );
    v_user_id := NEW.member_id::text;
  ELSIF TG_OP = 'DELETE' THEN
    v_action := 'payout.deleted';
    v_metadata := jsonb_build_object(
      'operation', 'DELETE',
      'old_data', to_jsonb(OLD),
      'timestamp', NOW()
    );
    v_user_id := OLD.member_id::text;
  END IF;

  -- Insert audit log entry
  INSERT INTO audit_logs (
    user_id,
    action,
    entity_type,
    entity_id,
    metadata,
    created_at
  ) VALUES (
    v_user_id,
    v_action,
    'payout',
    COALESCE(NEW.id, OLD.id)::text,
    v_metadata,
    NOW()
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for payouts table
DROP TRIGGER IF EXISTS audit_payouts_trigger ON payouts;
CREATE TRIGGER audit_payouts_trigger
AFTER INSERT OR UPDATE OR DELETE ON payouts
FOR EACH ROW
EXECUTE FUNCTION audit_payout_changes();

-- Create a function to audit insurance fund changes
CREATE OR REPLACE FUNCTION audit_insurance_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_action VARCHAR(100);
  v_metadata JSONB;
  v_table_name VARCHAR;
BEGIN
  -- Determine table and action
  v_table_name := TG_TABLE_NAME;
  
  IF v_table_name = 'insurance_funds' THEN
    IF TG_OP = 'INSERT' THEN
      v_action := 'insurance.fund.created';
    ELSIF TG_OP = 'UPDATE' THEN
      v_action := 'insurance.fund.updated';
    ELSE
      v_action := 'insurance.fund.deleted';
    END IF;
  ELSIF v_table_name = 'insurance_contributions' THEN
    IF TG_OP = 'INSERT' THEN
      v_action := 'insurance.contribution.created';
    ELSIF TG_OP = 'UPDATE' THEN
      v_action := 'insurance.contribution.updated';
    ELSE
      v_action := 'insurance.contribution.deleted';
    END IF;
  ELSIF v_table_name = 'insurance_claims' THEN
    IF TG_OP = 'INSERT' THEN
      v_action := 'insurance.claim.created';
    ELSIF TG_OP = 'UPDATE' THEN
      v_action := 'insurance.claim.updated';
    ELSE
      v_action := 'insurance.claim.deleted';
    END IF;
  END IF;

  -- Build metadata
  IF TG_OP = 'INSERT' THEN
    v_metadata := jsonb_build_object(
      'operation', 'INSERT',
      'table', v_table_name,
      'new_data', to_jsonb(NEW),
      'timestamp', NOW()
    );
  ELSIF TG_OP = 'UPDATE' THEN
    v_metadata := jsonb_build_object(
      'operation', 'UPDATE',
      'table', v_table_name,
      'old_data', to_jsonb(OLD),
      'new_data', to_jsonb(NEW),
      'changes', to_jsonb(NEW) - to_jsonb(OLD),
      'timestamp', NOW()
    );
  ELSE
    v_metadata := jsonb_build_object(
      'operation', 'DELETE',
      'table', v_table_name,
      'old_data', to_jsonb(OLD),
      'timestamp', NOW()
    );
  END IF;

  -- Insert audit log entry
  INSERT INTO audit_logs (
    user_id,
    action,
    entity_type,
    entity_id,
    metadata,
    created_at
  ) VALUES (
    CASE 
      WHEN TG_OP != 'DELETE' THEN NEW.user_id
      ELSE OLD.user_id
    END,
    v_action,
    'insurance',
    CASE 
      WHEN TG_OP != 'DELETE' THEN COALESCE(NEW.id, 0)::text
      ELSE COALESCE(OLD.id, 0)::text
    END,
    v_metadata,
    NOW()
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for insurance tables
DROP TRIGGER IF EXISTS audit_insurance_funds_trigger ON insurance_funds;
CREATE TRIGGER audit_insurance_funds_trigger
AFTER INSERT OR UPDATE OR DELETE ON insurance_funds
FOR EACH ROW
EXECUTE FUNCTION audit_insurance_changes();

DROP TRIGGER IF EXISTS audit_insurance_contributions_trigger ON insurance_contributions;
CREATE TRIGGER audit_insurance_contributions_trigger
AFTER INSERT OR UPDATE OR DELETE ON insurance_contributions
FOR EACH ROW
EXECUTE FUNCTION audit_insurance_changes();

DROP TRIGGER IF EXISTS audit_insurance_claims_trigger ON insurance_claims;
CREATE TRIGGER audit_insurance_claims_trigger
AFTER INSERT OR UPDATE OR DELETE ON insurance_claims
FOR EACH ROW
EXECUTE FUNCTION audit_insurance_changes();

-- Create a function to audit group financial changes
CREATE OR REPLACE FUNCTION audit_group_financial_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_action VARCHAR(100);
  v_metadata JSONB;
BEGIN
  -- Only audit changes to financial fields
  IF TG_OP = 'UPDATE' AND OLD.hand_amount != NEW.hand_amount THEN
    v_action := 'group.financial.updated';
    v_metadata := jsonb_build_object(
      'operation', 'UPDATE',
      'field', 'hand_amount',
      'old_value', OLD.hand_amount,
      'new_value', NEW.hand_amount,
      'group_name', NEW.name,
      'timestamp', NOW()
    );

    INSERT INTO audit_logs (
      user_id,
      action,
      entity_type,
      entity_id,
      metadata,
      created_at
    ) VALUES (
      NEW.created_by_id,
      v_action,
      'group',
      NEW.id::text,
      v_metadata,
      NOW()
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for groups table (financial changes only)
DROP TRIGGER IF EXISTS audit_groups_financial_trigger ON groups;
CREATE TRIGGER audit_groups_financial_trigger
AFTER UPDATE ON groups
FOR EACH ROW
WHEN (OLD.hand_amount IS DISTINCT FROM NEW.hand_amount)
EXECUTE FUNCTION audit_group_financial_changes();

-- Function to verify audit log integrity (can be called periodically)
CREATE OR REPLACE FUNCTION verify_audit_integrity()
RETURNS TABLE(is_valid BOOLEAN, error_count INT, first_error TEXT) AS $$
DECLARE
  v_prev_hash VARCHAR(64);
  v_current_hash VARCHAR(64);
  v_expected_hash VARCHAR(64);
  v_error_count INT := 0;
  v_first_error TEXT := NULL;
  v_row RECORD;
BEGIN
  v_prev_hash := REPEAT('0', 64); -- Initial hash

  FOR v_row IN 
    SELECT * FROM audit_logs ORDER BY id
  LOOP
    -- Check if previous hash matches
    IF v_row.previous_hash != v_prev_hash THEN
      v_error_count := v_error_count + 1;
      IF v_first_error IS NULL THEN
        v_first_error := format('Hash chain broken at ID %s', v_row.id);
      END IF;
    END IF;

    -- Update previous hash for next iteration
    v_prev_hash := v_row.current_hash;
  END LOOP;

  RETURN QUERY SELECT 
    v_error_count = 0 AS is_valid, 
    v_error_count, 
    v_first_error;
END;
$$ LANGUAGE plpgsql;

-- Create indexes for better audit query performance
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);

-- Grant appropriate permissions (adjust as needed)
-- GRANT SELECT ON audit_logs TO readonly_user;
-- GRANT INSERT ON audit_logs TO application_user;
-- REVOKE UPDATE, DELETE ON audit_logs FROM application_user; -- Prevent tampering

-- Add comment to audit_logs table
COMMENT ON TABLE audit_logs IS 'Immutable audit trail for all financial and security-sensitive operations. DO NOT DELETE OR UPDATE RECORDS.';

-- Summary of created triggers:
-- 1. audit_payments_trigger - Logs all payment changes
-- 2. audit_payouts_trigger - Logs all payout changes
-- 3. audit_insurance_funds_trigger - Logs insurance fund changes
-- 4. audit_insurance_contributions_trigger - Logs insurance contribution changes
-- 5. audit_insurance_claims_trigger - Logs insurance claim changes
-- 6. audit_groups_financial_trigger - Logs group financial field changes

-- To apply these triggers, run:
-- psql $DATABASE_URL < sql/audit_triggers.sql