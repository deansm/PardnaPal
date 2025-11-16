import type { RequestHandler } from "express";

// IMPORTANT: Add your admin email addresses to this allowlist
// Only emails in this list will have admin access
// Example: ['admin@pardna.com', 'owner@company.com']
const ADMIN_EMAILS = process.env.ADMIN_EMAILS 
  ? process.env.ADMIN_EMAILS.split(',').map(email => email.trim())
  : [];

// Fallback for development/testing
if (ADMIN_EMAILS.length === 0 && process.env.NODE_ENV !== 'production') {
  console.warn('WARNING: No ADMIN_EMAILS configured. Admin features will be inaccessible.');
  console.warn('Set ADMIN_EMAILS environment variable with comma-separated admin emails.');
}

export const isAdmin: RequestHandler = async (req: any, res, next) => {
  try {
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    // Check multiple possible locations for email
    const userEmail = user.email || user.claims?.email || '';
    
    console.log('Admin check - User email:', userEmail, 'Admin emails:', ADMIN_EMAILS);
    
    // Strict allowlist check - user email must exactly match an entry
    const isAdminUser = ADMIN_EMAILS.includes(userEmail);
    
    if (!isAdminUser) {
      console.log('Access denied for:', userEmail, 'Allowed:', ADMIN_EMAILS);
      return res.status(403).json({ 
        message: "Access denied. Admin privileges required.",
        error: "ADMIN_ACCESS_REQUIRED"
      });
    }

    next();
  } catch (error: any) {
    console.error("Admin auth error:", error);
    res.status(500).json({ message: "Authentication error" });
  }
};
