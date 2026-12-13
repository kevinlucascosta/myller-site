/// Express routes for the Favorites feature.
// Follows the same patterns as existing routes (customer-auth, admin-auth).

import { Router } from 'express';
import {
  handleToggleFavorite,
  handleListFavorites,
} from './service.js';
import { validateFavoriteToggle } from './validator.js';
import { requireAuth, requireOwner, requireAdmin } from '../middlewares.js';

const router = Router();

// -- Public routes (customer-auth protected) --

/**
 * POST /api/favorites/:productId
 * Add or remove a product from the customer's favorites.
 * Middleware `requireAuth` ensures only authenticated customers.
 */
router.post(
  '/:productId',
  requireAuth,
  (req: import('express').Request, res: import('express').Response) => {
    return handleToggleFavorite(req, res);
  }
);

/**
 * POST /api/favorites/:productId/:variantId
 * Add or remove a product variant (size) from favorites.
 */
router.post(
  '/:productId/:variantId',
  requireAuth,
  (req: import('express').Request, res: import('express').Response) => {
    return handleToggleFavorite(req, res);
  }
);

/**
 * GET /api/favorites
 * List all favorites for the authenticated customer.
 */
router.get(
  '/',
  requireAuth,
  (req: import('express').Request, res: import('express').Response) => {
    return handleListFavorites(req, res);
  }
);

// -- Admin routes (optional, for managing favorites system-wide) --

/**
 * DELETE /api/favorites/clear-all (admin only)
 * Clear all favorites (use with caution).
 * Only for administrative cleanup.
 */
router.delete(
  '/clear-all',
  requireOwner,
  (req: import('express').Request, res: import('express').Response) => {
    // Admin cleanup — placeholder for future implementation
    res.status(204).end();
  }
);

export default router;