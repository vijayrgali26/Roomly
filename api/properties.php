<?php
require_once __DIR__ . "/db.php";

$city = $_GET["city"] ?? "";
$gender = $_GET["gender"] ?? "";
$budget = $_GET["budget"] ?? "";

$sql = "SELECT p.* FROM properties p WHERE 1=1";
$params = [];

if ($city !== "") {
    $sql .= " AND p.city = ?";
    $params[] = $city;
}
if ($gender !== "") {
    $sql .= " AND p.gender = ?";
    $params[] = $gender;
}
if ($budget === "low") {
    $sql .= " AND p.price < 9000";
} elseif ($budget === "mid") {
    $sql .= " AND p.price >= 9000 AND p.price < 12000";
} elseif ($budget === "high") {
    $sql .= " AND p.price >= 12000";
}

$statement = $pdo->prepare($sql);
$statement->execute($params);
$properties = $statement->fetchAll(PDO::FETCH_ASSOC);
echo json_encode($properties);
