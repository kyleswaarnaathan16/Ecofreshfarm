import { useState, useEffect } from 'react';
import { Link, useRouter } from '@/lib/router';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { DashboardLayout, KpiCard, StatusBadge } from '@/components/Dashboard';
import { LineChart, BarChart, DonutChart } from '@/components/Charts';
import { formatCurrency, formatDate } from '@/lib/format';
import { ShoppingBag, Users, Package, Sprout, Bell, DollarSign, TrendingUp, AlertTriangle, ArrowRight } from 'lucide-react';

export function AdminDashboard() {
  const { profile } = useAuth();
  const { navigate } = useRouter();
  const [stats, setStats] = useState({ totalSales: 0, totalOrders: 0, totalCustomers: 0, totalBatches: 0, lowStockCount: 0, activeAlerts: 0 });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const [upcomingHarvests, setUpcomingHarvests] = useState<any[]>([]);
  const [criticalAlerts, setCriticalAlerts] = useState<any[]>([]);
  const [salesData, setSalesData] = useState<{ label: string; value: number }[]>([]);
  const [orderStatusData, setOrderStatusData] = useState<{ label: string; value: number; color: string }[]>([]);
  const [bestSellingData, setBestSellingData] = useState<{ label: string; value: number }[]>([]);
  const [sensorData, setSensorData] = useState<{ label: string; value: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      const [ordersRes, customersRes, batchesRes, inventoryRes, alertsRes, productsRes, readingsRes] = await Promise.all([
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').eq('role', 'customer'),
        supabase.from('crop_batches').select('*'),
        supabase.from('inventory').select('*, product:products(name)').lt('available_qty', 10),
        supabase.from('alerts').select('*').neq('status', 'Resolved').order('created_at', { ascending: false }),
        supabase.from('products').select('*, inventory:inventory(*)').eq('is_active', true),
        supabase.from('sensor_readings').select('*').order('reading_time', { ascending: true }).limit(24),
      ]);

      const orders = ordersRes.data || [];
      const validOrders = orders.filter((o: any) => o.status !== 'Cancelled');
      const totalSales = validOrders.reduce((sum: number, o: any) => sum + Number(o.total), 0);

      setStats({
        totalSales,
        totalOrders: orders.length,
        totalCustomers: customersRes.data?.length || 0,
        totalBatches: batchesRes.data?.length || 0,
        lowStockCount: inventoryRes.data?.length || 0,
        activeAlerts: alertsRes.data?.length || 0,
      });

      setRecentOrders(orders.slice(0, 5));
      setLowStockItems((inventoryRes.data || []).slice(0, 5));
      setCriticalAlerts((alertsRes.data || []).slice(0, 4));

      const upcoming = (batchesRes.data || []).filter((b: any) =>
        ['Ready for Harvest', 'Growing', 'Harvesting'].includes(b.stage) && b.expected_harvest_date
      ).sort((a: any, b: any) => new Date(a.expected_harvest_date).getTime() - new Date(b.expected_harvest_date).getTime());
      setUpcomingHarvests(upcoming.slice(0, 5));

      // Sales by day (last 7 days)
      const last7 = [...Array(7)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return d;
      });
      const salesByDay = last7.map((d) => {
        const dayOrders = validOrders.filter((o: any) => {
          const od = new Date(o.created_at);
          return od.toDateString() === d.toDateString();
        });
        return { label: d.toLocaleDateString('en', { weekday: 'short' }), value: dayOrders.reduce((s: number, o: any) => s + Number(o.total), 0) };
      });
      setSalesData(salesByDay);

      // Order status distribution
      const statusCounts: Record<string, number> = {};
      orders.forEach((o: any) => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });
      const statusColors: Record<string, string> = {
        'Pending': '#f59e0b', 'Confirmed': '#3b82f6', 'Preparing': '#6366f1',
        'Packed': '#8b5cf6', 'Out for Delivery': '#a855f7', 'Delivered': '#16a34a', 'Cancelled': '#ef4444',
      };
      setOrderStatusData(Object.entries(statusCounts).map(([label, value]) => ({ label, value, color: statusColors[label] || '#6b7280' })));

      // Best selling products
      const { data: orderItems } = await supabase.from('order_items').select('product_name, quantity');
      const productSales: Record<string, number> = {};
      (orderItems || []).forEach((item: any) => {
        productSales[item.product_name] = (productSales[item.product_name] || 0) + item.quantity;
      });
      const best = Object.entries(productSales).sort((a, b) => b[1] - a[1]).slice(0, 5);
      setBestSellingData(best.map(([label, value]) => ({ label, value })));

      // Sensor trend (temperature)
      const tempReadings = (readingsRes.data || []).filter((r: any) => r.temperature != null);
      setSensorData(tempReadings.map((r: any, i: number) => ({ label: `${i}h`, value: Number(r.temperature) })));

      setLoading(false);
    };
    fetchAll();
  }, []);

  if (loading) return <DashboardLayout title="Dashboard" navItems={adminNavItems}><div className="animate-pulse space-y-4"><div className="h-24 bg-gray-200 rounded-xl" /><div className="h-64 bg-gray-200 rounded-xl" /></div></DashboardLayout>;

  return (
    <DashboardLayout title="Dashboard" navItems={adminNavItems}>
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        <KpiCard label="Total Sales" value={formatCurrency(stats.totalSales)} icon={<DollarSign className="w-5 h-5" />} color="success" />
        <KpiCard label="Orders" value={stats.totalOrders} icon={<ShoppingBag className="w-5 h-5" />} color="primary" />
        <KpiCard label="Customers" value={stats.totalCustomers} icon={<Users className="w-5 h-5" />} color="blue" />
        <KpiCard label="Crop Batches" value={stats.totalBatches} icon={<Sprout className="w-5 h-5" />} color="secondary" />
        <KpiCard label="Low Stock" value={stats.lowStockCount} icon={<Package className="w-5 h-5" />} color="warning" />
        <KpiCard label="Active Alerts" value={stats.activeAlerts} icon={<Bell className="w-5 h-5" />} color="error" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <h3 className="font-display text-lg font-semibold text-gray-900 mb-4">Sales (Last 7 Days)</h3>
          <LineChart data={salesData} color="#16a34a" yLabel="AED" />
        </div>
        <div className="card p-5">
          <h3 className="font-display text-lg font-semibold text-gray-900 mb-4">Order Status Distribution</h3>
          {orderStatusData.length > 0 ? <DonutChart data={orderStatusData} /> : <p className="text-gray-400 text-sm">No orders yet</p>}
        </div>
        <div className="card p-5">
          <h3 className="font-display text-lg font-semibold text-gray-900 mb-4">Best-Selling Products</h3>
          {bestSellingData.length > 0 ? <BarChart data={bestSellingData} horizontal /> : <p className="text-gray-400 text-sm">No sales data yet</p>}
        </div>
        <div className="card p-5">
          <h3 className="font-display text-lg font-semibold text-gray-900 mb-4">Temperature Trend (24h)</h3>
          <LineChart data={sensorData} color="#f59e0b" yLabel="°C" />
        </div>
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-semibold text-gray-900">Recent Orders</h3>
            <Link to="/admin/orders" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="space-y-2">
            {recentOrders.length === 0 ? <p className="text-sm text-gray-400">No orders yet</p> :
              recentOrders.map((o) => (
                <div key={o.id} className="flex items-center justify-between text-sm py-2 border-b border-gray-100 last:border-0">
                  <div><p className="font-medium text-gray-900">{o.order_number}</p><p className="text-xs text-gray-500">{formatDate(o.created_at)} • {o.customer_name}</p></div>
                  <div className="flex items-center gap-2"><span className="font-medium">{formatCurrency(Number(o.total))}</span><StatusBadge status={o.status} /></div>
                </div>
              ))
            }
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-semibold text-gray-900">Low Stock Items</h3>
            <Link to="/admin/inventory" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="space-y-2">
            {lowStockItems.length === 0 ? <p className="text-sm text-gray-400">All stock levels are healthy</p> :
              lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm py-2 border-b border-gray-100 last:border-0">
                  <span className="font-medium text-gray-900">{item.product?.name || 'Unknown'}</span>
                  <div className="flex items-center gap-2"><span className="text-gray-500">{item.available_qty} units</span><StatusBadge status={item.available_qty <= 0 ? 'Out of Stock' : 'Low Stock'} /></div>
                </div>
              ))
            }
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-semibold text-gray-900">Upcoming Harvests</h3>
            <Link to="/admin/crops" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="space-y-2">
            {upcomingHarvests.length === 0 ? <p className="text-sm text-gray-400">No upcoming harvests</p> :
              upcomingHarvests.map((b) => (
                <div key={b.id} className="flex items-center justify-between text-sm py-2 border-b border-gray-100 last:border-0">
                  <div><p className="font-medium text-gray-900">{b.crop_name}</p><p className="text-xs text-gray-500">{b.batch_number} • Expected: {formatDate(b.expected_harvest_date)}</p></div>
                  <StatusBadge status={b.stage} />
                </div>
              ))
            }
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-lg font-semibold text-gray-900">Critical Alerts</h3>
            <Link to="/admin/alerts" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="space-y-2">
            {criticalAlerts.length === 0 ? <p className="text-sm text-gray-400">No active alerts</p> :
              criticalAlerts.map((a) => (
                <div key={a.id} className="flex items-start gap-2 text-sm py-2 border-b border-gray-100 last:border-0">
                  <AlertTriangle className={`w-4 h-4 mt-0.5 ${a.severity === 'Critical' ? 'text-error-500' : 'text-warning-500'}`} />
                  <div className="flex-1"><p className="font-medium text-gray-900">{a.type}</p><p className="text-xs text-gray-500">{a.message}</p></div>
                  <StatusBadge status={a.status} />
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

export const adminNavItems = [
  { label: 'Dashboard', to: '/admin', icon: <TrendingUp className="w-4 h-4" /> },
  { label: 'Orders', to: '/admin/orders', icon: <ShoppingBag className="w-4 h-4" /> },
  { label: 'Products', to: '/admin/products', icon: <Package className="w-4 h-4" /> },
  { label: 'Inventory', to: '/admin/inventory', icon: <Package className="w-4 h-4" /> },
  { label: 'Crops', to: '/admin/crops', icon: <Sprout className="w-4 h-4" /> },
  { label: 'Customers', to: '/admin/customers', icon: <Users className="w-4 h-4" /> },
  { label: 'Sensors', to: '/admin/sensors', icon: <TrendingUp className="w-4 h-4" /> },
  { label: 'Alerts', to: '/admin/alerts', icon: <Bell className="w-4 h-4" /> },
  { label: 'Reports', to: '/admin/reports', icon: <TrendingUp className="w-4 h-4" /> },
];
