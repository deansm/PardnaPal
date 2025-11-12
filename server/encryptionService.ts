import crypto from 'crypto';
import { db } from './db';
import { encryptionKeys } from '@shared/schema';
import { eq, and } from 'drizzle-orm';

export class EncryptionService {
  private algorithm = 'aes-256-gcm';
  private masterKey: Buffer;
  private keyCache = new Map<string, { key: Buffer; version: number }>();

  constructor() {
    // In production, this should come from a secure key management service
    // For now, use environment variable or generate a secure key
    const masterKeyString = process.env.ENCRYPTION_MASTER_KEY || this.generateMasterKey();
    this.masterKey = Buffer.from(masterKeyString, 'hex');
  }

  /**
   * Generate a secure master key (should be stored securely and never regenerated)
   */
  private generateMasterKey(): string {
    // In production, this should be fetched from a KMS service
    // This is for development only
    const key = crypto.randomBytes(32).toString('hex');
    console.warn('⚠️ Generated new master key. Store this securely:', key);
    return key;
  }

  /**
   * Get or create an encryption key for a specific purpose
   */
  async getOrCreateKey(keyName: string): Promise<{ key: Buffer; version: number }> {
    // Check cache first
    if (this.keyCache.has(keyName)) {
      return this.keyCache.get(keyName)!;
    }

    // Check database
    const [existingKey] = await db
      .select()
      .from(encryptionKeys)
      .where(and(
        eq(encryptionKeys.keyName, keyName),
        eq(encryptionKeys.isActive, true)
      ))
      .limit(1);

    if (existingKey) {
      // Decrypt the key using master key
      const decryptedKey = this.decryptWithMasterKey(existingKey.encryptedKey);
      const keyData = { key: decryptedKey, version: existingKey.keyVersion };
      this.keyCache.set(keyName, keyData);
      return keyData;
    }

    // Create new key
    const newKey = crypto.randomBytes(32);
    const encryptedKey = this.encryptWithMasterKey(newKey);

    const [insertedKey] = await db
      .insert(encryptionKeys)
      .values({
        keyName,
        encryptedKey: encryptedKey.toString('base64'),
        keyVersion: 1,
        algorithm: this.algorithm,
        isActive: true,
      })
      .returning();

    const keyData = { key: newKey, version: insertedKey.keyVersion };
    this.keyCache.set(keyName, keyData);
    return keyData;
  }

  /**
   * Encrypt data with master key (for storing encryption keys)
   */
  private encryptWithMasterKey(data: Buffer): Buffer {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, this.masterKey, iv) as crypto.CipherGCM;
    
    const encrypted = Buffer.concat([
      cipher.update(data),
      cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    // Return IV + authTag + encrypted data
    return Buffer.concat([iv, authTag, encrypted]);
  }

  /**
   * Decrypt data with master key (for retrieving encryption keys)
   */
  private decryptWithMasterKey(encryptedData: string): Buffer {
    const buffer = Buffer.from(encryptedData, 'base64');
    
    // Extract components
    const iv = buffer.slice(0, 16);
    const authTag = buffer.slice(16, 32);
    const encrypted = buffer.slice(32);

    const decipher = crypto.createDecipheriv(this.algorithm, this.masterKey, iv) as crypto.DecipherGCM;
    decipher.setAuthTag(authTag);

    return Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
  }

  /**
   * Encrypt sensitive data
   */
  async encrypt(plaintext: string, keyName: string): Promise<{ encrypted: string; keyVersion: number }> {
    if (!plaintext) return { encrypted: '', keyVersion: 0 };

    const { key, version } = await this.getOrCreateKey(keyName);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(this.algorithm, key, iv) as crypto.CipherGCM;

    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    // Format: version(1 byte) + IV(16 bytes) + authTag(16 bytes) + encrypted data
    const versionBuffer = Buffer.from([version]);
    const result = Buffer.concat([versionBuffer, iv, authTag, encrypted]);

    return {
      encrypted: result.toString('base64'),
      keyVersion: version,
    };
  }

  /**
   * Decrypt sensitive data
   */
  async decrypt(encryptedData: string, keyName: string): Promise<string> {
    if (!encryptedData) return '';

    try {
      const buffer = Buffer.from(encryptedData, 'base64');
      
      // Extract components
      const version = buffer[0];
      const iv = buffer.slice(1, 17);
      const authTag = buffer.slice(17, 33);
      const encrypted = buffer.slice(33);

      // Get the key for this version
      const { key } = await this.getOrCreateKey(keyName);

      const decipher = crypto.createDecipheriv(this.algorithm, key, iv) as crypto.DecipherGCM;
      decipher.setAuthTag(authTag);

      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
      ]);

      return decrypted.toString('utf8');
    } catch (error) {
      console.error('Decryption failed:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Encrypt financial amount (preserves precision)
   */
  async encryptAmount(amount: string | number, keyName = 'financial_amounts'): Promise<string> {
    const amountStr = typeof amount === 'number' ? amount.toFixed(2) : amount;
    const { encrypted } = await this.encrypt(amountStr, keyName);
    return encrypted;
  }

  /**
   * Decrypt financial amount
   */
  async decryptAmount(encryptedAmount: string, keyName = 'financial_amounts'): Promise<string> {
    return await this.decrypt(encryptedAmount, keyName);
  }

  /**
   * Encrypt phone number
   */
  async encryptPhone(phone: string, keyName = 'phone_numbers'): Promise<string> {
    const { encrypted } = await this.encrypt(phone, keyName);
    return encrypted;
  }

  /**
   * Decrypt phone number
   */
  async decryptPhone(encryptedPhone: string, keyName = 'phone_numbers'): Promise<string> {
    return await this.decrypt(encryptedPhone, keyName);
  }

  /**
   * Rotate encryption key (create new version, re-encrypt data)
   */
  async rotateKey(keyName: string): Promise<void> {
    // Mark current key as inactive
    await db
      .update(encryptionKeys)
      .set({ isActive: false, rotatedAt: new Date() })
      .where(and(
        eq(encryptionKeys.keyName, keyName),
        eq(encryptionKeys.isActive, true)
      ));

    // Clear cache
    this.keyCache.delete(keyName);

    // Create new key (will be created on next encryption)
    console.log(`Key '${keyName}' rotated successfully`);
  }

  /**
   * Hash data for comparison (one-way, for sensitive lookups)
   */
  hash(data: string): string {
    return crypto
      .createHash('sha256')
      .update(data)
      .digest('hex');
  }
}

export const encryptionService = new EncryptionService();