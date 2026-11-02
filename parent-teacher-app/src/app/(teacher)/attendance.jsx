// ============================================================
// Teacher Attendance Screen – Roll-Call Register
// Professional SectionList + Swipeable Attendance Gestures
// Design: Clean rounded cards, soft shadows, teal brand accents
// ============================================================

import React, { useState, useEffect, useContext, useMemo } from 'react';
import {
  StyleSheet,
  SectionList,
  TouchableOpacity,
  View,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { AuthContext } from '@/context/AuthContext';
import { TeacherClassContext } from '@/context/TeacherClassContext';
import { ActiveClassSelector } from '@/components/ActiveClassSelector';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';
import { CustomLoader } from '@/components/CustomLoader';

const getInitials = (name) => {
  if (!name) return 'ST';
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

export default function MarkAttendanceScreen() {
  const { token } = useContext(AuthContext);
  const { selectedClass } = useContext(TeacherClassContext);
  const theme = useTheme();

  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'present', 'late', 'absent'
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [savingBatch, setSavingBatch] = useState(false);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().substring(0, 10));

  // 1. Fetch live student roster
  useEffect(() => {
    if (!selectedClass) return;

    const fetchRoster = async () => {
      if (students.length === 0) {
        setLoadingStudents(true);
      }
      try {
        const response = await fetch(
          `${API_URL}/attendance/get_students_by_class.php?class_id=${selectedClass.id}&date=${attendanceDate}`,
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data)) {
            setStudents(
              data.map((s) => ({
                ...s,
                status: s.today_status ? s.today_status.toLowerCase() : 'present',
                remarks: s.today_remarks || '',
              }))
            );
          }
        }
      } catch (err) {
        console.log('Failed to fetch class roster:', err.message);
      } finally {
        setLoadingStudents(false);
      }
    };

    fetchRoster();
  }, [selectedClass, attendanceDate, token]);

  const updateStatus = (studentId, status) => {
    setStudents((prev) =>
      prev.map((student) =>
        student.id === studentId ? { ...student, status } : student
      )
    );
  };

  const updateRemarks = (studentId, remarks) => {
    setStudents((prev) =>
      prev.map((student) =>
        student.id === studentId ? { ...student, remarks } : student
      )
    );
  };

  const markAllPresent = () => {
    setStudents((prev) =>
      prev.map((student) => ({ ...student, status: 'present' }))
    );
  };

  // Filter and group by alphabetical section
  const sections = useMemo(() => {
    let list = students;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          (s.full_name && s.full_name.toLowerCase().includes(q)) ||
          (s.admission_number && s.admission_number.toLowerCase().includes(q))
      );
    }

    if (statusFilter !== 'all') {
      list = list.filter((s) => s.status === statusFilter);
    }

    // Group alphabetically
    const groups = {};
    list.forEach((student) => {
      const firstLetter = (student.full_name || 'A')[0].toUpperCase();
      if (!groups[firstLetter]) {
        groups[firstLetter] = [];
      }
      groups[firstLetter].push(student);
    });

    return Object.keys(groups)
      .sort()
      .map((letter) => ({
        title: letter,
        data: groups[letter],
      }));
  }, [students, searchQuery, statusFilter]);

  // Batch Submit
  const submitBatchAttendance = async () => {
    if (!selectedClass || students.length === 0) {
      Alert.alert('Roll-Call Error', 'No active students to record attendance for.');
      return;
    }

    try {
      setSavingBatch(true);
      const payload = {
        class_id: selectedClass.id,
        attendance_date: attendanceDate,
        records: students.map((s) => ({
          student_id: s.id,
          status: s.status,
          remarks: s.remarks || null,
        })),
      };

      const response = await fetch(`${API_URL}/attendance/record_batch_attendance.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit batch roll-call');
      }

      const absentOrLateCount = students.filter((s) => s.status !== 'present').length;
      let alertMsg = `Saved roll-call for ${students.length} students in ${selectedClass.class_name}.`;
      if (absentOrLateCount > 0) {
        alertMsg += `\n\n📢 Parent alerts automatically sent for ${absentOrLateCount} student(s) marked Absent or Late.`;
      }

      Alert.alert('Roll-Call Saved Successfully', alertMsg);
    } catch (err) {
      Alert.alert('Submission Failed', err.message || 'Failed to save batch attendance.');
    } finally {
      setSavingBatch(false);
    }
  };

  // Metrics
  const presentCount = students.filter((s) => s.status === 'present').length;
  const lateCount = students.filter((s) => s.status === 'late').length;
  const absentCount = students.filter((s) => s.status === 'absent').length;
  const totalCount = students.length;

  // Swipe actions: Swipe right to mark Present, Swipe left to mark Absent
  const renderLeftActions = (item) => (
    <View style={[styles.swipeAction, { backgroundColor: '#34C759' }]}>
      <SymbolView tintColor="#ffffff" name="checkmark.circle.fill" size={24} />
      <ThemedText style={styles.swipeActionText}>Present</ThemedText>
    </View>
  );

  const renderRightActions = (item) => (
    <View style={[styles.swipeAction, { backgroundColor: '#FF3B30' }]}>
      <SymbolView tintColor="#ffffff" name="xmark.circle.fill" size={24} />
      <ThemedText style={styles.swipeActionText}>Absent</ThemedText>
    </View>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Stream Selector Header */}
        <View style={styles.topHeader}>
          <ActiveClassSelector title="ROLL-CALL REGISTER" />
        </View>

        {/* Metrics Row */}
        {!loadingStudents && students.length > 0 && (
          <View style={styles.metricsWrapper}>
            <View style={styles.statsRow}>
              <TouchableOpacity
                onPress={() => setStatusFilter('all')}
                style={[
                  styles.statCard,
                  { backgroundColor: theme.backgroundElement },
                  statusFilter === 'all' && styles.statCardActive,
                ]}
                activeOpacity={0.7}
              >
                <ThemedText type="subtitle" style={{ color: '#14B8A6' }}>{totalCount}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">Roster</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setStatusFilter(statusFilter === 'present' ? 'all' : 'present')}
                style={[
                  styles.statCard,
                  { backgroundColor: theme.backgroundElement },
                  statusFilter === 'present' && styles.statCardActive,
                ]}
                activeOpacity={0.7}
              >
                <ThemedText type="subtitle" style={{ color: '#34C759' }}>{presentCount}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">Present</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setStatusFilter(statusFilter === 'late' ? 'all' : 'late')}
                style={[
                  styles.statCard,
                  { backgroundColor: theme.backgroundElement },
                  statusFilter === 'late' && styles.statCardActive,
                ]}
                activeOpacity={0.7}
              >
                <ThemedText type="subtitle" style={{ color: '#FF9500' }}>{lateCount}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">Late</ThemedText>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setStatusFilter(statusFilter === 'absent' ? 'all' : 'absent')}
                style={[
                  styles.statCard,
                  { backgroundColor: theme.backgroundElement },
                  statusFilter === 'absent' && styles.statCardActive,
                ]}
                activeOpacity={0.7}
              >
                <ThemedText type="subtitle" style={{ color: '#FF3B30' }}>{absentCount}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">Absent</ThemedText>
              </TouchableOpacity>
            </View>

            {/* Quick Actions & Date Row */}
            <View style={styles.toolbarRow}>
              <TouchableOpacity
                onPress={markAllPresent}
                style={[styles.markAllBtn, { backgroundColor: '#34C75914' }]}
                activeOpacity={0.7}
              >
                <SymbolView tintColor="#34C759" name="checkmark.circle.fill" size={16} />
                <ThemedText type="smallBold" style={{ color: '#34C759' }}>Mark All Present</ThemedText>
              </TouchableOpacity>

              <View style={[styles.dateChip, { backgroundColor: theme.backgroundElement }]}>
                <SymbolView tintColor="#14B8A6" name="calendar" size={14} />
                <ThemedText type="small" themeColor="textSecondary">{attendanceDate}</ThemedText>
              </View>
            </View>

            {/* Search Input Bar */}
            <View style={[styles.searchBox, { backgroundColor: theme.backgroundElement }]}>
              <SymbolView tintColor={theme.textSecondary} name="magnifyingglass" size={16} />
              <TextInput
                style={[styles.searchInput, { color: theme.text }]}
                placeholder="Search student or admission #..."
                placeholderTextColor={theme.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <SymbolView tintColor={theme.textSecondary} name="xmark.circle.fill" size={16} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Main Content: SectionList with Swipeable Rows */}
        {loadingStudents ? (
          <CustomLoader message="Loading class register..." />
        ) : students.length === 0 ? (
          <ThemedView type="backgroundElement" style={styles.emptyCard}>
            <SymbolView tintColor={theme.textSecondary} name="person.slash" size={40} />
            <ThemedText type="smallBold" style={{ marginTop: 10, fontSize: 16 }}>No Students Enrolled</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center', marginTop: 4 }}>
              No students enrolled in {selectedClass?.class_name || 'this class stream'} yet.
            </ThemedText>
          </ThemedView>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section: { title, data } }) => (
              <View style={styles.sectionHeaderRow}>
                <View style={styles.sectionBadge}>
                  <ThemedText style={styles.sectionBadgeText}>{title}</ThemedText>
                </View>
                <ThemedText style={styles.sectionCountText}>{data.length} students</ThemedText>
              </View>
            )}
            renderItem={({ item }) => (
              <Swipeable
                renderLeftActions={() => renderLeftActions(item)}
                renderRightActions={() => renderRightActions(item)}
                onSwipeableOpen={(direction) => updateStatus(item.id, direction === 'left' ? 'present' : 'absent')}
                friction={2}
              >
                <ThemedView type="backgroundElement" style={styles.studentCard}>
                  {/* Top: Avatar, Name, Admission, Gender */}
                  <View style={styles.cardHeader}>
                    <View style={styles.avatarCircle}>
                      <ThemedText style={styles.avatarText}>{getInitials(item.full_name)}</ThemedText>
                    </View>
                    <View style={styles.studentDetails}>
                      <ThemedText type="smallBold" style={styles.studentName}>
                        {item.full_name}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        Adm: {item.admission_number || `#${item.id}`} • {item.gender ? item.gender.toUpperCase() : 'STUDENT'}
                      </ThemedText>
                    </View>
                  </View>

                  {/* Status Toggle Buttons */}
                  <View style={styles.statusButtonsRow}>
                    {[
                      { key: 'present', label: 'Present', color: '#34C759', icon: 'checkmark.circle.fill' },
                      { key: 'late',    label: 'Late',    color: '#FF9500', icon: 'clock.fill' },
                      { key: 'absent',  label: 'Absent',  color: '#FF3B30', icon: 'xmark.circle.fill' },
                    ].map((btn) => {
                      const isActive = item.status === btn.key;
                      return (
                        <TouchableOpacity
                          key={btn.key}
                          onPress={() => updateStatus(item.id, btn.key)}
                          activeOpacity={0.7}
                          style={[
                            styles.statusBtn,
                            isActive
                              ? { backgroundColor: btn.color }
                              : { backgroundColor: theme.backgroundSelected },
                          ]}
                        >
                          <SymbolView
                            name={btn.icon}
                            size={14}
                            tintColor={isActive ? '#FFFFFF' : btn.color}
                          />
                          <ThemedText
                            style={[
                              styles.statusBtnText,
                              { color: isActive ? '#FFFFFF' : theme.text },
                            ]}
                          >
                            {btn.label}
                          </ThemedText>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Optional Remarks input */}
                  <TextInput
                    style={[styles.remarksInput, { color: theme.text, backgroundColor: theme.backgroundSelected }]}
                    placeholder="Note (e.g. sick bay, excused)..."
                    placeholderTextColor={theme.textSecondary}
                    value={item.remarks}
                    onChangeText={(txt) => updateRemarks(item.id, txt)}
                  />
                </ThemedView>
              </Swipeable>
            )}
          />
        )}

        {/* Submit Floating Bottom Bar */}
        {!loadingStudents && students.length > 0 && (
          <View style={[styles.bottomBar, { backgroundColor: theme.surface, borderTopColor: theme.backgroundElement }]}>
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={submitBatchAttendance}
              disabled={savingBatch}
              activeOpacity={0.8}
            >
              {savingBatch ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <SymbolView tintColor="#ffffff" name="checkmark.seal.fill" size={18} />
                  <ThemedText style={styles.submitBtnText}>
                    Save Roll-Call ({students.length} Students)
                  </ThemedText>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ThemedView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topHeader: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  metricsWrapper: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 14,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  statCardActive: {
    borderColor: '#14B8A6',
    borderWidth: 1.5,
  },
  toolbarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
    borderColor: '#34C75940',
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 6,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingBottom: 90,
    paddingTop: Spacing.two,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 8,
  },
  sectionBadge: {
    backgroundColor: '#14B8A618',
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionBadgeText: {
    color: '#14B8A6',
    fontWeight: '800',
    fontSize: 13,
  },
  sectionCountText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  studentCard: {
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    gap: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#14B8A620',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#14B8A6',
    fontWeight: '800',
    fontSize: 13,
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 12,
  },
  statusBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  remarksInput: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
  },
  swipeAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    borderRadius: 16,
    marginBottom: 10,
    gap: 4,
  },
  swipeActionText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyCard: {
    margin: Spacing.four,
    padding: Spacing.four,
    borderRadius: 18,
    alignItems: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Spacing.three,
    borderTopWidth: 1,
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
    fontSize: 15,
  },
});
