// ============================================================
// Parent Attendance Screen – Premium SectionList Design
// Groups records by month. Styled to match app design language.
// ============================================================

import React, { useState, useEffect, useContext } from 'react';
import {
  StyleSheet,
  SectionList,
  ActivityIndicator,
  View,
  TouchableOpacity,
  ScrollView,
  Animated,
} from 'react-native';
import { AuthContext } from '@/context/AuthContext';
import { getParentDashboard } from '@/services/parent';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

// ── Helpers ────────────────────────────────────────────────
const STATUS_META = {
  present: { color: '#34C759', icon: 'checkmark.circle.fill', label: 'Present' },
  late:    { color: '#FF9500', icon: 'clock.fill',             label: 'Late'    },
  absent:  { color: '#FF3B30', icon: 'xmark.circle.fill',      label: 'Absent'  },
};

const getStatusMeta = (status) =>
  STATUS_META[status?.toLowerCase()] ?? {
    color: '#64748B',
    icon: 'questionmark.circle',
    label: status ?? 'Unknown',
  };

/** Groups a flat array of records into [{title: 'Month Year', data: [...]}] */
const groupByMonth = (records) => {
  const map = {};
  records.forEach((rec) => {
    const d = new Date(rec.attendance_date);
    const key = isNaN(d)
      ? 'Unknown Date'
      : d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    if (!map[key]) map[key] = [];
    map[key].push(rec);
  });

  return Object.entries(map).map(([title, data]) => ({ title, data }));
};

