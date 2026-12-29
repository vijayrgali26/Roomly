<?php
require_once __DIR__ . "/db.php";

function invalidFilter($message) {
    http_response_code(400);
    echo json_encode(["error" => $message]);
    exit;
}

function optionalAmount($name) {
    if (!isset($_GET[$name]) || $_GET[$name] === "") {
        return null;
    }
    if (!is_scalar($_GET[$name]) || !is_numeric($_GET[$name]) ||
        !is_finite((float) $_GET[$name]) || (float) $_GET[$name] < 0) {
        invalidFilter("$name must be a non-negative number");
    }
    return (float) $_GET[$name];
}

function filterText($name, $default = "") {
    if (!isset($_GET[$name])) {
        return $default;
    }
    if (!is_string($_GET[$name])) {
        invalidFilter("$name must be a text value");
    }
    return trim($_GET[$name]);
}

$query = filterText("q");
$city = filterText("city");
$gender = filterText("gender");
$propertyType = filterText("property_type");
$sharing = filterText("sharing");
$furnished = filterText("furnished");
$availability = filterText("availability");
$sort = filterText("sort", "recent");
$minPrice = optionalAmount("min_price");
$maxPrice = optionalAmount("max_price");

if (strlen($query) > 120 || strlen($city) > 100) {
    invalidFilter("Search text is too long");
}
if ($gender !== "" && !in_array($gender, ["Boys", "Girls", "Co-living"], true)) {
    invalidFilter("Invalid gender accommodation filter");
}
if ($propertyType !== "" && !in_array($propertyType, ["pg", "hostel", "co_living", "other"], true)) {
    invalidFilter("Invalid accommodation type filter");
}
if ($sharing !== "" && !in_array($sharing, ["single", "double", "triple", "dormitory"], true)) {
    invalidFilter("Invalid room-sharing filter");
}
if ($furnished !== "" && !in_array($furnished, ["furnished", "unfurnished"], true)) {
    invalidFilter("Invalid furnished filter");
}
if ($availability !== "" && !in_array($availability, ["available", "full"], true)) {
    invalidFilter("Invalid availability filter");
}
if (!in_array($sort, ["recent", "price_asc", "price_desc", "rating"], true)) {
    invalidFilter("Invalid sort order");
}
if ($minPrice !== null && $maxPrice !== null && $minPrice > $maxPrice) {
    invalidFilter("Minimum rent cannot exceed maximum rent");
}

$ac = filterText("ac");
if ($ac !== "" && !in_array((string) $ac, ["0", "1"], true)) {
    invalidFilter("AC filter must be 0 or 1");
}
$food = filterText("food");
if ($food !== "" && !in_array((string) $food, ["0", "1"], true)) {
    invalidFilter("Food filter must be 0 or 1");
}

$amenities = $_GET["amenities"] ?? [];
if (!is_array($amenities)) {
    $amenities = explode(",", $amenities);
}
$amenities = array_map(function ($amenity) {
    if (!is_string($amenity)) {
        invalidFilter("Invalid amenity filter");
    }
    return trim($amenity);
}, $amenities);
$amenities = array_values(array_unique(array_filter($amenities)));
if (count($amenities) > 10) {
    invalidFilter("Select at most 10 amenities");
}

$page = filter_var($_GET["page"] ?? 1, FILTER_VALIDATE_INT);
$perPage = filter_var($_GET["per_page"] ?? 6, FILTER_VALIDATE_INT);
if ($page === false || $page < 1 || $page > 10000 ||
    $perPage === false || $perPage < 1 || $perPage > 24) {
    invalidFilter("Invalid page or page size");
}
$offset = ($page - 1) * $perPage;

$conditions = [];
$params = [];
$like = function ($value) {
    return "%" . strtr($value, ["\\" => "\\\\", "%" => "\\%", "_" => "\\_"]) . "%";
};

