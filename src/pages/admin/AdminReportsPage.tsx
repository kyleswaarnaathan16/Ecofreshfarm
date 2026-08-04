import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { DashboardLayout } from '@/components/Dashboard';
import { adminNavItems } from './AdminDashboard';
import { LineChart, BarChart, DonutChart } from '@/components/Charts';
import { formatCurrency, formatDate } from '@/lib/format';
import { Download, TrendingUp, Lightbulb, Package, Sprout, AlertTriangle } from 'lucide-react';

export function AdminReportsPage() {
  const [reportType, setReportType] = useState('sales');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [data, setData] = useState<any>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, [reportType, dateFrom, dateTo]);

  const fetchReport = async () => {
    setLoading(true);
    let dateFilter = '';
    if (dateFrom) dateFilter = `&created_at=gte.${dateFrom}`;
    if (dateTo) dateFilter += `&created_at=lte.${dateTo}T23:59:59`;

    const queries: Promise<any>[] = [];
    const tables: string[] = [];

    if (reportType === 'sales' || reportType === 'orders') {
      queries.push(supabase.from('orders').select('*').order('created_at', { ascending: false }));
      tables.push('orders');
    }
    if (reportType === 'products') {
      queries.push(supabase.from('products').select('*, category:categories(*), inventory:inventory(*)'));
      queries.push(supabase.from('order_items').select('product_name, quantity, unit_price'));
      tables.push('products', 'orderItems');
    }
    if (reportType === 'customers') {
      queries.push(supabase.from('profiles').select('*').eq('role', 'customer'));
      queries.push(supabase.from('orders').select('*'));
      tables.push('customers', 'orders');
    }
    if (reportType === 'crops') {
      queries.push(supabase.from('crop_batches').select('*, zone:zones(*), product:products(*)'));
      tables.push('crops');
    }
    if (reportType === 'inventory') {
      queries.push(supabase.from('inventory').select('*, product:products(*)'));
      tables.push('inventory');
    }
    if (reportType === 'sensors') {
      queries.push(supabase.from('sensor_readings').select('*, sensor:sensors(*), zone:zones(*)').order('reading_time', { ascending: true }).limit(48));
      tables.push('readings');
    }
    if (reportType === 'alerts') {
      queries.push(supabase.from('alerts').select('*, zone:zones(*)'));
      tables.push('alerts');
    }

    const results = await Promise.all(queries);
    const reportData: any = {};
    results.forEach((res, i) => { reportData[tables[i]] = res.data || []; });
    setData(reportData);
    setLoading(false);
  };

  const exportCSV = () => {
    let csv = '';
    let rows: any[] = [];

    if (reportType === 'sales' || reportType === 'orders') {
      rows = (data.orders || []).map((o: any) => ({
        OrderNumber: o.order_number, Customer: o.customer_name, Date: formatDate(o.created_at),
        Status: o.status, Payment: o.payment_method, Total: o.total,
      }));
      csv = 'Order Number,Customer,Date,Status,Payment Method,Total\n';
      rows.forEach((r) => { csv += `${r.OrderNumber},${r.Customer},${r.Date},${r.Status},${r.Payment},${r.Total}\n`; });
    } else if (reportType === 'products') {
      rows = (data.products || []).map((p: any) => ({
        Name: p.name, Category: p.category?.name || '', Price: p.price,
        Stock: p.inventory?.available_qty || 0, Active: p.is_active,
      }));
      csv = 'Name,Category,Price,Stock,Active\n';
      rows.forEach((r: any) => { csv += `${r.Name},${r.Category},${r.Price},${r.Stock},${r.Active}\n`; });
    } else if (reportType === 'customers') {
      rows = (data.customers || []).map((c: any) => ({
        Name: c.full_name, Email: c.email, Phone: c.phone, Emirate: c.emirate, Joined: formatDate(c.created_at),
      }));
      csv = 'Name,Email,Phone,Emirate,Joined\n';
      rows.forEach((r: any) => { csv += `${r.Name},${r.Email},${r.Phone},${r.Emirate},${r.Joined}\n`; });
    } else if (reportType === 'crops') {
      rows = (data.crops || []).map((c: any) => ({
        Batch: c.batch_number, Crop: c.crop_name, Variety: c.variety, Stage: c.stage, Health: c.health_status,
        ExpectedYield: c.expected_yield, ActualYield: c.actual_yield, HarvestDate: formatDate(c.expected_harvest_date),
      }));
      csv = 'Batch,Crop,Variety,Stage,Health,Expected Yield,Actual Yield,Expected Harvest\n';
      rows.forEach((r: any) => { csv += `${r.Batch},${r.Crop},${r.Variety},${r.Stage},${r.Health},${r.ExpectedYield},${r.ActualYield},${r.HarvestDate}\n`; });
    } else if (reportType === 'inventory') {
      rows = (data.inventory || []).map((i: any) => ({
        Product: i.product?.name || '', Available: i.available_qty, Reserved: i.reserved_qty,
        Damaged: i.damaged_qty, Min: i.min_level, Max: i.max_level,
      }));
      csv = 'Product,Available,Reserved,Damaged,Min Level,Max Level\n';
      rows.forEach((r: any) => { csv += `${r.Product},${r.Available},${r.Reserved},${r.Damaged},${r.Min},${r.Max}\n`; });
    } else if (reportType === 'sensors') {
      rows = (data.readings || []).map((r: any) => ({
        Time: formatDate(r.reading_time), Zone: r.zone?.name || '', Temperature: r.temperature,
        Humidity: r.humidity, pH: r.ph, EC: r.electrical_conductivity, Water: r.water_level,
      }));
      csv = 'Time,Zone,Temperature,Humidity,pH,EC,Water Level\n';
      rows.forEach((r: any) => { csv += `${r.Time},${r.Zone},${r.Temperature},${r.Humidity},${r.pH},${r.EC},${r.Water}\n`; });
    } else if (reportType === 'alerts') {
      rows = (data.alerts || []).map((a: any) => ({
        Type: a.type, Severity: a.severity, Status: a.status, Message: a.message, Created: formatDate(a.created_at),
      }));
      csv = 'Type,Severity,Status,Message,Created\n';
      rows.forEach((r: any) => { csv += `${r.Type},${r.Severity},${r.Status},${r.Message},${r.Created}\n`; });
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecofresh_${reportType}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reportTypes = [
    { value: 'sales', label: 'Sales Report' },
    { value: 'orders', label: 'Orders Report' },
    { value: 'products', label: 'Products Report' },
    { value: 'customers', label: 'Customers Report' },
    { value: 'crops', label: 'Crops Report' },
    { value: 'inventory', label: 'Inventory Report' },
    { value: 'sensors', label: 'Sensors Report' },
    { value: 'alerts', label: 'Alerts Report' },
  ];

  const getInsights = () => {
    const insights: { icon: any; text: string; color: string }[] = [];

    if (data.orders) {
      const validOrders = data.orders.filter((o: any) => o.status !== 'Cancelled');
      const totalSales = validOrders.reduce((s: number, o: any) => s + Number(o.total), 0);
      insights.push({ icon: TrendingUp, text: `Total sales revenue: ${formatCurrency(totalSales)} from ${validOrders.length} valid orders`, color: 'success' });
    }
    if (data.orderItems) {
      const productSales: Record<string, number> = {};
      data.orderItems.forEach((item: any) => { productSales[item.product_name] = (productSales[item.product_name] || 0) + item.quantity; });
      const best = Object.entries(productSales).sort((a, b) => b[1] - a[1])[0];
      if (best) insights.push({ icon: Package, text: `Best-selling product: ${best[0]} (${best[1]} units sold)`, color: 'primary' });
    }
    if (data.inventory) {
      const lowStock = data.inventory.filter((i: any) => i.available_qty <= i.min_level);
      if (lowStock.length > 0) insights.push({ icon: AlertTriangle, text: `${lowStock.length} product(s) are at or below minimum stock level`, color: 'warning' });
    }
    if (data.crops) {
      const upcoming = data.crops.filter((c: any) => ['Ready for Harvest', 'Growing'].includes(c.stage));
      if (upcoming.length > 0) insights.push({ icon: Sprout, text: `${upcoming.length} crop batch(es) approaching harvest`, color: 'secondary' });
    }
    if (data.alerts) {
      const critical = data.alerts.filter((a: any) => a.severity === 'Critical' && a.status !== 'Resolved');
      if (critical.length > 0) insights.push({ icon: AlertTriangle, text: `${critical.length} unresolved critical alert(s) need attention`, color: 'error' });
    }
    return insights;
  };

  return (
    <DashboardLayout title="Reports & Analytics" navItems={adminNavItems}>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="input sm:w-48 cursor-pointer">
          {reportTypes.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input sm:w-44" placeholder="From" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input sm:w-44" placeholder="To" />
        <button onClick={exportCSV} className="btn-secondary"><Download className="w-4 h-4" /> Export CSV</button>
        <button onClick={() => window.print()} className="btn-secondary">Print</button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading report...</div>
      ) : (
        <div className="space-y-6">
          {/* Summary */}
          {(reportType === 'sales' || reportType === 'orders') && data.orders && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4"><p className="text-xs text-gray-500">Total Orders</p><p className="text-2xl font-bold text-gray-900">{data.orders.length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Total Sales</p><p className="text-2xl font-bold text-success-600">{formatCurrency(data.orders.filter((o: any) => o.status !== 'Cancelled').reduce((s: number, o: any) => s + Number(o.total), 0))}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Delivered</p><p className="text-2xl font-bold text-primary-600">{data.orders.filter((o: any) => o.status === 'Delivered').length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Cancelled</p><p className="text-2xl font-bold text-error-600">{data.orders.filter((o: any) => o.status === 'Cancelled').length}</p></div>
            </div>
          )}

          {reportType === 'inventory' && data.inventory && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4"><p className="text-xs text-gray-500">Total Products</p><p className="text-2xl font-bold text-gray-900">{data.inventory.length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">In Stock</p><p className="text-2xl font-bold text-success-600">{data.inventory.filter((i: any) => i.available_qty > i.min_level).length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Low Stock</p><p className="text-2xl font-bold text-warning-600">{data.inventory.filter((i: any) => i.available_qty > 0 && i.available_qty <= i.min_level).length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Out of Stock</p><p className="text-2xl font-bold text-error-600">{data.inventory.filter((i: any) => i.available_qty <= 0).length}</p></div>
            </div>
          )}

          {reportType === 'crops' && data.crops && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4"><p className="text-xs text-gray-500">Total Batches</p><p className="text-2xl font-bold text-gray-900">{data.crops.length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Growing</p><p className="text-2xl font-bold text-primary-600">{data.crops.filter((c: any) => ['Seedling', 'Growing'].includes(c.stage)).length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Ready/ Harvesting</p><p className="text-2xl font-bold text-warning-600">{data.crops.filter((c: any) => ['Ready for Harvest', 'Harvesting'].includes(c.stage)).length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Harvested</p><p className="text-2xl font-bold text-success-600">{data.crops.filter((c: any) => c.stage === 'Harvested').length}</p></div>
            </div>
          )}

          {reportType === 'alerts' && data.alerts && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card p-4"><p className="text-xs text-gray-500">Total Alerts</p><p className="text-2xl font-bold text-gray-900">{data.alerts.length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Critical</p><p className="text-2xl font-bold text-error-600">{data.alerts.filter((a: any) => a.severity === 'Critical').length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Warning</p><p className="text-2xl font-bold text-warning-600">{data.alerts.filter((a: any) => a.severity === 'Warning').length}</p></div>
              <div className="card p-4"><p className="text-xs text-gray-500">Resolved</p><p className="text-2xl font-bold text-success-600">{data.alerts.filter((a: any) => a.status === 'Resolved').length}</p></div>
            </div>
          )}

          {/* Charts */}
          {reportType === 'sensors' && data.readings && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-5"><h3 className="font-semibold text-gray-900 mb-3">Temperature Trend</h3><LineChart data={data.readings.map((r: any, i: number) => ({ label: `${i}h`, value: Number(r.temperature) || 0 }))} color="#f59e0b" /></div>
              <div className="card p-5"><h3 className="font-semibold text-gray-900 mb-3">Humidity Trend</h3><LineChart data={data.readings.map((r: any, i: number) => ({ label: `${i}h`, value: Number(r.humidity) || 0 }))} color="#3b82f6" /></div>
              <div className="card p-5"><h3 className="font-semibold text-gray-900 mb-3">pH Level Trend</h3><LineChart data={data.readings.map((r: any, i: number) => ({ label: `${i}h`, value: Number(r.ph) || 0 }))} color="#16a34a" /></div>
              <div className="card p-5"><h3 className="font-semibold text-gray-900 mb-3">Water Level Trend</h3><LineChart data={data.readings.map((r: any, i: number) => ({ label: `${i}h`, value: Number(r.water_level) || 0 }))} color="#06b6d4" /></div>
            </div>
          )}

          {/* Data Table */}
          {data.orders && (reportType === 'sales' || reportType === 'orders') && (
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200"><tr><th className="text-left px-4 py-3 font-medium text-gray-600">Order #</th><th className="text-left px-4 py-3 font-medium text-gray-600">Customer</th><th className="text-left px-4 py-3 font-medium text-gray-600">Date</th><th className="text-left px-4 py-3 font-medium text-gray-600">Status</th><th className="text-right px-4 py-3 font-medium text-gray-600">Total</th></tr></thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.orders.slice(0, 20).map((o: any) => (
                      <tr key={o.id} className="hover:bg-gray-50"><td className="px-4 py-3 font-medium">{o.order_number}</td><td className="px-4 py-3">{o.customer_name}</td><td className="px-4 py-3 text-gray-600">{formatDate(o.created_at)}</td><td className="px-4 py-3">{o.status}</td><td className="px-4 py-3 text-right font-medium">{formatCurrency(Number(o.total))}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Insights */}
          <div className="card p-5">
            <h3 className="font-display text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2"><Lightbulb className="w-5 h-5 text-accent-500" /> Insights</h3>
            <div className="space-y-2">
              {getInsights().map((insight, i) => {
                const Icon = insight.icon;
                return (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 text-${insight.color}-500`} />
                    <span className="text-gray-700">{insight.text}</span>
                  </div>
                );
              })}
              {getInsights().length === 0 && <p className="text-sm text-gray-400">No insights available for this report.</p>}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
