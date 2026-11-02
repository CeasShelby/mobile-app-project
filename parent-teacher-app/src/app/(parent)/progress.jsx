// ============================================================
// Parent Progress / Academic Report Screen – Premium Design
// Groups grades by subject using SectionList
// ============================================================

import React, { useState, useEffect, useContext } from 'react';
import {
  StyleSheet,
  SectionList,
  ActivityIndicator,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { AuthContext } from '@/context/AuthContext';
import { getParentDashboard } from '@/services/parent';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';

// ── Grade color helper ──────────────────────────────────────
const gradeColor = (grade) => {
  if (!grade) return '#94A3B8';
  const g = grade.toUpperCase();
  if (g === 'A' || g === 'A+' || g === 'A1') return '#34C759';
  if (g === 'B' || g === 'B+' || g === 'B2' || g === 'B3') return '#14B8A6';
  if (g === 'C' || g === 'C4' || g === 'C5' || g === 'C6') return '#FF9500';
  return '#FF3B30';
};

const markPct = (obtained, total) => {
  if (!total || total === 0) return 0;
  return Math.round((obtained / total) * 100);
};

/** Groups flat progress records by subject name */
const groupBySubject = (records) => {
  const map = {};
  records.forEach((rec) => {
    const key = rec.subject_name || 'General';
    if (!map[key]) map[key] = [];
    map[key].push(rec);
  });
  return Object.entries(map).map(([title, data]) => ({ title, data }));
};

export default function ProgressScreen() {
  const { token } = useContext(AuthContext);
  const theme = useTheme();

  const [students, setStudents]               = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [sections, setSections]               = useState([]);
  const [loading, setLoading]                 = useState(true);

  // ── Load children ────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const dashData = await getParentDashboard();
        const list = dashData?.data?.students || dashData?.students || [];
        if (Array.isArray(list) && list.length > 0) {
          setStudents(list);
          setSelectedStudent(list[0]);
        }
      } catch (err) {
        console.log('Progress: load children error:', err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  // ── Load progress for selected child ────────────────────
  useEffect(() => {
    if (!selectedStudent) return;

    (async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `${API_URL}/progress/get_progress.php?student_id=${selectedStudent.id}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (res.ok) {
          const data = await res.json();
          setSections(groupBySubject(Array.isArray(data) ? data : []));
        } else {
          setSections([]);
        }
      } catch (err) {
        console.log('Progress fetch error:', err.message);
        setSections([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedStudent, token]);

  const getInitials = (name) => {
    if (!name) return '??';
    const parts = name.trim().split(' ');
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();
  };

  // ── Full screen loading ──────────────────────────────────
  if (loading && !selectedStudent) {
    return (
      <ThemedView style={styles.loadingFull}>
        <ActivityIndicator size="large" color="#6366F1" />
        <ThemedText style={styles.loadingText}>Loading academic records…</ThemedText>
      </ThemedView>
    );
  }

  // ── List Header ──────────────────────────────────────────
  const ListHeader = (
    <View style={styles.listHeader}>
      {/* Multi-child Selector */}
      {students.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.childChipsRow}
        >
          {students.map((child) => {
            const active = selectedStudent?.id === child.id;
            return (
              <TouchableOpacity
                key={child.id}
                onPress={() => setSelectedStudent(child)}
                style={[styles.childChip, active && styles.childChipActive]}
                activeOpacity={0.75}
              >
                <View style={[styles.chipAvatar, active && styles.chipAvatarActive]}>
                  <ThemedText
                    style={[styles.chipAvatarText, active && { color: '#fff' }]}
                  >
                    {getInitials(child.full_name)}
                  </ThemedText>
                </View>
                <ThemedText
                  style={[styles.chipLabel, active && styles.chipLabelActive]}
                  numberOfLines={1}
                >
                  {child.full_name.split(' ')[0]}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* Hero Card */}
      {selectedStudent && (
        <View style={styles.heroBanner}>
          <View style={styles.heroAvatar}>
            <ThemedText style={styles.heroAvatarText}>
              {getInitials(selectedStudent.full_name)}
            </ThemedText>
          </View>
          <View style={{ flex: 1 }}>
            <ThemedText style={styles.heroName} numberOfLines={1}>
              {selectedStudent.full_name}
            </ThemedText>
            <ThemedText style={styles.heroSub}>
              {selectedStudent.class_name} · Academic Report
            </ThemedText>
          </View>
          <View style={styles.heroIconBox}>
            <SymbolView tintColor="#6366F1" name="doc.text.fill" size={20} />
          </View>
        </View>
      )}

      {loading && (
        <ActivityIndicator size="small" color="#6366F1" style={{ marginTop: 12 }} />
      )}
    </View>
  );

  // ── Empty State ──────────────────────────────────────────
  const ListEmpty = !loading ? (
    <ThemedView type="backgroundElement" style={styles.emptyCard}>
      <SymbolView tintColor="#64748B" name="doc.text.magnifyingglass" size={38} />
      <ThemedText style={styles.emptyTitle}>No Assessment Records</ThemedText>
      <ThemedText style={styles.emptyText}>
        {selectedStudent
          ? `No exam or quiz marks recorded yet for ${selectedStudent.full_name}.`
          : 'No child linked to this account.'}
      </ThemedText>
    </ThemedView>
  ) : null;

  return (
    <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => (item.id ?? Math.random()).toString()}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={true}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}

        // ── Subject Section Header ────────────────────
        renderSectionHeader={({ section: { title, data } }) => {
          // Calculate subject average
          const avg =
            data.length > 0
              ? Math.round(
                  data.reduce(
                    (sum, r) => sum + markPct(r.marks_obtained, r.total_marks),
                    0
                  ) / data.length
                )
              : 0;
          const latestGrade = data[0]?.grade;

          return (
            <View style={[styles.subjectHeader, { backgroundColor: theme.surface }]}>
              <View style={[styles.subjectIconBox, { backgroundColor: gradeColor(latestGrade) + '20' }]}>
                <SymbolView
                  tintColor={gradeColor(latestGrade)}
                  name="books.vertical.fill"
                  size={14}
                />
              </View>
              <ThemedText style={styles.subjectHeaderText}>{title}</ThemedText>
              <View style={styles.subjectHeaderRight}>
                <ThemedText style={[styles.subjectAvg, { color: gradeColor(latestGrade) }]}>
                  {avg}% avg
                </ThemedText>
                {latestGrade && (
                  <View style={[styles.gradeBadge, { backgroundColor: gradeColor(latestGrade) + '20' }]}>
                    <ThemedText style={[styles.gradeBadgeText, { color: gradeColor(latestGrade) }]}>
                      {latestGrade}
                    </ThemedText>
                  </View>
                )}
              </View>
            </View>
          );
        }}

        // ── Grade Record Card ─────────────────────────
        renderItem={({ item }) => {
          const pct = markPct(item.marks_obtained, item.total_marks);
          const color = gradeColor(item.grade);

          return (
            <ThemedView type="backgroundElement" style={styles.recordCard}>
              {/* Left: Progress bar column */}
              <View style={styles.progressBarCol}>
                <View style={styles.progressBarTrack}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { height: `${pct}%`, backgroundColor: color },
                    ]}
                  />
                </View>
                <ThemedText style={[styles.progressPct, { color }]}>{pct}%</ThemedText>
              </View>

              {/* Center: Details */}
              <View style={{ flex: 1, gap: 5 }}>
                <ThemedText style={styles.assessmentName} numberOfLines={1}>
                  {item.assessment_name || 'Assessment'}
                </ThemedText>
                {item.assessment_date && (
                  <ThemedText style={styles.assessmentDate}>
                    {item.assessment_date}
                  </ThemedText>
                )}
                <ThemedText style={styles.scoreText}>
                  {item.marks_obtained} / {item.total_marks} marks
                </ThemedText>
                {item.remarks ? (
                  <ThemedText style={styles.remarksText} numberOfLines={2}>
                    "{item.remarks}"
                  </ThemedText>
                ) : null}
              </View>

              {/* Right: Grade + Chat */}
              <View style={styles.rightCol}>
                <View style={[styles.gradePill, { backgroundColor: color + '20' }]}>
                  <ThemedText style={[styles.gradePillText, { color }]}>
                    {item.grade || '—'}
                  </ThemedText>
                </View>

                {item.teacher_name && (
                  <>
                    <ThemedText style={styles.teacherName} numberOfLines={1}>
                      {item.teacher_name.split(' ')[0]}
                    </ThemedText>
                    <TouchableOpacity
                      style={styles.chatBtn}
                      onPress={() => router.push('/(parent)/messaging')}
                      activeOpacity={0.8}
                    >
                      <SymbolView
                        tintColor="#fff"
                        name="bubble.left.and.bubble.right.fill"
                        size={11}
                      />
                      <ThemedText style={styles.chatBtnText}>Chat</ThemedText>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </ThemedView>
          );
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 80 },

  // ── Loading ───────────────────────────────────────────
  loadingFull: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: '#64748B', fontSize: 13 },

  // ── List Header ───────────────────────────────────────
  listHeader: { gap: 14, paddingTop: 16, paddingBottom: 6 },

  childChipsRow: { gap: 10, paddingBottom: 4 },
  childChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#E2E8F0',
  },
  childChipActive: {
    borderColor: '#6366F150',
    backgroundColor: '#6366F110',
  },
  chipAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipAvatarActive: { backgroundColor: '#6366F1' },
  chipAvatarText: { fontSize: 9, fontWeight: '800', color: '#64748B' },
  chipLabel: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  chipLabelActive: { color: '#6366F1', fontWeight: '700' },

  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#6366F110',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#6366F125',
  },
  heroAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#6366F125',
    borderWidth: 2,
    borderColor: '#6366F140',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroAvatarText: { color: '#6366F1', fontWeight: '800', fontSize: 14 },
  heroName: { fontSize: 16, fontWeight: '700' },
  heroSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  heroIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#6366F118',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Subject Section Header ─────────────────────────────
  subjectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginTop: 8,
  },
  subjectIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subjectHeaderText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  subjectHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subjectAvg: { fontSize: 11, fontWeight: '700' },
  gradeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  gradeBadgeText: { fontSize: 11, fontWeight: '800' },

  // ── Record Card ───────────────────────────────────────
  recordCard: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    alignItems: 'center',
  },
  progressBarCol: {
    width: 32,
    alignItems: 'center',
    gap: 4,
  },
  progressBarTrack: {
    width: 4,
    height: 50,
    backgroundColor: '#CBD5E1',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  progressBarFill: {
    width: '100%',
    borderRadius: 4,
  },
  progressPct: { fontSize: 10, fontWeight: '700' },

  assessmentName: { fontSize: 14, fontWeight: '700' },
  assessmentDate: { fontSize: 11, color: '#64748B' },
  scoreText: { fontSize: 12, color: '#64748B' },
  remarksText: { fontSize: 11, color: '#64748B', fontStyle: 'italic' },

  rightCol: { alignItems: 'center', gap: 6 },
  gradePill: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradePillText: { fontSize: 14, fontWeight: '800' },
  teacherName: { fontSize: 10, color: '#64748B', textAlign: 'center' },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#14B8A6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chatBtnText: { color: '#fff', fontSize: 10, fontWeight: '700' },

  // ── Empty ─────────────────────────────────────────────
  emptyCard: {
    borderRadius: 20,
    padding: 36,
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
});
