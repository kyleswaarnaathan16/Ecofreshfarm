import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { useRouter } from '@/lib/router';
import { useToast } from '@/components/Toast';
import type { CropBatch, Sensor, SensorReading, Alert, Zone } from '@/lib/types';
import { DashboardLayout, StatusBadge, KpiCard, Modal } from '@/components/Dashboard';
import { LineChart } from '@/components/Charts';
import { formatDateTime, formatDate } from '@/lib/format';
import { Sprout, Activity, AlertTriangle, Plus, Pencil, CheckCircle } from 'lucide-react';

const STAGES = ['Planned', 'Seedling', 'Growing', 'Ready for Harvest', 'Harvesting', 'Harvested', 'Failed'];
const HEALTH = ['Good', 'Fair', 'Poor', 'Critical'];

export function StaffDashboard() {
  const { profile } = useAuth();
  const { show } = useToast();
  const { path } = useRouter();
  const [batches, setBatches] = useState<CropBatch[]>([]);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingBatch, setEditingBatch] = useState<CropBatch | null>(null);
  const [batchForm, setBatchForm] = useState({ stage: '', health_status: '', notes: '', actual_yield: '' });
  const [showReadingModal, setShowReadingModal] = useState(false);
  const [readingForm, setReadingForm] = useState({ sensor_id: '', zone_id: '', temperature: '', humidity: '', ph: '', electrical_conductivity: '', water_level: '', nutrient_level: '', light_intensity: '' });
  const [saving, setSaving] = useState(false);
  const [recentReadings, setRecentReadings] = useState<SensorReading[]>([]);
  const [resolvingAlert, setResolvingAlert] = useState<Alert | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  useEffect(() => {
    fetchData();
  }, [profile, path]);

  const fetchData = async () => {
    if (!profile) return;
    const [batchesRes, sensorsRes, zonesRes, alertsRes, readingsRes] = await Promise.all([
      supabase.from('crop_batches').select('*, zone:zones(*), product:products(*), assigned_staff:profiles(*)').order('created_at', { ascending: false }),
      supabase.from('sensors').select('*, zone:zones(*)'),
      supabase.from('zones').select('*'),
      supabase.from('alerts').select('*, zone:zones(*)').neq('status', 'Resolved').order('created_at', { ascending: false }),
      supabase.from('sensor_readings').select('*, sensor:sensors(*), zone:zones(*)').order('reading_time', { ascending: false }).limit(10),
    ]);
    setBatches(batchesRes.data as CropBatch[] || []);
    setSensors(sensorsRes.data as Sensor[] || []);
    setZones(zonesRes.data as Zone[] || []);
    setAlerts(alertsRes.data as Alert[] || []);
    setRecentReadings(readingsRes.data as SensorReading[] || []);
    setLoading(false);
  };

  const openEditBatch = (batch: CropBatch) => {
    setEditingBatch(batch);
    setBatchForm({ stage: batch.stage, health_status: batch.health_status, notes: batch.notes, actual_yield: String(batch.actual_yield) });
  };

  const handleBatchSave = async () => {
    if (!editingBatch) return;
    setSaving(true);
    const { error } = await supabase.from('crop_batches').update({
      stage: batchForm.stage, health_status: batchForm.health_status, notes: batchForm.notes,
      actual_yield: parseFloat(batchForm.actual_yield) || 0,
    }).eq('id', editingBatch.id);
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show('Crop batch updated', 'success');
    setEditingBatch(null);
    fetchData();
  };

  const handleReadingSubmit = async () => {
    if (!readingForm.sensor_id) { show('Please select a sensor', 'error'); return; }
    setSaving(true);
    const sensor = sensors.find((s) => s.id === readingForm.sensor_id);
    const { error } = await supabase.from('sensor_readings').insert({
      sensor_id: readingForm.sensor_id,
      zone_id: readingForm.zone_id || sensor?.zone_id || null,
      temperature: parseFloat(readingForm.temperature) || null,
      humidity: parseFloat(readingForm.humidity) || null,
      ph: parseFloat(readingForm.ph) || null,
      electrical_conductivity: parseFloat(readingForm.electrical_conductivity) || null,
      water_level: parseFloat(readingForm.water_level) || null,
      nutrient_level: parseFloat(readingForm.nutrient_level) || null,
      light_intensity: parseFloat(readingForm.light_intensity) || null,
    });
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show('Sensor reading recorded', 'success');
    setShowReadingModal(false);
    setReadingForm({ sensor_id: '', zone_id: '', temperature: '', humidity: '', ph: '', electrical_conductivity: '', water_level: '', nutrient_level: '', light_intensity: '' });
    fetchData();
  };

  const updateAlertStatus = async (alertId: string, status: string) => {
    const updates: any = { status };
    if (status === 'Resolved') updates.resolved_at = new Date().toISOString();
    const { error } = await supabase.from('alerts').update(updates).eq('id', alertId);
    if (error) { show(error.message, 'error'); return; }
    show('Alert updated', 'success');
    fetchData();
  };

  const handleResolveAlert = async () => {
    if (!resolvingAlert) return;
    setSaving(true);
    const { error } = await supabase.from('alerts').update({
      status: 'Resolved', resolution_notes: resolutionNotes, resolved_at: new Date().toISOString(),
    }).eq('id', resolvingAlert.id);
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show('Alert resolved', 'success');
    setResolvingAlert(null);
    setResolutionNotes('');
    fetchData();
  };

  const myBatches = batches.filter((b) => b.assigned_staff_id === profile?.id);
  const displayBatches = myBatches.length > 0 ? myBatches : batches;

  if (loading) return <DashboardLayout title="Staff Dashboard" navItems={staffNavItems}><div className="animate-pulse space-y-4"><div className="h-24 bg-gray-200 rounded-xl" /></div></DashboardLayout>;

  return (
    <DashboardLayout title="Staff Dashboard" navItems={staffNavItems}>
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard label="My Crop Batches" value={myBatches.length} icon={<Sprout className="w-5 h-5" />} color="primary" />
        <KpiCard label="Active Sensors" value={sensors.filter((s) => s.status === 'Active').length} icon={<Activity className="w-5 h-5" />} color="blue" />
        <KpiCard label="Open Alerts" value={alerts.length} icon={<AlertTriangle className="w-5 h-5" />} color="error" />
        <KpiCard label="Critical Alerts" value={alerts.filter((a) => a.severity === 'Critical').length} icon={<AlertTriangle className="w-5 h-5" />} color="warning" />
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="mb-6">
          <h2 className="font-display text-lg font-semibold text-gray-900 mb-3">Active Alerts</h2>
          <div className="space-y-2">
            {alerts.map((alert) => (
              <div key={alert.id} className="card p-4 flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  alert.severity === 'Critical' ? 'bg-error-50 text-error-500' :
                  alert.severity === 'Warning' ? 'bg-warning-50 text-warning-500' :
                  'bg-primary-50 text-primary-500'
                }`}><AlertTriangle className="w-4 h-4" /></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1"><span className="font-medium text-gray-900 text-sm">{alert.type}</span><StatusBadge status={alert.severity} /><StatusBadge status={alert.status} /></div>
                  <p className="text-sm text-gray-600">{alert.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDateTime(alert.created_at)}</p>
                </div>
                <div className="flex gap-1">
                  <select value={alert.status} onChange={(e) => e.target.value === 'Resolved' ? setResolvingAlert(alert) : updateAlertStatus(alert.id, e.target.value)} className="input !py-1 !text-xs cursor-pointer">
                    <option value="Open">Open</option>
                    <option value="Assigned">Assigned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Crop Batches */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-semibold text-gray-900">My Crop Batches</h2>
          </div>
          <div className="space-y-3">
            {displayBatches.length === 0 ? (
              <div className="card p-6 text-center text-gray-400 text-sm">No crop batches assigned</div>
            ) : displayBatches.map((batch) => (
              <div key={batch.id} className="card p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-gray-900">{batch.crop_name} <span className="text-xs text-gray-500 font-normal">({batch.batch_number})</span></p>
                    <p className="text-xs text-gray-500">{batch.zone?.name || 'No zone'} • Planted: {formatDate(batch.planting_date)}</p>
                  </div>
                  <button onClick={() => openEditBatch(batch)} className="btn-ghost !p-2"><Pencil className="w-4 h-4" /></button>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={batch.stage} />
                  <StatusBadge status={batch.health_status} />
                </div>
                {batch.notes && <p className="text-xs text-gray-500 mt-2">{batch.notes}</p>}
              </div>
            ))}
          </div>
        </div>

        {/* Sensor Readings */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-semibold text-gray-900">Sensor Readings</h2>
            <button onClick={() => setShowReadingModal(true)} className="btn-primary !py-2 !px-3 text-xs"><Plus className="w-3.5 h-3.5" /> New Reading</button>
          </div>
          <div className="card p-4 mb-3">
            <p className="text-sm font-medium text-gray-700 mb-2">Latest Readings</p>
            <div className="space-y-2">
              {recentReadings.length === 0 ? <p className="text-sm text-gray-400">No readings yet</p> :
                recentReadings.slice(0, 5).map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs border-b border-gray-100 last:border-0 pb-2 last:pb-0">
                    <span className="text-gray-600">{r.sensor?.name || 'Unknown'}</span>
                    <div className="flex gap-3 text-gray-500">
                      {r.temperature != null && <span>{r.temperature}°C</span>}
                      {r.humidity != null && <span>{r.humidity}%</span>}
                      {r.ph != null && <span>pH {r.ph}</span>}
                    </div>
                    <span className="text-gray-400">{formatDateTime(r.reading_time)}</span>
                  </div>
                ))
              }
            </div>
          </div>
          {recentReadings.length > 0 && (
            <div className="card p-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Temperature Trend</p>
              <LineChart data={[...recentReadings].reverse().map((r, i) => ({ label: `${i}`, value: Number(r.temperature) || 0 }))} color="#f59e0b" height={120} />
            </div>
          )}
        </div>
      </div>

      {/* Edit Batch Modal */}
      <Modal open={!!editingBatch} onClose={() => setEditingBatch(null)} title={`Update ${editingBatch?.crop_name || ''}`} size="md">
        <div className="space-y-4">
          <div><label className="label">Stage</label>
            <select value={batchForm.stage} onChange={(e) => setBatchForm({ ...batchForm, stage: e.target.value })} className="input cursor-pointer">
              {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div><label className="label">Health Status</label>
            <select value={batchForm.health_status} onChange={(e) => setBatchForm({ ...batchForm, health_status: e.target.value })} className="input cursor-pointer">
              {HEALTH.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </div>
          <div><label className="label">Actual Yield (units)</label><input type="number" step="0.01" value={batchForm.actual_yield} onChange={(e) => setBatchForm({ ...batchForm, actual_yield: e.target.value })} className="input" /></div>
          <div><label className="label">Notes</label><textarea value={batchForm.notes} onChange={(e) => setBatchForm({ ...batchForm, notes: e.target.value })} className="input min-h-[80px]" /></div>
          <div className="flex gap-2">
            <button onClick={handleBatchSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Update'}</button>
            <button onClick={() => setEditingBatch(null)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>

      {/* New Reading Modal */}
      <Modal open={showReadingModal} onClose={() => setShowReadingModal(false)} title="Record Sensor Reading" size="lg">
        <div className="space-y-4">
          <div><label className="label">Sensor *</label>
            <select value={readingForm.sensor_id} onChange={(e) => setReadingForm({ ...readingForm, sensor_id: e.target.value })} className="input cursor-pointer">
              <option value="">Select sensor</option>
              {sensors.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.device_id})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Temperature (°C)</label><input type="number" step="0.01" value={readingForm.temperature} onChange={(e) => setReadingForm({ ...readingForm, temperature: e.target.value })} className="input" /></div>
            <div><label className="label">Humidity (%)</label><input type="number" step="0.01" value={readingForm.humidity} onChange={(e) => setReadingForm({ ...readingForm, humidity: e.target.value })} className="input" /></div>
            <div><label className="label">pH</label><input type="number" step="0.01" value={readingForm.ph} onChange={(e) => setReadingForm({ ...readingForm, ph: e.target.value })} className="input" /></div>
            <div><label className="label">EC (mS/cm)</label><input type="number" step="0.01" value={readingForm.electrical_conductivity} onChange={(e) => setReadingForm({ ...readingForm, electrical_conductivity: e.target.value })} className="input" /></div>
            <div><label className="label">Water Level (%)</label><input type="number" step="0.01" value={readingForm.water_level} onChange={(e) => setReadingForm({ ...readingForm, water_level: e.target.value })} className="input" /></div>
            <div><label className="label">Nutrient Level (%)</label><input type="number" step="0.01" value={readingForm.nutrient_level} onChange={(e) => setReadingForm({ ...readingForm, nutrient_level: e.target.value })} className="input" /></div>
            <div><label className="label">Light Intensity (lux)</label><input type="number" step="0.01" value={readingForm.light_intensity} onChange={(e) => setReadingForm({ ...readingForm, light_intensity: e.target.value })} className="input" /></div>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleReadingSubmit} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Record Reading'}</button>
            <button onClick={() => setShowReadingModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>

      {/* Resolve Alert Modal */}
      <Modal open={!!resolvingAlert} onClose={() => setResolvingAlert(null)} title="Resolve Alert" size="md">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Resolving: <strong>{resolvingAlert?.type}</strong> — {resolvingAlert?.message}</p>
          <div><label className="label">Resolution Notes</label><textarea value={resolutionNotes} onChange={(e) => setResolutionNotes(e.target.value)} className="input min-h-[100px]" placeholder="Describe how the alert was resolved..." /></div>
          <div className="flex gap-2">
            <button onClick={handleResolveAlert} disabled={saving} className="btn-primary">{saving ? 'Resolving...' : 'Resolve Alert'}</button>
            <button onClick={() => setResolvingAlert(null)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}

export const staffNavItems = [
  { label: 'Dashboard', to: '/staff', icon: <Sprout className="w-4 h-4" /> },
  { label: 'Crop Batches', to: '/staff/crops', icon: <Sprout className="w-4 h-4" /> },
  { label: 'Sensor Readings', to: '/staff/readings', icon: <Activity className="w-4 h-4" /> },
  { label: 'Alerts', to: '/staff/alerts', icon: <AlertTriangle className="w-4 h-4" /> },
];
