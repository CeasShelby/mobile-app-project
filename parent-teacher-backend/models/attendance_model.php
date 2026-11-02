<?php

function getAttendanceSummaryStats($pdo, $studentId) {
    $stmt = $pdo->prepare("
        SELECT 
            COUNT(*) as total_days,
            SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_days,
            SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent_days,
            ROUND((SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 1) as percentage
        FROM attendance
        WHERE student_id = ?
    ");

    $stmt->execute([(int)$studentId]);
    $res = $stmt->fetch();

    return [
        'total_days'   => (int)($res['total_days'] ?? 0),
        'present_days' => (int)($res['present_days'] ?? 0),
        'absent_days'  => (int)($res['absent_days'] ?? 0),
        'percentage'   => (float)($res['percentage'] ?? 100.0)
    ];
}

/* Records or updates attendance for a single student on a specific date. */
function recordAttendance($pdo, $studentId, $classId, $date, $status, $recordedByUserId = null) {
    $stmt = $pdo->prepare("
        INSERT INTO attendance (student_id, class_id, attendance_date, status, recorded_by)
        VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE status = VALUES(status), recorded_by = VALUES(recorded_by)
    ");

    return $stmt->execute([
        (int)$studentId,
        $classId ? (int)$classId : null,
        $date,
        $status,
        $recordedByUserId ? (int)$recordedByUserId : null
    ]);
}

/* Fetches attendance log history for a student between an optional date range. */
function getStudentAttendanceHistory($pdo, $studentId, $startDate = null, $endDate = null) {
    $sql    = "SELECT id, attendance_date, status, remarks FROM attendance WHERE student_id = ?";
    $params = [(int)$studentId];

    if ($startDate) {
        $sql .= " AND attendance_date >= ?";
        $params[] = $startDate;
    }

    if ($endDate) {
        $sql .= " AND attendance_date <= ?";
        $params[] = $endDate;
    }

    $sql .= " ORDER BY attendance_date DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return $stmt->fetchAll();
}

function getAttendanceByStudent($pdo, $studentId, $limit = 50) {
    $limit = max(1, (int)$limit);
    $stmt = $pdo->prepare("
        SELECT
            a.id,
            a.attendance_date,
            a.status,
            a.remarks,
            a.class_id,
            COALESCE(u.full_name, 'System') as recorded_by_name
        FROM attendance a
        LEFT JOIN teachers t ON a.recorded_by = t.id
        LEFT JOIN users u ON t.user_id = u.id
        WHERE a.student_id = ?
        ORDER BY a.attendance_date DESC
        LIMIT $limit
    ");
    $stmt->execute([(int)$studentId]);
    return $stmt->fetchAll();
}