if ($query !== "") {
    $conditions[] = "(p.name LIKE ? OR p.city LIKE ? OR p.area LIKE ? OR d.full_address LIKE ? OR d.landmark LIKE ?)";
    $searchValue = $like($query);
    array_push($params, $searchValue, $searchValue, $searchValue, $searchValue, $searchValue);
}
if ($city !== "") {
    $conditions[] = "(p.city LIKE ? OR p.area LIKE ?)";
    array_push($params, $like($city), $like($city));
}
if ($gender !== "") {
    $conditions[] = "p.gender = ?";
    $params[] = $gender;
}
if ($propertyType !== "") {
    $conditions[] = "d.property_type = ?";
    $params[] = $propertyType;
}
if ($minPrice !== null) {
    $conditions[] = "p.price >= ?";
    $params[] = $minPrice;
}
if ($maxPrice !== null) {
    $conditions[] = "p.price <= ?";
    $params[] = $maxPrice;
}
if ($furnished !== "") {
    $conditions[] = "d.furnished_status = ?";
    $params[] = $furnished;
}
if ($food !== "") {
    $conditions[] = "d.food_available = ?";
    $params[] = (int) $food;
}
if ($availability !== "") {
    $conditions[] = "d.availability_status = ?";
    $params[] = $availability;
}
if ($sharing !== "") {
    $conditions[] = "EXISTS (SELECT 1 FROM property_room_options ro WHERE ro.property_id = p.id AND ro.sharing_type = ? AND ro.available_beds > 0)";
    $params[] = $sharing;
}
if ($ac !== "") {
    $conditions[] = "(d.ac_available = ? OR EXISTS (
      SELECT 1 FROM property_room_options ro
      WHERE ro.property_id = p.id AND ro.has_ac = ? AND ro.available_beds > 0
    ))";
    array_push($params, (int) $ac, (int) $ac);
}
foreach ($amenities as $amenity) {
    if (strlen($amenity) > 100) {
        invalidFilter("Amenity filter is too long");
    }
    $conditions[] = "EXISTS (
      SELECT 1 FROM property_amenities pa
      JOIN amenities a ON a.id = pa.amenity_id
      WHERE pa.property_id = p.id AND a.name = ?
    )";
    $params[] = $amenity;
}

$monthlyRent = "COALESCE(
  (SELECT MIN(COALESCE(room.monthly_rent, p.price))
   FROM property_room_options room
   WHERE room.property_id = p.id AND room.available_beds > 0),
  p.price
)";
foreach ($conditions as $index => $condition) {
    if ($condition === "p.price >= ?") {
        $conditions[$index] = "$monthlyRent >= ?";
    } elseif ($condition === "p.price <= ?") {
        $conditions[$index] = "$monthlyRent <= ?";
    }
}
$where = $conditions ? " WHERE " . implode(" AND ", $conditions) : "";
$countStatement = $pdo->prepare(
    "SELECT COUNT(*) FROM properties p
     LEFT JOIN property_details d ON d.property_id = p.id" . $where
);
$countStatement->execute($params);
$total = (int) $countStatement->fetchColumn();

$orderBy = [
    "recent" => "d.created_at IS NULL ASC, d.created_at DESC, p.id DESC",
    "price_asc" => "$monthlyRent ASC, p.id DESC",
    "price_desc" => "$monthlyRent DESC, p.id DESC",
    "rating" => "p.rating IS NULL ASC, p.rating DESC, p.id DESC"
][$sort];

$statement = $pdo->prepare(
    "SELECT p.id, p.name, p.city, p.area, p.price, p.gender, p.rating, p.image, p.description,
            d.property_type, d.security_deposit, d.furnished_status, d.food_available, d.ac_available,
            d.availability_status, d.full_address, d.landmark, d.latitude, d.longitude,
            d.verification_status, d.created_at,
            (SELECT GROUP_CONCAT(DISTINCT a.name ORDER BY a.name SEPARATOR ', ')
             FROM property_amenities pa
             JOIN amenities a ON a.id = pa.amenity_id
             WHERE pa.property_id = p.id) AS amenity_names,
            $monthlyRent AS starting_room_rent
     FROM properties p
     LEFT JOIN property_details d ON d.property_id = p.id" . $where .
     "      ORDER BY " . $orderBy . " LIMIT " . (int) $perPage . " OFFSET " . (int) $offset
);
$statement->execute($params);
$items = $statement->fetchAll(PDO::FETCH_ASSOC);

$locations = $pdo->query(
    "SELECT city, COUNT(*) AS property_count
     FROM properties
     GROUP BY city
     ORDER BY property_count DESC, city ASC
     LIMIT 8"
)->fetchAll(PDO::FETCH_ASSOC);

echo json_encode([
    "items" => $items,
    "total" => $total,
    "page" => $page,
    "per_page" => $perPage,
    "total_pages" => (int) ceil($total / $perPage),
    "popular_locations" => $locations
]);
