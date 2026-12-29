<?php
require_once __DIR__ . "/session.php";
require_once __DIR__ . "/db.php";

$method = $_SERVER["REQUEST_METHOD"];
$rawInput = file_get_contents("php://input");
$input = json_decode($rawInput, true) ?: [];
if (!$input) {
    parse_str($rawInput, $input);
}
if (!$input) {
    $input = $_POST;
}
$userId = (int) ($_SESSION["user"]["id"] ?? 0);
$propertyId = (int) ($input["property_id"] ?? ($_GET["property_id"] ?? 0));

if ($method === "GET") {
    if ($userId < 1) {
        echo json_encode(["properties" => []]);
        exit;
    }
    $statement = $pdo->prepare(
        "SELECT p.* FROM properties p
         JOIN interested_users iu ON iu.property_id = p.id
         WHERE iu.user_id = ?
         ORDER BY iu.created_at DESC"
    );
    $statement->execute([$userId]);
    echo json_encode(["properties" => $statement->fetchAll(PDO::FETCH_ASSOC)]);
    exit;
}

if ($userId < 1 || $propertyId < 1) {
    if ($userId < 1) {
        http_response_code(401);
        echo json_encode(["error" => "Log in to sync your shortlist"]);
        exit;
    }
    http_response_code(400);
    echo json_encode(["error" => "user_id and property_id are required"]);
    exit;
}

if ($method === "POST") {
    $statement = $pdo->prepare(
        "INSERT IGNORE INTO interested_users (user_id, property_id) VALUES (?, ?)"
    );
    $statement->execute([$userId, $propertyId]);
    echo json_encode(["success" => true, "interested" => true]);
} elseif ($method === "DELETE") {
    $statement = $pdo->prepare(
        "DELETE FROM interested_users WHERE user_id = ? AND property_id = ?"
    );
    $statement->execute([$userId, $propertyId]);
    echo json_encode(["success" => true, "interested" => false]);
} else {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
}
