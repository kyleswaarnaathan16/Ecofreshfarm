import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/components/Toast';
import type { Alert, Zone, Sensor, Profile } from '@/lib/types';
import { DashboardLayout, StatusBadge, Modal } from '@/components/Dashboard';
import { adminNavItems } from './AdminDashboard';
import { formatDateTime } from '@/lib/format';
import { Plus, Search, AlertTriangle, CheckCircle, UserCog } from 'lucide-react';

const SEVERITIES = ['Information', 'Warning', 'Critical'];
const STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved'];

export function AdminAlertsPage() {
  const { show } = useToast();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [staff, setStaff] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [resolving, setResolving] = useState<Alert | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ type: 'Temperature', severity: 'Warning', message: '', zone_id: '', sensor_id: '' });

  useEffect(() => {
    fetchAlerts();
    supabase.from('zones').select('*').then(({ data }) => setZones(data as Zone[] || []));
    supabase.from('sensors').select('*').then(({ data }) => setSensors(data as Sensor[] || []));
    supabase.from('profiles').select('*').eq('role', 'staff').then(({ data }) => setStaff(data as Profile[] || []));
  }, []);

  const fetchAlerts = async () => {
    const { data } = await supabase.from('alerts').select('*, zone:zones(*), sensor:sensors(*), assigned_to:profiles(*)').order('created_at', { ascending: false });
    setAlerts(data as Alert[] || []);
    setLoading(false);
  };

  const filtered = alerts.filter((a) => {
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
    if (search && !a.message.toLowerCase().includes(search.toLowerCase()) && !a.type.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleCreate = async () => {
    if (!form.message) { show('Message is required', 'error'); return; }
    setSaving(true);
    const { error } = await supabase.from('alerts').insert({
      type: form.type, severity: form.severity, message: form.message,
      zone_id: form.zone_id || null, sensor_id: form.sensor_id || null, status: 'Open',
    });
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show('Alert created', 'success');
    setShowModal(false);
    setForm({ type: 'Temperature', severity: 'Warning', message: '', zone_id: '', sensor_id: '' });
    fetchAlerts();
  };

  const updateAlertStatus = async (alertId: string, status: string) => {
    const updates: any = { status };
    if (status === 'Resolved') updates.resolved_at = new Date().toISOString();
    const { error } = await supabase.from('alerts').update(updates).eq('id', alertId);
    if (error) { show(error.message, 'error'); return; }
    show('Alert status updated', 'success');
    fetchAlerts();
  };

  const assignAlert = async (alertId: string, staffId: string) => {
    const { error } = await supabase.from('alerts').update({ assigned_to: staffId || null, status: 'Assigned' }).eq('id', alertId);
    if (error) { show(error.message, 'error'); return; }
    show('Alert assigned', 'success');
    fetchAlerts();
  };

  const handleResolve = async () => {
    if (!resolving) return;
    setSaving(true);
    const { error } = await supabase.from('alerts').update({
      status: 'Resolved', resolution_notes: resolutionNotes, resolved_at: new Date().toISOString(),
    }).eq('id', resolving.id);
    setSaving(false);
    if (error) { show(error.message, 'error'); return; }
    show('Alert resolved', 'success');
    setResolving(null);
    setResolutionNotes('');
    fetchAlerts();
  };

  return (
    <DashboardLayout title="Environmental Alerts Management" navItems={adminNavItems}>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Search alerts..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-10" />
        </div>
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="input sm:w-40 cursor-pointer">
          <option value="all">All Severities</option>
          {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input sm:w-40 cursor-pointer">
          <option value="all">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={() => setShowModal(true)} className="btn-primary"><Plus className="w-4 h-4" /> Create Alert</button>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-8 text-gray-400">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="card p-8 text-center text-gray-400"><AlertTriangle className="w-8 h-8 text-gray-300 mx-auto mb-2" /><p>No alerts found</p></div>
        ) : filtered.map((alert) => (
          <div key={alert.id} className="card p-4">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                alert.severity === 'Critical' ? 'bg-error-50 text-error-500' :
                alert.severity === 'Warning' ? 'bg-warning-50 text-warning-500' :
                'bg-primary-50 text-primary-500'
              }`}>
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-semibold text-gray-900">{alert.type}</span>
                  <StatusBadge status={alert.severity} />
                  <StatusBadge status={alert.status} />
                </div>
                <p className="text-sm text-gray-600 mb-1">{alert.message}</p>
                <p className="text-xs text-gray-400">{formatDateTime(alert.created_at)} {alert.zone && `• ${alert.zone.name}`}</p>
                {alert.resolution_notes && <p className="text-xs text-success-600 mt-1">Resolution: {alert.resolution_notes}</p>}
              </div>
              <div className="flex flex-col gap-1">
                {alert.status !== 'Resolved' ? (
                  <>
                    <select
                      value={alert.assigned_to || ''}
                      onChange={(e) => assignAlert(alert.id, e.target.value)}
                      className="input !py-1 !text-xs cursor-pointer min-w-[120px]"
                    >
                      <option value="">Assign to...</option>
                      {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name || s.email}</option>)}
                    </select>
                    <select
                      value={alert.status}
                      onChange={(e) => e.target.value === 'Resolved' ? setResolving(alert) : updateAlertStatus(alert.id, e.target.value)}
                      className="input !py-1 !text-xs cursor-pointer"
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </>
                ) : (
                  <span className="text-xs text-success-600 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Resolved</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Create Alert" size="md">
        <div className="space-y-4">
          <div><label className="label">Alert Type</label><input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input" placeholder="Temperature, Humidity, etc." /></div>
          <div><label className="label">Severity</label>
            <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="input cursor-pointer">
              {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div><label className="label">Message *</label><textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input min-h-[80px]" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Zone</label>
              <select value={form.zone_id} onChange={(e) => setForm({ ...form, zone_id: e.target.value })} className="input cursor-pointer">
                <option value="">None</option>
                {zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
              </select>
            </div>
            <div><label className="label">Sensor</label>
              <select value={form.sensor_id} onChange={(e) => setForm({ ...form, sensor_id: e.target.value })} className="input cursor-pointer">
                <option value="">None</option>
                {sensors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={handleCreate} disabled={saving} className="btn-primary">{saving ? 'Creating...' : 'Create Alert'}</button>
            <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>

      <Modal open={!!resolving} onClose={() => setResolving(null)} title="Resolve Alert" size="md">
        <div className="space-y-4">
          <p className="text-sm text-gray-600">Resolving: <strong>{resolving?.type}</strong> — {resolving?.message}</p>
          <div><label className="label">Resolution Notes</label><textarea value={resolutionNotes} onChange={(e) => setResolutionNotes(e.target.value)} className="input min-h-[100px]" placeholder="Describe how the alert was resolved..." /></div>
          <div className="flex gap-2">
            <button onClick={handleResolve} disabled={saving} className="btn-primary">{saving ? 'Resolving...' : 'Resolve Alert'}</button>
            <button onClick={() => setResolving(null)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
