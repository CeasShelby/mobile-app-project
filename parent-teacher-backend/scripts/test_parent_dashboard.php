<?php
// 1. Login as parent1@example.com
$ch = curl_init('http://localhost/parent-teacher-backend/api/auth/login.php');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
    'email' => 'parent1@example.com',
    'password' => 'password'
]));
$loginRes = json_decode(curl_exec($ch), true);
curl_close($ch);

$token = $loginRes['data']['token'];
echo "Token obtained: " . substr($token, 0, 30) . "...\n";

// 2. Query parent dashboard
$ch2 = curl_init('http://localhost/parent-teacher-backend/api/parent/dashboard.php');
curl_setopt($ch2, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch2, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'Authorization: Bearer ' . $token
]);
$dashRes = curl_exec($ch2);
$httpCode = curl_getinfo($ch2, CURLINFO_HTTP_CODE);
curl_close($ch2);

echo "Dashboard HTTP CODE: " . $httpCode . "\n";
echo "Dashboard RESPONSE:\n" . $dashRes . "\n";
