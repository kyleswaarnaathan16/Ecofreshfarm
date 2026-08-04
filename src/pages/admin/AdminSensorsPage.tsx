import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { Sensor, Zone, SensorReading } from '@/lib/types';
import { DashboardLayout, StatusBadge, Modal } from '@/components/Dashboard';
import { adminNavItems } from './AdminDashboard';
import { LineChart } from '@/components/Charts';
import { formatDateTime } from '@/lib/format';
import { Plus, Search, Pencil, Trash2, Activity, Eye } from 'lucide-react';

export function AdminSensorsPage() {
  const { show } = useToast();
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Sensor | null>(null);
  const [form, setForm] = useState({ device_id: '', name: '', zone_id: '', type: 'Environmental', status: 'Active' });
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState<Sensor | null>(null);
  const [readings, setReadings] = useState<SensorReading[]>([]);

  useEffect(() => {
    fetchSensors();
    supabase.from('zones').select('*').then(({ data }) => setZones(data as Zone[] || []));
  }, []);

  const fetchSensors = async () => {
    const { data } = await supabase.from('sensors').select('*, zone:zones(*)').order('created_at', { ascending: false });
    setSensors(data as Sensor[] || []);
    setLoading(false);
  };

  const filtered = sensors.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()) || s.device_id.toLowerCase().includes(search.toLowerCase()));

  const openCreate = () => {
    setEditing(null);
    setForm({ device_id: '', name: '', zone_id: '', type: 'Environmental', status: 'Active' });
    setShowModal(true);
  };

  const openEdit = (sensor: Sensor) => {
    setEditing(sensor);
    setForm({ device_id: sensor.device_id, name: sensor.name, zone_id: sensor.zone_id || '', type: sensor.type, status: sensor.status });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.device_id || !form.name) { show('Device ID and name are required', 'error'); return; }
    setSaving(true);
    const payload = { device_id: form.device_id, name: form.name, zone_id: form.zone_id || null, type: form.type, status: form.status };
    let error;
    if (editing) {
      ({ error } = await supabase.from('sensors').update(payload).eq('id', editing.id));
    } else {
      ({ error } = await supabase.from('sensors').insert(payload));
    }
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show(editing ? 'Sensor updated' : 'Sensor created', 'success');
    setShowModal(false);
    fetchSensors();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this sensor? All its readings will also be deleted.')) return;
    const { error } = await supabase.from('sensors').delete().eq('id', id);
    if (error) { show(error.message, 'error'); return; }
    show('Sensor deleted', 'success');
    fetchSensors();
  };

  const viewReadings = async (sensor: Sensor) => {
    setViewing(sensor);
    const { data } = await supabase.from('sensor_readings').select('*').eq('sensor_id', sensor.id).order('reading_time', { ascending: true }).limit(24);
    setReadings(data as SensorReading[] || []);
  };

  return (
    <DashboardLayout title="Sensor Management" navItems={adminNavItems}>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Search sensors..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Sensor</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full text-center py-8 text-gray-400">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-400">No sensors found</div>
        ) : filtered.map((sensor) => (
          <div key={sensor.id} className="card p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center"><Activity className="w-5 h-5" /></div>
                <div><p className="font-semibold text-gray-900">{sensor.name}</p><p className="text-xs text-gray-500">{sensor.device_id}</p></div>
              </div>
              <StatusBadge status={sensor.status} />
            </div>
            <p className="text-sm text-gray-600 mb-3">Zone: {sensor.zone?.name || 'Unassigned'}</p>
            <div className="flex gap-2">
              <button onClick={() => viewReadings(sensor)} className="btn-secondary !py-2 !px-3 text-xs"><Eye className="w-3.5 h-3.5" /> Readings</button>
              <button onClick={() => openEdit(sensor)} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
              <button onClick={() => handleDelete(sensor.id)} className="btn-ghost !p-2 text-error-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit Sensor' : 'Add Sensor'} size="md">
        <div className="space-y-4">
          <div><label className="label">Device ID *</label><input value={form.device_id} onChange={(e) => setForm({ ...form, device_id: e.target.value })} className="input" placeholder="SENSOR-X01" /></div>
          <div><label className="label">Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
          <div><label className="label">Zone</label>
            <select value={form.zone_id} onChange={(e) => setForm({ ...form, zone_id: e.target.value })} className="input cursor-pointer">
              <option value="">Unassigned</option>
              {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
          </div>
          <div><label className="label">Type</label><input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input" /></div>
          <div><label className="label">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input cursor-pointer">
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Faulty">Faulty</option>
            </select>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button>
            <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={`Readings - ${viewing?.name || ''}`} size="lg">
        {readings.length > 0 ? (
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Temperature (°C)</p>
              <LineChart data={readings.map((r, i) => ({ label: `${i}h`, value: Number(r.temperature) || 0 }))} color="#f59e0b" height={120} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Humidity (%)</p>
              <LineChart data={readings.map((r, i) => ({ label: `${i}h`, value: Number(r.humidity) || 0 }))} color="#3b82f6" height={120} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">pH Level</p>
              <LineChart data={readings.map((r, i) => ({ label: `${i}h`, value: Number(r.ph) || 0 }))} color="#16a34a" height={120} />
            </div>
            <div className="text-xs text-gray-400">Latest reading: {formatDateTime(readings[readings.length - 1]?.reading_time)}</div>
          </div>
        ) : <p className="text-sm text-gray-400">No readings available</p>}
      </Modal>
    </DashboardLayout>
  );
}
