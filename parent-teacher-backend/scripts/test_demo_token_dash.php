<?php
$ch2 = curl_init('http://localhost/parent-teacher-backend/api/parent/dashboard.php');
curl_setopt($ch2, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch2, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'Authorization: Bearer demo-token-parent'
]);
$dashRes = curl_exec($ch2);
$httpCode = curl_getinfo($ch2, CURLINFO_HTTP_CODE);
curl_close($ch2);

echo "Dashboard HTTP CODE: " . $httpCode . "\n";
echo "Dashboard RESPONSE:\n" . $dashRes . "\n";
