// ============================================================
// Admin - Manage Students Screen – Premium Design
// SectionList by Class Stream + Swipeable Student Actions
// Design: Avatar chips, admission badges, clean modals
// ============================================================

import React, { useState, useEffect, useContext, useMemo } from 'react';
import {
  StyleSheet,
  SectionList,
  View,
  Alert,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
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
  if (!name) return 'ST';
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

export default function ManageStudentsScreen() {
  const { token } = useContext(AuthContext);
  const theme = useTheme();

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedStudentId, setExpandedStudentId] = useState(null);

  // Register modal state
  const [registerModal, setRegisterModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState('Male');
  const [selectedClass, setSelectedClass] = useState(null);
  const [customClass, setCustomClass] = useState('');
  const [combination, setCombination] = useState('');
  const [selectedParent, setSelectedParent] = useState(null);

  // Edit student modal state
  const [editModal, setEditModal] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [editName, setEditName] = useState('');
  const [editGender, setEditGender] = useState('Male');
  const [editClass, setEditClass] = useState(null);
  const [editCustomClass, setEditCustomClass] = useState('');
  const [editCombination, setEditCombination] = useState('');

  // Inline "Register New Parent" inside student form
  const [showNewParentForm, setShowNewParentForm] = useState(false);
  const [newParentName, setNewParentName] = useState('');
  const [newParentEmail, setNewParentEmail] = useState('');
  const [newParentPassword, setNewParentPassword] = useState('password123');

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const fetchAll = async () => {
    try {
      if (students.length === 0) setLoading(true);
      const [sRes, cRes, pRes] = await Promise.all([
        fetch(`${API_URL}/admin/manage_students.php`, { headers: authHeaders }),
        fetch(`${API_URL}/admin/manage_classes.php`, { headers: authHeaders }),
        fetch(`${API_URL}/admin/manage_parents.php`, { headers: authHeaders }),
      ]);
      if (sRes.ok) {
        const d = await sRes.json();
        if (Array.isArray(d)) setStudents(d);
      }
      if (cRes.ok) {
        const d = await cRes.json();
        if (Array.isArray(d)) setClasses(d);
      }
      if (pRes.ok) {
        const d = await pRes.json();
        if (Array.isArray(d)) setParents(d);
      }
    } catch (err) {
      console.log('Fetch error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, [token]);

  const handleDeleteStudent = (student) => {
    Alert.alert(
      'Delete Student Record',
      `Permanently delete student ${student.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(`${API_URL}/admin/manage_students.php?id=${student.id}`, {
                method: 'DELETE',
                headers: authHeaders,
              });
              const data = await res.json();
              if (res.ok && data.success) {
                Alert.alert('Deleted', 'Student record removed successfully.');
                fetchAll();
              } else {
                Alert.alert('Error', data.error || 'Failed to delete student.');
              }
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  const handleRegisterNewParent = async () => {
    if (!newParentName.trim() || !newParentEmail.trim()) {
      Alert.alert('Validation', 'Parent name and email are required.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await fetch(`${API_URL}/admin/manage_parents.php`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          full_name: newParentName.trim(),
          email: newParentEmail.trim(),
          password: newParentPassword.trim(),
          phone: '',
          occupation: 'Parent',
          address: '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create parent');
      const pRes = await fetch(`${API_URL}/admin/manage_parents.php`, { headers: authHeaders });
      if (pRes.ok) {
        const pList = await pRes.json();
        if (Array.isArray(pList)) {
          setParents(pList);
          const created = pList.find((p) => p.email === newParentEmail.trim());
          if (created) setSelectedParent(created);
        }
      }
      setShowNewParentForm(false);
      Alert.alert('Parent Created', `Guardian account created for ${newParentName}.`);
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterStudent = async () => {
    if (!fullName.trim()) {
      Alert.alert('Validation Error', 'Student full name is required.');
      return;
    }
    const resolvedClassName = selectedClass?.class_name || customClass.trim();
    if (!resolvedClassName) {
      Alert.alert('Validation Error', 'Please choose or enter a class stream.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        full_name: fullName.trim(),
        gender,
        class_name: resolvedClassName,
        combination: combination.trim() || null,
        parent_id: selectedParent ? selectedParent.parent_id : null,
      };

      const res = await fetch(`${API_URL}/admin/manage_students.php`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to enroll student');

      Alert.alert(
        'Student Enrolled',
        `Student ${fullName} enrolled with Admission #: ${data.admission_number || 'Auto-assigned'}!`
      );
      setRegisterModal(false);
      setFullName('');
      setSelectedClass(null);
      setCustomClass('');
      setCombination('');
      setSelectedParent(null);
      fetchAll();
    } catch (err) {
      Alert.alert('Enrollment Error', err.message || 'Failed to enroll student.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (student) => {
    setEditStudent(student);
    setEditName(student.full_name || '');
    setEditGender(student.gender || 'Male');
    const matched = classes.find((c) => c.class_name === student.class_name);
    setEditClass(matched || null);
    setEditCustomClass(matched ? '' : student.class_name || '');
    setEditCombination(student.combination || '');
    setEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editName.trim()) {
      Alert.alert('Validation', 'Student name cannot be empty.');
      return;
    }
    const resolvedClass = editClass?.class_name || editCustomClass.trim();
    try {
      setSubmitting(true);
      const res = await fetch(`${API_URL}/admin/manage_students.php`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          id: editStudent.id,
          full_name: editName.trim(),
          gender: editGender,
          class_name: resolvedClass,
          combination: editCombination.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update student');
      Alert.alert('Updated', 'Student details updated successfully.');
      setEditModal(false);
      fetchAll();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Group students into SectionList by class stream
  const sections = useMemo(() => {
    let list = students;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (s) =>
          (s.full_name && s.full_name.toLowerCase().includes(q)) ||
          (s.admission_number && s.admission_number.toLowerCase().includes(q)) ||
          (s.class_name && s.class_name.toLowerCase().includes(q)) ||
          (s.parent_name && s.parent_name.toLowerCase().includes(q))
      );
    }

    const groups = {};
    list.forEach((stu) => {
      const cName = stu.class_name || 'Unassigned Stream';
      if (!groups[cName]) groups[cName] = [];
      groups[cName].push(stu);
    });

    return Object.keys(groups)
      .sort()
      .map((stream) => ({
        title: stream,
        data: groups[stream],
      }));
  }, [students, searchQuery]);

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
        onPress={() => handleDeleteStudent(item)}
        style={[styles.swipeBtn, { backgroundColor: '#FF3B30' }]}
        activeOpacity={0.8}
      >
        <SymbolView tintColor="#ffffff" name="trash.fill" size={18} />
        <ThemedText style={styles.swipeBtnText}>Delete</ThemedText>
      </TouchableOpacity>
    </View>
  );

  if (loading && students.length === 0) {
    return <CustomLoader fullScreen message="Loading student roster..." />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header & Search */}
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.screenTitle}>Student Enrollment</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                All class streams & registered pupils ({students.length} students).
              </ThemedText>
            </View>

            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setRegisterModal(true)}
              activeOpacity={0.8}
            >
              <SymbolView tintColor="#ffffff" name="plus.circle.fill" size={16} />
              <ThemedText style={styles.addBtnText}>Enroll Student</ThemedText>
            </TouchableOpacity>
          </View>

          {/* Search box */}
          <View style={[styles.searchBox, { backgroundColor: theme.backgroundElement }]}>
            <SymbolView tintColor="#64748B" name="magnifyingglass" size={14} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search student, adm #, class or parent..."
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

        {/* SectionList Grouped by Stream */}
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section: { title, data } }) => (
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionBadge}>
                <SymbolView name="rectangle.3.group.fill" size={14} tintColor="#14B8A6" />
                <ThemedText style={styles.sectionBadgeText}>{title}</ThemedText>
              </View>
              <ThemedText style={styles.sectionCountText}>{data.length} enrolled</ThemedText>
            </View>
          )}
          renderItem={({ item }) => {
            const isExpanded = expandedStudentId === item.id;
            return (
              <Swipeable
                renderRightActions={() => renderRightActions(item)}
                friction={2}
              >
                <ThemedView type="backgroundElement" style={styles.card}>
                  <TouchableOpacity
                    onPress={() =>
                      setExpandedStudentId((prev) => (prev === item.id ? null : item.id))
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
                      <ThemedText style={styles.studentName}>{item.full_name}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        Adm: {item.admission_number || `#${item.id}`} · {item.gender || 'Student'}
                      </ThemedText>
                    </View>

                    <View style={styles.streamPill}>
                      <ThemedText style={styles.streamPillText}>
                        {item.class_name}
                      </ThemedText>
                    </View>
                  </TouchableOpacity>

                  {/* Guardian snippet */}
                  <View style={styles.cardSummaryRow}>
                    <View style={styles.parentRow}>
                      <SymbolView name="person.2.fill" size={12} tintColor="#14B8A6" />
                      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                        Guardian: {item.parent_name || 'Not linked'}
                      </ThemedText>
                    </View>
                    {item.combination && (
                      <View style={styles.combBadge}>
                        <ThemedText style={styles.combText}>{item.combination}</ThemedText>
                      </View>
                    )}
                  </View>

                  {/* Expanded Accordion */}
                  {isExpanded && (
                    <View style={styles.expandedDrawer}>
                      <ThemedText type="small">🆔 Roll No: #{item.id}</ThemedText>
                      <ThemedText type="small">
                        👨‍👩‍👦 Linked Parent: {item.parent_name || 'None'} ({item.parent_phone || 'No phone'})
                      </ThemedText>

                      <View style={styles.actionBtnRow}>
                        <TouchableOpacity
                          onPress={() => openEditModal(item)}
                          style={[styles.actionBtn, { backgroundColor: '#14B8A618' }]}
                          activeOpacity={0.75}
                        >
                          <SymbolView tintColor="#14B8A6" name="square.and.pencil" size={14} />
                          <ThemedText style={[styles.actionBtnText, { color: '#14B8A6' }]}>
                            Edit Record
                          </ThemedText>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => handleDeleteStudent(item)}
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
              <SymbolView tintColor="#64748B" name="graduationcap" size={36} />
              <ThemedText style={styles.emptyTitle}>No Students Enrolled</ThemedText>
              <ThemedText style={styles.emptySub}>
                Tap "+ Enroll Student" to register pupils into classes.
              </ThemedText>
            </ThemedView>
          }
        />

        {/* Enroll Student Modal */}
        <Modal visible={registerModal} animationType="slide" transparent>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalOverlay}>
              <ThemedView type="backgroundElement" style={styles.modalContainer}>
                <View style={styles.modalHeader}>
                  <ThemedText type="subtitle">Enroll New Student</ThemedText>
                  <TouchableOpacity onPress={() => setRegisterModal(false)}>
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
                    placeholder="e.g. Mukasa Brian, Babirye Joy"
                    placeholderTextColor="#64748B"
                    value={fullName}
                    onChangeText={setFullName}
                  />

                  <ThemedText style={styles.label}>Gender</ThemedText>
                  <View style={styles.genderRow}>
                    {['Male', 'Female'].map((g) => (
                      <TouchableOpacity
                        key={g}
                        onPress={() => setGender(g)}
                        style={[
                          styles.genderBtn,
                          gender === g ? styles.genderBtnActive : styles.genderBtnInactive,
                        ]}
                      >
                        <ThemedText
                          style={[
                            styles.genderBtnText,
                            gender === g && { color: '#ffffff' },
                          ]}
                        >
                          {g}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <ThemedText style={styles.label}>Assign Class Stream</ThemedText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {classes.map((cls) => {
                        const sel = selectedClass?.id === cls.id;
                        return (
                          <TouchableOpacity
                            key={cls.id}
                            onPress={() => setSelectedClass(sel ? null : cls)}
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
                  </ScrollView>

                  <ThemedText style={styles.label}>Subject Combination (A-Level)</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    placeholder="e.g. PCM/ICT, BCM/Sub-Math, HEL/Div"
                    placeholderTextColor="#64748B"
                    value={combination}
                    onChangeText={setCombination}
                  />

                  <ThemedText style={styles.label}>Link Parent / Guardian</ThemedText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {parents.map((p) => {
                        const sel = selectedParent?.parent_id === p.parent_id;
                        return (
                          <TouchableOpacity
                            key={p.parent_id}
                            onPress={() => setSelectedParent(sel ? null : p)}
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
                              {p.full_name}
                            </ThemedText>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>

                  <TouchableOpacity
                    style={styles.modalSubmitBtn}
                    onPress={handleRegisterStudent}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <ThemedText style={styles.modalSubmitBtnText}>Enroll Pupil</ThemedText>
                    )}
                  </TouchableOpacity>
                </ScrollView>
              </ThemedView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Edit Modal */}
        <Modal visible={editModal} animationType="slide" transparent>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalOverlay}>
              <ThemedView type="backgroundElement" style={styles.modalContainer}>
                <View style={styles.modalHeader}>
                  <ThemedText type="subtitle">Edit Student Record</ThemedText>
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

                  <ThemedText style={styles.label}>Gender</ThemedText>
                  <View style={styles.genderRow}>
                    {['Male', 'Female'].map((g) => (
                      <TouchableOpacity
                        key={g}
                        onPress={() => setEditGender(g)}
                        style={[
                          styles.genderBtn,
                          editGender === g ? styles.genderBtnActive : styles.genderBtnInactive,
                        ]}
                      >
                        <ThemedText
                          style={[
                            styles.genderBtnText,
                            editGender === g && { color: '#ffffff' },
                          ]}
                        >
                          {g}
                        </ThemedText>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <ThemedText style={styles.label}>Class Stream</ThemedText>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {classes.map((cls) => {
                        const sel = editClass?.id === cls.id;
                        return (
                          <TouchableOpacity
                            key={cls.id}
                            onPress={() => setEditClass(sel ? null : cls)}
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
                  </ScrollView>

                  <ThemedText style={styles.label}>Combination</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    value={editCombination}
                    onChangeText={setEditCombination}
                  />

                  <TouchableOpacity
                    style={styles.modalSubmitBtn}
                    onPress={handleSaveEdit}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <ThemedText style={styles.modalSubmitBtnText}>Save Changes</ThemedText>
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 8,
  },
  sectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#14B8A615',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sectionBadgeText: {
    color: '#14B8A6',
    fontWeight: '800',
    fontSize: 12,
  },
  sectionCountText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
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
    backgroundColor: '#3B82F618',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#3B82F6',
    fontWeight: '800',
    fontSize: 14,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '800',
  },
  streamPill: {
    backgroundColor: '#14B8A615',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  streamPillText: {
    color: '#14B8A6',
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
  parentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  combBadge: {
    backgroundColor: '#6366F115',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  combText: {
    color: '#6366F1',
    fontSize: 10,
    fontWeight: '700',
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
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  genderBtnActive: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
  },
  genderBtnInactive: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  genderBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  classChip: {
    paddingHorizontal: 12,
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
