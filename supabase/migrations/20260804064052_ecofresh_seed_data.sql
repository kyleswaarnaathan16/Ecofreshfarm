/*
# EcoFresh Urban Farms - Seed Data

Populates the database with realistic sample data:
- 5 product categories
- 9 hydroponic products with images
- Inventory records for each product
- 4 growing zones
- 4 sensors (one per zone)
- 5 crop batches at various stages
- Alert thresholds per zone/metric
- ~24 sensor readings across 24 hours (hourly)
- 2 sample alerts
*/

-- Categories
INSERT INTO public.categories (name, description) VALUES
  ('Leafy Greens', 'Fresh leafy vegetables grown hydroponically'),
  ('Herbs', 'Aromatic herbs for cooking and garnishing'),
  ('Fruiting Crops', 'Cherry tomatoes and fruiting vegetables'),
  ('Microgreens', 'Nutrient-dense young vegetable greens'),
  ('Specialty', 'Specialty and seasonal hydroponic produce')
ON CONFLICT (name) DO NOTHING;

-- Products
INSERT INTO public.products (name, description, category_id, price, unit, image_url, is_active, min_stock_level) VALUES
  ('Romaine Lettuce', 'Crisp romaine lettuce heads, freshly harvested from our indoor hydroponic farm. Rich in vitamins A and K.', (SELECT id FROM public.categories WHERE name='Leafy Greens'), 12.00, 'head', 'https://images.pexels.com/photos/1656663/pexels-photo-1656663.jpeg?auto=compress&cs=tinysrgb&w=600', true, 10),
  ('Butterhead Lettuce', 'Tender butterhead lettuce with soft, buttery leaves. Perfect for salads and sandwiches.', (SELECT id FROM public.categories WHERE name='Leafy Greens'), 14.00, 'head', 'https://images.pexels.com/photos/1212070/pexels-photo-1212070.jpeg?auto=compress&cs=tinysrgb&w=600', true, 10),
  ('Spinach', 'Nutrient-packed baby spinach leaves, grown without soil. High in iron and antioxidants.', (SELECT id FROM public.categories WHERE name='Leafy Greens'), 18.00, '250g pack', 'https://images.pexels.com/photos/2255925/pexels-photo-2255925.jpeg?auto=compress&cs=tinysrgb&w=600', true, 8),
  ('Kale', 'Curly kale leaves, a superfood packed with vitamins. Grown in controlled environments for maximum nutrition.', (SELECT id FROM public.categories WHERE name='Leafy Greens'), 20.00, '250g pack', 'https://images.pexels.com/photos/1833334/pexels-photo-1833334.jpeg?auto=compress&cs=tinysrgb&w=600', true, 8),
  ('Sweet Basil', 'Fresh sweet basil leaves, aromatic and perfect for pesto, pasta, and salads.', (SELECT id FROM public.categories WHERE name='Herbs'), 15.00, 'bunch', 'https://images.pexels.com/photos/1340116/pexels-photo-1340116.jpeg?auto=compress&cs=tinysrgb&w=600', true, 5),
  ('Mint', 'Refreshing mint leaves, ideal for teas, mojitos, and Middle Eastern dishes.', (SELECT id FROM public.categories WHERE name='Herbs'), 13.00, 'bunch', 'https://images.pexels.com/photos/1340118/pexels-photo-1340118.jpeg?auto=compress&cs=tinysrgb&w=600', true, 5),
  ('Coriander', 'Fresh coriander (cilantro) leaves, essential for curries, salsas, and garnishes.', (SELECT id FROM public.categories WHERE name='Herbs'), 12.00, 'bunch', 'https://images.pexels.com/photos/1340117/pexels-photo-1340117.jpeg?auto=compress&cs=tinysrgb&w=600', true, 5),
  ('Cherry Tomatoes', 'Sweet juicy cherry tomatoes grown hydroponically. Perfect for snacking and salads.', (SELECT id FROM public.categories WHERE name='Fruiting Crops'), 25.00, '500g pack', 'https://images.pexels.com/photos/533280/pexels-photo-533280.jpeg?auto=compress&cs=tinysrgb&w=600', true, 6),
  ('Microgreens Mix', 'A vibrant mix of microgreens including radish, broccoli, and mustard. Nutrient-dense and flavorful.', (SELECT id FROM public.categories WHERE name='Microgreens'), 30.00, '100g pack', 'https://images.pexels.com/photos/1340116/pexels-photo-1340116.jpeg?auto=compress&cs=tinysrgb&w=600', true, 4)
