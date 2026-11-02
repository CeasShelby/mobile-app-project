<?php

function getStudentProgress($pdo, $studentId, $subjectId = null) {
    /* Dynamic column checks for student_progress table compatibility. */
    $marksCheck = $pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'marks_obtained'")->fetch();
    $marksCol = $marksCheck ? "sp.marks_obtained as marks" : "sp.marks";

    $totalMarksCheck = $pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'total_marks'")->fetch();
    $totalMarksCol = $totalMarksCheck ? "sp.total_marks as max_marks" : "100.00 as max_marks";

    $titleCheck = $pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'assessment_name'")->fetch();
    $titleCol = $titleCheck ? "sp.assessment_name as assessment_title" : "IFNULL(a.title, 'Subject Evaluation') as assessment_title";

    $typeCheck = $pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'assessment_type'")->fetch();
    $typeCol = $typeCheck ? "sp.assessment_type" : "IFNULL(a.assessment_type, 'quiz') as assessment_type";

    $dateCheck = $pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'assessment_date'")->fetch();
    $dateSelect = $dateCheck ? "sp.assessment_date as date_recorded" : "sp.date_recorded";
    $dateOrder  = $dateCheck ? "sp.assessment_date" : "sp.date_recorded";

    $remarksCheck = $pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'remarks'")->fetch();
    $remarksCol = $remarksCheck ? "sp.remarks as comments" : "sp.comments";

    /* Check if assessments table exists AND if student_progress has assessment_id column.
       Both must be true to safely JOIN — local DBs may have one without the other. */
    $assessmentsExists  = false;
    $hasAssessmentIdCol = false;
    try {
        $checkStmt = $pdo->query("SELECT 1 FROM assessments LIMIT 0");
        $assessmentsExists = ($checkStmt !== false);
    } catch (\Exception $e) {
        $assessmentsExists = false;
    }
    if ($assessmentsExists) {
        $colCheck = $pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'assessment_id'")->fetch();
        $hasAssessmentIdCol = (bool)$colCheck;
    }

    $canJoinAssessments = $assessmentsExists && $hasAssessmentIdCol;
    $assessmentJoin = $canJoinAssessments ? "LEFT JOIN assessments a ON sp.assessment_id = a.id" : "";
    if (!$canJoinAssessments) {
        $titleCol = "IFNULL(sp.assessment_name, 'Subject Evaluation') as assessment_title";
        $typeCol  = "IFNULL(sp.assessment_type, 'quiz') as assessment_type";
    }

    $sql = "
        SELECT 
            sp.id,
            {$marksCol},
            {$totalMarksCol},
            sp.grade,
            {$remarksCol},
            {$dateSelect},
            sub.subject_name,
            sub.subject_code,
            {$titleCol},
            {$typeCol}
        FROM student_progress sp
        JOIN subjects sub ON sp.subject_id = sub.id
        {$assessmentJoin}
        WHERE sp.student_id = ?
    ";

    $params = [(int)$studentId];
    if ($subjectId) {
        $sql .= " AND sp.subject_id = ?";
        $params[] = (int)$subjectId;
    }

    $sql .= " ORDER BY {$dateOrder} DESC, sp.id DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $records = $stmt->fetchAll();

    if (empty($records)) {
        return [];
    }

    return array_map(function($rec) {
        return [
            'id'               => (int)$rec['id'],
            'subject_name'     => $rec['subject_name'],
            'subject_code'     => $rec['subject_code'],
            'marks'            => (float)$rec['marks'],
            'max_marks'        => (float)($rec['max_marks'] ?: 100.00),
            'grade'            => $rec['grade'] ?: 'N/A',
            'comments'         => $rec['comments'] ?: 'No comments logged',
            'date_recorded'    => $rec['date_recorded'],
            'assessment_title' => $rec['assessment_title'] ?: 'Subject Evaluation',
            'assessment_type'  => $rec['assessment_type'] ?: 'quiz'
        ];
    }, $records);
}

/* Calculates academic summary statistics (overall average percentage, evaluation count). */
function getStudentAcademicSummary($pdo, $studentId) {
    $records    = getStudentProgress($pdo, $studentId);
    $totalMarks = 0;
    $totalCount = count($records);

    foreach ($records as $rec) {
        $totalMarks += (float)$rec['marks'];
    }

    $overallAverage = $totalCount > 0 ? round($totalMarks / $totalCount, 1) : 0.0;

    return [
        'overall_average'    => $overallAverage,
        'total_assessments'  => $totalCount,
        'records'            => $records
    ];
}

function recordStudentProgress($pdo, $studentId, $subjectId, $marks, $grade, $comments = null, $recordedBy = null, $assessmentName = 'Subject Assessment', $assessmentType = 'quiz') {
    $hasMarksObtained  = (bool)$pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'marks_obtained'")->fetch();
    $marksField        = $hasMarksObtained ? 'marks_obtained' : 'marks';

    $hasRemarks        = (bool)$pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'remarks'")->fetch();
    $remarksField      = $hasRemarks ? 'remarks' : 'comments';

    $hasTeacherId      = (bool)$pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'teacher_id'")->fetch();
    $teacherField      = $hasTeacherId ? 'teacher_id' : 'recorded_by';

    $hasAssessmentName = (bool)$pdo->query("SHOW COLUMNS FROM `student_progress` LIKE 'assessment_name'")->fetch();

    if ($hasAssessmentName) {
        $stmt = $pdo->prepare("
            INSERT INTO student_progress (student_id, subject_id, {$marksField}, grade, {$remarksField}, {$teacherField}, assessment_name, assessment_type, assessment_date) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURDATE())
        ");
        $stmt->execute([
            (int)$studentId,
            (int)$subjectId,
            (float)$marks,
            strtoupper(trim($grade)),
            $comments,
            $recordedBy ? (int)$recordedBy : null,
            $assessmentName,
            $assessmentType
        ]);
    } else {
        $stmt = $pdo->prepare("
            INSERT INTO student_progress (student_id, subject_id, {$marksField}, grade, {$remarksField}, {$teacherField}, date_recorded) 
            VALUES (?, ?, ?, ?, ?, ?, CURDATE())
        ");
        $stmt->execute([
            (int)$studentId,
            (int)$subjectId,
            (float)$marks,
            strtoupper(trim($grade)),
            $comments,
            $recordedBy ? (int)$recordedBy : null
        ]);
    }

    return (int)$pdo->lastInsertId();
}
