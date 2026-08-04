import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { CropBatch, Zone, Product, Profile } from '@/lib/types';
import { DashboardLayout, StatusBadge, Modal } from '@/components/Dashboard';
import { adminNavItems } from './AdminDashboard';
import { formatDate } from '@/lib/format';
import { Sprout, Plus, Search, Pencil, Trash2, Package } from 'lucide-react';

const STAGES = ['Planned', 'Seedling', 'Growing', 'Ready for Harvest', 'Harvesting', 'Harvested', 'Failed'];
const HEALTH = ['Good', 'Fair', 'Poor', 'Critical'];

export function AdminCropsPage() {
  const { show } = useToast();
  const [batches, setBatches] = useState<CropBatch[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [staff, setStaff] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CropBatch | null>(null);
  const [harvesting, setHarvesting] = useState<CropBatch | null>(null);
  const [harvestQty, setHarvestQty] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    batch_number: '', crop_name: '', variety: '', zone_id: '', product_id: '',
    planting_date: '', expected_harvest_date: '', assigned_staff_id: '',
    stage: 'Planned', health_status: 'Good', expected_yield: '0', notes: '',
  });

  useEffect(() => {
    fetchBatches();
    supabase.from('zones').select('*').then(({ data }) => setZones(data as Zone[] || []));
    supabase.from('products').select('*').then(({ data }) => setProducts(data as Product[] || []));
    supabase.from('profiles').select('*').eq('role', 'staff').then(({ data }) => setStaff(data as Profile[] || []));
  }, []);

  const fetchBatches = async () => {
    const { data } = await supabase.from('crop_batches').select('*, zone:zones(*), product:products(*), assigned_staff:profiles(*)').order('created_at', { ascending: false });
    setBatches(data as CropBatch[] || []);
    setLoading(false);
  };

  const filtered = batches.filter((b) => {
    if (stageFilter !== 'all' && b.stage !== stageFilter) return false;
    if (search && !b.batch_number.toLowerCase().includes(search.toLowerCase()) && !b.crop_name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    const nextNum = `CB-2026-${String(batches.length + 1).padStart(3, '0')}`;
    setForm({ batch_number: nextNum, crop_name: '', variety: '', zone_id: '', product_id: '', planting_date: '', expected_harvest_date: '', assigned_staff_id: '', stage: 'Planned', health_status: 'Good', expected_yield: '0', notes: '' });
    setShowModal(true);
  };

  const openEdit = (batch: CropBatch) => {
    setEditing(batch);
    setForm({
      batch_number: batch.batch_number, crop_name: batch.crop_name, variety: batch.variety,
      zone_id: batch.zone_id || '', product_id: batch.product_id || '',
      planting_date: batch.planting_date || '', expected_harvest_date: batch.expected_harvest_date || '',
      assigned_staff_id: batch.assigned_staff_id || '', stage: batch.stage, health_status: batch.health_status,
      expected_yield: String(batch.expected_yield), notes: batch.notes,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.crop_name || !form.batch_number) { show('Crop name and batch number are required', 'error'); return; }
    setSaving(true);
    const payload = {
      batch_number: form.batch_number, crop_name: form.crop_name, variety: form.variety,
      zone_id: form.zone_id || null, product_id: form.product_id || null,
      planting_date: form.planting_date || null, expected_harvest_date: form.expected_harvest_date || null,
      assigned_staff_id: form.assigned_staff_id || null, stage: form.stage, health_status: form.health_status,
      expected_yield: parseFloat(form.expected_yield) || 0, notes: form.notes,
    };
    let error;
    if (editing) {
      ({ error } = await supabase.from('crop_batches').update(payload).eq('id', editing.id));
    } else {
      ({ error } = await supabase.from('crop_batches').insert(payload));
    }
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show(editing ? 'Crop batch updated' : 'Crop batch created', 'success');
    setShowModal(false);
    fetchBatches();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this crop batch?')) return;
    const { error } = await supabase.from('crop_batches').delete().eq('id', id);
    if (error) { show(error.message, 'error'); return; }
    show('Crop batch deleted', 'success');
    fetchBatches();
  };

  const handleHarvest = async () => {
    if (!harvesting || !harvestQty) return;
    setSaving(true);
    const { error } = await supabase.rpc('add_harvest_to_inventory', {
      p_batch_id: harvesting.id, p_quantity: parseFloat(harvestQty),
    });
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show('Harvest added to inventory', 'success');
    setHarvesting(null);
    setHarvestQty('');
    fetchBatches();
  };

  return (
    <DashboardLayout title="Crop Management" navItems={adminNavItems}>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Search crops..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="input sm:w-48 cursor-pointer">
          <option value="all">All Stages</option>
          {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Batch</button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Batch #</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Crop</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Zone</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Planted</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Expected Harvest</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Stage</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Health</th>
                <th className="text-right px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-400">No crop batches</td></tr>
              ) : filtered.map((batch) => (
                <tr key={batch.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{batch.batch_number}</td>
                  <td className="px-4 py-3"><div><p className="font-medium">{batch.crop_name}</p><p className="text-xs text-gray-500">{batch.variety}</p></div></td>
                  <td className="px-4 py-3 text-gray-600">{batch.zone?.name || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(batch.planting_date)}</td>
                  <td className="px-4 py-3 text-gray-600">{formatDate(batch.expected_harvest_date)}</td>
                  <td className="px-4 py-3"><StatusBadge status={batch.stage} /></td>
                  <td className="px-4 py-3"><StatusBadge status={batch.health_status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {['Ready for Harvest', 'Harvesting'].includes(batch.stage) && (
                        <button onClick={() => { setHarvesting(batch); setHarvestQty(String(batch.expected_yield)); }} className="btn-ghost !p-2 text-success-600" title="Harvest"><Package className="w-4 h-4" /></button>
                      )}
                      <button onClick={() => openEdit(batch)} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(batch.id)} className="btn-ghost !p-2 text-error-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Crop Batch' : 'Add Crop Batch'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Batch Number *</label><input value={form.batch_number} onChange={(e) => setForm({ ...form, batch_number: e.target.value })} className="input" /></div>
            <div><label className="label">Crop Name *</label><input value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} className="input" /></div>
            <div><label className="label">Variety</label><input value={form.variety} onChange={(e) => setForm({ ...form, variety: e.target.value })} className="input" /></div>
            <div><label className="label">Zone</label>
              <select value={form.zone_id} onChange={(e) => setForm({ ...form, zone_id: e.target.value })} className="input cursor-pointer">
                <option value="">No zone</option>
                {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
            </div>
            <div><label className="label">Linked Product</label>
              <select value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="input cursor-pointer">
                <option value="">No product</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div><label className="label">Assigned Staff</label>
              <select value={form.assigned_staff_id} onChange={(e) => setForm({ ...form, assigned_staff_id: e.target.value })} className="input cursor-pointer">
                <option value="">Unassigned</option>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name || s.email}</option>)}
              </select>
            </div>
            <div><label className="label">Planting Date</label><input type="date" value={form.planting_date} onChange={(e) => setForm({ ...form, planting_date: e.target.value })} className="input" /></div>
            <div><label className="label">Expected Harvest Date</label><input type="date" value={form.expected_harvest_date} onChange={(e) => setForm({ ...form, expected_harvest_date: e.target.value })} className="input" /></div>
            <div><label className="label">Stage</label>
              <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="input cursor-pointer">
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div><label className="label">Health Status</label>
              <select value={form.health_status} onChange={(e) => setForm({ ...form, health_status: e.target.value })} className="input cursor-pointer">
                {HEALTH.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div><label className="label">Expected Yield (kg)</label><input type="number" step="0.01" value={form.expected_yield} onChange={(e) => setForm({ ...form, expected_yield: e.target.value })} className="input" /></div>
          </div>
          <div><label className="label">Notes</label><textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-[60px]" /></div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Batch'}</button>
            <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!harvesting} onClose={() => setHarvesting(null)} title="Add Harvest to Inventory" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Add harvested yield for <strong>{harvesting?.crop_name}</strong> ({harvesting?.batch_number}) to product inventory.</p>
          <div><label className="label">Harvest Quantity (units)</label><input type="number" step="0.01" value={harvestQty} onChange={(e) => setHarvestQty(e.target.value)} className="input" /></div>
          <div className="flex gap-2">
            <button onClick={handleHarvest} disabled={saving} className="btn-primary">{saving ? 'Adding...' : 'Add to Inventory'}</button>
            <button onClick={() => setHarvesting(null)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
