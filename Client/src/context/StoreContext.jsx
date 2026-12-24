import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { api, ensureCsrfToken, extractErrorMessage } from '../services/api.js';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [storeConfig, setStoreConfig] = useState({
    storeName: 'ShopEZ',
    officialTitle: 'ShopEZ: One-Stop Shop for Online Purchases',
    storeTagline: 'Discover More. Spend Less.',
    deliverySettings: {
      standardCost: 15000,
      expressCost: 35000,
      freeShippingThreshold: 500000,
      standardEtaDays: '3-5 business days',
      expressEtaDays: '1-2 business days',
    },
    simulatedPaymentNotice:
      'Simulated payment methods are processed locally only. No real money is charged.',
  });
  const [cart, setCart] = useState({ items: [], savedForLater: [], summary: { itemCount: 0 } });
  const [wishlistItems, setWishlistItems] = useState([]);
  const [compareProducts, setCompareProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    try {
      const { data } = await api.get('/cart');
      setCart({ items: data.items || [], savedForLater: data.savedForLater || [], summary: data.summary || {} });
    } catch {
      // Quietly keep empty cart state on transient failure
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const { data } = await api.get('/wishlist');
      setWishlistItems(data.items || []);
    } catch {
      // Ignore
    }
  }, []);

  const refreshCompare = useCallback(async () => {
    try {
      const { data } = await api.get('/compare');
      setCompareProducts(data.products || []);
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    (async () => {
      await ensureCsrfToken().catch(() => {});
      const [cfgRes, catRes] = await Promise.allSettled([
        api.get('/store/config'),
        api.get('/categories'),
      ]);
      if (cfgRes.status === 'fulfilled' && cfgRes.value.data?.store) {
        setStoreConfig(cfgRes.value.data.store);
      }
      if (catRes.status === 'fulfilled' && catRes.value.data?.categories) {
        setCategories(catRes.value.data.categories);
      }
      await Promise.all([refreshCart(), refreshWishlist(), refreshCompare()]);
    })();
  }, [refreshCart, refreshWishlist, refreshCompare]);

  const addToCart = useCallback(
    async ({ productId, quantity = 1, selectedSize = '', selectedColor = '', silent = false }) => {
      setCartLoading(true);
      try {
        const { data } = await api.post('/cart/items', {
          productId,
          quantity,
          selectedSize,
          selectedColor,
        });
        setCart({ items: data.items || [], savedForLater: data.savedForLater || [], summary: data.summary || {} });
        if (!silent) toast.success(data.message || 'Added to cart.');
        return { ok: true, data };
      } catch (err) {
        const msg = extractErrorMessage(err, 'Could not add item to cart.');
        toast.error(msg);
        return { ok: false, error: msg };
      } finally {
        setCartLoading(false);
      }
    },
    []
  );

  const updateCartItem = useCallback(async (itemId, updates) => {
    try {
      const { data } = await api.patch(`/cart/items/${itemId}`, updates);
      setCart({ items: data.items || [], savedForLater: data.savedForLater || [], summary: data.summary || {} });
      return { ok: true };
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not update cart item.'));
      return { ok: false };
    }
  }, []);

  const removeCartItem = useCallback(async (itemId) => {
    try {
      const { data } = await api.delete(`/cart/items/${itemId}`);
      setCart({ items: data.items || [], savedForLater: data.savedForLater || [], summary: data.summary || {} });
      toast.success('Item removed from cart.');
      return { ok: true };
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not remove item.'));
      return { ok: false };
    }
  }, []);

  const toggleWishlist = useCallback(
    async (productId) => {
      try {
        const { data } = await api.post(`/wishlist/${productId}`);
        toast.success(data.message);
        await refreshWishlist();
        return data.inWishlist;
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Could not update wishlist.'));
        return false;
      }
    },
    [refreshWishlist]
  );

  const isInWishlist = useCallback(
    (productId) => wishlistItems.some((it) => String(it.product?._id) === String(productId)),
    [wishlistItems]
  );

  const addToCompare = useCallback(
    async (productId) => {
      try {
        const { data } = await api.post(`/compare/${productId}`);
        toast.success(data.message);
        await refreshCompare();
        return true;
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Could not add to comparison.'));
        return false;
      }
    },
    [refreshCompare]
  );

  const removeFromCompare = useCallback(
    async (productId) => {
      try {
        await api.delete(`/compare/${productId}`);
        await refreshCompare();
      } catch {
        // Ignore
      }
    },
    [refreshCompare]
  );

  const clearCompare = useCallback(async () => {
    try {
      await api.delete('/compare');
      setCompareProducts([]);
    } catch {
      // Ignore
    }
  }, []);

  const isInCompare = useCallback(
    (productId) => compareProducts.some((p) => String(p._id) === String(productId)),
    [compareProducts]
  );

  const value = {
    storeConfig,
    categories,
    cart,
    cartLoading,
    wishlistItems,
    compareProducts,
    refreshCart,
    refreshWishlist,
    refreshCompare,
    addToCart,
    updateCartItem,
    removeCartItem,
    toggleWishlist,
    isInWishlist,
    addToCompare,
    removeFromCompare,
    clearCompare,
    isInCompare,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
