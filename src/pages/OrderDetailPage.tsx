import { useState, useEffect } from 'react';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { supabase } from '@/lib/supabase';
import type { Order, OrderStatusHistory } from '@/lib/types';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { StatusBadge } from '@/components/Dashboard';
import { ArrowLeft, CheckCircle, Package, Clock, Truck, XCircle, ChefHat, Box, MapPin, CreditCard } from 'lucide-react';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const { profile } = useAuth();
  const { show } = useToast();
  const { navigate } = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [history, setHistory] = useState<OrderStatusHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(*), order_status_history(*)')
        .eq('id', orderId)
        .maybeSingle();
      if (data) {
        setOrder(data as Order);
        setHistory((data as any).order_status_history?.sort((a: OrderStatusHistory, b: OrderStatusHistory) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ) || []);
      }
      setLoading(false);
    };
    fetchOrder();
  }, [orderId]);

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-gray-500">Loading...</div>;
  if (!order) return <div className="max-w-3xl mx-auto px-4 py-16 text-center"><p className="text-gray-500 mb-4">Order not found.</p><Link to="/account/orders" className="btn-primary">Back to Orders</Link></div>;

  const currentStatusIndex = ORDER_STATUSES.indexOf(order.status);
  const canCancel = order.status === 'Pending' || order.status === 'Confirmed';

  const handleCancel = async () => {
    setCancelling(true);
    const { error } = await supabase.rpc('cancel_order', { p_order_id: order.id });
    setCancelling(false);
    if (error) { show(error.message, 'error'); return; }
    show('Order cancelled successfully', 'success');
    navigate('/account/orders');
  };

  const timelineSteps = [
    { status: 'Pending', icon: <Clock className="w-4 h-4" />, label: 'Order Placed' },
    { status: 'Confirmed', icon: <CheckCircle className="w-4 h-4" />, label: 'Confirmed' },
    { status: 'Preparing', icon: <ChefHat className="w-4 h-4" />, label: 'Preparing' },
    { status: 'Packed', icon: <Box className="w-4 h-4" />, label: 'Packed' },
    { status: 'Out for Delivery', icon: <Truck className="w-4 h-4" />, label: 'Out for Delivery' },
    { status: 'Delivered', icon: <Package className="w-4 h-4" />, label: 'Delivered' },
  ];

  const isCancelled = order.status === 'Cancelled';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/account/orders" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-primary-600 mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">{order.order_number}</h1>
          <p className="text-sm text-gray-500">Placed on {formatDateTime(order.created_at)}</p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} />
          {canCancel && (
            <button onClick={handleCancel} disabled={cancelling} className="btn-danger !py-2">
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      {/* Timeline */}
      {!isCancelled ? (
        <div className="card p-6 mb-6">
          <h2 className="font-display text-lg font-semibold text-gray-900 mb-4">Order Progress</h2>
          <div className="flex items-center justify-between relative">
            <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200" />
            <div
              className="absolute top-5 left-0 h-0.5 bg-primary-500 transition-all duration-500"
              style={{ width: `${(currentStatusIndex / (timelineSteps.length - 1)) * 100}%` }}
            />
            {timelineSteps.map((step, i) => {
              const isComplete = i <= currentStatusIndex;
              const isCurrent = i === currentStatusIndex;
              return (
                <div key={step.status} className="relative flex flex-col items-center z-10">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isComplete ? 'bg-primary-500 text-white' : 'bg-gray-200 text-gray-400'} ${isCurrent ? 'ring-4 ring-primary-100' : ''}`}>
                    {step.icon}
                  </div>
                  <span className={`text-xs mt-2 text-center max-w-[80px] ${isComplete ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>{step.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="card p-6 mb-6 border-error-200 bg-error-50">
          <div className="flex items-center gap-3">
            <XCircle className="w-6 h-6 text-error-500" />
            <div><p className="font-semibold text-error-700">Order Cancelled</p><p className="text-sm text-error-600">This order has been cancelled.</p></div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Items */}
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold text-gray-900 mb-3">Order Items</h2>
          <div className="space-y-3">
            {order.order_items?.map((item) => (
              <div key={item.id} className="flex items-center justify-between text-sm">
                <div><p className="font-medium text-gray-900">{item.product_name}</p><p className="text-gray-500">{item.quantity} × {formatCurrency(Number(item.unit_price))}</p></div>
                <span className="font-medium">{formatCurrency(Number(item.unit_price) * item.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 mt-4 pt-3 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>{formatCurrency(Number(order.subtotal))}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">VAT (5%)</span><span>{formatCurrency(Number(order.vat_amount))}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Delivery</span><span>{formatCurrency(Number(order.delivery_charge))}</span></div>
            <div className="flex justify-between font-semibold pt-1"><span>Total</span><span className="text-primary-600">{formatCurrency(Number(order.total))}</span></div>
          </div>
        </div>

        {/* Delivery Info */}
        <div className="card p-5">
          <h2 className="font-display text-lg font-semibold text-gray-900 mb-3">Delivery Information</h2>
          <div className="space-y-2 text-sm">
            <div className="flex items-start gap-2"><MapPin className="w-4 h-4 text-gray-400 mt-0.5" /><div><p className="text-gray-500">Address</p><p className="font-medium text-gray-900">{order.delivery_address}</p><p className="text-gray-600">{order.emirate}</p></div></div>
            <div className="flex items-start gap-2"><Clock className="w-4 h-4 text-gray-400 mt-0.5" /><div><p className="text-gray-500">Preferred Date</p><p className="font-medium text-gray-900">{formatDate(order.preferred_delivery_date)}</p></div></div>
            {order.delivery_instructions && <div className="text-gray-600"><p className="text-gray-500">Instructions</p><p>{order.delivery_instructions}</p></div>}
            <div className="flex items-start gap-2 pt-2 border-t border-gray-100"><CreditCard className="w-4 h-4 text-gray-400 mt-0.5" /><div><p className="text-gray-500">Payment</p><p className="font-medium text-gray-900">{order.payment_method}</p><StatusBadge status={order.payment_status} /></div></div>
          </div>
        </div>
      </div>

      {/* Status History */}
      {history.length > 0 && (
        <div className="card p-5 mt-6">
          <h2 className="font-display text-lg font-semibold text-gray-900 mb-3">Status History</h2>
          <div className="space-y-3">
            {history.map((h) => (
              <div key={h.id} className="flex items-start gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-primary-500 mt-1.5" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{h.status}</span>
                    <span className="text-xs text-gray-400">{formatDateTime(h.created_at)}</span>
                  </div>
                  {h.note && <p className="text-gray-500">{h.note}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
