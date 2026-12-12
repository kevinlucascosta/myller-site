import type { Request, Response, NextFunction } from 'express';
import { getPrisma } from '../database/prisma.js';
import { getSessionTokenFromRequest, verifyAdminSessionToken } from '../shared/security/session.js';

export type AdminAuthContext = {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'MANAGER' | 'OPERATOR';
};

declare global {
  namespace Express {
    interface Request {
      admin?: AdminAuthContext;
    }
  }
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const token = getSessionTokenFromRequest(req);
    if (!token) {
      res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } });
      return;
    }

    const payload = await verifyAdminSessionToken(token);
    if (!payload) {
      res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired session.' } });
      return;
    }

    const prisma = getPrisma();
    const admin = await prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });

    if (!admin) {
      res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired session.' } });
      return;
    }

    if (!admin.isActive) {
      res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Account is disabled.' } });
      return;
    }

    req.admin = { id: admin.id, email: admin.email, name: admin.name, role: admin.role };
    next();
  } catch (err) {
    // DB unavailable or misconfig -> clear error, no stack trace.
    const message = err instanceof Error ? err.message : '';
    if (message.includes('DATABASE_URL') || message.includes('ADMIN_SESSION_SECRET')) {
      res.status(503).json({ success: false, error: { code: 'SERVICE_UNAVAILABLE', message: 'Admin service is temporarily unavailable.' } });
      return;
    }
    next(err);
  }
}
