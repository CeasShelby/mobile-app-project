

import React, { useContext, useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  View,
  ActivityIndicator,
  RefreshControl,
  Image,
  Animated,
  Dimensions,
} from 'react-native';
import { AuthContext } from '@/context/AuthContext';
import { getParentDashboard } from '@/services/parent';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { SymbolView } from 'expo-symbols';
import { useSync } from '@/context/SyncContext';
import { useRouter } from 'expo-router';
import { NotificationCenterModal } from '@/components/NotificationCenterModal';
import { ProfileEditModal } from '@/components/ProfileEditModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ParentDashboard() {
  const { user, logout } = useContext(AuthContext);
  const { unreadCounts } = useSync();
  const router = useRouter();
  const theme = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [selectedStudentIndex, setSelectedStudentIndex] = useState(0);
  const [expandedStudentId, setExpandedStudentId] = useState(null);
  const [error, setError] = useState(null);
  const [data, setData] = useState({
    parent_name: user?.full_name || 'Parent',
    students: [],
    announcements: [],
  });

  // Fade-in animation on load
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  const loadDashboardData = async (isRefreshing = false) => {
    if (isRefreshing) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const res = await getParentDashboard();
      const payload = res?.data || res;
      if (payload && Array.isArray(payload.students)) {
        setData(payload);
      }
    } catch (err) {
      console.log('Parent dashboard fetch error:', err.message);
      setError(err.message || 'Unable to connect to backend server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
      // Animate content in
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]).start();
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const getInitials = (name) => {
    if (!name) return 'ST';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const getAttendanceColor = (pct) => {
    if (pct >= 90) return '#34C759';
    if (pct >= 75) return '#FF9500';
    return '#FF3B30';
  };

  const getGradeColor = (grade) => {
    if (!grade) return '#8B5CF6';
    const g = grade.toUpperCase();
    if (g === 'A' || g === 'A+') return '#34C759';
    if (g === 'B' || g === 'B+') return '#14B8A6';
    if (g === 'C') return '#FF9500';
    return '#FF3B30';
  };

  const activeStudent =
    data.students[selectedStudentIndex] || data.students[0];
  const latestGrade =
    activeStudent?.recent_grades?.length > 0
      ? activeStudent.recent_grades[0]
      : null;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDashboardData(true)}
          tintColor="#14B8A6"
          colors={['#14B8A6']}
        />
      }
    >
      <View style={styles.container}>

        {/* ─── HERO HEADER CARD ─── */}
        <ThemedView type="backgroundElement" style={styles.heroCard}>
          {/* Top row: brand + actions */}
          <View style={styles.heroTopRow}>
            <View style={styles.brandRow}>
              <Image
                source={require('@/assets/images/app-logo.png')}
                style={styles.brandLogo}
                resizeMode="contain"
              />
              <View style={styles.portalPill}>
                <ThemedText style={styles.portalPillText}>Parent Portal</ThemedText>
              </View>
            </View>

            <View style={styles.heroActions}>
              <TouchableOpacity
                onPress={() => setShowProfileModal(true)}
                style={[styles.iconBtn, { backgroundColor: '#14B8A615' }]}
                activeOpacity={0.7}
              >
                <SymbolView tintColor="#14B8A6" name="person.crop.circle" size={19} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowNotifModal(true)}
                style={[styles.iconBtn, { backgroundColor: '#6366F115' }]}
                activeOpacity={0.7}
              >
                <SymbolView tintColor="#6366F1" name="bell.fill" size={19} />
                {unreadCounts?.total_unread > 0 && (
                  <View style={styles.badgeDot}>
                    <ThemedText style={styles.badgeDotText}>
                      {unreadCounts.total_unread > 99 ? '99+' : unreadCounts.total_unread}
                    </ThemedText>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={logout}
                style={[styles.iconBtn, { backgroundColor: '#FF3B3015' }]}
                activeOpacity={0.7}
              >
                <SymbolView tintColor="#FF3B30" name="power" size={19} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Greeting row */}
          <View style={styles.greetingRow}>
            <View style={styles.greetingAvatar}>
              <ThemedText style={styles.greetingAvatarText}>
                {getInitials(data.parent_name || user?.full_name)}
              </ThemedText>
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.greetingHello}>
                {getGreeting()},
              </ThemedText>
              <ThemedText style={styles.greetingName} numberOfLines={1}>
                {data.parent_name || user?.full_name || 'Parent'}
              </ThemedText>
              <View style={styles.greetingMeta}>
                <View style={styles.activeDot} />
                <ThemedText style={styles.greetingMetaText}>
                  {data.students.length} Linked{' '}
                  {data.students.length === 1 ? 'Child' : 'Children'}
                </ThemedText>
              </View>
            </View>
          </View>
        </ThemedView>

        {/* Modals */}
        <NotificationCenterModal
          visible={showNotifModal}
          onClose={() => setShowNotifModal(false)}
        />
        <ProfileEditModal
          visible={showProfileModal}
          onClose={() => setShowProfileModal(false)}
        />

        {/* ─── LOADING STATE ─── */}
        {loading && !refreshing && (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#14B8A6" />
            <ThemedText style={styles.loadingText}>
              Loading your dashboard…
            </ThemedText>
          </View>
        )}

        {/* ─── ERROR BANNER ─── */}
        {error && (
          <View style={styles.errorBanner}>
            <SymbolView tintColor="#FF3B30" name="exclamationmark.triangle.fill" size={18} />
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.errorTitle}>Connection Notice</ThemedText>
              <ThemedText style={styles.errorText}>{error}</ThemedText>
            </View>
            {error.toLowerCase().includes('session') || error.toLowerCase().includes('log in') || error.toLowerCase().includes('expired') ? (
              <TouchableOpacity onPress={logout} style={[styles.retryBtn, { backgroundColor: '#FF3B3018' }]}>
                <ThemedText style={[styles.retryBtnText, { color: '#FF3B30' }]}>Log In</ThemedText>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => loadDashboardData()} style={styles.retryBtn}>
                <ThemedText style={styles.retryBtnText}>Retry</ThemedText>
              </TouchableOpacity>
            )}
          </View>
        )}

        {!loading && (
          <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>

            {/* ─── CHILD QUICK STATS (if students exist) ─── */}
            {data.students.length > 0 && (
              <>
                {/* Section Header */}
                <View style={styles.sectionHeaderRow}>
                  <ThemedText style={styles.sectionLabel}>MY CHILDREN</ThemedText>
                  <TouchableOpacity
                    onPress={() => router.push('/(parent)/student-profile')}
                    activeOpacity={0.7}
                  >
                    <ThemedText style={styles.sectionViewAll}>View All →</ThemedText>
                  </TouchableOpacity>
                </View>

                {/* Horizontal Child Selector Pills */}
                {data.students.length > 1 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.childPillsRow}
                  >
                    {data.students.map((st, idx) => (
                      <TouchableOpacity
                        key={st.id}
                        onPress={() => setSelectedStudentIndex(idx)}
                        style={[
                          styles.childPill,
                          selectedStudentIndex === idx && styles.childPillActive,
                        ]}
                        activeOpacity={0.75}
                      >
                        <View style={[
                          styles.childPillAvatar,
                          selectedStudentIndex === idx && styles.childPillAvatarActive,
                        ]}>
                          <ThemedText style={[
                            styles.childPillAvatarText,
                            selectedStudentIndex === idx && { color: '#fff' },
                          ]}>
                            {getInitials(st.full_name)}
                          </ThemedText>
                        </View>
                        <ThemedText style={[
                          styles.childPillName,
                          selectedStudentIndex === idx && styles.childPillNameActive,
                        ]} numberOfLines={1}>
                          {st.full_name.split(' ')[0]}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}

                {/* ─── ACTIVE CHILD QUICK METRICS ─── */}
                {activeStudent && (
                  <ThemedView type="backgroundElement" style={styles.activeChildCard}>
                    {/* Child header row */}
                    <View style={styles.activeChildHeader}>
                      <View style={styles.activeChildAvatar}>
                        <ThemedText style={styles.activeChildAvatarText}>
                          {getInitials(activeStudent.full_name)}
                        </ThemedText>
                      </View>
                      <View style={{ flex: 1 }}>
                        <ThemedText style={styles.activeChildName} numberOfLines={1}>
                          {activeStudent.full_name}
                        </ThemedText>
                        <View style={styles.activeChildMeta}>
                          <View style={styles.classBadge}>
                            <ThemedText style={styles.classBadgeText}>
                              {activeStudent.class_name}
                            </ThemedText>
                          </View>
                          {activeStudent.homeroom_teacher && (
                            <ThemedText style={styles.teacherText} numberOfLines={1}>
                              · {activeStudent.homeroom_teacher}
                            </ThemedText>
                          )}
                        </View>
                      </View>
                      <TouchableOpacity
                        onPress={() =>
                          router.push({
                            pathname: '/(parent)/student-profile',
                            params: { student_id: activeStudent.id },
                          })
                        }
                        style={styles.viewProfileBtn}
                        activeOpacity={0.7}
                      >
                        <ThemedText style={styles.viewProfileText}>Profile</ThemedText>
                        <SymbolView tintColor="#14B8A6" name="chevron.right" size={12} />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.metricsDivider} />

                    {/* 3 Metric Cards */}
                    <View style={styles.metricsRow}>
                      {/* Attendance */}
                      <TouchableOpacity
                        style={styles.metricCard}
                        onPress={() => router.push('/(parent)/attendance')}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.metricIconCircle, { backgroundColor: '#34C75918' }]}>
                          <SymbolView tintColor="#34C759" name="calendar.badge.clock" size={18} />
                        </View>
                        <ThemedText style={styles.metricLabel}>Attendance</ThemedText>
                        <ThemedText
                          style={[
                            styles.metricValue,
                            { color: getAttendanceColor(activeStudent.attendance.percentage) },
                          ]}
                        >
                          {activeStudent.attendance.percentage}%
                        </ThemedText>
                        <ThemedText style={styles.metricSub}>
                          {activeStudent.attendance.present_days}/
                          {activeStudent.attendance.total_days} days
                        </ThemedText>
                      </TouchableOpacity>

                      <View style={styles.metricsVertDivider} />

                      {/* Latest Result */}
                      <TouchableOpacity
                        style={styles.metricCard}
                        onPress={() => router.push('/(parent)/progress')}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.metricIconCircle, { backgroundColor: '#6366F118' }]}>
                          <SymbolView tintColor="#6366F1" name="rosette" size={18} />
                        </View>
                        <ThemedText style={styles.metricLabel}>Latest Result</ThemedText>
                        {latestGrade ? (
                          <>
                            <ThemedText
                              style={[
                                styles.metricValue,
                                { color: getGradeColor(latestGrade.grade) },
                              ]}
                            >
                              {latestGrade.grade} ({latestGrade.marks}%)
                            </ThemedText>
                            <ThemedText style={styles.metricSub} numberOfLines={1}>
                              {latestGrade.subject_name}
                            </ThemedText>
                          </>
                        ) : (
                          <ThemedText style={styles.metricSub}>No marks yet</ThemedText>
                        )}
                      </TouchableOpacity>

                      <View style={styles.metricsVertDivider} />

                      {/* Messages */}
                      <TouchableOpacity
                        style={styles.metricCard}
                        onPress={() => router.push('/(parent)/messaging')}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.metricIconCircle, { backgroundColor: '#FF950018' }]}>
                          <SymbolView
                            tintColor="#FF9500"
                            name="bubble.left.and.bubble.right.fill"
                            size={18}
                          />
                        </View>
                        <ThemedText style={styles.metricLabel}>Class Teacher</ThemedText>
                        <ThemedText style={styles.metricValue} numberOfLines={1}>
                          {activeStudent.homeroom_teacher?.split(' ')[0] || 'Teacher'}
                        </ThemedText>
                        <ThemedText style={styles.metricSub}>Tap to Chat →</ThemedText>
                      </TouchableOpacity>
                    </View>
                  </ThemedView>
                )}
              </>
            )}

            {/* ─── ALL STUDENTS ROSTER ─── */}
            <View style={styles.sectionHeaderRow}>
              <ThemedText style={styles.sectionLabel}>
                STUDENTS ({data.students.length})
              </ThemedText>
            </View>

            {data.students.length === 0 && !error ? (
              <ThemedView type="backgroundElement" style={styles.emptyCard}>
                <SymbolView
                  tintColor="#14B8A6"
                  name="person.crop.circle.badge.questionmark"
                  size={36}
                />
                <ThemedText style={styles.emptyTitle}>No Children Linked</ThemedText>
                <ThemedText style={styles.emptyText}>
                  No active student records are linked to your account yet. Please
                  contact the administration office.
                </ThemedText>
              </ThemedView>
            ) : (
              data.students.map((student) => {
                const isExpanded = expandedStudentId === student.id;
                const sLatestGrade =
                  student.recent_grades?.length > 0
                    ? student.recent_grades[0]
                    : null;

                return (
                  <ThemedView
                    key={student.id}
                    type="backgroundElement"
                    style={[
                      styles.studentCard,
                      isExpanded && styles.studentCardExpanded,
                    ]}
                  >
                    <TouchableOpacity
                      onPress={() =>
                        setExpandedStudentId(isExpanded ? null : student.id)
                      }
                      activeOpacity={0.75}
                      style={styles.studentCardHeader}
                    >
                      {/* Avatar */}
                      <View style={styles.studentAvatar}>
                        <ThemedText style={styles.studentAvatarText}>
                          {getInitials(student.full_name)}
                        </ThemedText>
                      </View>

                      {/* Info */}
                      <View style={{ flex: 1 }}>
                        <View style={styles.studentNameRow}>
                          <ThemedText style={styles.studentName} numberOfLines={1}>
                            {student.full_name}
                          </ThemedText>
                          <View style={styles.classChip}>
                            <ThemedText style={styles.classChipText}>
                              {student.class_name}
                            </ThemedText>
                          </View>
                        </View>
                        {!isExpanded && (
                          <View style={styles.studentQuickMeta}>
                            <ThemedText
                              style={[
                                styles.studentMetaItem,
                                { color: getAttendanceColor(student.attendance.percentage) },
                              ]}
                            >
                              ✓ {student.attendance.percentage}%
                            </ThemedText>
                            <ThemedText style={styles.studentMetaDot}> · </ThemedText>
                            <ThemedText
                              style={[
                                styles.studentMetaItem,
                                {
                                  color: sLatestGrade
                                    ? getGradeColor(sLatestGrade.grade)
                                    : '#94A3B8',
                                },
                              ]}
                            >
                              🏆{' '}
                              {sLatestGrade
                                ? `${sLatestGrade.grade} (${sLatestGrade.marks}%)`
                                : 'No Marks'}
                            </ThemedText>
                          </View>
                        )}
                      </View>

                      {/* Chevron */}
                      <SymbolView
                        name={isExpanded ? 'chevron.up.circle.fill' : 'chevron.down.circle.fill'}
                        tintColor="#14B8A6"
                        size={22}
                      />
                    </TouchableOpacity>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <View style={styles.expandedBody}>
                        <View style={styles.expandDivider} />

                        <View style={styles.expandMetaRow}>
                          <View style={styles.expandMetaItem}>
                            <ThemedText style={styles.expandMetaLabel}>Admission No.</ThemedText>
                            <ThemedText style={styles.expandMetaValue}>
                              {student.admission_number}
                            </ThemedText>
                          </View>
                          <View style={styles.expandMetaItem}>
                            <ThemedText style={styles.expandMetaLabel}>Class Teacher</ThemedText>
                            <ThemedText style={styles.expandMetaValue} numberOfLines={1}>
                              {student.homeroom_teacher || '—'}
                            </ThemedText>
                          </View>
                        </View>

                        <View style={styles.expandStatsRow}>
                          <View style={styles.expandStatBox}>
                            <ThemedText style={styles.expandStatLabel}>Attendance</ThemedText>
                            <ThemedText
                              style={[
                                styles.expandStatValue,
                                { color: getAttendanceColor(student.attendance.percentage) },
                              ]}
                            >
                              {student.attendance.percentage}%
                            </ThemedText>
                            <ThemedText style={styles.expandStatSub}>
                              {student.attendance.present_days}/
                              {student.attendance.total_days} days
                            </ThemedText>
                          </View>

                          <View style={styles.expandStatDivider} />

                          <View style={styles.expandStatBox}>
                            <ThemedText style={styles.expandStatLabel}>Latest Result</ThemedText>
                            {sLatestGrade ? (
                              <>
                                <ThemedText
                                  style={[
                                    styles.expandStatValue,
                                    { color: getGradeColor(sLatestGrade.grade) },
                                  ]}
                                >
                                  {sLatestGrade.grade} ({sLatestGrade.marks}%)
                                </ThemedText>
                                <ThemedText
                                  style={styles.expandStatSub}
                                  numberOfLines={1}
                                >
                                  {sLatestGrade.subject_name}
                                </ThemedText>
                              </>
                            ) : (
                              <ThemedText style={styles.expandStatSub}>
                                No marks logged
                              </ThemedText>
                            )}
                          </View>
                        </View>

                        <View style={styles.expandDivider} />

                        <TouchableOpacity
                          style={styles.viewFullProfileBtn}
                          activeOpacity={0.75}
                          onPress={() =>
                            router.push({
                              pathname: '/(parent)/student-profile',
                              params: { student_id: student.id },
                            })
                          }
                        >
                          <SymbolView tintColor="#14B8A6" name="person.text.rectangle" size={16} />
                          <ThemedText style={styles.viewFullProfileText}>
                            View Full Profile &amp; History →
                          </ThemedText>
                        </TouchableOpacity>
                      </View>
                    )}
                  </ThemedView>
                );
              })
            )}

            {/* ─── ANNOUNCEMENTS ─── */}
            {data.announcements && data.announcements.length > 0 && (
              <>
                <View style={styles.sectionHeaderRow}>
                  <ThemedText style={styles.sectionLabel}>SCHOOL ANNOUNCEMENTS</ThemedText>
                  <TouchableOpacity
                    onPress={() => router.push('/(parent)/notifications')}
                    activeOpacity={0.7}
                  >
                    <ThemedText style={styles.sectionViewAll}>View All →</ThemedText>
                  </TouchableOpacity>
                </View>

                {data.announcements.map((ann) => (
                  <ThemedView
                    key={ann.id}
                    type="backgroundElement"
                    style={styles.announcementCard}
                  >
                    <View style={styles.announcementLeft}>
                      <View style={styles.announcementIconBox}>
                        <SymbolView tintColor="#14B8A6" name="megaphone.fill" size={16} />
                      </View>
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <ThemedText style={styles.announcementTitle} numberOfLines={2}>
                        {ann.title}
                      </ThemedText>
                      <ThemedText style={styles.announcementBody} numberOfLines={2}>
                        {ann.content}
                      </ThemedText>
                      <ThemedText style={styles.announcementMeta}>
                        {ann.author_name} ·{' '}
                        {new Date(ann.created_at).toLocaleDateString()}
                      </ThemedText>
                    </View>
                  </ThemedView>
                ))}
              </>
            )}

            {/* ─── NAVIGATION TIP CARD ─── */}
            <View style={styles.navTipCard}>
              <SymbolView tintColor="#6366F1" name="info.circle.fill" size={18} />
              <ThemedText style={styles.navTipText}>
                Use the tabs below to view full attendance logs, academic progress
                reports, and to chat with teachers.
              </ThemedText>
            </View>

            <View style={{ height: 40 }} />
          </Animated.View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  container: {
    padding: 16,
    gap: 14,
    paddingBottom: 80,
  },

  // ── Hero Card ──────────────────────────────────────────
  heroCard: {
    borderRadius: 22,
    padding: 18,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#14B8A615',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandLogo: { width: 36, height: 36, borderRadius: 10 },
  portalPill: {
    backgroundColor: '#14B8A618',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  portalPillText: {
    color: '#14B8A6',
    fontWeight: '700',
    fontSize: 11,
    letterSpacing: 0.3,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: '#FF3B30',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeDotText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
    includeFontPadding: false,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  greetingAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#14B8A622',
    borderWidth: 2,
    borderColor: '#14B8A640',
    justifyContent: 'center',
    alignItems: 'center',
  },
  greetingAvatarText: {
    color: '#14B8A6',
    fontWeight: '800',
    fontSize: 18,
  },
  greetingHello: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  greetingName: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  greetingMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#34C759',
  },
  greetingMetaText: {
    fontSize: 12,
    color: '#64748B',
  },

  // ── Loading & Error ──────────────────────────────────
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 13,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F0',
    borderRadius: 14,
    padding: 14,
    gap: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  errorTitle: {
    color: '#D32F2F',
    fontWeight: '700',
    fontSize: 13,
  },
  errorText: {
    color: '#C62828',
    fontSize: 12,
    marginTop: 2,
  },
  retryBtn: {
    backgroundColor: '#FF3B3015',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#FF3B30',
    fontWeight: '700',
    fontSize: 12,
  },

  // ── Section Headers ──────────────────────────────────
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 2,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#64748B',
  },
  sectionViewAll: {
    fontSize: 12,
    fontWeight: '700',
    color: '#14B8A6',
  },

  // ── Child Selector Pills ──────────────────────────────
  childPillsRow: {
    gap: 10,
    paddingBottom: 4,
    paddingHorizontal: 2,
  },
  childPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#CBD5E1',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  childPillActive: {
    backgroundColor: '#14B8A610',
    borderColor: '#14B8A650',
  },
  childPillAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  childPillAvatarActive: { backgroundColor: '#14B8A6' },
  childPillAvatarText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
  },
  childPillName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  childPillNameActive: { color: '#14B8A6', fontWeight: '700' },

  // ── Active Child Card ────────────────────────────────
  activeChildCard: {
    borderRadius: 20,
    padding: 18,
    gap: 14,
    shadowColor: '#14B8A6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#14B8A620',
  },
  activeChildHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  activeChildAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#14B8A620',
    borderWidth: 2.5,
    borderColor: '#14B8A640',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeChildAvatarText: {
    color: '#14B8A6',
    fontWeight: '800',
    fontSize: 16,
  },
  activeChildName: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  activeChildMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  classBadge: {
    backgroundColor: '#14B8A618',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  classBadgeText: {
    color: '#14B8A6',
    fontWeight: '700',
    fontSize: 10,
  },
  teacherText: {
    fontSize: 11,
    color: '#64748B',
  },
  viewProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#14B8A612',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  viewProfileText: {
    color: '#14B8A6',
    fontWeight: '700',
    fontSize: 12,
  },
  metricsDivider: {
    height: 1,
    backgroundColor: '#CBD5E1',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  metricCard: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  metricIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  metricSub: {
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
  },
  metricsVertDivider: {
    width: 1,
    backgroundColor: '#CBD5E1',
    marginVertical: 4,
  },

  // ── Student Roster Cards ─────────────────────────────
  studentCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  studentCardExpanded: {
    borderColor: '#14B8A640',
    borderWidth: 1.5,
  },
  studentCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  studentAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#14B8A620',
    borderWidth: 2,
    borderColor: '#14B8A630',
    justifyContent: 'center',
    alignItems: 'center',
  },
  studentAvatarText: {
    color: '#14B8A6',
    fontWeight: '800',
    fontSize: 15,
  },
  studentNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  studentName: {
    fontSize: 15,
    fontWeight: '700',
  },
  classChip: {
    backgroundColor: '#6366F118',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  classChipText: {
    color: '#6366F1',
    fontWeight: '700',
    fontSize: 10,
  },
  studentQuickMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  studentMetaItem: {
    fontSize: 11,
    fontWeight: '700',
  },
  studentMetaDot: {
    fontSize: 11,
    color: '#64748B',
  },

  // Expanded student body
  expandedBody: { paddingHorizontal: 16, paddingBottom: 16 },
  expandDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 12,
  },
  expandMetaRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 12,
  },
  expandMetaItem: { gap: 2 },
  expandMetaLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  expandMetaValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  expandStatsRow: {
    flexDirection: 'row',
    backgroundColor: '#e2e8f012',
    borderRadius: 14,
    padding: 12,
  },
  expandStatBox: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  expandStatDivider: {
    width: 1,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 8,
  },
  expandStatLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  expandStatValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  expandStatSub: {
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
  },
  viewFullProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#14B8A612',
    borderRadius: 12,
    paddingVertical: 11,
  },
  viewFullProfileText: {
    color: '#14B8A6',
    fontWeight: '700',
    fontSize: 13,
  },

  // ── Empty State ───────────────────────────────────────
  emptyCard: {
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },

  // ── Announcement Cards ───────────────────────────────
  announcementCard: {
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#14B8A6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  announcementLeft: {
    paddingTop: 2,
  },
  announcementIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#14B8A618',
    justifyContent: 'center',
    alignItems: 'center',
  },
  announcementTitle: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  announcementBody: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
  },
  announcementMeta: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
  },

  // ── Nav Tip Card ─────────────────────────────────────
  navTipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#6366F110',
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
  },
  navTipText: {
    flex: 1,
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
  },
});
