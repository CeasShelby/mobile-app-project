<?php
require_once __DIR__ . '/../config/database.php';

try {
    $stmt = $pdo->query("SELECT id, email, role, password, status FROM users");
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "Found " . count($users) . " users in database:\n";
    foreach ($users as $u) {
        $checkPass = password_verify('password', $u['password']) ? 'MATCHES password' : 'DOES NOT match password';
        echo "- ID: {$u['id']} | Email: {$u['email']} | Role: {$u['role']} | Status: {$u['status']} | Password: {$checkPass}\n";
    }
} catch (Exception $e) {
    echo "DB Error: " . $e->getMessage() . "\n";
}
