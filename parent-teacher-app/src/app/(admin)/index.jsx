// ============================================================
// Admin Dashboard – Premium Design Hub
// Brand: Teal #14B8A6, Violet #6366F1, Amber #F59E0B, Blue #3B82F6
// Design: White floating cards, circular icon badges, stream accordion
// ============================================================

import React, { useContext, useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  Image,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { AuthContext } from '@/context/AuthContext';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';
import { useSync } from '@/context/SyncContext';
import { NotificationCenterModal } from '@/components/NotificationCenterModal';
import { ProfileEditModal } from '@/components/ProfileEditModal';
import { CustomLoader } from '@/components/CustomLoader';
import { QuickActionGrid } from '@/components/QuickActionGrid';

export default function AdminDashboard() {
  const { user, token, logout } = useContext(AuthContext);
  const { unreadCounts } = useSync();
  const router = useRouter();
  const theme = useTheme();

  const [metrics, setMetrics] = useState({
    total_classes: 0,
    total_students: 0,
    total_teachers: 0,
    total_parents: 0,
    total_staff: 0,
  });

  const [classesList, setClassesList] = useState([]);
  const [teachersList, setTeachersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedClassId, setExpandedClassId] = useState(null);

  // Form State for creating stream
  const [className, setClassName] = useState('');
  const [classLevel, setClassLevel] = useState("O'Level (S1-S4)");
  const [academicYear, setAcademicYear] = useState('2026');
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  const ugandanPresets = [
    { label: 'Senior 1 (S1)', level: "O'Level (S1-S4)" },
    { label: 'Senior 2 (S2)', level: "O'Level (S1-S4)" },
    { label: 'Senior 3 (S3)', level: "O'Level (S1-S4)" },
    { label: 'Senior 4 (S4)', level: "O'Level (S1-S4)" },
    { label: 'Senior 5 Arts (S5)', level: "A'Level (S5-S6)" },
    { label: 'Senior 5 Science (S5)', level: "A'Level (S5-S6)" },
    { label: 'Senior 6 Arts (S6)', level: "A'Level (S5-S6)" },
    { label: 'Senior 6 Science (S6)', level: "A'Level (S5-S6)" },
  ];

  const fetchOverview = async (isManualRefresh = false) => {
    if (!token) return;
    try {
      if (isManualRefresh) setRefreshing(true);
      else if (classesList.length === 0) setLoading(true);

      const authHeader = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const [oRes, cRes, tRes] = await Promise.all([
        fetch(`${API_URL}/admin/get_overview.php`, { headers: authHeader }),
        fetch(`${API_URL}/admin/manage_classes.php`, { headers: authHeader }),
        fetch(`${API_URL}/admin/manage_teachers.php`, { headers: authHeader }),
      ]);

      const oText = await oRes.text();
      try {
        const oData = JSON.parse(oText);
        if (oData && oData.metrics) setMetrics(oData.metrics);
      } catch (e) {}

      const cText = await cRes.text();
      try {
        const cData = JSON.parse(cText);
        if (Array.isArray(cData)) setClassesList(cData);
      } catch (e) {}

      const tText = await tRes.text();
      try {
        const tData = JSON.parse(tText);
        if (Array.isArray(tData)) setTeachersList(tData);
      } catch (e) {}
    } catch (err) {
      console.log('[Admin Dashboard] Fetch error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchOverview();
    }, [token])
  );

  useEffect(() => {
    if (token) fetchOverview();
  }, [token]);

  const handleDeleteClass = (classObj) => {
    Alert.alert(
      'Delete Class Stream',
      `Are you sure you want to remove ${classObj.class_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(`${API_URL}/admin/manage_classes.php?id=${classObj.id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
              });
              const data = await res.json();
              if (res.ok && data.success) {
                Alert.alert('Deleted', 'Class stream removed successfully.');
                fetchOverview();
              } else {
                Alert.alert('Error', data.error || 'Failed to delete class.');
              }
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  const handleCreateClass = async () => {
    if (!className.trim()) {
      Alert.alert('Validation Error', 'Please enter a class stream name.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        class_name: className.trim(),
        class_level: classLevel.trim(),
        academic_year: academicYear.trim(),
        teacher_id: selectedTeacher ? selectedTeacher.teacher_id : null,
      };

      const response = await fetch(`${API_URL}/admin/manage_classes.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create class');
      }

      Alert.alert('Stream Created', `Class stream "${className}" created successfully!`);
      setModalVisible(false);
      setClassName('');
      setSelectedTeacher(null);
      fetchOverview();
    } catch (err) {
      Alert.alert('Creation Error', err.message || 'Failed to create class stream.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleExpandClass = (id) => {
    setExpandedClassId((prev) => (prev === id ? null : id));
  };

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => fetchOverview(true)}
          tintColor="#14B8A6"
        />
      }
    >
      <View style={styles.container}>
        {/* Hero Card */}
        <ThemedView type="backgroundElement" style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.brandRow}>
              <Image
                source={require('@/assets/images/app-logo.png')}
                style={{ width: 38, height: 38, borderRadius: 10 }}
                resizeMode="contain"
              />
              <View style={[styles.portalTagPill, { backgroundColor: '#14B8A615' }]}>
                <ThemedText style={[styles.portalTagText, { color: '#14B8A6' }]}>
                  Admin Hub
                </ThemedText>
              </View>
            </View>

            <View style={styles.heroActionsRow}>
              <TouchableOpacity
                onPress={() => setShowProfileModal(true)}
                style={[styles.heroIconBtn, { backgroundColor: theme.backgroundSelected }]}
                activeOpacity={0.7}
              >
                <SymbolView tintColor="#14B8A6" name="person.crop.circle" size={18} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowNotifModal(true)}
                style={[styles.heroIconBtn, { backgroundColor: theme.backgroundSelected }]}
                activeOpacity={0.7}
              >
                <SymbolView tintColor="#14B8A6" name="bell.fill" size={18} />
                {unreadCounts?.total_unread > 0 && (
                  <View style={styles.heroBadgeDot}>
                    <ThemedText style={styles.heroBadgeText}>
                      {unreadCounts.total_unread > 99 ? '99+' : unreadCounts.total_unread}
                    </ThemedText>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={logout}
                style={[styles.heroIconBtn, { backgroundColor: '#FF3B3012' }]}
                activeOpacity={0.7}
              >
                <SymbolView tintColor="#FF3B30" name="power" size={18} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.heroGreetingBox}>
            <ThemedText style={styles.heroGreetingLabel}>Welcome Back,</ThemedText>
            <ThemedText style={styles.adminName}>
              {user?.full_name || 'System Administrator'}
            </ThemedText>
            <ThemedText style={styles.statusTag}>
              Campus Administration & Database Controller
            </ThemedText>
          </View>
        </ThemedView>

        <NotificationCenterModal
          visible={showNotifModal}
          onClose={() => setShowNotifModal(false)}
        />
        <ProfileEditModal
          visible={showProfileModal}
          onClose={() => setShowProfileModal(false)}
        />

        {/* Rapid Administration Tools */}
        <QuickActionGrid
          sectionTitle="Rapid Administration Tools"
          sectionIcon="shield.fill"
          items={[
            {
              title: 'Student Roster',
              icon: 'graduationcap.fill',
              color: '#3B82F6',
              onPress: () => router.push('/(admin)/students'),
            },
            {
              title: 'Staff Directory',
              icon: 'person.badge.key',
              color: '#6366F1',
              onPress: () => router.push('/(admin)/teachers'),
            },
            {
              title: 'Parent Portal',
              icon: 'person.2.fill',
              color: '#F59E0B',
              onPress: () => router.push('/(admin)/parents'),
            },
            {
              title: 'Post Bulletin',
              icon: 'megaphone.fill',
              color: '#14B8A6',
              onPress: () => router.push('/(admin)/notifications'),
            },
            {
              title: 'Create Stream',
              icon: 'plus.circle.fill',
              color: '#34C759',
              onPress: () => setModalVisible(true),
            },
            {
              title: 'System Notices',
              icon: 'bell.fill',
              color: '#FF3B30',
              badgeText: unreadCounts?.total_unread > 0 ? `${unreadCounts.total_unread}` : null,
              onPress: () => setShowNotifModal(true),
            },
          ]}
        />

        {/* System Metrics Cards */}
        <View style={styles.sectionHeaderRow}>
          <ThemedText style={styles.sectionHeaderTitle}>SYSTEM METRICS</ThemedText>
          <TouchableOpacity
            style={[styles.createClassBtn, { backgroundColor: '#14B8A6' }]}
            onPress={() => setModalVisible(true)}
            activeOpacity={0.8}
          >
            <SymbolView tintColor="#ffffff" name="plus.circle.fill" size={14} />
            <ThemedText style={styles.createClassBtnText}>New Stream</ThemedText>
          </TouchableOpacity>
        </View>

        {loading ? (
          <CustomLoader message="Syncing system metrics..." />
        ) : (
          <View style={styles.statsGrid}>
            <ThemedView type="backgroundElement" style={styles.statCard}>
              <View style={[styles.statIconCircle, { backgroundColor: '#14B8A615' }]}>
                <SymbolView tintColor="#14B8A6" name="rectangle.3.group.fill" size={20} />
              </View>
              <ThemedText style={[styles.statValue, { color: '#14B8A6' }]}>
                {metrics.total_classes}
              </ThemedText>
              <ThemedText style={styles.statLabel}>Streams</ThemedText>
            </ThemedView>

            <ThemedView type="backgroundElement" style={styles.statCard}>
              <View style={[styles.statIconCircle, { backgroundColor: '#6366F115' }]}>
                <SymbolView tintColor="#6366F1" name="person.badge.key" size={20} />
              </View>
              <ThemedText style={[styles.statValue, { color: '#6366F1' }]}>
                {metrics.total_teachers}
              </ThemedText>
              <ThemedText style={styles.statLabel}>Teachers</ThemedText>
            </ThemedView>

            <ThemedView type="backgroundElement" style={styles.statCard}>
              <View style={[styles.statIconCircle, { backgroundColor: '#F59E0B15' }]}>
                <SymbolView tintColor="#F59E0B" name="person.2.fill" size={20} />
              </View>
              <ThemedText style={[styles.statValue, { color: '#F59E0B' }]}>
                {metrics.total_parents}
              </ThemedText>
              <ThemedText style={styles.statLabel}>Parents</ThemedText>
            </ThemedView>

            <ThemedView type="backgroundElement" style={styles.statCard}>
              <View style={[styles.statIconCircle, { backgroundColor: '#3B82F615' }]}>
                <SymbolView tintColor="#3B82F6" name="graduationcap.fill" size={20} />
              </View>
              <ThemedText style={[styles.statValue, { color: '#3B82F6' }]}>
                {metrics.total_students}
              </ThemedText>
              <ThemedText style={styles.statLabel}>Students</ThemedText>
            </ThemedView>
          </View>
        )}

        {/* Registered Class Streams */}
        <View style={styles.sectionHeaderRow}>
          <ThemedText style={styles.sectionHeaderTitle}>REGISTERED CLASS STREAMS</ThemedText>
          <ThemedText type="small" style={{ color: '#64748B', fontWeight: '700' }}>
            {classesList.length} Active
          </ThemedText>
        </View>

        {classesList.length === 0 ? (
          <ThemedView type="backgroundElement" style={styles.alertCard}>
            <ThemedText type="small" themeColor="textSecondary">
              No classes registered. Tap "+ New Stream" above to create one.
            </ThemedText>
          </ThemedView>
        ) : (
          classesList.map((c) => {
            const isExpanded = expandedClassId === c.id;
            return (
              <ThemedView
                key={c.id}
                type="backgroundElement"
                style={[
                  styles.classCard,
                  isExpanded && { borderColor: '#14B8A6', borderWidth: 1.5 },
                ]}
              >
                <TouchableOpacity
                  onPress={() => toggleExpandClass(c.id)}
                  activeOpacity={0.7}
                  style={styles.classRow}
                >
                  <View style={{ flex: 1 }}>
                    <ThemedText style={styles.classTitle}>{c.class_name}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                      {c.grade_level ? `Level: Grade ${c.grade_level}` : 'Secondary Stream'}
                    </ThemedText>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={[styles.studentBadge, { backgroundColor: '#14B8A618' }]}>
                      <ThemedText style={[styles.studentBadgeText, { color: '#14B8A6' }]}>
                        {c.student_count} Students
                      </ThemedText>
                    </View>
                    <SymbolView
                      tintColor={isExpanded ? '#14B8A6' : '#94A3B8'}
                      name={isExpanded ? 'chevron.up' : 'chevron.down'}
                      size={16}
                    />
                  </View>
                </TouchableOpacity>

                {/* Collapsible Accordion Content */}
                {isExpanded && (
                  <View style={styles.classAccordionContent}>
                    <ThemedText type="small">
                      👨‍🏫 <ThemedText type="smallBold">Homeroom Teacher:</ThemedText>{' '}
                      {c.teacher_name || 'Unassigned'}
                    </ThemedText>
                    <ThemedText type="small">
                      🎓 <ThemedText type="smallBold">Academic Stream:</ThemedText>{' '}
                      {c.class_level || 'Secondary Level'}
                    </ThemedText>
                    <TouchableOpacity
                      onPress={() => handleDeleteClass(c)}
                      style={styles.deleteStreamBtn}
                      activeOpacity={0.75}
                    >
                      <SymbolView tintColor="#FF3B30" name="trash.fill" size={15} />
                      <ThemedText style={styles.deleteStreamBtnText}>
                        Remove Class Stream
                      </ThemedText>
                    </TouchableOpacity>
                  </View>
                )}
              </ThemedView>
            );
          })
        )}

        {/* System Alert Banner */}
        <ThemedView type="backgroundElement" style={styles.systemBanner}>
          <SymbolView tintColor="#14B8A6" name="checkmark.shield.fill" size={20} />
          <View style={{ flex: 1 }}>
            <ThemedText style={styles.systemBannerTitle}>
              Ugandan Secondary System Active
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              O'Level (S1-S4) & A'Level (S5-S6) live database configuration operational.
            </ThemedText>
          </View>
        </ThemedView>
      </View>

      {/* Create Class Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <ThemedView type="backgroundElement" style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <ThemedText type="subtitle">Create Secondary Stream</ThemedText>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <SymbolView tintColor="#FF3B30" name="xmark.circle.fill" size={24} />
                </TouchableOpacity>
              </View>

              <ScrollView
                contentContainerStyle={styles.modalForm}
                keyboardShouldPersistTaps="handled"
              >
                <ThemedText style={styles.label}>Select Education Level</ThemedText>
                <View style={styles.chipsWrap}>
                  {["O'Level (S1-S4)", "A'Level (S5-S6)"].map((lvl) => (
                    <TouchableOpacity
                      key={lvl}
                      onPress={() => setClassLevel(lvl)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor:
                            classLevel === lvl ? '#14B8A6' : theme.backgroundSelected,
                        },
                      ]}
                    >
                      <ThemedText
                        type="smallBold"
                        style={{ color: classLevel === lvl ? '#ffffff' : theme.text }}
                      >
                        {lvl}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>

                <ThemedText style={styles.label}>Quick Presets</ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {ugandanPresets.map((preset) => (
                      <TouchableOpacity
                        key={preset.label}
                        onPress={() => {
                          setClassName(preset.label);
                          setClassLevel(preset.level);
                        }}
                        style={[
                          styles.presetChip,
                          {
                            backgroundColor:
                              className === preset.label ? '#14B8A618' : theme.backgroundSelected,
                            borderColor:
                              className === preset.label ? '#14B8A6' : 'transparent',
                          },
                        ]}
                      >
                        <ThemedText
                          type="smallBold"
                          style={{
                            color: className === preset.label ? '#14B8A6' : theme.text,
                            fontSize: 11,
                          }}
                        >
                          {preset.label}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>

                <ThemedText style={styles.label}>Class Stream Name</ThemedText>
                <TextInput
                  style={[
                    styles.input,
                    { color: theme.text, backgroundColor: theme.backgroundSelected },
                  ]}
                  placeholder="e.g. Senior 3 Blue or Senior 5 Arts"
                  placeholderTextColor={theme.textSecondary}
                  value={className}
                  onChangeText={setClassName}
                />

                <ThemedText style={styles.label}>Academic Year</ThemedText>
                <TextInput
                  style={[
                    styles.input,
                    { color: theme.text, backgroundColor: theme.backgroundSelected },
                  ]}
                  placeholder="2026"
                  placeholderTextColor={theme.textSecondary}
                  value={academicYear}
                  onChangeText={setAcademicYear}
                  keyboardType="numeric"
                />

                <ThemedText style={styles.label}>Assign Homeroom Teacher</ThemedText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 4 }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {teachersList.map((t) => {
                      const isSel = selectedTeacher?.teacher_id === t.teacher_id;
                      return (
                        <TouchableOpacity
                          key={t.teacher_id}
                          onPress={() => setSelectedTeacher(isSel ? null : t)}
                          style={[
                            styles.presetChip,
                            {
                              backgroundColor: isSel ? '#14B8A6' : theme.backgroundSelected,
                              borderColor: isSel ? '#14B8A6' : 'transparent',
                            },
                          ]}
                        >
                          <ThemedText
                            type="smallBold"
                            style={{ color: isSel ? '#ffffff' : theme.text, fontSize: 11 }}
                          >
                            {t.full_name}
                          </ThemedText>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </ScrollView>

                <TouchableOpacity
                  style={[styles.submitBtn, { backgroundColor: '#14B8A6' }]}
                  onPress={handleCreateClass}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <ThemedText style={styles.submitBtnText}>Create Stream</ThemedText>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </ThemedView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  container: {
    padding: Spacing.three,
    gap: 16,
    paddingBottom: 40,
  },
  heroCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  portalTagPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  portalTagText: {
    fontSize: 11,
    fontWeight: '800',
  },
  heroActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroBadgeDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: '#FF3B30',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  heroBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
  heroGreetingBox: {
    gap: 2,
  },
  heroGreetingLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  adminName: {
    fontSize: 20,
    fontWeight: '800',
  },
  statusTag: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  createClassBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  createClassBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  statIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  classCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  classRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  classTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  studentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  studentBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  classAccordionContent: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  deleteStreamBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FF3B3015',
    borderRadius: 12,
    paddingVertical: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#FF3B3030',
  },
  deleteStreamBtnText: {
    color: '#FF3B30',
    fontSize: 12,
    fontWeight: '700',
  },
  alertCard: {
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  systemBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#14B8A630',
    backgroundColor: '#14B8A608',
  },
  systemBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#14B8A6',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  modalContainer: {
    borderRadius: 20,
    maxHeight: '85%',
    padding: Spacing.three,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  modalForm: { gap: 10 },
  label: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  chipsWrap: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  submitBtn: {
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
});
