import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Printer, Package } from 'lucide-react';
import { apiFetch } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import Pagination from '../components/Pagination';
import { Card, EmptyState, PageHeader } from '../components/ui/Primitives';

const CATEGORIES = ['All', 'Hardware', 'Software', 'Networking', 'Accessories', 'Services'];

export default function Products() {
  const { addItem } = useCart();
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState(initialQ);
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 8 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProducts = async (search = q, cat = category, srt = sort, pg = page) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(pg), limit: '8', sort: srt });
      if (search) params.set('q', search);
      if (cat && cat !== 'All') params.set('category', cat);
      const data = await apiFetch(`/api/products?${params.toString()}`);
      setProducts(data.products || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts(initialQ, 'All', 'newest', 1);
  }, [initialQ]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    loadProducts(q, category, sort, 1);
  };

  const handleAdd = (p) => {
    addItem(p, 1);
    addToast(`Added ${p.name} to cart`, 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Product Catalog"
        description="Enterprise hardware, software seats, networking, and professional services."
        actions={
          <a
            href={`/api/products/printable?q=${encodeURIComponent(q)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 transition-colors"
          >
            <Printer size={14} /> Printable Catalog
          </a>
        }
      />

      <Card className="p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 text-zinc-400" size={15} />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by product name, SKU, or keyword..."
                className="w-full h-8 pl-9 pr-3 border border-zinc-200 rounded-md text-xs focus:outline-none focus:border-zinc-400"
              />
            </div>
            <button type="submit" className="h-8 px-4 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors">
              Search
            </button>
          </form>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
              loadProducts(q, category, e.target.value, 1);
            }}
            className="h-8 px-3 border border-zinc-200 rounded-md text-xs bg-white text-zinc-700 focus:outline-none focus:border-zinc-400"
          >
            <option value="newest">Sort: Default</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => {
                setCategory(c);
                setPage(1);
                loadProducts(q, c, sort, 1);
              }}
              className={`h-7 px-2.5 rounded-md text-xs font-medium transition-colors ${
                category === c
                  ? 'bg-zinc-900 text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </Card>

      {error && <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-56 bg-white border border-zinc-200 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Card>
          <EmptyState
            icon={Package}
            title="No products found"
            description="Try clearing your search query or selecting a different category."
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {products.map((p) => (
              <Card key={p.id} className="p-4 flex flex-col justify-between hover:border-zinc-300 transition-colors">
                <div>
                  <div className="h-24 rounded-md bg-zinc-50 border border-zinc-100 flex items-center justify-center mb-3">
                    <Package className="text-zinc-400" size={26} />
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-brand-600">{p.category}</span>
                    <span className="text-zinc-400 font-mono">{p.sku}</span>
                  </div>
                  <Link
                    to={`/products/${p.id}`}
                    className="text-sm font-semibold text-zinc-900 hover:text-brand-600 block mt-1 transition-colors"
                  >
                    {p.name}
                  </Link>
                  <p className="text-xs text-zinc-500 mt-1 line-clamp-2 leading-relaxed">{p.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-zinc-100 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm text-zinc-900 tabular-nums">${Number(p.price).toFixed(2)}</div>
                    <div className={`text-[11px] tabular-nums ${p.stock < 20 ? 'text-amber-600 font-medium' : 'text-zinc-400'}`}>
                      {p.stock} in stock
                    </div>
                  </div>
                  <button
                    onClick={() => handleAdd(p)}
                    className="h-7 px-3 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium transition-colors"
                  >
                    Add
                  </button>
                </div>
              </Card>
            ))}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={pagination.limit}
            onPageChange={(nextPg) => {
              setPage(nextPg);
              loadProducts(q, category, sort, nextPg);
            }}
          />
        </>
      )}
    </div>
  );
}
