<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

$config = __DIR__ . "/config.php";
if (is_file($config)) {
    require $config;
} else {
    $host = "127.0.0.1";
    $port = "3307";
    $database = "roomly";
    $username = "root";
    $password = "";
}

try {
    $pdo = new PDO(
        "mysql:host={$host};port={$port};dbname={$database};charset=utf8mb4",
        $username,
        $password,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
} catch (PDOException $error) {
    http_response_code(500);
    echo json_encode(["error" => "Database connection failed"]);
    exit;
}
