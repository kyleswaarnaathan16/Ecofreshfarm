import { Link, useRouter } from '@/lib/router';
import { useCart } from '@/lib/cart';
import { formatCurrency, VAT_RATE, DELIVERY_CHARGE } from '@/lib/format';
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft, ArrowRight } from 'lucide-react';

export function CartPage() {
  const { items, updateQuantity, removeFromCart, subtotal } = useCart();
  const { navigate } = useRouter();
  const vat = subtotal * VAT_RATE;
  const total = subtotal + vat + (items.length > 0 ? DELIVERY_CHARGE : 0);

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
          <ShoppingBag className="w-8 h-8 text-gray-400" />
        </div>
        <h1 className="font-display text-2xl font-bold text-gray-900 mb-2">Your Cart is Empty</h1>
        <p className="text-gray-500 mb-6">Browse our fresh produce and add items to your cart.</p>
        <Link to="/shop" className="btn-primary inline-flex">Start Shopping <ArrowRight className="w-4 h-4" /></Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-6">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          {items.map((item) => {
            const available = item.product.inventory?.available_qty ?? 999;
            return (
              <div key={item.product.id} className="card p-4 flex gap-4">
                <img src={item.product.image_url} alt={item.product.name} className="w-20 h-20 rounded-lg object-cover flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link to={`/product/${item.product.id}`} className="font-semibold text-gray-900 hover:text-primary-600">{item.product.name}</Link>
                      <p className="text-sm text-gray-500">{formatCurrency(item.product.price)} / {item.product.unit}</p>
                    </div>
                    <button onClick={() => removeFromCart(item.product.id)} className="text-gray-400 hover:text-error-600 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="btn-secondary !p-1.5"><Minus className="w-3.5 h-3.5" /></button>
                      <input type="number" value={item.quantity} onChange={(e) => updateQuantity(item.product.id, parseInt(e.target.value) || 0)} className="input w-16 text-center !py-1.5" />
                      <button onClick={() => updateQuantity(item.product.id, Math.min(available, item.quantity + 1))} className="btn-secondary !p-1.5"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                    <span className="font-semibold text-gray-900">{formatCurrency(item.product.price * item.quantity)}</span>
                  </div>
                  {item.quantity >= available && <p className="text-xs text-warning-600 mt-1">Maximum available quantity reached</p>}
                </div>
              </div>
            );
          })}
          <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-primary-600 pt-2">
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
        </div>

        <div className="lg:col-span-1">
          <div className="card p-5 sticky top-20">
            <h2 className="font-display text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span className="font-medium">{formatCurrency(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">VAT (5%)</span><span className="font-medium">{formatCurrency(vat)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Delivery</span><span className="font-medium">{formatCurrency(DELIVERY_CHARGE)}</span></div>
              <div className="border-t border-gray-200 pt-2 mt-2 flex justify-between"><span className="font-semibold text-gray-900">Total</span><span className="font-display text-lg font-bold text-primary-600">{formatCurrency(total)}</span></div>
            </div>
            <button onClick={() => navigate('/checkout')} className="btn-primary w-full mt-4">Proceed to Checkout <ArrowRight className="w-4 h-4" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
