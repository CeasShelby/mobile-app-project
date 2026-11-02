// ============================================================
// Teacher Progress & Marks Screen – Premium Design
// Ugandan UNEB Grading (O-Level D1–F9 / A-Level Principal A–F)
// Design: White elevated cards, modern chips, live grade badge
// ============================================================

import React, { useState, useEffect, useContext } from 'react';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  View,
  ActivityIndicator,
} from 'react-native';
import { AuthContext } from '@/context/AuthContext';
import { TeacherClassContext } from '@/context/TeacherClassContext';
import { ActiveClassSelector } from '@/components/ActiveClassSelector';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';

// Ugandan Secondary UNEB Grade Helper
function calculateUgandanGrade(score, total, isALevel) {
  const m = parseFloat(score);
  const t = parseFloat(total) || 100;
  if (isNaN(m) || m < 0 || t <= 0) return null;

  const pct = (m / t) * 100;

  if (isALevel) {
    if (pct >= 80) return { grade: 'A', label: 'Principal A (Distinction)', color: '#34C759' };
    if (pct >= 70) return { grade: 'B', label: 'Principal B (Credit)',      color: '#30B0C7' };
    if (pct >= 60) return { grade: 'C', label: 'Principal C (Credit)',      color: '#14B8A6' };
    if (pct >= 50) return { grade: 'D', label: 'Principal D (Pass)',        color: '#FF9500' };
    if (pct >= 40) return { grade: 'E', label: 'Principal E (Pass)',        color: '#FF9500' };
    if (pct >= 35) return { grade: 'O', label: 'Subsidiary O',              color: '#FF2D55' };
    return { grade: 'F', label: 'Fail F', color: '#FF3B30' };
  } else {
    if (pct >= 80) return { grade: 'D1', label: 'Distinction 1', color: '#34C759' };
    if (pct >= 75) return { grade: 'D2', label: 'Distinction 2', color: '#30B0C7' };
    if (pct >= 66) return { grade: 'C3', label: 'Credit 3',      color: '#14B8A6' };
    if (pct >= 60) return { grade: 'C4', label: 'Credit 4',      color: '#14B8A6' };
    if (pct >= 55) return { grade: 'C5', label: 'Credit 5',      color: '#6366F1' };
    if (pct >= 50) return { grade: 'C6', label: 'Credit 6',      color: '#6366F1' };
    if (pct >= 45) return { grade: 'P7', label: 'Pass 7',        color: '#FF9500' };
    if (pct >= 40) return { grade: 'P8', label: 'Pass 8',        color: '#FF9500' };
    return { grade: 'F9', label: 'Fail 9', color: '#FF3B30' };
  }
}

