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
