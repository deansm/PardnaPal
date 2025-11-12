import { Request, Response, NextFunction } from 'express';
import { auditService } from './auditService';

// Extend Express Request type to include audit context
declare global {
  namespace Express {
    interface Request {
      auditContext?: {
        userId?: string;
        ipAddress?: string;
        userAgent?: string;
        requestId?: string;
      };
    }
  }
}

/**
 * Extract IP address from request (handles proxies)
 */
function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

/**
 * Middleware to add audit context to requests
 */
export function auditContext(req: Request, res: Response, next: NextFunction) {
  req.auditContext = {
    userId: (req.user as any)?.claims?.sub,
    ipAddress: getClientIp(req),
    userAgent: req.headers['user-agent'] as string,
    requestId: req.headers['x-request-id'] as string || crypto.randomUUID(),
  };
  next();
}

/**
 * Audit specific API actions
 */
export function auditApiAction(action: string, entityType: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Store original res.json to intercept response
    const originalJson = res.json;
    res.json = function(data: any) {
      // Log the action after successful response
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const entityId = data?.id || req.params.id || req.params.groupId || 'unknown';
        
        auditService.createAuditLog({
          userId: req.auditContext?.userId || null,
          action,
          entityType,
          entityId: String(entityId),
          metadata: {
            method: req.method,
            path: req.path,
            query: req.query,
            // Don't log sensitive data from body
            body: sanitizeRequestBody(req.body),
            responseStatus: res.statusCode,
          },
          ipAddress: req.auditContext?.ipAddress,
          userAgent: req.auditContext?.userAgent,
          requestId: req.auditContext?.requestId,
        }).catch(error => {
          console.error('Failed to create audit log:', error);
        });
      }
      
      return originalJson.call(this, data);
    };
    
    next();
  };
}

/**
 * Remove sensitive data from request body before logging
 */
function sanitizeRequestBody(body: any): any {
  if (!body) return null;
  
  const sensitive = ['password', 'token', 'secret', 'apiKey', 'creditCard', 'ssn', 'bankAccount'];
  const sanitized = { ...body };
  
  for (const key of Object.keys(sanitized)) {
    if (sensitive.some(s => key.toLowerCase().includes(s))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeRequestBody(sanitized[key]);
    }
  }
  
  return sanitized;
}

/**
 * Audit login attempts
 */
export async function auditLogin(req: Request, success: boolean) {
  const email = req.body?.email || 'unknown';
  await auditService.createAuditLog({
    userId: success ? (req.user as any)?.claims?.sub : null,
    action: success ? 'auth.login.success' : 'auth.login.failed',
    entityType: 'auth',
    entityId: email,
    metadata: {
      email,
      success,
      timestamp: new Date().toISOString(),
    },
    ipAddress: getClientIp(req),
    userAgent: req.headers['user-agent'] as string,
    requestId: crypto.randomUUID(),
  });
}

/**
 * Audit logout
 */
export async function auditLogout(req: Request) {
  const userId = (req.user as any)?.claims?.sub;
  if (userId) {
    await auditService.createAuditLog({
      userId,
      action: 'auth.logout',
      entityType: 'auth',
      entityId: userId,
      metadata: {
        timestamp: new Date().toISOString(),
      },
      ipAddress: getClientIp(req),
      userAgent: req.headers['user-agent'] as string,
      requestId: crypto.randomUUID(),
    });
  }
}

/**
 * Audit financial transactions
 */
export async function auditFinancialAction(
  req: Request,
  action: 'payment' | 'payout' | 'refund',
  transactionId: string,
  amount: number,
  status: 'initiated' | 'completed' | 'failed',
  metadata?: any
) {
  const fullAction = `financial.${action}.${status}`;
  
  await auditService.createAuditLog({
    userId: req.auditContext?.userId || null,
    action: fullAction,
    entityType: 'financial',
    entityId: transactionId,
    metadata: {
      ...metadata,
      amount,
      currency: 'USD',
      timestamp: new Date().toISOString(),
    },
    ipAddress: req.auditContext?.ipAddress,
    userAgent: req.auditContext?.userAgent,
    requestId: req.auditContext?.requestId,
  });
}