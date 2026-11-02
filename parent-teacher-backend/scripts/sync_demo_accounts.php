<?php
require_once __DIR__ . '/../config/database.php';

try {
    $hash = password_hash('password', PASSWORD_BCRYPT);

    // 1. Check parent@example.com
    $stmt = $pdo->prepare("SELECT id FROM users WHERE email = 'parent@example.com'");
    $stmt->execute();
    $existingParent = $stmt->fetch();
    if (!$existingParent) {
        $stmtInsert = $pdo->prepare("INSERT INTO users (email, password, full_name, phone, role, status) VALUES ('parent@example.com', ?, 'Demo Parent', '+256700000001', 'parent', 'active')");
        $stmtInsert->execute([$hash]);
        $newUserId = $pdo->lastInsertId();

        $pdo->prepare("INSERT INTO parents (user_id, occupation, address) VALUES (?, 'Parent Guardian', 'Kampala')")->execute([$newUserId]);
        $newParentId = $pdo->lastInsertId();

        // link first student
        $sStmt = $pdo->query("SELECT id FROM students LIMIT 1");
        $sRow = $sStmt->fetch();
        if ($sRow) {
            $pdo->prepare("INSERT INTO parent_students (student_id, parent_id, relationship_type) VALUES (?, ?, 'parent')")->execute([$sRow['id'], $newParentId]);
        }
        echo "Created parent@example.com successfully!\n";
    } else {
        $pdo->prepare("UPDATE users SET password = ? WHERE email = 'parent@example.com'")->execute([$hash]);
        echo "Updated parent@example.com password to 'password'!\n";
    }

    // 2. Check teacher@example.com
    $tCheck = $pdo->prepare("SELECT id FROM users WHERE email = 'teacher@example.com'");
    $tCheck->execute();
    if (!$tCheck->fetch()) {
        $stmtInsert = $pdo->prepare("INSERT INTO users (email, password, full_name, phone, role, status) VALUES ('teacher@example.com', ?, 'Demo Teacher', '+256700000002', 'teacher', 'active')");
        $stmtInsert->execute([$hash]);
        $newTUserId = $pdo->lastInsertId();
        $pdo->prepare("INSERT INTO teachers (user_id, employee_number, qualification, specialization) VALUES (?, 'EMP-DEMO-01', 'B.Ed Science', 'Mathematics')")->execute([$newTUserId]);
        echo "Created teacher@example.com successfully!\n";
    } else {
        $pdo->prepare("UPDATE users SET password = ? WHERE email = 'teacher@example.com'")->execute([$hash]);
        echo "Updated teacher@example.com password to 'password'!\n";
    }

    // Also update parent1@example.com, teacher1@example.com, admin@example.com passwords to 'password'
    $pdo->prepare("UPDATE users SET password = ? WHERE email IN ('parent1@example.com', 'parent@example.com', 'teacher1@example.com', 'teacher@example.com', 'admin@example.com')")->execute([$hash]);
    echo "All demo account passwords synchronized to 'password'!\n";

} catch (Exception $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
