<?php

function getStudentById($pdo, $studentId) {
    $stmt = $pdo->prepare("
        SELECT 
            s.*, 
            c.class_name
        FROM students s
        LEFT JOIN classes c ON s.class_id = c.id
        WHERE s.id = ?
    ");
    $stmt->execute([(int)$studentId]);
    return $stmt->fetch();
}

function getAllStudents($pdo) {
    $stmt = $pdo->query("
        SELECT s.*, c.class_name 
        FROM students s
        LEFT JOIN classes c ON s.class_id = c.id
        ORDER BY s.id ASC
    ");
    return $stmt->fetchAll();
}

/* Creates a new student record. */
function createStudent($pdo, $fullName, $admissionNumber, $classId = null, $gender = null, $dob = null) {
    $stmt = $pdo->prepare("
        INSERT INTO students (full_name, admission_number, class_id, gender, date_of_birth, status)
        VALUES (?, ?, ?, ?, ?, 'active')
    ");
    $stmt->execute([
        trim($fullName),
        trim($admissionNumber),
        $classId ? (int)$classId : null,
        $gender,
        $dob
    ]);
    return (int)$pdo->lastInsertId();
}

/* Links a student to a parent guardian record. */
function linkStudentToParent($pdo, $parentId, $studentId, $relationshipType = 'parent') {
    $stmt = $pdo->prepare("
        INSERT IGNORE INTO parent_students (parent_id, student_id, relationship_type)
        VALUES (?, ?, ?)
    ");
    return $stmt->execute([(int)$parentId, (int)$studentId, $relationshipType]);
}
