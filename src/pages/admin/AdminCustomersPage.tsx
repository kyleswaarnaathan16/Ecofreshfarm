import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { Profile, Order } from '@/lib/types';
import { DashboardLayout, StatusBadge, Modal } from '@/components/Dashboard';
import { adminNavItems } from './AdminDashboard';
import { formatCurrency, formatDate } from '@/lib/format';
import { Users, Search, Eye, UserCog } from 'lucide-react';

export function AdminCustomersPage() {
  const { show } = useToast();
  const [customers, setCustomers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Profile | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<'customers' | 'staff'>('customers');

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setCustomers(data as Profile[] || []);
    setLoading(false);
  };

  const filtered = customers.filter((c) => {
    if (tab === 'customers' && c.role !== 'customer') return false;
    if (tab === 'staff' && c.role === 'customer') return false;
    if (search && !c.full_name?.toLowerCase().includes(search.toLowerCase()) && !c.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const viewCustomer = async (customer: Profile) => {
    setSelectedCustomer(customer);
    const { data } = await supabase.from('orders').select('*').eq('customer_id', customer.id).order('created_at', { ascending: false });
    setCustomerOrders(data as Order[] || []);
  };

  const updateRole = async (userId: string, role: string) => {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
    if (error) { show(error.message, 'error'); return; }
    show('Role updated', 'success');
    fetchUsers();
    if (selectedCustomer?.id === userId) setSelectedCustomer({ ...selectedCustomer, role: role as any });
  };

  const updateStatus = async (userId: string, status: string) => {
    const { error } = await supabase.from('profiles').update({ account_status: status }).eq('id', userId);
    if (error) { show(error.message, 'error'); return; }
    show('Account status updated', 'success');
    fetchUsers();
    if (selectedCustomer?.id === userId) setSelectedCustomer({ ...selectedCustomer, account_status: status });
  };

  return (
    <DashboardLayout title="Customer & Staff Management" navItems={adminNavItems}>
      <div className="flex gap-2 mb-6 border-b border-gray-200">
        <button onClick={() => setTab('customers')} className={`px-4 py-2 text-sm font-medium rounded-t-lg ${tab === 'customers' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600'}`}>Customers</button>
        <button onClick={() => setTab('staff')} className={`px-4 py-2 text-sm font-medium rounded-t-lg ${tab === 'staff' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-600'}`}>Staff</button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input placeholder={`Search ${tab}...`} value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Phone</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Role</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Joined</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">No {tab} found</td></tr>
              ) : filtered.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{user.full_name || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{user.email}</td>
                  <td className="px-4 py-3 text-gray-600">{user.phone || '—'}</td>
                  <td className="px-4 py-3"><span className="badge-info capitalize">{user.role}</span></td>
                  <td className="px-4 py-3"><StatusBadge status={user.account_status === 'active' ? 'Active' : 'Inactive'} /></td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(user.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => viewCustomer(user)} className="btn-ghost !p-2"><Eye className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!selectedCustomer} onClose={() => setSelectedCustomer(null)} title="User Details" size="lg">
        {selectedCustomer && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><p className="text-gray-500">Name</p><p className="font-medium">{selectedCustomer.full_name || '—'}</p></div>
              <div><p className="text-gray-500">Email</p><p className="font-medium">{selectedCustomer.email}</p></div>
              <div><p className="text-gray-500">Phone</p><p className="font-medium">{selectedCustomer.phone || '—'}</p></div>
              <div><p className="text-gray-500">Emirate</p><p className="font-medium">{selectedCustomer.emirate || '—'}</p></div>
              <div><p className="text-gray-500">Address</p><p className="font-medium">{selectedCustomer.address || '—'}</p></div>
              <div><p className="text-gray-500">Joined</p><p className="font-medium">{formatDate(selectedCustomer.created_at)}</p></div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-gray-100">
              <div className="flex-1">
                <label className="label">Role</label>
                <select value={selectedCustomer.role} onChange={(e) => updateRole(selectedCustomer.id, e.target.value)} className="input cursor-pointer">
                  <option value="customer">Customer</option>
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="label">Account Status</label>
                <select value={selectedCustomer.account_status} onChange={(e) => updateStatus(selectedCustomer.id, e.target.value)} className="input cursor-pointer">
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>

            {selectedCustomer.role === 'customer' && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Order History ({customerOrders.length})</p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {customerOrders.length === 0 ? <p className="text-sm text-gray-400">No orders</p> :
                    customerOrders.map((o) => (
                      <div key={o.id} className="flex items-center justify-between text-sm py-2 border-b border-gray-100 last:border-0">
                        <div><p className="font-medium">{o.order_number}</p><p className="text-xs text-gray-500">{formatDate(o.created_at)}</p></div>
                        <div className="flex items-center gap-2"><span className="font-medium">{formatCurrency(Number(o.total))}</span><StatusBadge status={o.status} /></div>
                      </div>
                    ))
                  }
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
