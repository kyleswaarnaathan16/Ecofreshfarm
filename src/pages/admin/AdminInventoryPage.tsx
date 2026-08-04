import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { Inventory, Product } from '@/lib/types';
import { DashboardLayout, StatusBadge, Modal } from '@/components/Dashboard';
import { adminNavItems } from './AdminDashboard';
import { getStockStatus } from '@/lib/format';
import { Package, Search, Pencil, AlertTriangle } from 'lucide-react';

export function AdminInventoryPage() {
  const { show } = useToast();
  const [items, setItems] = useState<(Inventory & { product?: Product })[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editing, setEditing] = useState<Inventory | null>(null);
  const [form, setForm] = useState({ available_qty: '0', reserved_qty: '0', damaged_qty: '0', min_level: '0', max_level: '500' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchInventory(); }, []);

  const fetchInventory = async () => {
    const { data } = await supabase.from('inventory').select('*, product:products(*)').order('updated_at', { ascending: false });
    setItems(data as any[] || []);
    setLoading(false);
  };

  const filtered = items.filter((item) => {
    if (search && !item.product?.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== 'all') {
      const status = getStockStatus(item.available_qty, item.min_level, item.max_level);
      if (status !== statusFilter) return false;
    }
    return true;
  });

  const openEdit = (inv: Inventory) => {
    setEditing(inv);
    setForm({
      available_qty: String(inv.available_qty), reserved_qty: String(inv.reserved_qty),
      damaged_qty: String(inv.damaged_qty), min_level: String(inv.min_level), max_level: String(inv.max_level),
    });
  };

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    const { error } = await supabase.from('inventory').update({
      available_qty: parseInt(form.available_qty) || 0,
      reserved_qty: parseInt(form.reserved_qty) || 0,
      damaged_qty: parseInt(form.damaged_qty) || 0,
      min_level: parseInt(form.min_level) || 0,
      max_level: parseInt(form.max_level) || 500,
    }).eq('id', editing.id);
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show('Inventory updated', 'success');
    setEditing(null);
    fetchInventory();
  };

  return (
    <DashboardLayout title="Inventory Management" navItems={adminNavItems}>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Search inventory..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input sm:w-48 cursor-pointer">
          <option value="all">All Statuses</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
          <option value="Overstocked">Overstocked</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Available</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Reserved</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Damaged</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Min/Max</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-gray-400">No inventory items</td></tr>
              ) : filtered.map((item) => {
                const status = getStockStatus(item.available_qty, item.min_level, item.max_level);
                return (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{item.product?.name || 'Unknown'}</td>
                    <td className="px-4 py-3">{item.available_qty}</td>
                    <td className="px-4 py-3 text-gray-600">{item.reserved_qty}</td>
                    <td className="px-4 py-3 text-gray-600">{item.damaged_qty}</td>
                    <td className="px-4 py-3 text-gray-600">{item.min_level} / {item.max_level}</td>
                    <td className="px-4 py-3"><StatusBadge status={status} /></td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(item)} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit Inventory" size="md">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Product: <strong>{items.find(i => i.id === editing?.id)?.product?.name}</strong></p>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Available Qty</label><input type="number" value={form.available_qty} onChange={(e) => setForm({ ...form, available_qty: e.target.value })} className="input" /></div>
            <div><label className="label">Reserved Qty</label><input type="number" value={form.reserved_qty} onChange={(e) => setForm({ ...form, reserved_qty: e.target.value })} className="input" /></div>
            <div><label className="label">Damaged Qty</label><input type="number" value={form.damaged_qty} onChange={(e) => setForm({ ...form, damaged_qty: e.target.value })} className="input" /></div>
            <div><label className="label">Min Level</label><input type="number" value={form.min_level} onChange={(e) => setForm({ ...form, min_level: e.target.value })} className="input" /></div>
            <div><label className="label">Max Level</label><input type="number" value={form.max_level} onChange={(e) => setForm({ ...form, max_level: e.target.value })} className="input" /></div>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button>
            <button onClick={() => setEditing(null)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
