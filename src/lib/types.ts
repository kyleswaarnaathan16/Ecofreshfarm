export type UserRole = 'admin' | 'staff' | 'customer';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  address: string;
  emirate: string;
  city: string;
  account_status: string;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category_id: string | null;
  price: number;
  unit: string;
  image_url: string;
  is_active: boolean;
  min_stock_level: number;
  created_at: string;
  category?: Category | null;
  inventory?: Inventory | null;
}

export interface Inventory {
  id: string;
  product_id: string;
  available_qty: number;
  reserved_qty: number;
  damaged_qty: number;
  min_level: number;
  max_level: number;
  updated_at: string;
}

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Overstocked';

export interface Zone {
  id: string;
  name: string;
  location: string;
}

export type CropStage = 'Planned' | 'Seedling' | 'Growing' | 'Ready for Harvest' | 'Harvesting' | 'Harvested' | 'Failed';
export type HealthStatus = 'Good' | 'Fair' | 'Poor' | 'Critical';

export interface CropBatch {
  id: string;
  batch_number: string;
  crop_name: string;
  variety: string;
  zone_id: string | null;
  product_id: string | null;
  planting_date: string | null;
  expected_harvest_date: string | null;
  assigned_staff_id: string | null;
  stage: CropStage;
  health_status: HealthStatus;
  expected_yield: number;
  actual_yield: number;
  notes: string;
  created_at: string;
  zone?: Zone | null;
  product?: Product | null;
  assigned_staff?: Profile | null;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Preparing' | 'Packed' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
export type PaymentStatus = 'Paid' | 'Unpaid' | 'Refunded';

export interface Order {
  id: string;
  order_number: string;
  customer_id: string | null;
  status: OrderStatus;
  subtotal: number;
  vat_amount: number;
  delivery_charge: number;
  total: number;
  payment_method: string;
  payment_status: PaymentStatus;
  customer_name: string;
  contact_number: string;
  delivery_address: string;
  emirate: string;
  preferred_delivery_date: string | null;
  delivery_instructions: string;
  created_at: string;
  customer?: Profile | null;
  order_items?: OrderItem[];
  order_status_history?: OrderStatusHistory[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  status: string;
  note: string;
  created_at: string;
}

export interface Sensor {
  id: string;
  device_id: string;
  name: string;
  zone_id: string | null;
  type: string;
  status: string;
  zone?: Zone | null;
}

export interface SensorReading {
  id: string;
  sensor_id: string;
  zone_id: string | null;
  temperature: number | null;
  humidity: number | null;
  ph: number | null;
  electrical_conductivity: number | null;
  water_level: number | null;
  nutrient_level: number | null;
  light_intensity: number | null;
  reading_time: string;
  created_at: string;
  sensor?: Sensor | null;
  zone?: Zone | null;
}

export interface AlertThreshold {
  id: string;
  zone_id: string | null;
  metric: string;
  min_value: number | null;
  max_value: number | null;
  zone?: Zone | null;
}

export type AlertSeverity = 'Information' | 'Warning' | 'Critical';
export type AlertStatus = 'Open' | 'Assigned' | 'In Progress' | 'Resolved';

export interface Alert {
  id: string;
  type: string;
  severity: AlertSeverity;
  status: AlertStatus;
  message: string;
  zone_id: string | null;
  sensor_id: string | null;
  assigned_to: string | null;
  resolution_notes: string;
  created_at: string;
  resolved_at: string | null;
  zone?: Zone | null;
  sensor?: Sensor | null;
  assigned_to_profile?: Profile | null;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  related_id: string | null;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
