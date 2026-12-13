/// Express routes for the Coupons feature.
// Follows the same patterns as existing routes (admin, checkout).

import { Router } from 'express';
import {
  handleValidateCoupon,
  handleGetCouponByCode,
} from '../modules/coupons.js';
import { validateCouponCode } from '../modules/coupons.js';

const router = Router();

// -- Public routes (checkout) --

/**
 * POST /api/checkout/coupon - Validate coupon at checkout.
 * Body: { code: string, orderCents: number }
 * Returns: eligibility, discount amount, final total
 */
router.post(
  '/checkout/coupon',
  validateCouponCode,
  (req: import('express').Request, res: import('express').Response) => {
    return handleValidateCoupon(req, res);
  }
);

/**
 * GET /api/coupons/:code - Get coupon details (public, for preview).
 */
router.get(
  '/:code',
  validateCouponCode,
  (req: import('express').Request, res: import('express').Response) => {
    return handleGetCouponByCode(req, res);
  }
);

// -- Admin routes (OWNER/ADMIN) --

/**
 * POST /api/coupons - Create a new coupon.
 * Requires authentication and admin role.
 */
router.post(
  '/',
  // requireOwner, // TODO: enable when auth is fully wired
  (req: import('express').Request, res: import('express').Response) => {
    // Placeholder - will be implemented when auth/DB is authorized
    res.status(501).json({ error: 'Não implementado - serviço stub' });
  }
);

/**
 * PUT /api/coupons/:id - Update a coupon.
 * Requires authentication and admin role.
 */
router.put(
  '/:id',
  // requireOwner, // TODO: enable when auth is fully wired
  (req: import('express').Request, res: import('express').Response) => {
    // Placeholder - will be implemented when auth is fully wired
    res.status(501).json({ error: 'Não implementado - serviço stub' });
  }
);

/**
 * DELETE /api/coupons/:id - Soft-delete a coupon (set isActive: false).
 * Requires authentication and admin role.
 */
router.delete(
  '/:id',
  // requireOwner, // TODO: enable when auth is fully wired
  (req: import('express').Request, res: import('express').Response) => {
    // Placeholder - will be implemented when auth is fully wired
    res.status(501).json({ error: 'Não implementado - serviço stub' });
  }
);

export default router;