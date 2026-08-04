import { useState, useEffect } from 'react';
import { Link, useRouter } from '@/lib/router';
import { useCart } from '@/lib/cart';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { supabase } from '@/lib/supabase';
import { formatCurrency, VAT_RATE, DELIVERY_CHARGE, EMIRATES } from '@/lib/format';
import { ArrowLeft, Check, CreditCard, Banknote, MapPin } from 'lucide-react';

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { profile } = useAuth();
  const { show } = useToast();
  const { navigate } = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customerName: '', contactNumber: '', deliveryAddress: '', emirate: '',
    preferredDate: '', deliveryInstructions: '', paymentMethod: 'Cash on Delivery',
  });

  useEffect(() => {
    if (profile) {
      setForm((prev) => ({
        ...prev,
        customerName: profile.full_name || '',
        contactNumber: profile.phone || '',
        deliveryAddress: profile.address || '',
        emirate: profile.emirate || '',
      }));
    }
  }, [profile]);

  const vat = subtotal * VAT_RATE;
  const total = subtotal + vat + DELIVERY_CHARGE;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-gray-900 mb-2">Your Cart is Empty</h1>
        <p className="text-gray-500 mb-6">Add items to your cart before checking out.</p>
        <Link to="/shop" className="btn-primary inline-flex">Browse Products</Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName || !form.contactNumber || !form.deliveryAddress || !form.emirate) {
      show('Please fill in all required fields', 'error');
      return;
    }
    if (!profile) {
      show('Please log in to place an order', 'error');
      navigate('/login');
      return;
    }

    setSubmitting(true);
    try {
      const { data: orderNumberData } = await supabase.rpc('generate_order_number');
      const orderNumber = orderNumberData as string;

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          customer_id: profile.id,
          status: 'Pending',
          subtotal,
          vat_amount: vat,
          delivery_charge: DELIVERY_CHARGE,
          total,
          payment_method: form.paymentMethod,
          payment_status: form.paymentMethod === 'Card' ? 'Paid' : 'Unpaid',
          customer_name: form.customerName,
          contact_number: form.contactNumber,
          delivery_address: form.deliveryAddress,
          emirate: form.emirate,
          preferred_delivery_date: form.preferredDate || null,
          delivery_instructions: form.deliveryInstructions,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      const orderItems = items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price: item.product.price,
      }));

      const { error: itemsError } = await supabase.from('order_items').insert(orderItems);
      if (itemsError) throw itemsError;

      await supabase.from('order_status_history').insert({
        order_id: order.id,
        status: 'Pending',
        note: 'Order placed by customer',
      });

      await supabase.from('notifications').insert({
        user_id: profile.id,
        title: 'Order Placed',
        message: `Your order ${orderNumber} has been placed successfully.`,
        type: 'order',
        related_id: order.id,
      });

      clearCart();
      show(`Order ${orderNumber} placed successfully!`, 'success');
      navigate(`/order-confirmation/${order.id}`);
    } catch (err) {
      show(err instanceof Error ? err.message : 'Failed to place order', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/cart" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-primary-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Cart
      </Link>
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-6">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2"><MapPin className="w-5 h-5 text-primary-600" /> Delivery Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="label">Full Name *</label><input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="input" placeholder="Your name" /></div>
              <div><label className="label">Contact Number *</label><input value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} className="input" placeholder="+971 50 123 4567" /></div>
              <div className="sm:col-span-2"><label className="label">Delivery Address *</label><textarea value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} className="input min-h-[80px] resize-y" placeholder="Street, building, apartment..." /></div>
              <div><label className="label">Emirate *</label>
                <select value={form.emirate} onChange={(e) => setForm({ ...form, emirate: e.target.value })} className="input cursor-pointer">
                  <option value="">Select emirate</option>
                  {EMIRATES.map((em) => <option key={em} value={em}>{em}</option>)}
                </select>
              </div>
              <div><label className="label">Preferred Delivery Date</label><input type="date" value={form.preferredDate} onChange={(e) => setForm({ ...form, preferredDate: e.target.value })} className="input" /></div>
              <div className="sm:col-span-2"><label className="label">Delivery Instructions</label><textarea value={form.deliveryInstructions} onChange={(e) => setForm({ ...form, deliveryInstructions: e.target.value })} className="input min-h-[60px] resize-y" placeholder="Any special instructions for delivery..." /></div>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-display text-lg font-semibold text-gray-900 mb-4">Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${form.paymentMethod === 'Cash on Delivery' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <input type="radio" name="payment" value="Cash on Delivery" checked={form.paymentMethod === 'Cash on Delivery'} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="text-primary-600" />
                <Banknote className="w-5 h-5 text-primary-600" />
                <div><p className="font-medium text-gray-900">Cash on Delivery</p><p className="text-xs text-gray-500">Pay when you receive</p></div>
              </label>
              <label className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${form.paymentMethod === 'Card' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <input type="radio" name="payment" value="Card" checked={form.paymentMethod === 'Card'} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="text-primary-600" />
                <CreditCard className="w-5 h-5 text-primary-600" />
                <div><p className="font-medium text-gray-900">Card Payment</p><p className="text-xs text-gray-500">Secure online payment</p></div>
              </label>
            </div>
            {form.paymentMethod === 'Card' && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-xs text-gray-500 mb-3">This is a demo card payment. No real charge will be made.</p>
                <div className="space-y-3">
                  <input className="input" placeholder="Card number (0000 0000 0000 0000)" />
                  <div className="grid grid-cols-2 gap-3">
                    <input className="input" placeholder="MM/YY" />
                    <input className="input" placeholder="CVV" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="card p-5 sticky top-20">
            <h2 className="font-display text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
            <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
              {items.map((item) => (
                <div key={item.product.id} className="flex items-center gap-2 text-sm">
                  <img src={item.product.image_url} alt="" className="w-10 h-10 rounded object-cover" />
                  <div className="flex-1 min-w-0"><p className="truncate text-gray-900">{item.product.name}</p><p className="text-xs text-gray-500">{item.quantity} × {formatCurrency(item.product.price)}</p></div>
                  <span className="font-medium">{formatCurrency(item.product.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-sm border-t border-gray-200 pt-3">
              <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">VAT (5%)</span><span>{formatCurrency(vat)}</span></div>
              <div className="flex justify-between"><span className="text-gray-600">Delivery</span><span>{formatCurrency(DELIVERY_CHARGE)}</span></div>
              <div className="flex justify-between border-t border-gray-200 pt-2"><span className="font-semibold">Total</span><span className="font-display text-lg font-bold text-primary-600">{formatCurrency(total)}</span></div>
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full mt-4">
              {submitting ? 'Placing Order...' : <><Check className="w-4 h-4" /> Place Order</>}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function OrderConfirmationPage({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*)')
        .eq('id', orderId)
        .maybeSingle();
      setOrder(data);
      setLoading(false);
    };
    fetchOrder();
  }, [orderId]);

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-gray-500">Loading...</div>;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-success-50 text-success-500 flex items-center justify-center mx-auto mb-4">
        <Check className="w-8 h-8" />
      </div>
      <h1 className="font-display text-3xl font-bold text-gray-900 mb-2">Order Confirmed!</h1>
      <p className="text-gray-600 mb-2">Thank you for your order.</p>
      {order && <p className="text-lg font-semibold text-primary-600 mb-6">Order Number: {order.order_number}</p>}

      {order && (
        <div className="card p-5 text-left mb-6">
          <h2 className="font-semibold text-gray-900 mb-3">Order Details</h2>
          <div className="space-y-2">
            {order.order_items?.map((item: any) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>{item.product_name} × {item.quantity}</span>
                <span className="font-medium">{formatCurrency(item.unit_price * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 mt-3 pt-3 flex justify-between font-semibold">
            <span>Total</span><span className="text-primary-600">{formatCurrency(order.total)}</span>
          </div>
          <div className="mt-3 text-sm text-gray-500">
            <p>Delivery to: {order.delivery_address}, {order.emirate}</p>
            <p>Payment: {order.payment_method}</p>
          </div>
        </div>
      )}

      <div className="flex gap-3 justify-center">
        <Link to="/account/orders" className="btn-primary">Track My Order</Link>
        <Link to="/shop" className="btn-secondary">Continue Shopping</Link>
      </div>
    </div>
  );
}
