import { useState, useEffect, useMemo } from 'react';
import { Link } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/lib/cart';
import { useToast } from '@/components/Toast';
import type { Product, Category } from '@/lib/types';
import { getStockStatus, formatCurrency } from '@/lib/format';
import { Search, SlidersHorizontal, ShoppingCart, Plus, Leaf } from 'lucide-react';

export function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const { addToCart } = useCart();
  const { show } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      const [prodRes, catRes] = await Promise.all([
        supabase.from('products').select('*, category:categories(*), inventory:inventory(*)').eq('is_active', true),
        supabase.from('categories').select('*').order('name'),
      ]);
      setProducts(prodRes.data as Product[] || []);
      setCategories(catRes.data as Category[] || []);
      setLoading(false);
    };
    fetchData();
  }, []);

  const filtered = useMemo(() => {
    let result = [...products];
    if (search) {
      result = result.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase()));
    }
    if (categoryFilter !== 'all') {
      result = result.filter((p) => p.category_id === categoryFilter);
    }
    switch (sortBy) {
      case 'price-low': result.sort((a, b) => a.price - b.price); break;
      case 'price-high': result.sort((a, b) => b.price - a.price); break;
      case 'name': result.sort((a, b) => a.name.localeCompare(b.name)); break;
    }
    return result;
  }, [products, search, categoryFilter, sortBy]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => <div key={i} className="card p-4 animate-pulse"><div className="bg-gray-200 h-48 rounded-lg mb-4" /><div className="bg-gray-200 h-4 rounded mb-2" /><div className="bg-gray-200 h-4 rounded w-2/3" /></div>)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-gray-900 mb-2">Online Shop</h1>
        <p className="text-gray-600">Browse our fresh hydroponic produce, harvested to order.</p>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
          </div>
          <div className="flex gap-3">
            <div className="relative">
              <SlidersHorizontal className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input pl-9 pr-8 appearance-none cursor-pointer min-w-[140px]">
                <option value="all">All Categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input cursor-pointer min-w-[140px]">
              <option value="name">Sort: Name (A-Z)</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <p className="text-sm text-gray-500 mb-4">{filtered.length} product{filtered.length !== 1 ? 's' : ''} found</p>

      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <Leaf className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No products match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((product) => {
            const available = product.inventory?.available_qty ?? 0;
            const stockStatus = getStockStatus(available, product.min_stock_level, product.inventory?.max_level ?? 1000);
            const outOfStock = available <= 0;
            return (
              <div key={product.id} className="card overflow-hidden group hover:shadow-md transition-shadow">
                <Link to={`/product/${product.id}`} className="block relative">
                  <div className="aspect-square bg-gray-100 overflow-hidden">
                    <img src={product.image_url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  </div>
                  {outOfStock ? (
                    <span className="absolute top-3 left-3 badge-error">Out of Stock</span>
                  ) : stockStatus === 'Low Stock' ? (
                    <span className="absolute top-3 left-3 badge-warning">Low Stock</span>
                  ) : null}
                </Link>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-primary-600 font-medium">{product.category?.name || 'Uncategorized'}</span>
                    <span className="text-xs text-gray-500">{available} {product.unit}(s) left</span>
                  </div>
                  <Link to={`/product/${product.id}`}>
                    <h3 className="font-semibold text-gray-900 mb-1 hover:text-primary-600 transition-colors">{product.name}</h3>
                  </Link>
                  <p className="text-sm text-gray-500 line-clamp-2 mb-3">{product.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-bold text-gray-900">{formatCurrency(product.price)}</span>
                    <button
                      onClick={() => { addToCart(product); show(`${product.name} added to cart`, 'success'); }}
                      disabled={outOfStock}
                      className="btn-primary !py-2 !px-3"
                    >
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 text-center">
        <Link to="/cart" className="btn-secondary">
          <ShoppingCart className="w-4 h-4" /> View Cart
        </Link>
      </div>
    </div>
  );
}
