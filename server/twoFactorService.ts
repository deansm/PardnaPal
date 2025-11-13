import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';
import { db } from './db';
import { users } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { encryptionService } from './encryptionService';
import { auditService } from './auditService';

export class TwoFactorService {
  private readonly appName = 'Pardna';
  
  /**
   * Generate a new TOTP secret for a user
   */
  async generateSecret(userId: string, userEmail: string): Promise<{
    secret: string;
    qrCode: string;
    backupCodes: string[];
  }> {
    // Generate TOTP secret
    const secret = speakeasy.generateSecret({
      name: `${this.appName} (${userEmail})`,
      issuer: this.appName,
      length: 32,
    });

    // Generate backup codes
    const backupCodes = this.generateBackupCodes(8);

    // Generate QR code for authenticator apps
    const otpauthUrl = speakeasy.otpauthURL({
      secret: secret.base32,
      label: userEmail,
      issuer: this.appName,
      encoding: 'base32',
    });

    const qrCode = await QRCode.toDataURL(otpauthUrl);

    // Store encrypted secret and backup codes (but don't enable 2FA yet)
    const encryptedSecret = await encryptionService.encrypt(secret.base32, 'two_factor_secrets');
    const encryptedBackupCodes = await Promise.all(
      backupCodes.map(code => this.hashBackupCode(code))
    );

    await db
      .update(users)
      .set({
        twoFactorSecret: encryptedSecret.encrypted,
        twoFactorBackupCodes: encryptedBackupCodes,
        twoFactorEnabled: false,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    // Log the action
    await auditService.logUserAction(
      userId,
      'user.2fa.generated' as any,
      userId,
      { action: '2FA secret generated' }
    );

    return {
      secret: secret.base32,
      qrCode,
      backupCodes,
    };
  }

  /**
   * Verify TOTP token and enable 2FA
   */
  async verifyAndEnable(userId: string, token: string): Promise<{ success: boolean; message: string }> {
    const user = await this.getUser(userId);
    
    if (!user || !user.twoFactorSecret) {
      return { success: false, message: '2FA not configured' };
    }

    // Decrypt the secret
    const secret = await encryptionService.decrypt(user.twoFactorSecret, 'two_factor_secrets');

    // Verify the token
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2, // Allow 2 time steps before/after for clock skew
    });

    if (!verified) {
      await auditService.logUserAction(
        userId,
        'user.2fa.verification_failed' as any,
        userId,
        { reason: 'Invalid token during setup' }
      );
      return { success: false, message: 'Invalid verification code' };
    }

    // Enable 2FA
    await db
      .update(users)
      .set({
        twoFactorEnabled: true,
        twoFactorVerifiedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    await auditService.logUserAction(
      userId,
      'user.2fa.enabled' as any,
      userId,
      { action: '2FA successfully enabled' }
    );

    return { success: true, message: '2FA enabled successfully' };
  }

  /**
   * Verify a TOTP token during login
   */
  async verifyToken(userId: string, token: string): Promise<boolean> {
    const user = await this.getUser(userId);
    
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
      return false;
    }

    // Try TOTP verification first
    const secret = await encryptionService.decrypt(user.twoFactorSecret, 'two_factor_secrets');
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2,
    });

    if (verified) {
      await auditService.logUserAction(
        userId,
        'user.2fa.login_success' as any,
        userId,
        { method: 'TOTP' }
      );
      return true;
    }

    // Try backup code verification
    if (user.twoFactorBackupCodes && user.twoFactorBackupCodes.length > 0) {
      const hashedToken = await this.hashBackupCode(token);
      const codeIndex = user.twoFactorBackupCodes.indexOf(hashedToken);
      
      if (codeIndex !== -1) {
        // Remove used backup code
        const newBackupCodes = [...user.twoFactorBackupCodes];
        newBackupCodes.splice(codeIndex, 1);
        
        await db
          .update(users)
          .set({
            twoFactorBackupCodes: newBackupCodes,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));

        await auditService.logUserAction(
          userId,
          'user.2fa.login_success' as any,
          userId,
          { method: 'Backup code', remainingCodes: newBackupCodes.length }
        );
        
        return true;
      }
    }

    await auditService.logUserAction(
      userId,
      'user.2fa.login_failed' as any,
      userId,
      { reason: 'Invalid token or backup code' }
    );

    return false;
  }

  /**
   * Disable 2FA for a user
   */
  async disable(userId: string): Promise<void> {
    await db
      .update(users)
      .set({
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: null,
        twoFactorVerifiedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    await auditService.logUserAction(
      userId,
      'user.2fa.disabled' as any,
      userId,
      { action: '2FA disabled' }
    );
  }

  /**
   * Check if user has 2FA enabled
   */
  async isEnabled(userId: string): Promise<boolean> {
    const user = await this.getUser(userId);
    return user?.twoFactorEnabled || false;
  }

  /**
   * Generate new backup codes
   */
  async regenerateBackupCodes(userId: string): Promise<string[]> {
    const backupCodes = this.generateBackupCodes(8);
    const hashedCodes = await Promise.all(
      backupCodes.map(code => this.hashBackupCode(code))
    );

    await db
      .update(users)
      .set({
        twoFactorBackupCodes: hashedCodes,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    await auditService.logUserAction(
      userId,
      'user.2fa.backup_codes_regenerated' as any,
      userId,
      { count: backupCodes.length }
    );

    return backupCodes;
  }

  /**
   * Get user with 2FA fields
   */
  private async getUser(userId: string) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    
    return user;
  }

  /**
   * Generate random backup codes
   */
  private generateBackupCodes(count: number): string[] {
    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      // Generate 8-character alphanumeric codes
      const code = crypto.randomBytes(6).toString('hex').toUpperCase();
      codes.push(`${code.slice(0, 4)}-${code.slice(4, 8)}`);
    }
    return codes;
  }

  /**
   * Hash backup code for storage
   */
  private async hashBackupCode(code: string): Promise<string> {
    return encryptionService.hash(code.toUpperCase().replace(/-/g, ''));
  }
}

export const twoFactorService = new TwoFactorService();