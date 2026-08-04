import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { Product, Category } from '@/lib/types';
import { DashboardLayout, StatusBadge, Modal, EmptyState } from '@/components/Dashboard';
import { adminNavItems } from './AdminDashboard';
import { formatCurrency } from '@/lib/format';
import { Package, Plus, Search, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';

export function AdminProductsPage() {
  const { show } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({ name: '', description: '', category_id: '', price: '0', unit: 'bunch', image_url: '', is_active: true, min_stock_level: '5' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProducts();
    supabase.from('categories').select('*').order('name').then(({ data }) => setCategories(data as Category[] || []));
  }, []);

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('*, category:categories(*), inventory:inventory(*)').order('created_at', { ascending: false });
    setProducts(data as Product[] || []);
    setLoading(false);
  };

  const filtered = products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', category_id: '', price: '0', unit: 'bunch', image_url: '', is_active: true, min_stock_level: '5' });
    setShowModal(true);
  };

  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({
      name: product.name, description: product.description, category_id: product.category_id || '',
      price: String(product.price), unit: product.unit, image_url: product.image_url,
      is_active: product.is_active, min_stock_level: String(product.min_stock_level),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.price) { show('Name and price are required', 'error'); return; }
    setSaving(true);
    const payload = {
      name: form.name, description: form.description, category_id: form.category_id || null,
      price: parseFloat(form.price), unit: form.unit, image_url: form.image_url,
      is_active: form.is_active, min_stock_level: parseInt(form.min_stock_level) || 5,
    };
    let error;
    if (editing) {
      ({ error } = await supabase.from('products').update(payload).eq('id', editing.id));
    } else {
      const { data: newProduct } = await supabase.from('products').insert(payload).select().single();
      if (newProduct) {
        await supabase.from('inventory').insert({ product_id: newProduct.id, available_qty: 0, min_level: payload.min_stock_level, max_level: 500 });
      }
    }
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show(editing ? 'Product updated' : 'Product created', 'success');
    setShowModal(false);
    fetchProducts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this product? This cannot be undone.')) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) { show(error.message, 'error'); return; }
    show('Product deleted', 'success');
    fetchProducts();
  };

  const toggleActive = async (product: Product) => {
    await supabase.from('products').update({ is_active: !product.is_active }).eq('id', product.id);
    fetchProducts();
  };

  return (
    <DashboardLayout title="Product Management" navItems={adminNavItems}>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Product</button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Product</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Category</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Price</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Stock</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6}><EmptyState icon={<Package className="w-6 h-6" />} title="No products found" /></td></tr>
              ) : filtered.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={product.image_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                      <div><p className="font-medium text-gray-900">{product.name}</p><p className="text-xs text-gray-500">{product.unit}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{product.category?.name || '—'}</td>
                  <td className="px-4 py-3 font-medium">{formatCurrency(product.price)}</td>
                  <td className="px-4 py-3 text-gray-600">{product.inventory?.available_qty ?? 0}</td>
                  <td className="px-4 py-3"><StatusBadge status={product.is_active ? 'Active' : 'Inactive'} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => toggleActive(product)} className="btn-ghost !p-2" title={product.is_active ? 'Deactivate' : 'Activate'}>
                        {product.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button onClick={() => openEdit(product)} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(product.id)} className="btn-ghost !p-2 text-error-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Product' : 'Add Product'} size="lg">
        <div className="space-y-4">
          <div><label className="label">Product Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
          <div><label className="label">Description</label><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input min-h-[80px]" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Category</label>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="input cursor-pointer">
                <option value="">Uncategorized</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="label">Unit</label><input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="input" placeholder="bunch, head, pack..." /></div>
            <div><label className="label">Price (AED) *</label><input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input" /></div>
            <div><label className="label">Min Stock Level</label><input type="number" value={form.min_stock_level} onChange={(e) => setForm({ ...form, min_stock_level: e.target.value })} className="input" /></div>
          </div>
          <div><label className="label">Image URL</label><input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className="input" placeholder="https://..." /></div>
          {form.image_url && <img src={form.image_url} alt="Preview" className="w-24 h-24 rounded-lg object-cover" />}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="rounded" /> Active (visible in shop)</label>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Product'}</button>
            <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
