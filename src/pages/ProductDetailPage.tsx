import { useState, useEffect } from 'react';
import { Link, useRouter } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/lib/cart';
import { useToast } from '@/components/Toast';
import type { Product } from '@/lib/types';
import { getStockStatus, formatCurrency } from '@/lib/format';
import { Minus, Plus, ShoppingCart, ArrowLeft, Check } from 'lucide-react';

export function ProductDetailPage({ productId }: { productId: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const { addToCart } = useCart();
  const { show } = useToast();
  const { navigate } = useRouter();

  useEffect(() => {
    const fetchProduct = async () => {
      const { data } = await supabase
        .from('products')
        .select('*, category:categories(*), inventory:inventory(*)')
        .eq('id', productId)
        .maybeSingle();
      setProduct(data as Product | null);
      setLoading(false);
    };
    fetchProduct();
  }, [productId]);

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12"><div className="bg-gray-200 h-96 rounded-xl animate-pulse" /></div>;
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
        <p className="text-gray-500 mb-4">Product not found.</p>
        <Link to="/shop" className="btn-primary">Back to Shop</Link>
      </div>
    );
  }

  const available = product.inventory?.available_qty ?? 0;
  const stockStatus = getStockStatus(available, product.min_stock_level, product.inventory?.max_level ?? 1000);
  const outOfStock = available <= 0;

  const handleAddToCart = () => {
    addToCart(product, quantity);
    show(`${quantity} × ${product.name} added to cart`, 'success');
    navigate('/cart');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-primary-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Shop
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card overflow-hidden">
          <div className="aspect-square bg-gray-100">
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
          </div>
        </div>

        <div>
          <span className="text-sm text-primary-600 font-medium">{product.category?.name || 'Uncategorized'}</span>
          <h1 className="font-display text-3xl font-bold text-gray-900 mt-1 mb-3">{product.name}</h1>
          <p className="font-display text-3xl font-bold text-primary-600 mb-4">{formatCurrency(product.price)} <span className="text-base font-normal text-gray-500">/ {product.unit}</span></p>
          <p className="text-gray-600 mb-6">{product.description}</p>

          <div className="flex items-center gap-3 mb-6">
            <span className={`badge ${stockStatus === 'In Stock' ? 'badge-success' : stockStatus === 'Low Stock' ? 'badge-warning' : 'badge-error'}`}>{stockStatus}</span>
            <span className="text-sm text-gray-500">{available} {product.unit}(s) available</span>
          </div>

          {!outOfStock && (
            <div className="mb-6">
              <label className="label">Quantity</label>
              <div className="flex items-center gap-3">
                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="btn-secondary !p-2"><Minus className="w-4 h-4" /></button>
                <input type="number" value={quantity} onChange={(e) => setQuantity(Math.max(1, Math.min(available, parseInt(e.target.value) || 1)))} className="input w-20 text-center" />
                <button onClick={() => setQuantity(Math.min(available, quantity + 1))} className="btn-secondary !p-2"><Plus className="w-4 h-4" /></button>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={handleAddToCart} disabled={outOfStock} className="btn-primary flex-1">
              <ShoppingCart className="w-4 h-4" /> {outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>
            <Link to="/shop" className="btn-secondary">Continue Shopping</Link>
          </div>

          <div className="mt-8 space-y-2">
            {['Pesticide-free hydroponic growing', 'Harvested fresh to order', 'Same-day delivery available', 'Grown in UAE indoor farms'].map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-gray-600">
                <Check className="w-4 h-4 text-success-500" /> {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