ON CONFLICT DO NOTHING;

-- Inventory
INSERT INTO public.inventory (product_id, available_qty, reserved_qty, damaged_qty, min_level, max_level)
SELECT id, 
  CASE 
    WHEN name = 'Romaine Lettuce' THEN 45
    WHEN name = 'Butterhead Lettuce' THEN 38
    WHEN name = 'Spinach' THEN 25
    WHEN name = 'Kale' THEN 30
    WHEN name = 'Sweet Basil' THEN 22
    WHEN name = 'Mint' THEN 18
    WHEN name = 'Coriander' THEN 15
    WHEN name = 'Cherry Tomatoes' THEN 8
    WHEN name = 'Microgreens Mix' THEN 3
  END,
  0, 0,
  CASE 
    WHEN name = 'Romaine Lettuce' THEN 10
    WHEN name = 'Butterhead Lettuce' THEN 10
    WHEN name = 'Spinach' THEN 8
    WHEN name = 'Kale' THEN 8
    WHEN name = 'Sweet Basil' THEN 5
    WHEN name = 'Mint' THEN 5
    WHEN name = 'Coriander' THEN 5
    WHEN name = 'Cherry Tomatoes' THEN 6
    WHEN name = 'Microgreens Mix' THEN 4
  END,
  500
FROM public.products
ON CONFLICT (product_id) DO NOTHING;

-- Zones
INSERT INTO public.zones (name, location) VALUES
  ('Zone A - Leafy Greens', 'Greenhouse 1, Section A'),
  ('Zone B - Herbs', 'Greenhouse 1, Section B'),
  ('Zone C - Fruiting Crops', 'Greenhouse 2, Section C'),
  ('Zone D - Microgreens', 'Greenhouse 2, Section D')
ON CONFLICT DO NOTHING;

-- Sensors
INSERT INTO public.sensors (device_id, name, zone_id, type, status) VALUES
  ('SENSOR-A01', 'Zone A Environmental Sensor', (SELECT id FROM public.zones WHERE name='Zone A - Leafy Greens'), 'Environmental', 'Active'),
  ('SENSOR-B01', 'Zone B Environmental Sensor', (SELECT id FROM public.zones WHERE name='Zone B - Herbs'), 'Environmental', 'Active'),
  ('SENSOR-C01', 'Zone C Environmental Sensor', (SELECT id FROM public.zones WHERE name='Zone C - Fruiting Crops'), 'Environmental', 'Active'),
  ('SENSOR-D01', 'Zone D Environmental Sensor', (SELECT id FROM public.zones WHERE name='Zone D - Microgreens'), 'Environmental', 'Faulty')
ON CONFLICT (device_id) DO NOTHING;

-- Alert Thresholds
INSERT INTO public.alert_thresholds (zone_id, metric, min_value, max_value)
SELECT z.id, m.metric, m.min_val, m.max_val
FROM public.zones z
CROSS JOIN (VALUES
  ('temperature', 18.0, 28.0),
  ('humidity', 50.0, 80.0),
  ('ph', 5.5, 7.0),
  ('electrical_conductivity', 1.0, 3.0),
  ('water_level', 30.0, 100.0),
  ('nutrient_level', 40.0, 100.0),
  ('light_intensity', 10000.0, 50000.0)
) AS m(metric, min_val, max_val)
ON CONFLICT DO NOTHING;

-- Crop Batches
INSERT INTO public.crop_batches (batch_number, crop_name, variety, zone_id, product_id, planting_date, expected_harvest_date, stage, health_status, expected_yield, actual_yield, notes) VALUES
  ('CB-2026-001', 'Romaine Lettuce', 'Parris Island Cos', (SELECT id FROM public.zones WHERE name='Zone A - Leafy Greens'), (SELECT id FROM public.products WHERE name='Romaine Lettuce'), '2026-07-15', '2026-08-20', 'Growing', 'Good', 50.00, 0, 'On schedule, plants looking healthy'),
  ('CB-2026-002', 'Spinach', 'Bloomsdale', (SELECT id FROM public.zones WHERE name='Zone A - Leafy Greens'), (SELECT id FROM public.products WHERE name='Spinach'), '2026-07-01', '2026-08-10', 'Ready for Harvest', 'Good', 35.00, 0, 'Ready for harvest this week'),
  ('CB-2026-003', 'Sweet Basil', 'Genovese', (SELECT id FROM public.zones WHERE name='Zone B - Herbs'), (SELECT id FROM public.products WHERE name='Sweet Basil'), '2026-07-20', '2026-08-25', 'Growing', 'Fair', 25.00, 0, 'Some yellowing leaves noted, monitoring nutrient levels'),
  ('CB-2026-004', 'Cherry Tomatoes', 'Sweet Million', (SELECT id FROM public.zones WHERE name='Zone C - Fruiting Crops'), (SELECT id FROM public.products WHERE name='Cherry Tomatoes'), '2026-06-15', '2026-08-15', 'Harvesting', 'Good', 60.00, 35.50, 'Partial harvest completed, more ripening'),
  ('CB-2026-005', 'Microgreens Mix', 'Rainbow Mix', (SELECT id FROM public.zones WHERE name='Zone D - Microgreens'), (SELECT id FROM public.products WHERE name='Microgreens Mix'), '2026-07-28', '2026-08-08', 'Seedling', 'Good', 5.00, 0, 'Germinated well, 3 days old')
