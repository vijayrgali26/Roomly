<?php
require_once __DIR__ . "/db.php";

$id = (int) ($_GET["id"] ?? 0);
if ($id < 1) {
    http_response_code(400);
    echo json_encode(["error" => "A valid property id is required"]);
    exit;
}

$statement = $pdo->prepare("SELECT * FROM properties WHERE id = ?");
$statement->execute([$id]);
$property = $statement->fetch(PDO::FETCH_ASSOC);
if (!$property) {
    http_response_code(404);
    echo json_encode(["error" => "Property not found"]);
    exit;
}

$details = $pdo->prepare(
    "SELECT property_type, security_deposit, furnished_status, food_available, ac_available,
            availability_status, full_address, landmark, latitude, longitude,
            verification_status
     FROM property_details WHERE property_id = ?"
);
$details->execute([$id]);
$property = array_merge($property, $details->fetch(PDO::FETCH_ASSOC) ?: []);

$rooms = $pdo->prepare(
    "SELECT sharing_type, monthly_rent, has_ac, available_beds
     FROM property_room_options
     WHERE property_id = ?
     ORDER BY monthly_rent IS NULL, monthly_rent ASC"
);
$rooms->execute([$id]);
$property["room_options"] = $rooms->fetchAll(PDO::FETCH_ASSOC);

$amenities = $pdo->prepare(
    "SELECT a.name FROM amenities a
     JOIN property_amenities pa ON pa.amenity_id = a.id
     WHERE pa.property_id = ?
     ORDER BY a.name"
);
$amenities->execute([$id]);
$property["amenities"] = array_column($amenities->fetchAll(PDO::FETCH_ASSOC), "name");

$gallery = $pdo->prepare("SELECT image_url FROM property_gallery WHERE property_id = ? ORDER BY id");
$gallery->execute([$id]);
$images = array_column($gallery->fetchAll(PDO::FETCH_ASSOC), "image_url");
$property["gallery"] = $images ?: [$property["image"]];

echo json_encode($property);
