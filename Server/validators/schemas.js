import { z } from 'zod';
import { AppError } from '../utils/helpers.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`);
      return next(new AppError(400, details[0] || 'Invalid request data.', 'VALIDATION_ERROR', details));
    }
    req.validatedBody = result.data;
    next();
  };
}

export const loginSchema = z.object({
  username: z.string().min(1, 'Username is required.').max(60),
  // Do NOT trim password — preserve intentional whitespace characters
  password: z.string().min(1, 'Password is required.').max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(128, 'New password is too long.'),
  confirmPassword: z.string().min(1, 'Please confirm the new password.'),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'New password and confirmation do not match.',
  path: ['confirmPassword'],
});

export const cartItemSchema = z.object({
  productId: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Valid product ID is required.'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1.').max(99, 'Maximum quantity is 99.'),
  selectedSize: z.string().max(40).optional().default(''),
  selectedColor: z.string().max(40).optional().default(''),
});

export const cartUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(99).optional(),
  selectedSize: z.string().max(40).optional(),
  selectedColor: z.string().max(40).optional(),
  savedForLater: z.boolean().optional(),
});

export const createOrderSchema = z.object({
  customer: z.object({
    fullName: z.string().trim().min(2, 'Full name is required.').max(120),
    email: z.string().trim().email('A valid email address is required.').max(160),
    phone: z.string().trim().min(7, 'A valid phone number is required.').max(30),
  }),
  shippingAddress: z.object({
    recipientName: z.string().trim().min(2, 'Recipient name is required.').max(120),
    street: z.string().trim().min(5, 'Street address is required.').max(300),
    city: z.string().trim().min(2, 'City is required.').max(100),
    province: z.string().trim().min(2, 'Province is required.').max(100),
    postalCode: z.string().trim().min(4, 'Postal code is required.').max(16),
    country: z.string().trim().min(2).max(80).default('Indonesia'),
    notes: z.string().trim().max(400).optional().default(''),
    specialRequests: z.string().trim().max(400).optional().default(''),
  }),
  deliveryMethod: z.enum(['standard', 'express']),
  paymentMethod: z.enum(['cod', 'bank_transfer_simulated', 'digital_wallet_simulated']),
  promoCode: z.string().trim().max(40).optional().default(''),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
  // Optional direct buy-now items (server still verifies real prices/stock from MongoDB!)
  directItems: z
    .array(
      z.object({
        productId: z.string().regex(/^[a-fA-F0-9]{24}$/),
        quantity: z.number().int().min(1).max(99),
        selectedSize: z.string().max(40).optional().default(''),
        selectedColor: z.string().max(40).optional().default(''),
      })
    )
    .optional(),
});

export const trackOrderSchema = z.object({
  orderNumber: z.string().trim().min(5, 'Order number is required.').max(40),
  accessToken: z.string().trim().min(16, 'Order access token is required.').max(128),
});

export const reviewCreateSchema = z.object({
  orderNumber: z.string().trim().min(5, 'Order number is required.'),
  accessToken: z.string().trim().optional(),
  productId: z.string().regex(/^[a-fA-F0-9]{24}$/),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3, 'Review title must be at least 3 characters.').max(140),
  comment: z.string().trim().min(10, 'Review comment must be at least 10 characters.').max(2000),
});
