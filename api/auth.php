<?php
require_once __DIR__ . "/session.php";
require_once __DIR__ . "/db.php";

$method = $_SERVER["REQUEST_METHOD"];
if ($method === "POST") {
    $input = json_decode(file_get_contents("php://input"), true) ?: $_POST;
    $action = $input["action"] ?? "login";

    if ($action === "signup") {
        $name = trim($input["name"] ?? "");
        $email = strtolower(trim($input["email"] ?? ""));
        $password = $input["password"] ?? "";
        $phone = trim($input["phone"] ?? "");
        if ($name === "" || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
            http_response_code(400);
            echo json_encode(["error" => "Valid name, email and a 6-character password are required"]);
            exit;
        }
        $exists = $pdo->prepare("SELECT id FROM users WHERE email = ?");
        $exists->execute([$email]);
        if ($exists->fetch()) {
            http_response_code(409);
            echo json_encode(["error" => "An account with this email already exists"]);
            exit;
        }
        $statement = $pdo->prepare("INSERT INTO users (name, email, password, phone) VALUES (?, ?, ?, ?)");
        $statement->execute([$name, $email, password_hash($password, PASSWORD_DEFAULT), $phone]);
        $user = ["id" => (int) $pdo->lastInsertId(), "name" => $name, "email" => $email];
    } else {
        $email = strtolower(trim($input["email"] ?? ""));
        $password = $input["password"] ?? "";
        $statement = $pdo->prepare("SELECT id, name, email, password FROM users WHERE email = ?");
        $statement->execute([$email]);
        $record = $statement->fetch(PDO::FETCH_ASSOC);
        if (!$record || !password_verify($password, $record["password"])) {
            http_response_code(401);
            echo json_encode(["error" => "Invalid email or password"]);
            exit;
        }
        $user = ["id" => (int) $record["id"], "name" => $record["name"], "email" => $record["email"]];
    }
    $_SESSION["user"] = $user;
    session_regenerate_id(true);
    echo json_encode(["success" => true, "user" => $user]);
} elseif ($method === "GET") {
    echo json_encode(["user" => $_SESSION["user"] ?? null]);
} elseif ($method === "DELETE") {
    session_destroy();
    echo json_encode(["success" => true]);
} else {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
}
