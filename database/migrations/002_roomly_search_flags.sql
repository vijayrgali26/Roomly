USE roomly;

SET @ac_column_exists = (
  SELECT COUNT(*)
  FROM information_schema.columns
  WHERE table_schema = DATABASE()
    AND table_name = 'property_details'
    AND column_name = 'ac_available'
);
SET @add_ac_column = IF(
  @ac_column_exists = 0,
  'ALTER TABLE property_details ADD COLUMN ac_available TINYINT(1) NULL AFTER food_available',
  'SELECT 1'
);
PREPARE roomly_ac_statement FROM @add_ac_column;
EXECUTE roomly_ac_statement;
DEALLOCATE PREPARE roomly_ac_statement;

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
