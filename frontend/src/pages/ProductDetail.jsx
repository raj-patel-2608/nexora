import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Star, Package } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Primitives';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const { addToast } = useToast();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const data = await apiFetch(`/api/products/${id}`);
      setProduct(data.product);
      setReviews(data.reviews || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/products/${id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      });
      setComment('');
      addToast('Review submitted', 'success');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (error && !product) {
    return <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{error}</div>;
  }

  if (!product) {
    return <div className="h-64 bg-white border border-zinc-200 rounded-lg animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <Link to="/products" className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900">
        <ArrowLeft size={14} /> Back to Catalog
      </Link>

      <Card className="p-6 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 h-64 rounded-lg bg-zinc-50 border border-zinc-100 flex items-center justify-center">
          <Package className="text-zinc-400" size={56} />
        </div>
        <div className="md:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="font-medium text-brand-600 uppercase tracking-wider">{product.category}</span>
              <span className="text-zinc-300">•</span>
              <span className="font-mono text-zinc-400">{product.sku}</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 mt-1">{product.name}</h1>
            <p className="text-[13px] text-zinc-600 mt-3 leading-relaxed">{product.description}</p>
            <div className="mt-4 text-xs text-zinc-500">
              Availability: <span className="font-medium text-zinc-900 tabular-nums">{product.stock} units in stock</span>
            </div>
          </div>
          <div className="mt-6 pt-5 border-t border-zinc-100 flex flex-wrap items-center gap-3">
            <div className="text-2xl font-semibold text-zinc-900 tabular-nums mr-2">${Number(product.price).toFixed(2)}</div>
            <input
              type="number"
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="w-20 h-9 px-3 border border-zinc-200 rounded-md text-xs tabular-nums"
            />
            <button
              onClick={() => {
                addItem(product, qty);
                addToast(`Added ${qty} × ${product.name} to cart`, 'success');
              }}
              className="h-9 px-5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-5">
        <h2 className="text-sm font-semibold text-zinc-900">Customer Reviews ({reviews.length})</h2>

        {user ? (
          <form onSubmit={submitReview} className="space-y-3 border-b border-zinc-100 pb-5">
            <div className="flex items-center gap-3">
              <label className="text-xs font-medium text-zinc-700">Rating:</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="h-8 px-2.5 border border-zinc-200 rounded-md text-xs bg-white"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your deployment experience..."
              className="w-full p-3 border border-zinc-200 rounded-md text-xs focus:outline-none focus:border-zinc-400"
            />
            <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium">
              Post Review
            </button>
          </form>
        ) : (
          <div className="text-xs text-zinc-500">
            <Link to="/login" className="text-brand-600 hover:underline font-medium">
              Sign in
            </Link>{' '}
            to leave a product review.
          </div>
        )}

        <div className="divide-y divide-zinc-100">
          {reviews.map((r) => (
            <div key={r.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between">
                <div className="font-medium text-xs text-zinc-900">{r.full_name}</div>
                <div className="flex items-center gap-1 text-amber-500 text-xs font-medium tabular-nums">
                  <Star size={12} fill="currentColor" /> {r.rating}/5
                </div>
              </div>
              <div
                className="text-xs text-zinc-600 mt-1.5 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: r.comment }}
              />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