export default function AttendanceScreen() {
  const { token } = useContext(AuthContext);
  const theme = useTheme();

  const [students, setStudents]             = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [sections, setSections]             = useState([]);
  const [loading, setLoading]               = useState(true);

  // Summary counts
  const [summary, setSummary] = useState({ present: 0, late: 0, absent: 0, total: 0 });

  // 1. Fetch linked children from dashboard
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
        console.log('Attendance: failed to load children:', err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  // 2. Fetch attendance for selected child
  useEffect(() => {
    if (!selectedStudent) return;

    (async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `${API_URL}/attendance/get_attendance.php?student_id=${selectedStudent.id}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (res.ok) {
          const json = await res.json();
          const flat = Array.isArray(json.data ? json.data : json)
            ? (json.data || json)
            : [];

          // Compute summary
          const counts = { present: 0, late: 0, absent: 0, total: flat.length };
          flat.forEach((r) => {
            const k = r.status?.toLowerCase();
            if (k === 'present') counts.present++;
            else if (k === 'late') counts.late++;
            else if (k === 'absent') counts.absent++;
          });
          setSummary(counts);
          setSections(groupByMonth(flat));
        } else {
          setSections([]);
        }
      } catch (err) {
        console.log('Attendance fetch error:', err.message);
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

  // ── Swipeable right action (informational pill only) ──
  const renderRightActions = (item) => (
    <View style={styles.swipeAction}>
      <SymbolView
        name={getStatusMeta(item.status).icon}
        tintColor={getStatusMeta(item.status).color}
        size={20}
      />
      <ThemedText
        style={[styles.swipeActionText, { color: getStatusMeta(item.status).color }]}
      >
        {getStatusMeta(item.status).label}
      </ThemedText>
    </View>
  );

  // ── Loading full screen ──────────────────────────────
  if (loading && !selectedStudent) {
    return (
      <ThemedView style={styles.loadingFull}>
        <ActivityIndicator size="large" color="#14B8A6" />
        <ThemedText style={styles.loadingText}>Loading attendance…</ThemedText>
      </ThemedView>
    );
  }

  // ── List Header ──────────────────────────────────────
  const ListHeader = (
    <View style={styles.listHeader}>
      {/* Multi-child Selector Chips */}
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

      {/* Selected Child Name & Class */}
      {selectedStudent && (
        <View style={styles.selectedChildRow}>
          <View style={styles.selectedChildAvatar}>
            <ThemedText style={styles.selectedChildAvatarText}>
              {getInitials(selectedStudent.full_name)}
            </ThemedText>
          </View>
          <View>
            <ThemedText style={styles.selectedChildName}>
              {selectedStudent.full_name}
            </ThemedText>
            <ThemedText style={styles.selectedChildSub}>
              {selectedStudent.class_name} · Attendance Log
            </ThemedText>
          </View>
        </View>
      )}

      {/* Summary Stats Row */}
      {summary.total > 0 && (
        <View style={styles.summaryRow}>
          <View style={[styles.summaryPill, { backgroundColor: '#34C75915' }]}>
            <View style={[styles.summaryDot, { backgroundColor: '#34C759' }]} />
            <ThemedText style={[styles.summaryPillText, { color: '#34C759' }]}>
              {summary.present} Present
            </ThemedText>
          </View>
          <View style={[styles.summaryPill, { backgroundColor: '#FF950015' }]}>
            <View style={[styles.summaryDot, { backgroundColor: '#FF9500' }]} />
            <ThemedText style={[styles.summaryPillText, { color: '#FF9500' }]}>
              {summary.late} Late
            </ThemedText>
          </View>
          <View style={[styles.summaryPill, { backgroundColor: '#FF3B3015' }]}>
            <View style={[styles.summaryDot, { backgroundColor: '#FF3B30' }]} />
            <ThemedText style={[styles.summaryPillText, { color: '#FF3B30' }]}>
              {summary.absent} Absent
            </ThemedText>
          </View>
        </View>
      )}

      {loading && (
        <ActivityIndicator
          size="small"
          color="#14B8A6"
          style={{ marginVertical: 20 }}
        />
      )}
    </View>
  );

  // ── Empty State ──────────────────────────────────────
  const ListEmpty = !loading ? (
    <ThemedView type="backgroundElement" style={styles.emptyCard}>
      <SymbolView tintColor="#64748B" name="calendar.badge.clock" size={38} />
      <ThemedText style={styles.emptyTitle}>No Attendance Records</ThemedText>
      <ThemedText style={styles.emptyText}>
        {selectedStudent
          ? `No daily logs recorded yet for ${selectedStudent.full_name}.`
          : 'No child linked to this account.'}
      </ThemedText>
    </ThemedView>
  ) : null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
        <SectionList
          sections={sections}
          keyExtractor={(item) => (item.id ?? Math.random()).toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={true}
          ListHeaderComponent={ListHeader}
          ListEmptyComponent={ListEmpty}

          // ── Month Section Header ──────────────────────
          renderSectionHeader={({ section: { title, data } }) => (
            <View style={[styles.monthHeader, { backgroundColor: theme.surface }]}>
              <View style={styles.monthHeaderLeft}>
                <SymbolView tintColor="#14B8A6" name="calendar" size={13} />
                <ThemedText style={styles.monthHeaderText}>{title}</ThemedText>
              </View>
              <ThemedText style={styles.monthHeaderCount}>
                {data.length} record{data.length !== 1 ? 's' : ''}
              </ThemedText>
            </View>
          )}

          // ── Attendance Row Card ───────────────────────
          renderItem={({ item }) => {
            const meta = getStatusMeta(item.status);
            const dateObj = new Date(item.attendance_date);
            const dayName = isNaN(dateObj)
              ? ''
              : dateObj.toLocaleDateString('en-US', { weekday: 'short' });
            const dayNum = isNaN(dateObj)
              ? item.attendance_date
              : dateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

            return (
              <Swipeable
                renderRightActions={() => renderRightActions(item)}
                overshootRight={false}
                friction={2}
              >
                <ThemedView type="backgroundElement" style={styles.recordCard}>
                  {/* Date Column */}
                  <View style={[styles.dateBox, { borderColor: meta.color + '40' }]}>
                    <ThemedText style={[styles.dateBoxDay, { color: meta.color }]}>
                      {dayName}
                    </ThemedText>
                    <ThemedText style={styles.dateBoxNum}>{dayNum}</ThemedText>
                  </View>

                  {/* Center Info */}
                  <View style={{ flex: 1, gap: 4 }}>
                    <ThemedText style={styles.recordClass} numberOfLines={1}>
                      {item.class_name || selectedStudent?.class_name || 'Class'}
                    </ThemedText>
                    {item.remarks ? (
                      <ThemedText style={styles.recordRemarks} numberOfLines={2}>
                        "{item.remarks}"
                      </ThemedText>
                    ) : null}
                    {item.recorded_by_name ? (
                      <ThemedText style={styles.recordedBy}>
                        Recorded by {item.recorded_by_name}
                      </ThemedText>
                    ) : null}
                  </View>

                  {/* Status Pill */}
                  <View style={[styles.statusPill, { backgroundColor: meta.color + '18' }]}>
                    <SymbolView tintColor={meta.color} name={meta.icon} size={14} />
                    <ThemedText style={[styles.statusPillText, { color: meta.color }]}>
                      {meta.label}
                    </ThemedText>
                  </View>
                </ThemedView>
              </Swipeable>
            );
          }}
        />
      </ThemedView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 80,
  },

  // ── Loading ──────────────────────────────────────────
  loadingFull: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: { color: '#64748B', fontSize: 13 },

  // ── List Header ──────────────────────────────────────
  listHeader: {
    gap: 14,
    paddingTop: 16,
    paddingBottom: 8,
  },

  // Child chips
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
    borderColor: '#14B8A650',
    backgroundColor: '#14B8A610',
  },
  chipAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipAvatarActive: { backgroundColor: '#14B8A6' },
  chipAvatarText: { fontSize: 9, fontWeight: '800', color: '#64748B' },
  chipLabel: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  chipLabelActive: { color: '#14B8A6', fontWeight: '700' },

  // Selected child info
  selectedChildRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#14B8A610',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#14B8A625',
  },
  selectedChildAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#14B8A622',
    borderWidth: 2,
    borderColor: '#14B8A640',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedChildAvatarText: { color: '#14B8A6', fontWeight: '800', fontSize: 14 },
  selectedChildName: { fontSize: 15, fontWeight: '700' },
  selectedChildSub: { fontSize: 12, color: '#64748B', marginTop: 2 },

  // Summary pills
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  summaryDot: { width: 7, height: 7, borderRadius: 4 },
  summaryPillText: { fontSize: 12, fontWeight: '700' },

  // ── Section (Month) Header ───────────────────────────
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginTop: 6,
  },
  monthHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  monthHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#14B8A6',
  },
  monthHeaderCount: { fontSize: 11, color: '#64748B' },

  // ── Attendance Record Card ────────────────────────────
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  dateBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 2,
  },
  dateBoxDay: { fontSize: 10, fontWeight: '700' },
  dateBoxNum: { fontSize: 13, fontWeight: '800' },
  recordClass: { fontSize: 14, fontWeight: '700' },
  recordRemarks: { fontSize: 12, color: '#64748B', fontStyle: 'italic' },
  recordedBy: { fontSize: 11, color: '#64748B' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusPillText: { fontSize: 11, fontWeight: '700' },

  // ── Swipe Action ─────────────────────────────────────
  swipeAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    gap: 4,
    marginBottom: 8,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
  },
  swipeActionText: { fontSize: 11, fontWeight: '700' },

  // ── Empty State ───────────────────────────────────────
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