ON CONFLICT (batch_number) DO NOTHING;

-- Sensor Readings (24 hours of hourly data with realistic variation)
INSERT INTO public.sensor_readings (sensor_id, zone_id, temperature, humidity, ph, electrical_conductivity, water_level, nutrient_level, light_intensity, reading_time)
SELECT
  s.id, s.zone_id,
  22 + sin(hour / 4.0) * 3 + (random() - 0.5) * 2 AS temperature,
  65 + cos(hour / 6.0) * 8 + (random() - 0.5) * 4 AS humidity,
  6.2 + sin(hour / 8.0) * 0.3 + (random() - 0.5) * 0.2 AS ph,
  1.8 + cos(hour / 5.0) * 0.3 + (random() - 0.5) * 0.2 AS electrical_conductivity,
  70 + sin(hour / 3.0) * 10 + (random() - 0.5) * 5 AS water_level,
  75 + cos(hour / 4.0) * 8 + (random() - 0.5) * 4 AS nutrient_level,
  CASE WHEN hour BETWEEN 6 AND 18 THEN 30000 + sin(hour / 3.0) * 10000 + (random() - 0.5) * 2000
       ELSE 500 + (random() - 0.5) * 200 END AS light_intensity,
  now() - (hour || ' hours')::interval AS reading_time
FROM public.sensors s
CROSS JOIN generate_series(0, 23) AS hour
WHERE s.status = 'Active'
ORDER BY s.id, hour;

-- Add some readings for the faulty sensor too (with anomalies)
INSERT INTO public.sensor_readings (sensor_id, zone_id, temperature, humidity, ph, electrical_conductivity, water_level, nutrient_level, light_intensity, reading_time)
SELECT
  s.id, s.zone_id,
  30 + (random() - 0.5) * 4 AS temperature,
  45 + (random() - 0.5) * 10 AS humidity,
  5.0 + (random() - 0.5) * 0.5 AS ph,
  3.5 + (random() - 0.5) * 0.5 AS electrical_conductivity,
  20 + (random() - 0.5) * 8 AS water_level,
  30 + (random() - 0.5) * 10 AS nutrient_level,
  20000 + (random() - 0.5) * 5000 AS light_intensity,
  now() - (hour || ' hours')::interval AS reading_time
FROM public.sensors s
CROSS JOIN generate_series(0, 23) AS hour
WHERE s.status = 'Faulty'
ORDER BY s.id, hour;

-- Sample Alerts
INSERT INTO public.alerts (type, severity, status, message, zone_id, sensor_id) VALUES
  ('Temperature', 'Critical', 'Open', 'Temperature in Zone D exceeded maximum threshold (30.5°C > 28°C)', (SELECT id FROM public.zones WHERE name='Zone D - Microgreens'), (SELECT id FROM public.sensors WHERE device_id='SENSOR-D01')),
  ('Water Level', 'Warning', 'Assigned', 'Water level in Zone D below minimum threshold (22% < 30%)', (SELECT id FROM public.zones WHERE name='Zone D - Microgreens'), (SELECT id FROM public.sensors WHERE device_id='SENSOR-D01')),
  ('Inventory', 'Warning', 'Open', 'Cherry Tomatoes stock is low (8 units, minimum is 6)', NULL, NULL),
  ('Inventory', 'Critical', 'Open', 'Microgreens Mix stock is critically low (3 units, minimum is 4)', NULL, NULL)
ON CONFLICT DO NOTHING;
