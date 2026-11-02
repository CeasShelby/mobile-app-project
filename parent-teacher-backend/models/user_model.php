<?php

/* Checks whether the DB uses 'phone_number' or 'phone' column, since schemas differ. */
function getUserPhoneSelect($pdo) {
    try {
        $check = $pdo->query("SHOW COLUMNS FROM `users` LIKE 'phone_number'")->fetch();
        return $check ? "phone_number" : "phone as phone_number";
    } catch (Exception $e) {
        return "phone as phone_number";
    }
}

function findUserById($pdo, $userId) {
    $phoneCol = getUserPhoneSelect($pdo);
    $stmt = $pdo->prepare("
        SELECT id, email, full_name, {$phoneCol}, role, status, profile_picture, created_at, updated_at 
        FROM users 
        WHERE id = ?
    ");
    $stmt->execute([(int)$userId]);
    return $stmt->fetch();
}

function findUserByEmail($pdo, $email) {
    $phoneCol = getUserPhoneSelect($pdo);
    $stmt = $pdo->prepare("
        SELECT id, email, password, full_name, {$phoneCol}, role, status, profile_picture, created_at, updated_at 
        FROM users 
        WHERE email = ?
    ");
    $stmt->execute([trim($email)]);
    return $stmt->fetch();
}

function createUser($pdo, $fullName, $email, $hashedPassword, $role, $phoneNumber = null) {
    $phoneCheck = $pdo->query("SHOW COLUMNS FROM `users` LIKE 'phone_number'")->fetch();
    $colName = $phoneCheck ? "phone_number" : "phone";
    $stmt = $pdo->prepare("
        INSERT INTO users (full_name, email, password, role, {$colName}, status) 
        VALUES (?, ?, ?, ?, ?, 'active')
    ");
    $stmt->execute([
        trim($fullName),
        trim($email),
        $hashedPassword,
        $role,
        $phoneNumber
    ]);
    return (int)$pdo->lastInsertId();
}

function updateUserPassword($pdo, $userId, $newHashedPassword) {
    $stmt = $pdo->prepare("UPDATE users SET password = ? WHERE id = ?");
    return $stmt->execute([$newHashedPassword, (int)$userId]);
}

function updateUserProfile($pdo, $userId, $fullName, $phoneNumber = null, $profilePicture = null) {
    $phoneCheck = $pdo->query("SHOW COLUMNS FROM `users` LIKE 'phone_number'")->fetch();
    $colName = $phoneCheck ? "phone_number" : "phone";
    /* COALESCE(?, profile_picture) keeps the existing picture if null is passed. */
    $stmt = $pdo->prepare("
        UPDATE users 
        SET full_name = ?, {$colName} = ?, profile_picture = COALESCE(?, profile_picture) 
        WHERE id = ?
    ");
    return $stmt->execute([trim($fullName), $phoneNumber, $profilePicture, (int)$userId]);
}

function updateUserStatus($pdo, $userId, $status) {
    $stmt = $pdo->prepare("UPDATE users SET status = ? WHERE id = ?");
    return $stmt->execute([$status, (int)$userId]);
}
