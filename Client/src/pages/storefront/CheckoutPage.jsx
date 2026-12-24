import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Check, Truck, Zap, Wallet, Building2, Banknote, ShieldCheck, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, extractErrorMessage } from '../../services/api.js';
import { useStore } from '../../context/StoreContext.jsx';
import SafeImage from '../../components/common/SafeImage.jsx';
import { formatRupiah, paymentMethodLabel } from '../../utils/format.js';

const STEPS = [
  { id: 1, label: 'Customer Info' },
  { id: 2, label: 'Shipping Address' },
  { id: 3, label: 'Delivery Method' },
  { id: 4, label: 'Payment Method' },
  { id: 5, label: 'Order Review' },
];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, storeConfig, refreshCart } = useStore();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const idempotencyKey = useMemo(
    () => `shopez-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`,
    []
  );

  const [customer, setCustomer] = useState({ fullName: '', email: '', phone: '' });
  const [shipping, setShipping] = useState({
    recipientName: '',
    street: '',
    city: '',
    province: '',
    postalCode: '',
    country: 'Indonesia',
    notes: '',
    specialRequests: '',
  });
  const [deliveryMethod, setDeliveryMethod] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer_simulated');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState({ code: '', discount: 0 });
  const [promoLoading, setPromoLoading] = useState(false);
  const [activePromos, setActivePromos] = useState([]);

  useEffect(() => {
    document.title = 'Checkout — ShopEZ: One-Stop Shop for Online Purchases';
    api.get('/promotions/active').then((r) => setActivePromos(r.data?.promotions || [])).catch(() => {});
  }, []);

  const items = cart.items || [];
  const s = cart.summary || {};
  const ds = storeConfig?.deliverySettings || {
    standardCost: 15000,
    expressCost: 35000,
    freeShippingThreshold: 500000,
    standardEtaDays: '3-5 business days',
    expressEtaDays: '1-2 business days',
  };

  const netSubtotal = Math.max(0, (s.netSubtotal || 0) - appliedPromo.discount);
  const shippingCost =
    deliveryMethod === 'express'
      ? ds.expressCost
      : netSubtotal >= ds.freeShippingThreshold
        ? 0
        : ds.standardCost;
  const grandTotal = netSubtotal + shippingCost;

  const validateStep = (target) => {
    if (target >= 2) {
      if (customer.fullName.trim().length < 2) {
        toast.error('Please enter your full name.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) {
        toast.error('Please enter a valid email address.');
        return false;
      }
      if (customer.phone.trim().length < 7) {
        toast.error('Please enter a valid phone number.');
        return false;
      }
    }
    if (target >= 3) {
      if (shipping.recipientName.trim().length < 2 || shipping.street.trim().length < 5) {
        toast.error('Please complete the recipient name and street address.');
        return false;
      }
      if (!shipping.city.trim() || !shipping.province.trim() || shipping.postalCode.trim().length < 4) {
        toast.error('Please enter city, province, and postal code.');
        return false;
      }
    }
    return true;
  };

  const goNext = () => {
    if (validateStep(step + 1)) setStep((cur) => Math.min(5, cur + 1));
  };

  const applyPromo = async (overrideCode) => {
    const code = (overrideCode ?? promoCodeInput).trim().toUpperCase();
    if (!code) return;
    setPromoLoading(true);
    try {
      const { data } = await api.post('/orders/preview-promo', { code, deliveryMethod });
      setAppliedPromo({ code: data.promoCode, discount: data.promoDiscount });
      setPromoCodeInput(data.promoCode);
      toast.success(data.message || 'Promo applied.');
    } catch (err) {
      setAppliedPromo({ code: '', discount: 0 });
      toast.error(extractErrorMessage(err, 'Invalid promo code.'));
    } finally {
      setPromoLoading(false);
    }
  };

  const handleConfirmOrder = async () => {
    if (!validateStep(5)) return;
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        customer,
        shippingAddress: shipping,
        deliveryMethod,
        paymentMethod,
        promoCode: appliedPromo.code || '',
        idempotencyKey,
      });

      // Store latest access token in sessionStorage strictly for immediate confirmation view
      if (data.accessToken) {
        sessionStorage.setItem(`shopez_tok_${data.order.orderNumber}`, data.accessToken);
      }

      await refreshCart();
      toast.success('Order confirmed!');
      navigate(`/order-confirmation/${data.order.orderNumber}`, {
        state: { order: data.order, accessToken: data.accessToken },
        replace: true,
      });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to place order. Please review your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-store-text">Your cart is empty</h1>
        <p className="text-sm text-store-muted mt-2">Add products to your cart before checking out.</p>
        <Link
          to="/products"
          className="mt-5 inline-block px-6 py-3 rounded-xl bg-store-primary text-white text-sm font-bold"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-store-text tracking-tight">
          Guest Checkout
        </h1>
        <p className="text-xs sm:text-sm text-store-muted mt-1">
          No account registration required. Complete your purchase in 5 clear steps.
        </p>
      </div>

      {/* Stepper */}
      <ol className="flex items-center gap-2 overflow-x-auto pb-2 mb-6">
        {STEPS.map((st) => {
          const done = st.id < step;
          const active = st.id === step;
          return (
            <li key={st.id} className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (st.id < step || validateStep(st.id)) setStep(st.id);
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  active
                    ? 'bg-store-primary text-white'
                    : done
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-white text-store-muted border border-slate-200'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                  {done ? <Check className="w-3 h-3" /> : st.id}
                </span>
                {st.label}
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-store-text">Step 1: Customer Information</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  required
                  value={customer.fullName}
                  onChange={(e) => setCustomer((c) => ({ ...c, fullName: e.target.value }))}
                  placeholder="e.g., Sarah Jenkins"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-store-primary focus:outline-none"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={customer.email}
                    onChange={(e) => setCustomer((c) => ({ ...c, email: e.target.value }))}
                    placeholder="sarah@example.com"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-store-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    required
                    value={customer.phone}
                    onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))}
                    placeholder="+62 812 3456 7890"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-store-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-store-text">Step 2: Shipping Address</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Recipient Name *</label>
                <input
                  required
                  value={shipping.recipientName}
                  onChange={(e) => setShipping((p) => ({ ...p, recipientName: e.target.value }))}
                  placeholder="e.g., Emily Parker"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-store-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Street Address *</label>
                <textarea
                  required
                  rows={2}
                  value={shipping.street}
                  onChange={(e) => setShipping((p) => ({ ...p, street: e.target.value }))}
                  placeholder="Street name, building number, apartment"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-store-primary focus:outline-none"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    required
                    value={shipping.city}
                    onChange={(e) => setShipping((p) => ({ ...p, city: e.target.value }))}
                    placeholder="Jakarta"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Province *</label>
                  <input
                    required
                    value={shipping.province}
                    onChange={(e) => setShipping((p) => ({ ...p, province: e.target.value }))}
                    placeholder="DKI Jakarta"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Postal Code *</label>
                  <input
                    required
                    value={shipping.postalCode}
                    onChange={(e) => setShipping((p) => ({ ...p, postalCode: e.target.value }))}
                    placeholder="12930"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Country *</label>
                <input
                  value={shipping.country}
                  onChange={(e) => setShipping((p) => ({ ...p, country: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Notes</label>
                  <input
                    value={shipping.notes}
                    onChange={(e) => setShipping((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Gate code, drop-off spot..."
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Special Product Requests</label>
                  <input
                    value={shipping.specialRequests}
                    onChange={(e) => setShipping((p) => ({ ...p, specialRequests: e.target.value }))}
                    placeholder="e.g., Gift wrap with birthday card"
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-store-text">Step 3: Delivery Method</h2>
              {[
                {
                  id: 'standard',
                  title: 'Standard Delivery',
                  eta: ds.standardEtaDays || '3-5 business days',
                  cost: netSubtotal >= ds.freeShippingThreshold ? 0 : ds.standardCost,
                  icon: Truck,
                },
                {
                  id: 'express',
                  title: 'Express Delivery',
                  eta: ds.expressEtaDays || '1-2 business days',
                  cost: ds.expressCost,
                  icon: Zap,
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition ${
                    deliveryMethod === opt.id
                      ? 'border-store-primary bg-indigo-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryMethod === opt.id}
                    onChange={() => setDeliveryMethod(opt.id)}
                  />
                  <opt.icon className="w-5 h-5 text-store-primary shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-store-text">{opt.title}</p>
                    <p className="text-xs text-store-muted">Estimated arrival: {opt.eta}</p>
                  </div>
                  <span className="text-sm font-extrabold text-store-text">
                    {opt.cost === 0 ? <span className="text-emerald-600">Free</span> : formatRupiah(opt.cost)}
                  </span>
                </label>
              ))}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-store-text">Step 4: Payment Method</h2>
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Important Notice:</strong> Simulated payment methods are executed locally for order workflow confirmation only. No real payment card details are collected and no real money is charged.
              </div>
              {[
                {
                  id: 'cod',
                  title: 'Cash on Delivery',
                  desc: 'Pay in cash when your package arrives at the shipping address.',
                  icon: Banknote,
                },
                {
                  id: 'bank_transfer_simulated',
                  title: 'Simulated Bank Transfer (No real payment processed)',
                  desc: 'Generates a simulated transfer reference number stored in your order record.',
                  icon: Building2,
                },
                {
                  id: 'digital_wallet_simulated',
                  title: 'Simulated Digital Wallet (No real payment processed)',
                  desc: 'Simulates an instant digital wallet payment locally with no real transaction.',
                  icon: Wallet,
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-4 p-4 rounded-xl border-2 cursor-pointer transition ${
                    paymentMethod === opt.id
                      ? 'border-store-primary bg-indigo-50/50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    className="mt-1"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                  />
                  <opt.icon className="w-5 h-5 text-store-primary mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-store-text">{opt.title}</p>
                    <p className="text-xs text-store-muted mt-0.5">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-store-text">Step 5: Order Review</h2>
              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-bold text-store-text mb-1">Customer</p>
                  <p>{customer.fullName}</p>
                  <p className="text-store-muted">{customer.email}</p>
                  <p className="text-store-muted">{customer.phone}</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-bold text-store-text mb-1">Shipping Address</p>
                  <p>{shipping.recipientName}</p>
                  <p className="text-store-muted">{shipping.street}</p>
                  <p className="text-store-muted">{shipping.city}, {shipping.province} {shipping.postalCode}</p>
                  <p className="text-store-muted">{shipping.country}</p>
                  {shipping.specialRequests && (
                    <p className="mt-1 text-store-primary font-medium">Request: {shipping.specialRequests}</p>
                  )}
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-bold text-store-text mb-1">Delivery Method</p>
                  <p className="capitalize">{deliveryMethod} Delivery</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="font-bold text-store-text mb-1">Payment Method</p>
                  <p>{paymentMethodLabel(paymentMethod)}</p>
                  {paymentMethod !== 'cod' && (
                    <p className="text-amber-700 font-medium mt-0.5">Simulated — no real payment charged</p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4">
                <p className="text-sm font-bold text-store-text mb-3">Items ({items.length})</p>
                <div className="divide-y divide-slate-100">
                  {items.map((it) => (
                    <div key={it._id} className="py-2.5 flex items-center gap-3 text-sm">
                      <SafeImage src={it.image} alt={it.name} className="w-12 h-12 rounded-lg object-cover bg-slate-50 border" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-store-text truncate">{it.name}</p>
                        <p className="text-xs text-store-muted">
                          Qty {it.quantity} &times; {formatRupiah(it.unitPrice)}
                          {it.selectedSize ? ` • ${it.selectedSize}` : ''}
                        </p>
                      </div>
                      <span className="font-bold">{formatRupiah(it.lineTotal)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back
              </button>
            ) : (
              <Link to="/cart" className="text-sm font-semibold text-store-muted hover:text-store-primary">
                &larr; Return to Cart
              </Link>
            )}

            {step < 5 ? (
              <button
                type="button"
                onClick={goNext}
                className="px-6 py-2.5 rounded-xl bg-store-primary text-white text-sm font-bold hover:bg-indigo-700"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmOrder}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                {submitting ? 'Confirming Order...' : 'Confirm Order'}
              </button>
            )}
          </div>
        </div>

        {/* Right Summary Card */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-card sticky top-28 space-y-4">
          <h2 className="text-base font-bold text-store-text pb-2.5 border-b border-slate-200">Order Summary</h2>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {items.map((it) => (
              <div key={it._id} className="flex items-center gap-2.5 text-xs">
                <SafeImage src={it.image} alt={it.name} className="w-10 h-10 rounded-md object-cover bg-slate-50 border" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{it.name}</p>
                  <p className="text-store-muted">Qty {it.quantity}</p>
                </div>
                <span className="font-bold whitespace-nowrap">{formatRupiah(it.lineTotal)}</span>
              </div>
            ))}
          </div>

          {/* Promo Code */}
          <div className="pt-3 border-t border-slate-100">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1 mb-1.5">
              <Tag className="w-3.5 h-3.5 text-store-primary" /> Promo Code
            </label>
            <div className="flex gap-2">
              <input
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                placeholder="Enter code"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs uppercase"
              />
              <button
                type="button"
                disabled={promoLoading}
                onClick={() => applyPromo()}
                className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Apply
              </button>
            </div>
            {activePromos.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activePromos.slice(0, 2).map((p) => (
                  <button
                    key={p._id}
                    type="button"
                    onClick={() => applyPromo(p.code)}
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-store-primary border border-indigo-200 hover:bg-indigo-100"
                  >
                    {p.code}
                  </button>
                ))}
              </div>
            )}
          </div>

          <dl className="pt-3 border-t border-slate-200 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-store-muted">Product Subtotal</dt>
              <dd className="font-semibold">{formatRupiah(s.totalProductValue)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-store-muted">Product Discounts</dt>
              <dd className="font-semibold text-emerald-600">- {formatRupiah(s.totalDiscount)}</dd>
            </div>
            {appliedPromo.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-store-muted">Promo ({appliedPromo.code})</dt>
                <dd className="font-semibold text-emerald-600">- {formatRupiah(appliedPromo.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-store-muted">Delivery Charges</dt>
              <dd className="font-semibold">
                {shippingCost === 0 ? <span className="text-emerald-600">Free</span> : formatRupiah(shippingCost)}
              </dd>
            </div>
            <div className="pt-2.5 border-t border-slate-200 flex justify-between text-base">
              <dt className="font-bold">Grand Total</dt>
              <dd className="font-extrabold text-store-primary">{formatRupiah(grandTotal)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
