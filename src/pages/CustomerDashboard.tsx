import { useState, useEffect } from 'react';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/components/Toast';
import { supabase } from '@/lib/supabase';
import type { Order, Notification } from '@/lib/types';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/format';
import { StatusBadge } from '@/components/Dashboard';
import { ShoppingBag, Package, User, Bell, MapPin, Phone, Mail, CheckCircle, Clock, Truck, XCircle } from 'lucide-react';

export function CustomerDashboard() {
  const { profile, refreshProfile } = useAuth();
  const { show } = useToast();
  const { path, navigate } = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '', address: '', emirate: '', city: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const fetchData = async () => {
      const [ordersRes, notifRes] = await Promise.all([
        supabase.from('orders').select('*').eq('customer_id', profile.id).order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }),
      ]);
      setOrders(ordersRes.data as Order[] || []);
      setNotifications(notifRes.data as Notification[] || []);
    };
    fetchData();
  }, [profile, path]);

  useEffect(() => {
    if (profile) {
      setProfileForm({
        full_name: profile.full_name, phone: profile.phone,
        address: profile.address, emirate: profile.emirate, city: profile.city,
      });
    }
  }, [profile]);

  if (!profile) return null;

  const activeOrders = orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status));
  const previousOrders = orders.filter((o) => ['Delivered', 'Cancelled'].includes(o.status));
  const totalSpent = orders.filter((o) => o.status !== 'Cancelled').reduce((sum, o) => sum + Number(o.total), 0);

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    const { error } = await supabase.from('profiles').update({
      full_name: profileForm.full_name, phone: profileForm.phone,
      address: profileForm.address, emirate: profileForm.emirate, city: profileForm.city,
    }).eq('id', profile.id);
    setSavingProfile(false);
    if (error) { show(error.message, 'error'); return; }
    await refreshProfile();
    setEditingProfile(false);
    show('Profile updated successfully', 'success');
  };

  const markNotificationRead = async (id: string) => {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
  };

  const isProfilePage = path === '/account' || path === '/account/profile';
  const isOrdersPage = path === '/account/orders';
  const isNotificationsPage = path === '/account/notifications';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-gray-900">My Account</h1>
        <p className="text-gray-500 text-sm">Welcome back, {profile.full_name || 'Customer'}</p>
      </div>

      <div className="flex gap-2 mb-6 border-b border-gray-200 overflow-x-auto">
        <Link to="/account" className={`px-4 py-2 text-sm font-medium rounded-t-lg whitespace-nowrap ${isProfilePage ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600 hover:text-primary-600'}`}>Profile</Link>
        <Link to="/account/orders" className={`px-4 py-2 text-sm font-medium rounded-t-lg whitespace-nowrap ${isOrdersPage ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600 hover:text-primary-600'}`}>My Orders</Link>
        <Link to="/account/notifications" className={`px-4 py-2 text-sm font-medium rounded-t-lg whitespace-nowrap ${isNotificationsPage ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600 hover:text-primary-600'}`}>Notifications</Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card p-4"><div className="flex items-center gap-2 mb-1"><ShoppingBag className="w-4 h-4 text-primary-500" /><span className="text-xs text-gray-500">Total Orders</span></div><p className="text-xl font-bold text-gray-900">{orders.length}</p></div>
        <div className="card p-4"><div className="flex items-center gap-2 mb-1"><Package className="w-4 h-4 text-accent-500" /><span className="text-xs text-gray-500">Active Orders</span></div><p className="text-xl font-bold text-gray-900">{activeOrders.length}</p></div>
        <div className="card p-4"><div className="flex items-center gap-2 mb-1"><CheckCircle className="w-4 h-4 text-success-500" /><span className="text-xs text-gray-500">Delivered</span></div><p className="text-xl font-bold text-gray-900">{previousOrders.filter(o => o.status === 'Delivered').length}</p></div>
        <div className="card p-4"><div className="flex items-center gap-2 mb-1"><Bell className="w-4 h-4 text-warning-500" /><span className="text-xs text-gray-500">Unread</span></div><p className="text-xl font-bold text-gray-900">{notifications.filter(n => !n.is_read).length}</p></div>
      </div>

      {isProfilePage && (
        <div className="card p-6 max-w-2xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-gray-900">Profile Information</h2>
            {!editingProfile && <button onClick={() => setEditingProfile(true)} className="btn-secondary !py-2">Edit Profile</button>}
          </div>
          {editingProfile ? (
            <div className="space-y-4">
              <div><label className="label">Full Name</label><input value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })} className="input" /></div>
              <div><label className="label">Phone</label><input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="input" /></div>
              <div><label className="label">Address</label><textarea value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="input min-h-[60px]" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Emirate</label><input value={profileForm.emirate} onChange={(e) => setProfileForm({ ...profileForm, emirate: e.target.value })} className="input" /></div>
                <div><label className="label">City</label><input value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} className="input" /></div>
              </div>
              <div className="flex gap-2">
                <button onClick={handleSaveProfile} disabled={savingProfile} className="btn-primary">{savingProfile ? 'Saving...' : 'Save Changes'}</button>
                <button onClick={() => setEditingProfile(false)} className="btn-secondary">Cancel</button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm"><User className="w-4 h-4 text-gray-400" /><span className="text-gray-500">Name:</span><span className="font-medium text-gray-900">{profile.full_name || 'Not set'}</span></div>
              <div className="flex items-center gap-3 text-sm"><Mail className="w-4 h-4 text-gray-400" /><span className="text-gray-500">Email:</span><span className="font-medium text-gray-900">{profile.email}</span></div>
              <div className="flex items-center gap-3 text-sm"><Phone className="w-4 h-4 text-gray-400" /><span className="text-gray-500">Phone:</span><span className="font-medium text-gray-900">{profile.phone || 'Not set'}</span></div>
              <div className="flex items-start gap-3 text-sm"><MapPin className="w-4 h-4 text-gray-400 mt-0.5" /><span className="text-gray-500">Address:</span><span className="font-medium text-gray-900">{profile.address ? `${profile.address}, ${profile.city}, ${profile.emirate}` : 'Not set'}</span></div>
              <div className="flex items-center gap-3 text-sm"><Clock className="w-4 h-4 text-gray-400" /><span className="text-gray-500">Member since:</span><span className="font-medium text-gray-900">{formatDate(profile.created_at)}</span></div>
              <div className="flex items-center gap-3 text-sm"><ShoppingBag className="w-4 h-4 text-gray-400" /><span className="text-gray-500">Total spent:</span><span className="font-medium text-gray-900">{formatCurrency(totalSpent)}</span></div>
            </div>
          )}
        </div>
      )}

      {isOrdersPage && (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-gray-900 mb-3">Active Orders</h2>
            {activeOrders.length === 0 ? (
              <div className="card p-8 text-center text-gray-500"><Package className="w-8 h-8 text-gray-300 mx-auto mb-2" /><p>No active orders</p></div>
            ) : (
              <div className="space-y-3">
                {activeOrders.map((order) => <OrderCard key={order.id} order={order} onClick={() => navigate(`/order/${order.id}`)} />)}
              </div>
            )}
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-gray-900 mb-3">Previous Orders</h2>
            {previousOrders.length === 0 ? (
              <div className="card p-8 text-center text-gray-500"><p>No previous orders</p></div>
            ) : (
              <div className="space-y-3">
                {previousOrders.map((order) => <OrderCard key={order.id} order={order} onClick={() => navigate(`/order/${order.id}`)} />)}
              </div>
            )}
          </div>
        </div>
      )}

      {isNotificationsPage && (
        <div className="max-w-2xl space-y-2">
          {notifications.length === 0 ? (
            <div className="card p-8 text-center text-gray-500"><Bell className="w-8 h-8 text-gray-300 mx-auto mb-2" /><p>No notifications</p></div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className={`card p-4 flex items-start gap-3 ${!n.is_read ? 'border-primary-200 bg-primary-50/30' : ''}`}>
                <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center flex-shrink-0"><Bell className="w-4 h-4" /></div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900 text-sm">{n.title}</p>
                  <p className="text-sm text-gray-600">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDateTime(n.created_at)}</p>
                </div>
                {!n.is_read && <button onClick={() => markNotificationRead(n.id)} className="text-xs text-primary-600 hover:text-primary-700">Mark read</button>}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function OrderCard({ order, onClick }: { order: Order; onClick: () => void }) {
  return (
    <div onClick={onClick} className="card p-4 cursor-pointer hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-2">
        <div>
          <span className="font-semibold text-gray-900">{order.order_number}</span>
          <span className="text-sm text-gray-500 ml-2">{formatDate(order.created_at)}</span>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">{order.payment_method} • {order.payment_status}</span>
        <span className="font-semibold text-gray-900">{formatCurrency(Number(order.total))}</span>
      </div>
    </div>
  );
}
