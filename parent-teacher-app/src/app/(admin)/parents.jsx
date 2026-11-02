// ============================================================
// Admin - Manage Parents Screen – Premium Design
// Guardian accounts, child linkings, and contact management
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
  if (!name) return 'PR';
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

export default function ManageParentsScreen() {
  const { token } = useContext(AuthContext);
  const theme = useTheme();

  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expandedParentId, setExpandedParentId] = useState(null);

  // Register form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('password123');
  const [occupation, setOccupation] = useState('Guardian / Parent');
  const [address, setAddress] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  // Edit modal state
  const [editModal, setEditModal] = useState(false);
  const [editParent, setEditParent] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editOccupation, setEditOccupation] = useState('');
  const [editAddress, setEditAddress] = useState('');

  const fetchParents = async () => {
    try {
      if (parents.length === 0) setLoading(true);
      const response = await fetch(`${API_URL}/admin/manage_parents.php`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setParents(data);
        }
      }
    } catch (err) {
      console.log('Failed to fetch parents:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await fetch(`${API_URL}/admin/manage_students.php`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data)) {
          setStudents(data);
        }
      }
    } catch (err) {
      console.log('Failed to fetch students:', err.message);
    }
  };

  useEffect(() => {
    fetchParents();
    fetchStudents();
  }, [token]);

  const toggleStudentSelection = (studentId) => {
    if (selectedStudentIds.includes(studentId)) {
      setSelectedStudentIds(selectedStudentIds.filter((id) => id !== studentId));
    } else {
      setSelectedStudentIds([...selectedStudentIds, studentId]);
    }
  };

  const openEditModal = (parent) => {
    setEditParent(parent);
    setEditName(parent.full_name || '');
    setEditPhone(parent.phone || '');
    setEditOccupation(parent.occupation || '');
    setEditAddress(parent.address || '');
    setEditModal(true);
  };

  const handleDeleteParent = (parent) => {
    Alert.alert(
      'Remove Parent Account',
      `Are you sure you want to delete ${parent.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await fetch(
                `${API_URL}/admin/manage_parents.php?parent_id=${parent.parent_id}`,
                {
                  method: 'DELETE',
                  headers: { Authorization: `Bearer ${token}` },
                }
              );
              const data = await res.json();
              if (res.ok && data.success) {
                Alert.alert('Deleted', 'Parent account removed successfully.');
                fetchParents();
              } else {
                Alert.alert('Error', data.error || 'Failed to delete parent.');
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
      const res = await fetch(`${API_URL}/admin/manage_parents.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          parent_id: editParent.parent_id,
          full_name: editName.trim(),
          phone: editPhone.trim(),
          occupation: editOccupation.trim(),
          address: editAddress.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      Alert.alert('Updated', 'Parent profile saved successfully.');
      setEditModal(false);
      fetchParents();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterParent = async () => {
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      Alert.alert('Validation Error', 'Please fill in full name, email, and phone number.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password: password.trim(),
        occupation: occupation.trim(),
        address: address.trim(),
        student_ids: selectedStudentIds,
      };

      const response = await fetch(`${API_URL}/admin/manage_parents.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to register parent');
      }

      Alert.alert('Parent Registered', `Parent ${fullName} registered successfully!`);
      setModalVisible(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('password123');
      setAddress('');
      setSelectedStudentIds([]);
      fetchParents();
    } catch (err) {
      Alert.alert('Registration Error', err.message || 'Failed to register parent.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredParents = useMemo(() => {
    if (!searchQuery.trim()) return parents;
    const q = searchQuery.toLowerCase();
    return parents.filter(
      (p) =>
        (p.full_name && p.full_name.toLowerCase().includes(q)) ||
        (p.email && p.email.toLowerCase().includes(q)) ||
        (p.phone && p.phone.toLowerCase().includes(q)) ||
        (p.children_names && p.children_names.toLowerCase().includes(q)) ||
        (p.occupation && p.occupation.toLowerCase().includes(q))
    );
  }, [parents, searchQuery]);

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
        onPress={() => handleDeleteParent(item)}
        style={[styles.swipeBtn, { backgroundColor: '#FF3B30' }]}
        activeOpacity={0.8}
      >
        <SymbolView tintColor="#ffffff" name="trash.fill" size={18} />
        <ThemedText style={styles.swipeBtnText}>Delete</ThemedText>
      </TouchableOpacity>
    </View>
  );

  if (loading && parents.length === 0) {
    return <CustomLoader fullScreen message="Loading parent directory..." />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header & Search */}
        <View style={styles.headerBlock}>
          <View style={styles.topRow}>
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.screenTitle}>Parent Directory</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Guardian accounts & student linkages ({parents.length} registered).
              </ThemedText>
            </View>

            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.8}
            >
              <SymbolView tintColor="#ffffff" name="person.badge.plus" size={16} />
              <ThemedText style={styles.addBtnText}>Add Parent</ThemedText>
            </TouchableOpacity>
          </View>

          {/* Search box */}
          <View style={[styles.searchBox, { backgroundColor: theme.backgroundElement }]}>
            <SymbolView tintColor="#64748B" name="magnifyingglass" size={14} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search parent name, phone, or child..."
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

        {/* Parents List */}
        <FlatList
          data={filteredParents}
          keyExtractor={(item) => item.parent_id.toString()}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isExpanded = expandedParentId === item.parent_id;
            return (
              <Swipeable
                renderRightActions={() => renderRightActions(item)}
                friction={2}
              >
                <ThemedView type="backgroundElement" style={styles.card}>
                  <TouchableOpacity
                    onPress={() =>
                      setExpandedParentId((prev) =>
                        prev === item.parent_id ? null : item.parent_id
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
                      <ThemedText style={styles.parentName}>{item.full_name}</ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {item.phone || 'No phone'} · {item.occupation || 'Guardian'}
                      </ThemedText>
                    </View>

                    <View style={styles.childCountBadge}>
                      <SymbolView name="person.2.fill" size={12} tintColor="#14B8A6" />
                      <ThemedText style={styles.childCountText}>
                        {item.child_count || (item.children_names ? item.children_names.split(',').length : 0)}
                      </ThemedText>
                    </View>
                  </TouchableOpacity>

                  {/* Linked children row */}
                  <View style={styles.cardSummaryRow}>
                    <View style={styles.childrenRow}>
                      <SymbolView name="graduationcap.fill" size={13} tintColor="#F59E0B" />
                      <ThemedText type="small" style={{ color: '#F59E0B', fontWeight: '700' }} numberOfLines={1}>
                        Children: {item.children_names || 'No student linked'}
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

                  {/* Expanded Accordion */}
                  {isExpanded && (
                    <View style={styles.expandedDrawer}>
                      <ThemedText type="small">📧 Email: {item.email || 'Not provided'}</ThemedText>
                      <ThemedText type="small">📍 Address: {item.address || 'Not specified'}</ThemedText>

                      <View style={styles.actionBtnRow}>
                        <TouchableOpacity
                          onPress={() => openEditModal(item)}
                          style={[styles.actionBtn, { backgroundColor: '#14B8A618' }]}
                          activeOpacity={0.75}
                        >
                          <SymbolView tintColor="#14B8A6" name="square.and.pencil" size={14} />
                          <ThemedText style={[styles.actionBtnText, { color: '#14B8A6' }]}>
                            Edit Profile
                          </ThemedText>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => handleDeleteParent(item)}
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
              <SymbolView tintColor="#64748B" name="person.2.slash" size={36} />
              <ThemedText style={styles.emptyTitle}>No Parents Registered</ThemedText>
              <ThemedText style={styles.emptySub}>
                Tap "+ Add Parent" to create a guardian portal account.
              </ThemedText>
            </ThemedView>
          }
        />

        {/* Parent Registration Modal */}
        <Modal visible={modalVisible} animationType="slide" transparent>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalOverlay}>
              <ThemedView type="backgroundElement" style={styles.modalContainer}>
                <View style={styles.modalHeader}>
                  <ThemedText type="subtitle">Register Parent Account</ThemedText>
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
                    placeholder="e.g. John Doe, Mary Namubiru"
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
                    placeholder="parent@gmail.com"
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
                    placeholder="+256 772 000000"
                    placeholderTextColor="#64748B"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />

                  <ThemedText style={styles.label}>Residential Address</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    placeholder="e.g. Kampala, Ntinda"
                    placeholderTextColor="#64748B"
                    value={address}
                    onChangeText={setAddress}
                  />

                  <ThemedText style={styles.label}>Link Students (Children)</ThemedText>
                  <View style={styles.studentsWrap}>
                    {students.map((stu) => {
                      const sel = selectedStudentIds.includes(stu.id);
                      return (
                        <TouchableOpacity
                          key={stu.id}
                          onPress={() => toggleStudentSelection(stu.id)}
                          style={[
                            styles.studentChip,
                            sel ? styles.studentChipActive : styles.studentChipInactive,
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.studentChipText,
                              sel && { color: '#ffffff', fontWeight: '700' },
                            ]}
                          >
                            {stu.full_name} ({stu.class_name})
                          </ThemedText>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <TouchableOpacity
                    style={styles.modalSubmitBtn}
                    onPress={handleRegisterParent}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                      <ThemedText style={styles.modalSubmitBtnText}>Create Parent Account</ThemedText>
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
                  <ThemedText type="subtitle">Edit Parent Profile</ThemedText>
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

                  <ThemedText style={styles.label}>Occupation</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    value={editOccupation}
                    onChangeText={setEditOccupation}
                  />

                  <ThemedText style={styles.label}>Address</ThemedText>
                  <TextInput
                    style={[
                      styles.input,
                      { color: theme.text, backgroundColor: theme.backgroundSelected },
                    ]}
                    value={editAddress}
                    onChangeText={setEditAddress}
                  />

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
    backgroundColor: '#F59E0B18',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#F59E0B',
    fontWeight: '800',
    fontSize: 14,
  },
  parentName: {
    fontSize: 15,
    fontWeight: '800',
  },
  childCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#14B8A618',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  childCountText: {
    color: '#14B8A6',
    fontSize: 11,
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
  childrenRow: {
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
  studentsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  studentChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  studentChipActive: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
  },
  studentChipInactive: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  studentChipText: {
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