const getInitials = (name) => {
  if (!name) return 'ST';
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

export default function RecordProgressScreen() {
  const { token } = useContext(AuthContext);
  const { selectedClass } = useContext(TeacherClassContext);
  const theme = useTheme();

  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);

  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [assessmentName, setAssessmentName] = useState('');
  const [assessmentType, setAssessmentType] = useState('BOT'); // BOT, MOT, EOT, Continuous
  const [marksObtained, setMarksObtained] = useState('');
  const [totalMarks, setTotalMarks] = useState('100');
  const [remarks, setRemarks] = useState('');

  const [recentPosts, setRecentPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const isALevel = selectedClass ? selectedClass.grade_level >= 5 : false;
  const gradePreview = calculateUgandanGrade(marksObtained, totalMarks, isALevel);

  // Fetch student roster, subjects, and recent class posts
  useEffect(() => {
    if (!selectedClass) return;

    const fetchStreamData = async () => {
      if (students.length === 0) {
        setLoading(true);
      }
      try {
        const [rRes, sRes, pRes] = await Promise.all([
          fetch(
            `${API_URL}/attendance/get_students_by_class.php?class_id=${selectedClass.id}`,
            { headers: { Authorization: `Bearer ${token}` } }
          ),
          fetch(
            `${API_URL}/progress/get_subjects.php?class_id=${selectedClass.id}`,
            { headers: { Authorization: `Bearer ${token}` } }
          ),
          fetch(
            `${API_URL}/progress/get_class_progress.php?class_id=${selectedClass.id}`,
            { headers: { Authorization: `Bearer ${token}` } }
          ),
        ]);

        if (rRes.ok) {
          const rData = await rRes.json();
          if (Array.isArray(rData)) {
            setStudents(rData);
            setSelectedStudent(rData.length > 0 ? rData[0] : null);
          }
        }

        if (sRes.ok) {
          const sData = await sRes.json();
          if (Array.isArray(sData)) {
            setSubjects(sData);
            setSelectedSubject(sData.length > 0 ? sData[0] : null);
          }
        }

        if (pRes.ok) {
          const pData = await pRes.json();
          if (Array.isArray(pData)) {
            setRecentPosts(pData);
          }
        }
      } catch (err) {
        console.log('Failed to fetch class stream assessment data:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchStreamData();
  }, [selectedClass, token]);

  const handleSubmit = async () => {
    if (!selectedStudent || !selectedSubject || !marksObtained) {
      Alert.alert('Validation Error', 'Please select a student, subject, and specify marks.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        student_id: selectedStudent.id,
        subject_id: selectedSubject.id,
        assessment_name:
          assessmentName || `${selectedSubject.subject_name} (${assessmentType})`,
        assessment_type: assessmentType,
        marks_obtained: parseFloat(marksObtained),
        total_marks: parseFloat(totalMarks || '100'),
        remarks: remarks || null,
        assessment_date: new Date().toISOString().substring(0, 10),
      };

      const response = await fetch(`${API_URL}/progress/record_progress.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to record progress');
      }

      Alert.alert(
        'Assessment Score Posted',
        `Score posted successfully!\n\nStudent: ${selectedStudent.full_name}\nSubject: ${selectedSubject.subject_name}\nScore: ${marksObtained}/${totalMarks}\nUNEB Grade: ${data.grade}\n📢 Parent notified instantly!`
      );

      setMarksObtained('');
      setRemarks('');

      // Refresh recent posts list
      const pRes = await fetch(
        `${API_URL}/progress/get_class_progress.php?class_id=${selectedClass.id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (pRes.ok) {
        const pData = await pRes.json();
        if (Array.isArray(pData)) setRecentPosts(pData);
      }
    } catch (err) {
      Alert.alert('Submission Error', err.message || 'Failed to submit assessment grade.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      (s.full_name && s.full_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (s.admission_number && s.admission_number.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (loading) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#14B8A6" />
        <ThemedText style={styles.loadingText}>Loading assessment data…</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Stream Selector Header */}
      <View style={styles.headerBlock}>
        <ActiveClassSelector title="ACTIVE SECONDARY STREAM" />
      </View>

      {/* Entry Form Card */}
      <ThemedView type="backgroundElement" style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardIconBox}>
            <SymbolView name="plus.square.fill" size={20} tintColor="#14B8A6" />
          </View>
          <View style={{ flex: 1 }}>
            <ThemedText style={styles.cardTitle}>Record Student Marks</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {isALevel ? "A'Level UACE (A–F Scale)" : "O'Level UCE (D1–F9 Scale)"}
            </ThemedText>
          </View>
        </View>

        {/* 1. Subject Picker */}
        <View style={styles.formSection}>
          <ThemedText style={styles.sectionLabel}>1. SELECT SUBJECT</ThemedText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {subjects.map((sub) => {
              const isSelected = selectedSubject?.id === sub.id;
              return (
                <TouchableOpacity
                  key={sub.id}
                  onPress={() => setSelectedSubject(sub)}
                  activeOpacity={0.7}
                  style={[
                    styles.chip,
                    isSelected ? styles.chipActiveSubject : styles.chipInactive,
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.chipText,
                      isSelected && { color: '#ffffff', fontWeight: '700' },
                    ]}
                  >
                    {sub.subject_name}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 2. Student Picker */}
        <View style={styles.formSection}>
          <View style={styles.sectionHeaderLine}>
            <ThemedText style={styles.sectionLabel}>2. SELECT STUDENT</ThemedText>
            {selectedStudent && (
              <ThemedText style={styles.selectedStudentBadge}>
                {selectedStudent.full_name}
              </ThemedText>
            )}
          </View>

          {students.length > 5 && (
            <View style={[styles.searchBox, { backgroundColor: theme.backgroundSelected }]}>
              <SymbolView tintColor={theme.textSecondary} name="magnifyingglass" size={14} />
              <TextInput
                style={[styles.searchInput, { color: theme.text }]}
                placeholder="Search student name..."
                placeholderTextColor={theme.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <SymbolView tintColor={theme.textSecondary} name="xmark.circle.fill" size={14} />
                </TouchableOpacity>
              )}
            </View>
          )}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {filteredStudents.map((stu) => {
              const isSelected = selectedStudent?.id === stu.id;
              return (
                <TouchableOpacity
                  key={stu.id}
                  onPress={() => setSelectedStudent(stu)}
                  activeOpacity={0.7}
                  style={[
                    styles.studentChip,
                    isSelected ? styles.studentChipActive : styles.chipInactive,
                  ]}
                >
                  <View
                    style={[
                      styles.studentChipAvatar,
                      isSelected && { backgroundColor: '#ffffff' },
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.studentChipAvatarText,
                        isSelected && { color: '#14B8A6' },
                      ]}
                    >
                      {getInitials(stu.full_name)}
                    </ThemedText>
                  </View>
                  <ThemedText
                    style={[
                      styles.chipText,
                      isSelected && { color: '#ffffff', fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                  >
                    {stu.full_name.split(' ')[0]}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* 3. Assessment Period */}
        <View style={styles.formSection}>
          <ThemedText style={styles.sectionLabel}>3. ASSESSMENT PERIOD</ThemedText>
          <View style={styles.periodRow}>
            {[
              { id: 'BOT', label: 'BOT', desc: 'Beginning' },
              { id: 'MOT', label: 'MOT', desc: 'Mid-Term' },
              { id: 'EOT', label: 'EOT', desc: 'End of Term' },
              { id: 'Continuous', label: 'C.A.', desc: 'Continuous' },
            ].map((period) => {
              const isSelected = assessmentType === period.id;
              return (
                <TouchableOpacity
                  key={period.id}
                  onPress={() => setAssessmentType(period.id)}
                  style={[
                    styles.periodBtn,
                    isSelected ? styles.periodBtnActive : styles.chipInactive,
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.periodBtnTitle,
                      isSelected && { color: '#ffffff' },
                    ]}
                  >
                    {period.label}
                  </ThemedText>
                  <ThemedText
                    style={[
                      styles.periodBtnDesc,
                      isSelected && { color: '#ffffffbb' },
                    ]}
                  >
                    {period.desc}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 4. Assessment Name & Marks */}
        <View style={styles.formSection}>
          <ThemedText style={styles.sectionLabel}>4. MARKS ENTRY</ThemedText>
          <TextInput
            style={[
              styles.input,
              { color: theme.text, backgroundColor: theme.backgroundSelected },
            ]}
            placeholder="Assessment Title (e.g. Paper 1 Theory)..."
            placeholderTextColor={theme.textSecondary}
            value={assessmentName}
            onChangeText={setAssessmentName}
          />

          <View style={styles.marksRow}>
            <View style={styles.markCol}>
              <ThemedText style={styles.markLabel}>Score Obtained</ThemedText>
              <TextInput
                style={[
                  styles.scoreInput,
                  { color: theme.text, backgroundColor: theme.backgroundSelected },
                ]}
                placeholder="e.g. 78"
                placeholderTextColor={theme.textSecondary}
                value={marksObtained}
                onChangeText={setMarksObtained}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.scoreDivider}>
              <ThemedText style={styles.scoreDividerText}>/</ThemedText>
            </View>

            <View style={styles.markCol}>
              <ThemedText style={styles.markLabel}>Total Marks</ThemedText>
              <TextInput
                style={[
                  styles.scoreInput,
                  { color: theme.text, backgroundColor: theme.backgroundSelected },
                ]}
                placeholder="100"
                placeholderTextColor={theme.textSecondary}
                value={totalMarks}
                onChangeText={setTotalMarks}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        {/* Live UNEB Grade Banner */}
        {gradePreview && (
          <View
            style={[
              styles.gradeCard,
              { backgroundColor: gradePreview.color + '15', borderColor: gradePreview.color + '40' },
            ]}
          >
            <View style={[styles.gradeBadge, { backgroundColor: gradePreview.color }]}>
              <ThemedText style={styles.gradeBadgeText}>{gradePreview.grade}</ThemedText>
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText style={[styles.gradeLabel, { color: gradePreview.color }]}>
                {gradePreview.label}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {((parseFloat(marksObtained) / parseFloat(totalMarks || '100')) * 100).toFixed(1)}% UNEB Standard
              </ThemedText>
            </View>
          </View>
        )}

        {/* Teacher Remarks */}
        <View style={styles.formSection}>
          <ThemedText style={styles.sectionLabel}>TEACHER REMARKS</ThemedText>
          <TextInput
            style={[
              styles.textArea,
              { color: theme.text, backgroundColor: theme.backgroundSelected },
            ]}
            placeholder="Comments on student performance..."
            placeholderTextColor={theme.textSecondary}
            multiline
            numberOfLines={3}
            value={remarks}
            onChangeText={setRemarks}
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={styles.submitBtn}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.8}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <>
              <SymbolView tintColor="#ffffff" name="square.and.pencil" size={18} />
              <ThemedText style={styles.submitBtnText}>Post Score & Notify Parent</ThemedText>
            </>
          )}
        </TouchableOpacity>
      </ThemedView>

      {/* Recent Scores History */}
      {recentPosts.length > 0 && (
        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <ThemedText style={styles.historyHeaderTitle}>RECENT CLASS ASSESSMENTS</ThemedText>
            <ThemedText type="small" style={{ color: '#14B8A6', fontWeight: '700' }}>
              {recentPosts.length} Posted
            </ThemedText>
          </View>

          {recentPosts.slice(0, 8).map((post) => (
            <ThemedView key={post.id} type="backgroundElement" style={styles.historyCard}>
              <View style={styles.historyCardHeader}>
                <View style={styles.historyAvatar}>
                  <ThemedText style={styles.historyAvatarText}>
                    {getInitials(post.student_name)}
                  </ThemedText>
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText style={styles.historyStudentName}>
                    {post.student_name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {post.subject_name} • {post.assessment_name}
                  </ThemedText>
                </View>
                <View style={[styles.historyGradePill, { backgroundColor: '#14B8A618' }]}>
                  <ThemedText style={styles.historyGradePillText}>
                    {post.grade || `${post.marks_obtained}/${post.total_marks}`}
                  </ThemedText>
                </View>
              </View>
            </ThemedView>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  headerBlock: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: { color: '#64748B', fontSize: 14 },
  card: {
    marginHorizontal: Spacing.three,
    marginTop: Spacing.two,
    borderRadius: 20,
    padding: Spacing.three,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    gap: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 12,
  },
  cardIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#14B8A615',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  formSection: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  sectionHeaderLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedStudentBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#14B8A6',
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActiveSubject: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  chipInactive: {
    backgroundColor: '#F1F5F9',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  studentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  studentChipActive: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
  },
  studentChipAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#14B8A620',
    justifyContent: 'center',
    alignItems: 'center',
  },
  studentChipAvatarText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#14B8A6',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
    marginBottom: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    padding: 0,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 6,
  },
  periodBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 2,
  },
  periodBtnActive: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
  },
  periodBtnTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  periodBtnDesc: {
    fontSize: 9,
    color: '#64748B',
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  marksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  markCol: {
    flex: 1,
    gap: 4,
  },
  markLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  scoreInput: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  scoreDivider: {
    paddingTop: 16,
  },
  scoreDividerText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#64748B',
  },
  gradeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  gradeBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradeBadgeText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
  gradeLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  textArea: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    minHeight: 65,
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: '#14B8A6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    shadowColor: '#14B8A6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
  historySection: {
    marginHorizontal: Spacing.three,
    marginTop: Spacing.three,
    gap: 10,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  historyHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  historyCard: {
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  historyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  historyAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#6366F118',
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyAvatarText: {
    color: '#6366F1',
    fontSize: 12,
    fontWeight: '800',
  },
  historyStudentName: {
    fontSize: 13,
    fontWeight: '700',
  },
  historyGradePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  historyGradePillText: {
    color: '#14B8A6',
    fontWeight: '800',
    fontSize: 12,
  },
});
