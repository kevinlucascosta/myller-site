/// Zod validators for coupon input.
// Used by route handlers and service layer.

import { type z } from 'zod';
import {
  couponCodeSchema,
  couponPercentualSchema,
  couponValorFixoSchema,
  couponValiditySchema,
  couponEligibilitySchema,
} from './types.js';

export type { CouponEligibility } from './types.js';

// Validate coupon code format
export function validateCouponCode(
  code: unknown
): z.infer<typeof couponCodeSchema> {
  const result = couponCodeSchema.safeParse(code);
  if (!result.success) {
    throw new Error(
      JSON.stringify(Object.values(result.error.format()).flat())
    );
  }
  return result.data;
}

// Validate percentual coupon data
export function validateCouponPercentual(
  data: unknown
): z.infer<typeof couponPercentualSchema> {
  const result = couponPercentualSchema.safeParse(data);
  if (!result.success) {
    throw new Error(
      JSON.stringify(Object.values(result.error.format()).flat())
    );
  }
  return result.data;
}

// Validate valor fixo coupon data
export function validateCouponValorFixo(
  data: unknown
): z.infer<typeof couponValorFixoSchema> {
  const result = couponValorFixoSchema.safeParse(data);
  if (!result.success) {
    throw new Error(
      JSON.stringify(Object.values(result.error.format()).flat())
    );
  }
  return result.data;
}

// Validate coupon validity dates
export function validateCouponValidity(
  data: unknown
): z.infer<typeof couponValiditySchema> {
  const result = couponValiditySchema.safeParse(data);
  if (!result.success) {
    throw new Error(
      JSON.stringify(Object.values(result.error.format()).flat())
    );
  }
  return result.data;
}

// Validate coupon eligibility result
export function validateCouponEligibility(
  data: unknown
): z.infer<typeof couponEligibilitySchema> {
  const result = couponEligibilitySchema.safeParse(data);
  if (!result.success) {
    throw new Error(
      JSON.stringify(Object.values(result.error.format()).flat())
    );
  }
  return result.data;
}