import { promises as fs } from 'fs';
import * as path from 'path';
import crypto from 'crypto';
import { db } from './db';
import { documents, documentAccessLogs, encryptionKeys, type Document, type InsertDocument } from '@shared/schema';
import { eq, and, desc } from 'drizzle-orm';
import { encryptionService } from './encryptionService';
import { auditService } from './auditService';

// Secure document storage directory
const DOCUMENT_STORAGE_PATH = process.env.NODE_ENV === 'production' 
  ? '/var/lib/pardna/documents' 
  : path.join(process.cwd(), '.secure-documents');

// Maximum file size (10MB)
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Allowed MIME types for documents
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
];

export class DocumentService {
  constructor() {
    // Ensure storage directory exists with proper permissions
    this.ensureStorageDirectory();
  }

  private async ensureStorageDirectory() {
    try {
      await fs.mkdir(DOCUMENT_STORAGE_PATH, { recursive: true, mode: 0o700 });
    } catch (error) {
      console.error('Failed to create document storage directory:', error);
    }
  }

  /**
   * Upload and encrypt a document
   */
  async uploadDocument(
    userId: string,
    documentType: string,
    fileName: string,
    mimeType: string,
    fileBuffer: Buffer,
    expiresAt?: Date
  ): Promise<Document> {
    try {
      // Validate file
      if (!this.validateFile(fileBuffer, mimeType)) {
        throw new Error('Invalid file type or size');
      }

      // Generate unique storage path
      const documentId = crypto.randomUUID();
      const storagePath = this.generateStoragePath(userId, documentId);

      // Calculate checksum of original file
      const checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');

      // Get or create encryption key for documents
      const keyName = 'document_encryption';
      const { key: encryptionKey, version: keyVersion } = await encryptionService.getOrCreateKey(keyName);

      // Encrypt the file with AES-256-GCM
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey, iv);
      
      const encrypted = Buffer.concat([
        cipher.update(fileBuffer),
        cipher.final()
      ]);
      
      const authTag = cipher.getAuthTag();
      
      // Store encrypted file with auth tag
      const encryptedData = Buffer.concat([authTag, encrypted]);
      await this.saveEncryptedFile(storagePath, encryptedData);

      // Store metadata in database
      const [document] = await db.insert(documents).values({
        id: documentId,
        userId,
        documentType,
        fileName,
        fileSize: fileBuffer.length,
        mimeType,
        storagePath,
        encryptionKeyId: currentKey.id,
        encryptionKeyName: currentKey.keyName,
        encryptionAlgorithm: 'AES-256-GCM',
        encryptionIv: iv.toString('base64'),
        checksum,
        status: 'pending',
        expiresAt,
        metadata: {},
      }).returning();

      // Log the upload
      await this.logAccess(documentId, userId, 'upload', 'success');

      // Audit log
      await auditService.logAction({
        userId,
        action: 'DOCUMENT_UPLOADED',
        entityType: 'document',
        entityId: documentId,
        details: {
          documentType,
          fileName,
          fileSize: fileBuffer.length,
        },
      });

      return document;
    } catch (error) {
      console.error('Document upload failed:', error);
      throw error;
    }
  }

  /**
   * Download and decrypt a document
   */
  async downloadDocument(documentId: string, userId: string): Promise<{ fileName: string; mimeType: string; data: Buffer }> {
    try {
      // Fetch document metadata
      const [document] = await db
        .select()
        .from(documents)
        .where(eq(documents.id, documentId));

      if (!document) {
        await this.logAccess(documentId, userId, 'download', 'denied', 'Document not found');
        throw new Error('Document not found');
      }

      // Check access permissions
      if (document.userId !== userId && !(await this.hasAdminAccess(userId))) {
        await this.logAccess(documentId, userId, 'download', 'denied', 'Unauthorized');
        throw new Error('Unauthorized access');
      }

      // Check if document has expired
      if (document.expiresAt && new Date(document.expiresAt) < new Date()) {
        await this.logAccess(documentId, userId, 'download', 'denied', 'Document expired');
        throw new Error('Document has expired');
      }

      // Read encrypted file
      const encryptedData = await this.readEncryptedFile(document.storagePath);

      // Get the encryption key (may be inactive if rotated)
      const encryptionKey = await this.getEncryptionKey(document.encryptionKeyId, document.encryptionKeyName);
      if (!encryptionKey) {
        throw new Error('Encryption key not found');
      }

      // Extract auth tag and encrypted content
      const authTag = encryptedData.slice(0, 16);
      const encrypted = encryptedData.slice(16);

      // Decrypt the file
      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        Buffer.from(encryptionKey.keyValue, 'base64'),
        Buffer.from(document.encryptionIv, 'base64')
      );
      
      decipher.setAuthTag(authTag);
      
      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);

      // Verify checksum
      const actualChecksum = crypto.createHash('sha256').update(decrypted).digest('hex');
      if (actualChecksum !== document.checksum) {
        await this.logAccess(documentId, userId, 'download', 'failed', 'Checksum mismatch');
        throw new Error('Document integrity check failed');
      }

      // Log successful access
      await this.logAccess(documentId, userId, 'download', 'success');

      // Audit log
      await auditService.logAction({
        userId,
        action: 'DOCUMENT_DOWNLOADED',
        entityType: 'document',
        entityId: documentId,
        details: {
          documentType: document.documentType,
          fileName: document.fileName,
        },
      });

      return {
        fileName: document.fileName,
        mimeType: document.mimeType,
        data: decrypted,
      };
    } catch (error) {
      console.error('Document download failed:', error);
      throw error;
    }
  }

  /**
   * Delete a document and its encrypted file
   */
  async deleteDocument(documentId: string, userId: string, reason?: string): Promise<void> {
    try {
      const [document] = await db
        .select()
        .from(documents)
        .where(eq(documents.id, documentId));

      if (!document) {
        throw new Error('Document not found');
      }

      // Check permissions
      if (document.userId !== userId && !(await this.hasAdminAccess(userId))) {
        await this.logAccess(documentId, userId, 'delete', 'denied', 'Unauthorized');
        throw new Error('Unauthorized');
      }

      // Delete the encrypted file
      await this.deleteEncryptedFile(document.storagePath);

      // Delete from database
      await db.delete(documents).where(eq(documents.id, documentId));

      // Log the deletion
      await this.logAccess(documentId, userId, 'delete', 'success', reason);

      // Audit log
      await auditService.logAction({
        userId,
        action: 'DOCUMENT_DELETED',
        entityType: 'document',
        entityId: documentId,
        details: {
          documentType: document.documentType,
          fileName: document.fileName,
          reason,
        },
      });
    } catch (error) {
      console.error('Document deletion failed:', error);
      throw error;
    }
  }

  /**
   * List user's documents
   */
  async listUserDocuments(userId: string): Promise<Document[]> {
    return await db
      .select()
      .from(documents)
      .where(eq(documents.userId, userId))
      .orderBy(desc(documents.uploadedAt));
  }

  /**
   * Verify a document (admin action)
   */
  async verifyDocument(documentId: string, verifiedBy: string, approved: boolean, reason?: string): Promise<void> {
    try {
      const status = approved ? 'verified' : 'rejected';
      
      await db
        .update(documents)
        .set({
          status,
          verifiedAt: new Date(),
          verifiedBy,
          rejectionReason: approved ? null : reason,
        })
        .where(eq(documents.id, documentId));

      await this.logAccess(documentId, verifiedBy, approved ? 'verify' : 'reject', 'success', reason);

      await auditService.logAction({
        userId: verifiedBy,
        action: approved ? 'DOCUMENT_VERIFIED' : 'DOCUMENT_REJECTED',
        entityType: 'document',
        entityId: documentId,
        details: { reason },
      });
    } catch (error) {
      console.error('Document verification failed:', error);
      throw error;
    }
  }

  /**
   * Get document access logs for compliance
   */
  async getDocumentAccessLogs(documentId: string): Promise<any[]> {
    return await db
      .select()
      .from(documentAccessLogs)
      .where(eq(documentAccessLogs.documentId, documentId))
      .orderBy(desc(documentAccessLogs.accessedAt));
  }

  // Private helper methods

  private validateFile(fileBuffer: Buffer, mimeType: string): boolean {
    if (fileBuffer.length > MAX_FILE_SIZE) {
      return false;
    }
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      return false;
    }
    return true;
  }

  private generateStoragePath(userId: string, documentId: string): string {
    // Create a hierarchical structure for better filesystem performance
    const userHash = crypto.createHash('sha256').update(userId).digest('hex');
    const dir1 = userHash.substring(0, 2);
    const dir2 = userHash.substring(2, 4);
    return path.join(dir1, dir2, userId, `${documentId}.enc`);
  }

  private async saveEncryptedFile(relativePath: string, data: Buffer): Promise<void> {
    const fullPath = path.join(DOCUMENT_STORAGE_PATH, relativePath);
    const dir = path.dirname(fullPath);
    
    await fs.mkdir(dir, { recursive: true, mode: 0o700 });
    await fs.writeFile(fullPath, data, { mode: 0o600 });
  }

  private async readEncryptedFile(relativePath: string): Promise<Buffer> {
    const fullPath = path.join(DOCUMENT_STORAGE_PATH, relativePath);
    return await fs.readFile(fullPath);
  }

  private async deleteEncryptedFile(relativePath: string): Promise<void> {
    const fullPath = path.join(DOCUMENT_STORAGE_PATH, relativePath);
    await fs.unlink(fullPath);
  }

  private async getEncryptionKey(keyId: number, keyName: string): Promise<any> {
    // First try to get by ID (may be inactive after rotation)
    const [key] = await db
      .select()
      .from(encryptionKeys)
      .where(and(
        eq(encryptionKeys.id, keyId),
        eq(encryptionKeys.keyName, keyName)
      ));
    
    return key;
  }

  private async hasAdminAccess(userId: string): Promise<boolean> {
    // TODO: Implement proper admin role checking
    // For now, return false
    return false;
  }

  private async logAccess(
    documentId: string,
    userId: string,
    action: string,
    outcome: string,
    reason?: string
  ): Promise<void> {
    try {
      await db.insert(documentAccessLogs).values({
        documentId,
        accessedBy: userId,
        action,
        outcome,
        reason,
        ipAddress: null, // TODO: Get from request context
        userAgent: null, // TODO: Get from request context
      });
    } catch (error) {
      console.error('Failed to log document access:', error);
    }
  }
}

export const documentService = new DocumentService();