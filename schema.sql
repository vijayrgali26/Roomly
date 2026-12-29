CREATE DATABASE IF NOT EXISTS roomly;
USE roomly;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS properties (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  city VARCHAR(100) NOT NULL,
  area VARCHAR(100),
  price DECIMAL(10,2) NOT NULL,
  gender VARCHAR(30) NOT NULL,
  rating DECIMAL(2,1),
  image VARCHAR(500),
  description TEXT
);

CREATE TABLE IF NOT EXISTS property_gallery (
  id INT AUTO_INCREMENT PRIMARY KEY,
  property_id INT NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_property_gallery_property (property_id)
);

CREATE TABLE IF NOT EXISTS amenities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS property_amenities (
  property_id INT NOT NULL,
  amenity_id INT NOT NULL,
  PRIMARY KEY (property_id, amenity_id),
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  FOREIGN KEY (amenity_id) REFERENCES amenities(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS interested_users (
  user_id INT NOT NULL,
  property_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, property_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS property_details (
  property_id INT PRIMARY KEY,
  property_type VARCHAR(30) NOT NULL DEFAULT 'other',
  security_deposit DECIMAL(10,2) NULL,
  furnished_status ENUM('furnished', 'unfurnished', 'unknown') NOT NULL DEFAULT 'unknown',
  food_available TINYINT(1) NULL,
  ac_available TINYINT(1) NULL,
  availability_status ENUM('available', 'full', 'unknown') NOT NULL DEFAULT 'unknown',
  full_address VARCHAR(500) NULL,
  landmark VARCHAR(180) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  created_at DATETIME NULL,
  verification_status ENUM('unverified', 'pending', 'verified', 'rejected') NOT NULL DEFAULT 'unverified',
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_property_details_type_availability (property_type, availability_status),
  INDEX idx_property_details_created (created_at)
);

CREATE TABLE IF NOT EXISTS property_room_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  property_id INT NOT NULL,
  sharing_type ENUM('single', 'double', 'triple', 'dormitory') NOT NULL,
  monthly_rent DECIMAL(10,2) NULL,
  has_ac TINYINT(1) NULL,
  available_beds SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_room_option_search (sharing_type, has_ac, available_beds),
  INDEX idx_room_option_property (property_id)
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id INT NOT NULL,
  role ENUM('student', 'owner', 'admin') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_roles_role (role)
);

INSERT IGNORE INTO amenities (name) VALUES
  ('Wi-Fi'), ('Meals'), ('AC'), ('Laundry'), ('Power backup'),
  ('Housekeeping'), ('Gym'), ('Study lounge'), ('CCTV'), ('Common room');

INSERT IGNORE INTO properties (id, name, city, area, price, gender, rating, image, description) VALUES
  (1, 'The Green House', 'Pune', 'Baner', 9800, 'Girls', 4.8,
   'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=85',
   'A calm, thoughtfully designed home for students close to Pune major colleges and tech parks.'),
  (2, 'Urban Nest', 'Bangalore', 'Koramangala', 12500, 'Co-living', 4.7,
   'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=85',
   'Modern co-living in the heart of Koramangala with flexible rooms and shared spaces.'),
  (3, 'Campus Corner', 'Delhi', 'North Campus', 8500, 'Boys', 4.6,
   'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=85',
   'A lively and affordable PG minutes from North Campus.'),
  (4, 'Sunrise Living', 'Mumbai', 'Andheri', 14500, 'Girls', 4.9,
   'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=900&q=85',
   'Premium accommodation for students near Andheri West.'),
  (5, 'The Study Space', 'Hyderabad', 'Gachibowli', 10200, 'Boys', 4.5,
   'https://images.unsplash.com/photo-1560185893-a55cbc8c57e8?auto=format&fit=crop&w=900&q=85',
   'Built around focus and convenience, with quiet rooms and dedicated work areas.'),
  (6, 'Casa Student', 'Pune', 'Kothrud', 7800, 'Co-living', 4.4,
   'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=900&q=85',
   'A friendly student home in Kothrud with practical common areas.');

INSERT IGNORE INTO property_amenities (property_id, amenity_id)
SELECT p.id, a.id FROM properties p JOIN amenities a
WHERE (p.id IN (1,4) AND a.name IN ('Wi-Fi','Meals','AC','Laundry','CCTV','Housekeeping'))
   OR (p.id IN (2,5) AND a.name IN ('Wi-Fi','Meals','Laundry','Gym','Study lounge','Power backup'))
   OR (p.id IN (3,6) AND a.name IN ('Wi-Fi','Meals','Laundry','CCTV','Housekeeping','Common room'));

INSERT INTO property_gallery (property_id, image_url)
SELECT p.id, p.image FROM properties p
WHERE p.image IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM property_gallery pg
  WHERE pg.property_id = p.id AND pg.image_url = p.image
);

INSERT INTO property_gallery (property_id, image_url)
SELECT candidates.property_id, candidates.image_url
FROM (
  SELECT 1 AS property_id, 'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=700&q=85' AS image_url
  UNION ALL SELECT 1, 'https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 2, 'https://images.unsplash.com/photo-1567767292278-a4f21aa2d36e?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 2, 'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 3, 'https://images.unsplash.com/photo-1560185007-5f0bb1866cab?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 3, 'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 4, 'https://images.unsplash.com/photo-1560185009-5bf9f2849488?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 4, 'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 5, 'https://images.unsplash.com/photo-1560184897-ae75f418493e?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 5, 'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 6, 'https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=700&q=85'
  UNION ALL SELECT 6, 'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=700&q=85'
) candidates
JOIN properties p ON p.id = candidates.property_id
WHERE NOT EXISTS (
  SELECT 1 FROM property_gallery pg
  WHERE pg.property_id = candidates.property_id
    AND pg.image_url = candidates.image_url
);

INSERT IGNORE INTO property_details (property_id)
SELECT id FROM properties;

UPDATE property_details d
JOIN property_amenities pa ON pa.property_id = d.property_id
JOIN amenities a ON a.id = pa.amenity_id
SET d.food_available = 1
WHERE a.name = 'Meals' AND d.food_available IS NULL;

UPDATE property_details d
JOIN property_amenities pa ON pa.property_id = d.property_id
JOIN amenities a ON a.id = pa.amenity_id
SET d.ac_available = 1
WHERE a.name = 'AC' AND d.ac_available IS NULL;
