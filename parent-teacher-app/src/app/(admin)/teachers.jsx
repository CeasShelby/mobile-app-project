// ============================================================
// Admin - Manage Teachers Screen – Premium Design
// Faculty directory, class assignments, and credential control
// Design: Avatar chips, Swipeable actions, clean rounded cards
// ============================================================

import React, { useState, useEffect, useContext, useMemo } from 'react';
import {
  StyleSheet,
  FlatList,
  ActivityIndicator,
  View,
  Alert,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { AuthContext } from '@/context/AuthContext';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';
import { CustomLoader } from '@/components/CustomLoader';

const getInitials = (name) => {
  if (!name) return 'TC';
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

export default function ManageTeachersScreen() {
  const { token } = useContext(AuthContext);
  const theme = useTheme();

  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedTeacherId, setExpandedTeacherId] = useState(null);

  // Register form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('password123');
  const [specialization, setSpecialization] = useState('Mathematics & Physics');
  const [selectedClassIds, setSelectedClassIds] = useState([]);

  // Edit modal state
  const [editModal, setEditModal] = useState(false);
  const [editTeacher, setEditTeacher] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSpecialization, setEditSpecialization] = useState('');
  const [editQualification, setEditQualification] = useState('');
  const [editClassIds, setEditClassIds] = useState([]);

  const toggleClassSelection = (cId) => {
    if (selectedClassIds.includes(cId)) {
      setSelectedClassIds(selectedClassIds.filter((id) => id !== cId));
    } else {
      setSelectedClassIds([...selectedClassIds, cId]);
    }
  };

  const toggleEditClassSelection = (cId) => {
    if (editClassIds.includes(cId)) {
      setEditClassIds(editClassIds.filter((id) => id !== cId));
    } else {
      setEditClassIds([...editClassIds, cId]);
    }
  };

  const fetchTeachers = async () => {
    try {
      if (teachers.length === 0) setLoading(true);
      const res = await fetch(`${API_URL}/admin/manage_teachers.php`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setTeachers(data);
      }
    } catch (err) {
      console.log('Fetch teachers error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const res = await fetch(`${API_URL}/admin/manage_classes.php`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setClasses(data);
      }
    } catch (err) {
      console.log('Fetch classes error:', err.message);
    }
  };

  useEffect(() => {
    fetchTeachers();
    fetchClasses();
  }, [token]);

  const openEditModal = (teacher) => {
    setEditTeacher(teacher);
    setEditName(teacher.full_name || '');
    setEditPhone(teacher.phone || '');
    setEditSpecialization(teacher.specialization || '');
    setEditQualification(teacher.qualification || 'Bachelor of Education');

    const assignedStr = teacher.assigned_classes || '';
    const initialIds = classes
      .filter((c) => assignedStr.toLowerCase().includes(c.class_name.toLowerCase()))
      .map((c) => c.id);
    setEditClassIds(initialIds);

    setEditModal(true);
  };

  const handleDeleteTeacher = (teacher) => {
    Alert.alert(
      'Remove Faculty',
      `Are you sure you want to delete teacher ${teacher.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${API_URL}/admin/manage_teachers.php?teacher_id=${teacher.teacher_id}`,
                {
                  method: 'DELETE',
                  headers: { Authorization: `Bearer ${token}` },
                }
              );
              const data = await res.json();
              if (res.ok && data.success) {
                Alert.alert('Deleted', 'Teacher record removed successfully.');
                fetchTeachers();
              } else {
                Alert.alert('Error', data.error || 'Failed to delete teacher.');
              }
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  const handleSaveEdit = async () => {
    if (!editName.trim()) {
      Alert.alert('Validation', 'Name cannot be empty.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await fetch(`${API_URL}/admin/manage_teachers.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          teacher_id: editTeacher.teacher_id,
          full_name: editName.trim(),
          phone: editPhone.trim(),
          specialization: editSpecialization.trim(),
          qualification: editQualification.trim(),
          class_ids: editClassIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      Alert.alert('Updated', 'Teacher profile and class assignments saved.');
      setEditModal(false);
      fetchTeachers();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterTeacher = async () => {
    if (!fullName.trim() || !email.trim()) {
      Alert.alert('Validation Error', 'Please fill in full name and email.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: password.trim(),
        specialization: specialization.trim(),
        class_ids: selectedClassIds,
      };

      const response = await fetch(`${API_URL}/admin/manage_teachers.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to register teacher');
      }

      Alert.alert(
        'Teacher Registered',
        `Teacher ${fullName} registered with Emp No: ${data.employee_number}!`
      );
      setModalVisible(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('password123');
      setSpecialization('Mathematics & Physics');
      setSelectedClassIds([]);
      fetchTeachers();
    } catch (err) {
      Alert.alert('Registration Error', err.message || 'Failed to register teacher.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTeachers = useMemo(() => {
    if (!searchQuery.trim()) return teachers;
    const q = searchQuery.toLowerCase();
    return teachers.filter(
      (t) =>
        (t.full_name && t.full_name.toLowerCase().includes(q)) ||
        (t.email && t.email.toLowerCase().includes(q)) ||
        (t.employee_number && t.employee_number.toLowerCase().includes(q)) ||
        (t.specialization && t.specialization.toLowerCase().includes(q)) ||
        (t.assigned_classes && t.assigned_classes.toLowerCase().includes(q))
    );
  }, [teachers, searchQuery]);

  const renderRightActions = (item) => (
    <View style={styles.swipeActionsContainer}>
      <TouchableOpacity
        onPress={() => openEditModal(item)}
        style={[styles.swipeBtn, { backgroundColor: '#14B8A6' }]}
        activeOpacity={0.8}
      >
        <SymbolView tintColor="#ffffff" name="square.and.pencil" size={18} />
        <ThemedText style={styles.swipeBtnText}>Edit</ThemedText>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => handleDeleteTeacher(item)}
        style={[styles.swipeBtn, { backgroundColor: '#FF3B30' }]}
        activeOpacity={0.8}
      >
        <SymbolView tintColor="#ffffff" name="trash.fill" size={18} />
        <ThemedText style={styles.swipeBtnText}>Delete</ThemedText>
      </TouchableOpacity>
    </View>
  );

  if (loading && teachers.length === 0) {
    return <CustomLoader fullScreen message="Loading faculty directory..." />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header & Search */}
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.screenTitle}>Faculty Directory</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Manage teaching staff & stream assignments ({teachers.length} registered).
              </ThemedText>
            </View>

            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.8}
            >
              <SymbolView tintColor="#ffffff" name="person.badge.plus" size={16} />
              <ThemedText style={styles.addBtnText}>Add Teacher</ThemedText>
            </TouchableOpacity>
          </View>

          {/* Search bar */}
          <View style={[styles.searchBox, { backgroundColor: theme.backgroundElement }]}>
            <SymbolView tintColor="#64748B" name="magnifyingglass" size={14} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search by name, emp # or subject..."
              placeholderTextColor="#64748B"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <SymbolView tintColor="#64748B" name="xmark.circle.fill" size={14} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Teachers List */}
        <FlatList
          data={filteredTeachers}
          keyExtractor={(item) => item.teacher_id.toString()}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isExpanded = expandedTeacherId === item.teacher_id;
            return (
              <Swipeable
                renderRightActions={() => renderRightActions(item)}
                friction={2}
              >
                <ThemedView type="backgroundElement" style={styles.card}>
                  <TouchableOpacity
                    onPress={() =>
                      setExpandedTeacherId((prev) =>
                        prev === item.teacher_id ? null : item.teacher_id
                      )
                    }
                    activeOpacity={0.7}
                    style={styles.cardHeader}
                  >
                    <View style={styles.avatarCircle}>
                      <ThemedText style={styles.avatarText}>
                        {getInitials(item.full_name)}
                      </ThemedText>
                    </View>

                    <View style={{ flex: 1 }}>
                      <ThemedText style={styles.teacherName}>{item.full_name}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        Emp: {item.employee_number || 'N/A'} · {item.specialization}
                      </ThemedText>
                    </View>

                    <View style={styles.statusPill}>
                      <ThemedText style={styles.statusPillText}>
                        {item.status || 'Active'}
                      </ThemedText>
                    </View>
                  </TouchableOpacity>

                  {/* Summary row */}
                  <View style={styles.cardSummaryRow}>
                    <View style={styles.chipRow}>
                      <SymbolView name="graduationcap" size={13} tintColor="#6366F1" />
                      <ThemedText type="small" style={{ color: '#6366F1', fontWeight: '600' }} numberOfLines={1}>
                        {item.assigned_classes || 'No classes assigned'}
                      </ThemedText>
                    </View>

                    {item.phone && (
                      <TouchableOpacity
                        onPress={() => Linking.openURL(`tel:${item.phone}`)}
                        style={styles.callIconBtn}
                      >
                        <SymbolView name="phone.fill" size={12} tintColor="#34C759" />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Accordion Drawer */}
                  {isExpanded && (
                    <View style={styles.expandedDrawer}>
                      <ThemedText type="small">📧 Email: {item.email}</ThemedText>
                      <ThemedText type="small">📞 Phone: {item.phone || 'Not provided'}</ThemedText>
                      <ThemedText type="small">🎓 Qualification: {item.qualification || 'B.Ed'}</ThemedText>

                      <View style={styles.actionBtnRow}>
                        <TouchableOpacity
                          onPress={() => openEditModal(item)}
                          style={[styles.actionBtn, { backgroundColor: '#14B8A618' }]}
                          activeOpacity={0.75}
                        >
                          <SymbolView tintColor="#14B8A6" name="square.and.pencil" size={14} />
                          <ThemedText style={[styles.actionBtnText, { color: '#14B8A6' }]}>
                            Edit Details
                          </ThemedText>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => handleDeleteTeacher(item)}
                          style={[styles.actionBtn, { backgroundColor: '#FF3B3018' }]}
                          activeOpacity={0.75}
                        >
                          <SymbolView tintColor="#FF3B30" name="trash.fill" size={14} />
                          <ThemedText style={[styles.actionBtnText, { color: '#FF3B30' }]}>
                            Remove
                          </ThemedText>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}
                </ThemedView>
              </Swipeable>
            );
          }}
          ListEmptyComponent={
            <ThemedView type="backgroundElement" style={styles.emptyCard}>
              <SymbolView tintColor="#64748B" name="person.slash" size={36} />
              <ThemedText style={styles.emptyTitle}>No Faculty Records</ThemedText>
              <ThemedText style={styles.emptySub}>
                Tap the "+ Add Teacher" button above to register faculty staff.
              </ThemedText>
            </ThemedView>
          }
        />

        {/* Teacher Registration Modal */}
        <Modal visible={modalVisible} animationType="slide" transparent>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalOverlay}>
              <ThemedView type="backgroundElement" style={styles.modalContainer}>
                <View style={styles.modalHeader}>
                  <ThemedText type="subtitle">Register New Teacher</ThemedText>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                    <SymbolView tintColor="#FF3B30" name="xmark.circle.fill" size={24} />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  contentContainerStyle={styles.modalForm}
                  keyboardShouldPersistTaps="handled"
                >
                  <ThemedText style={styles.label}>Full Name</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    placeholder="e.g. Sarah Connor, Dr. David Miller"
                    placeholderTextColor="#64748B"
                    value={fullName}
                    onChangeText={setFullName}
                  />

                  <ThemedText style={styles.label}>Email Address</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    placeholder="teacher@school.edu"
                    placeholderTextColor="#64748B"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />

                  <ThemedText style={styles.label}>Phone Number</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    placeholder="+256 700 000000"
                    placeholderTextColor="#64748B"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />

                  <ThemedText style={styles.label}>Teaching Specialization</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    placeholder="e.g. Mathematics & Physics"
                    placeholderTextColor="#64748B"
                    value={specialization}
                    onChangeText={setSpecialization}
                  />

                  <ThemedText style={styles.label}>Assign Class Streams</ThemedText>
                  <View style={styles.classesWrap}>
                    {classes.map((cls) => {
                      const sel = selectedClassIds.includes(cls.id);
                      return (
                        <TouchableOpacity
                          key={cls.id}
                          onPress={() => toggleClassSelection(cls.id)}
                          style={[
                            styles.classChip,
                            sel ? styles.classChipActive : styles.classChipInactive,
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.classChipText,
                              sel && { color: '#ffffff', fontWeight: '700' },
                            ]}
                          >
                            {cls.class_name}
                          </ThemedText>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={styles.modalSubmitBtn}
                    onPress={handleRegisterTeacher}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <ThemedText style={styles.modalSubmitBtnText}>Register Faculty</ThemedText>
                    )}
                  </TouchableOpacity>
                </ScrollView>
              </ThemedView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Edit Teacher Modal */}
        <Modal visible={editModal} animationType="slide" transparent>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalOverlay}>
              <ThemedView type="backgroundElement" style={styles.modalContainer}>
                <View style={styles.modalHeader}>
                  <ThemedText type="subtitle">Edit Teacher Profile</ThemedText>
                  <TouchableOpacity onPress={() => setEditModal(false)}>
                    <SymbolView tintColor="#FF3B30" name="xmark.circle.fill" size={24} />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  contentContainerStyle={styles.modalForm}
                  keyboardShouldPersistTaps="handled"
                >
                  <ThemedText style={styles.label}>Full Name</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    value={editName}
                    onChangeText={setEditName}
                  />

                  <ThemedText style={styles.label}>Phone Number</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    value={editPhone}
                    onChangeText={setEditPhone}
                    keyboardType="phone-pad"
                  />

                  <ThemedText style={styles.label}>Specialization</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    value={editSpecialization}
                    onChangeText={setEditSpecialization}
                  />

                  <ThemedText style={styles.label}>Qualification</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    value={editQualification}
                    onChangeText={setEditQualification}
                  />

                  <ThemedText style={styles.label}>Assigned Class Streams</ThemedText>
                  <View style={styles.classesWrap}>
                    {classes.map((cls) => {
                      const sel = editClassIds.includes(cls.id);
                      return (
                        <TouchableOpacity
                          key={cls.id}
                          onPress={() => toggleEditClassSelection(cls.id)}
                          style={[
                            styles.classChip,
                            sel ? styles.classChipActive : styles.classChipInactive,
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.classChipText,
                              sel && { color: '#ffffff', fontWeight: '700' },
                            ]}
                          >
                            {cls.class_name}
                          </ThemedText>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={styles.modalSubmitBtn}
                    onPress={handleSaveEdit}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <ThemedText style={styles.modalSubmitBtnText}>Save Profile Changes</ThemedText>
                    )}
                  </TouchableOpacity>
                </ScrollView>
              </ThemedView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </ThemedView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBlock: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  addBtn: {
    backgroundColor: '#14B8A6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    shadowColor: '#14B8A6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 38,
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
    paddingBottom: 40,
    paddingTop: Spacing.two,
  },
  card: {
    borderRadius: 18,
    padding: 14,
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
    gap: 12,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6366F118',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#6366F1',
    fontWeight: '800',
    fontSize: 14,
  },
  teacherName: {
    fontSize: 15,
    fontWeight: '800',
  },
  statusPill: {
    backgroundColor: '#34C75918',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusPillText: {
    color: '#34C759',
    fontSize: 10,
    fontWeight: '800',
  },
  cardSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  callIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#34C75915',
    justifyContent: 'center',
    alignItems: 'center',
  },
  expandedDrawer: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 6,
  },
  actionBtnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 12,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  swipeActionsContainer: {
    flexDirection: 'row',
    width: 140,
    marginBottom: 10,
    gap: 4,
  },
  swipeBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    gap: 4,
  },
  swipeBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 18,
    alignItems: 'center',
    marginTop: 20,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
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
  input: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  classesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  classChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  classChipActive: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
  },
  classChipInactive: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  classChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  modalSubmitBtn: {
    backgroundColor: '#14B8A6',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  modalSubmitBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
});
