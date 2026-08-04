import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { Order } from '@/lib/types';
import { DashboardLayout, StatusBadge, Modal } from '@/components/Dashboard';
import { adminNavItems } from './AdminDashboard';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { ShoppingBag, Search, Eye, CheckCircle } from 'lucide-react';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Preparing', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];

export function AdminOrdersPage() {
  const { show } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    const { data } = await supabase.from('orders').select('*, customer:profiles(*), order_items(*), order_status_history(*)').order('created_at', { ascending: false });
    setOrders(data as Order[] || []);
    setLoading(false);
  };

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search && !o.order_number.toLowerCase().includes(search.toLowerCase()) && !o.customer_name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const updateStatus = async (orderId: string, newStatus: string) => {
    setUpdatingStatus(true);
    const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', orderId);
    if (error) { show(error.message, 'error'); setUpdatingStatus(false); return; }

    await supabase.from('order_status_history').insert({ order_id: orderId, status: newStatus, note: `Status updated to ${newStatus}` });

    if (newStatus === 'Confirmed') {
      const { error: confirmError } = await supabase.rpc('confirm_order', { p_order_id: orderId });
      if (confirmError) {
        show(confirmError.message, 'error');
        await supabase.from('orders').update({ status: 'Pending' }).eq('id', orderId);
        setUpdatingStatus(false);
        return;
      }
    }

    if (selectedOrder?.id === orderId) {
      setSelectedOrder({ ...selectedOrder, status: newStatus as any });
    }

    show(`Order status updated to ${newStatus}`, 'success');
    setUpdatingStatus(false);
    fetchOrders();
  };

  return (
    <DashboardLayout title="Order Management" navItems={adminNavItems}>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Search by order number or customer..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input sm:w-48 cursor-pointer">
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Order #</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Customer</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Date</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Total</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Payment</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">No orders found</td></tr>
              ) : filtered.map((order) => (
                <tr key={order.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{order.order_number}</td>
                  <td className="px-4 py-3 text-gray-600">{order.customer_name}</td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(order.created_at)}</td>
                  <td className="px-4 py-3 font-medium">{formatCurrency(Number(order.total))}</td>
                  <td className="px-4 py-3"><StatusBadge status={order.payment_status} /></td>
                  <td className="px-4 py-3"><StatusBadge status={order.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setSelectedOrder(order)} className="btn-ghost !p-2"><Eye className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!selectedOrder} onClose={() => setSelectedOrder(null)} title={`Order ${selectedOrder?.order_number || ''}`} size="lg">
        {selectedOrder && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-gray-500">Customer</p><p className="font-medium">{selectedOrder.customer_name}</p></div>
              <div><p className="text-gray-500">Contact</p><p className="font-medium">{selectedOrder.contact_number}</p></div>
              <div><p className="text-gray-500">Address</p><p className="font-medium">{selectedOrder.delivery_address}, {selectedOrder.emirate}</p></div>
              <div><p className="text-gray-500">Preferred Date</p><p className="font-medium">{formatDate(selectedOrder.preferred_delivery_date)}</p></div>
              <div><p className="text-gray-500">Payment</p><p className="font-medium">{selectedOrder.payment_method} ({selectedOrder.payment_status})</p></div>
              <div><p className="text-gray-500">Total</p><p className="font-medium text-primary-600">{formatCurrency(Number(selectedOrder.total))}</p></div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Items</p>
              <div className="space-y-1">
                {selectedOrder.order_items?.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm py-1.5 border-b border-gray-100 last:border-0">
                    <span>{item.product_name} × {item.quantity}</span>
                    <span className="font-medium">{formatCurrency(Number(item.unit_price) * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Update Status</p>
              <div className="flex flex-wrap gap-2">
                {ORDER_STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStatus(selectedOrder.id, s)}
                    disabled={updatingStatus || selectedOrder.status === s}
                    className={`btn !py-2 !px-3 text-xs ${selectedOrder.status === s ? 'btn-primary' : 'btn-secondary'}`}
                  >
                    {selectedOrder.status === s && <CheckCircle className="w-3 h-3" />} {s}
                  </button>
                ))}
              </div>
            </div>

            {selectedOrder.order_status_history && selectedOrder.order_status_history.length > 0 && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Status History</p>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedOrder.order_status_history.map((h) => (
                    <div key={h.id} className="flex items-start gap-2 text-xs">
                      <div className="w-2 h-2 rounded-full bg-primary-500 mt-1" />
                      <div><span className="font-medium">{h.status}</span> — <span className="text-gray-500">{formatDateTime(h.created_at)}</span>{h.note && <p className="text-gray-400">{h.note}</p>}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
