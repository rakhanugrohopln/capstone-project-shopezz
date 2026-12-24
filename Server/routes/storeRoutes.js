import { Router } from 'express';
import {
  getStoreConfig,
  getHomepageData,
  listCategories,
  listProducts,
  getProductDetail,
  getRecommendations,
} from '../controllers/catalogController.js';
import {
  getWishlist,
  toggleWishlist,
  removeFromWishlist,
  getCompareList,
  addToCompare,
  removeFromCompare,
  clearCompare,
  submitVerifiedReview,
  getActivePromotionsPublic,
} from '../controllers/guestExtrasController.js';
import { getCart, addToCart, updateCartItem, removeCartItem } from '../controllers/cartController.js';
import {
  previewPromo,
  createOrder,
  getMyOrders,
  getMyOrderByNumber,
  trackOrder,
  cancelMyOrder,
} from '../controllers/orderController.js';
import { trackOrderLimiter } from '../middleware/rateLimiters.js';
import {
  validateBody,
  cartItemSchema,
  cartUpdateSchema,
  createOrderSchema,
  trackOrderSchema,
  reviewCreateSchema,
} from '../validators/schemas.js';

const router = Router();

// Public storefront config & catalog
router.get('/store/config', getStoreConfig);
router.get('/homepage', getHomepageData);
router.get('/categories', listCategories);
router.get('/products', listProducts);
router.get('/products/:id', getProductDetail);
router.get('/recommendations', getRecommendations);
router.get('/promotions/active', getActivePromotionsPublic);

// Guest shopping cart
router.get('/cart', getCart);
router.post('/cart/items', validateBody(cartItemSchema), addToCart);
router.patch('/cart/items/:id', validateBody(cartUpdateSchema), updateCartItem);
router.delete('/cart/items/:id', removeCartItem);

// Orders & secure tracking
router.post('/orders/preview-promo', previewPromo);
router.post('/orders', validateBody(createOrderSchema), createOrder);
router.get('/orders/mine', getMyOrders);
router.get('/orders/mine/:orderNumber', getMyOrderByNumber);
router.post('/orders/track', trackOrderLimiter, validateBody(trackOrderSchema), trackOrder);
router.patch('/orders/:id/cancel', cancelMyOrder);

// Wishlist
router.get('/wishlist', getWishlist);
router.post('/wishlist/:productId', toggleWishlist);
router.delete('/wishlist/:productId', removeFromWishlist);

// Product comparison (up to 4)
router.get('/compare', getCompareList);
router.post('/compare/:productId', addToCompare);
router.delete('/compare/:productId', removeFromCompare);
router.delete('/compare', clearCompare);

// Verified customer reviews
router.post('/reviews', validateBody(reviewCreateSchema), submitVerifiedReview);

export default router;
