USE roomly;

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

INSERT IGNORE INTO property_details (property_id)
SELECT id FROM properties;

UPDATE property_details d
JOIN property_amenities pa ON pa.property_id = d.property_id
JOIN amenities a ON a.id = pa.amenity_id
SET d.food_available = 1
WHERE a.name = 'Meals' AND d.food_available IS NULL;


CREATE TABLE IF NOT EXISTS user_roles (
  user_id INT NOT NULL,
  role ENUM('student', 'owner', 'admin') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_roles_role (role)
);
