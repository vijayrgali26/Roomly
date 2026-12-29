<?php
if (session_status() !== PHP_SESSION_ACTIVE) {
    $https = isset($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off";
    session_set_cookie_params([
        "httponly" => true,
        "secure" => $https,
        "samesite" => "Lax",
        "path" => "/"
    ]);
    session_start();
}
