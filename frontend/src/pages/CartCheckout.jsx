import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingCart } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Card, EmptyState, PageHeader } from '../components/ui/Primitives';

export default function CartCheckout() {
  const { user } = useAuth();
  const { items, updateQuantity, removeItem, clearCart, subtotal } = useCart();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupons, setAppliedCoupons] = useState([]);
  const [shippingAddress, setShippingAddress] = useState('450 Market Street, Suite 300, San Francisco, CA 94105');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const totalDiscountPct = appliedCoupons.reduce((acc, c) => acc + c.discount_percent, 0);
  const discountAmt = (subtotal * totalDiscountPct) / 100;
  const finalTotal = Math.max(0, subtotal - discountAmt);

  const applyCoupon = async () => {
    setError('');
    try {
      const data = await apiFetch('/api/cart/apply-coupon', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput }),
      });
      setAppliedCoupons((prev) => [...prev, data.coupon]);
      setCouponInput('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const gw = await apiFetch('/api/payments/charge', {
        method: 'POST',
        body: JSON.stringify({ amount: Number(finalTotal.toFixed(2)), cardLast4: '4242' }),
      });

      await apiFetch('/api/cart/checkout', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
          coupons: appliedCoupons.map((c) => c.code),
          shippingAddress,
          notes,
          gatewayStatus: gw.gatewayStatus,
          transactionRef: gw.transactionRef,
        }),
      });
      clearCart();
      navigate('/orders');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={ShoppingCart}
          title="Your shopping cart is empty"
          description="Browse the NEXORA catalog to add hardware, software seats, or services."
          action={
            <Link to="/products" className="inline-flex h-8 items-center px-4 rounded-md bg-zinc-900 text-white text-xs font-medium">
              Explore Catalog
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Shopping Cart & Checkout" description="Review line items, apply promotional codes, and confirm delivery details." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 divide-y divide-zinc-100 h-fit">
          {items.map((item) => (
            <div key={item.productId} className="p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-zinc-900">{item.name}</div>
                <div className="text-[11px] text-zinc-400 font-mono">{item.sku}</div>
                <div className="text-xs text-zinc-600 mt-1 tabular-nums">${item.unitPrice.toFixed(2)} each</div>
              </div>
              <div className="flex items-center gap-2.5">
                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) => updateQuantity(item.productId, e.target.value)}
                  className="w-20 h-8 px-2.5 border border-zinc-200 rounded-md text-xs tabular-nums"
                />
                <button
                  onClick={() => removeItem(item.productId)}
                  className="p-1.5 rounded text-zinc-400 hover:text-rose-600 hover:bg-zinc-100 transition-colors"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </Card>

        <Card className="p-5 h-fit space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">Order Summary</h2>
          {error && <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>}

          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Promo code (e.g. WELCOME20)"
              className="flex-1 h-8 px-3 border border-zinc-200 rounded-md text-xs"
            />
            <button
              type="button"
              onClick={applyCoupon}
              className="h-8 px-3 rounded-md bg-zinc-900 text-white text-xs font-medium"
            >
              Apply
            </button>
          </div>

          {appliedCoupons.length > 0 && (
            <div className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-md">
              Applied: {appliedCoupons.map((c) => `${c.code} (-${c.discount_percent}%)`).join(', ')}
            </div>
          )}

          <div className="space-y-1.5 text-xs border-t border-zinc-100 pt-3 tabular-nums">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-emerald-600">
              <span>Discount</span>
              <span>-${discountAmt.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-semibold text-zinc-900 text-sm pt-2 border-t border-zinc-100">
              <span>Total</span>
              <span>${finalTotal.toFixed(2)}</span>
            </div>
          </div>

          <form onSubmit={handleCheckout} className="space-y-3 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">Shipping Address</label>
              <input
                type="text"
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-700 mb-1">Order Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery instructions or PO#"
                className="w-full h-8 px-3 border border-zinc-200 rounded-md text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-9 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors"
            >
              {submitting ? 'Processing Payment...' : 'Pay & Place Order'}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
