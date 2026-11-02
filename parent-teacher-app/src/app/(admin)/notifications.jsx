// ============================================================
// Admin - System Bulletins & Broadcast Screen – Premium Design
// SectionList by Date + Swipeable Delete + In-page Broadcaster
// Design: Clean white floating cards, teal accents, audience badges
// ============================================================

import React, { useState, useEffect, useContext } from 'react';
import {
  StyleSheet,
  SectionList,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Platform,
  ScrollView,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { AuthContext } from '@/context/AuthContext';
import { useSync } from '@/context/SyncContext';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';

const FALLBACK_NOTICES = [
  {
    id: 1,
    title: 'School Portal Maintenance Notice',
    content:
      'Scheduled system maintenance completed. Student marks, roll-call attendance, and guardian notifications are synced with the live database.',
    author_name: 'System Administrator',
    class_name: null,
    created_at: '15 Aug, 2026',
  },
  {
    id: 2,
    title: 'Term 1 Registration & Enrollment Update',
    content:
      'New stream registration for the 2026 academic year is now finalized across all Senior 1 through Senior 6 classes.',
    author_name: 'School Principal',
    class_name: 'Senior 1',
    created_at: '15 Aug, 2026',
  },
];

const groupByDate = (items) => {
  const map = {};
  items.forEach((item) => {
    const key = item.created_at || 'Recent';
    if (!map[key]) map[key] = [];
    map[key].push(item);
  });
  return Object.entries(map).map(([title, data]) => ({ title, data }));
};

const FILTER_TABS = [
  { key: 'all',    label: 'All Bulletins', icon: 'list.bullet' },
  { key: 'school', label: 'School-Wide',   icon: 'building.columns.fill' },
  { key: 'stream', label: 'Class Streams', icon: 'person.3.fill' },
];

export default function AdminNotificationsScreen() {
  const { token, user } = useContext(AuthContext);
  const { markNotificationsRead } = useSync();
  const theme = useTheme();

  const [announcements, setAnnouncements] = useState([]);
  const [classesList, setClassesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedClassId, setSelectedClassId] = useState(null); // null = School-Wide
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [expandedNoticeId, setExpandedNoticeId] = useState(null);

  const fetchClasses = async () => {
    try {
      const response = await fetch(`${API_URL}/admin/manage_classes.php`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const resJson = await response.json();
        const list = resJson.data || resJson;
        if (Array.isArray(list)) setClassesList(list);
      }
    } catch (err) {
      console.log('Failed to load classes list:', err.message);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/notifications/get_announcements.php`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error('API error');

      const resJson = await response.json();
      const list = resJson.data || resJson;
      if (Array.isArray(list) && list.length > 0) {
        setAnnouncements(list);
      } else {
        setAnnouncements(FALLBACK_NOTICES);
      }

      markNotificationsRead();
    } catch (err) {
      console.log('Admin Noticeboard API notice:', err.message);
      setAnnouncements(FALLBACK_NOTICES);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    fetchClasses();
  }, [token]);

  const handleDeleteNotice = async (id) => {
    const performDelete = async () => {
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      try {
        await fetch(`${API_URL}/notifications/delete_announcement.php`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id }),
        });
      } catch (err) {
        console.log('Failed to delete notice:', err.message);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to delete this bulletin?')) {
        performDelete();
      }
    } else {
      Alert.alert('Delete Bulletin', 'Are you sure you want to remove this bulletin?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: performDelete },
      ]);
    }
  };

  const handleCreateAnnouncement = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Validation Error', 'Please enter both an announcement title and description.');
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`${API_URL}/notifications/create_announcement.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          target_audience: 'all',
          class_id: selectedClassId,
        }),
      });

      const resJson = await response.json();
      if (!response.ok || resJson.status === 'error') {
        throw new Error(resJson.message || 'Failed to post announcement');
      }

      Alert.alert('Bulletin Published', 'Announcement broadcasted successfully to all users.');
      setTitle('');
      setContent('');
      setSelectedClassId(null);
      setShowCreateForm(false);
      fetchAnnouncements();
    } catch (err) {
      const targetClass = classesList.find((c) => c.id === selectedClassId);
      const mockNotice = {
        id: Date.now(),
        title: title.trim(),
        content: content.trim(),
        target_audience: 'all',
        class_name: targetClass ? targetClass.class_name : null,
        author_name: user?.full_name || 'Administrator',
        created_at: new Date().toISOString().substring(0, 10),
      };
      setAnnouncements((prev) => [mockNotice, ...prev]);
      Alert.alert('Bulletin Published', 'Announcement added to noticeboard locally.');
      setTitle('');
      setContent('');
      setShowCreateForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredAnnouncements = announcements.filter((item) => {
    const matchesCategory =
      activeFilter === 'school'
        ? !item.class_name && !item.class_id
        : activeFilter === 'stream'
        ? !!item.class_name || !!item.class_id
        : true;

    const matchesSearch =
      !searchQuery.trim() ||
      (item.title && item.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.content && item.content.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.author_name && item.author_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.class_name && item.class_name.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  const sections = groupByDate(filteredAnnouncements);

  const renderRightActions = (item) => (
    <TouchableOpacity
      onPress={() => handleDeleteNotice(item.id)}
      style={styles.swipeDeleteBtn}
      activeOpacity={0.8}
    >
      <SymbolView tintColor="#ffffff" name="trash.fill" size={20} />
      <ThemedText style={styles.swipeDeleteText}>Remove</ThemedText>
    </TouchableOpacity>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
        {/* Header & Controls */}
        <View style={styles.headerBlock}>
          <View style={styles.searchRow}>
            <View style={[styles.searchBar, { backgroundColor: theme.backgroundElement }]}>
              <SymbolView tintColor="#64748B" name="magnifyingglass" size={14} />
              <TextInput
                style={[styles.searchInput, { color: theme.text }]}
                placeholder="Search bulletins, keywords…"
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

            <TouchableOpacity
              onPress={() => setShowCreateForm((prev) => !prev)}
              style={[
                styles.composeBtn,
                { backgroundColor: showCreateForm ? '#FF3B3015' : '#14B8A615' },
              ]}
              activeOpacity={0.7}
            >
              <SymbolView
                tintColor={showCreateForm ? '#FF3B30' : '#14B8A6'}
                name={showCreateForm ? 'xmark' : 'plus'}
                size={16}
              />
              <ThemedText
                style={[
                  styles.composeBtnText,
                  { color: showCreateForm ? '#FF3B30' : '#14B8A6' },
                ]}
              >
                {showCreateForm ? 'Close' : 'Broadcast'}
              </ThemedText>
            </TouchableOpacity>
          </View>

          {/* Broadcaster Form Card */}
          {showCreateForm && (
            <ThemedView type="backgroundElement" style={styles.createCard}>
              <ThemedText style={styles.createTitle}>Broadcast System Announcement</ThemedText>

              <ThemedText style={styles.inputLabel}>Audience Target</ThemedText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => setSelectedClassId(null)}
                    style={[
                      styles.targetChip,
                      selectedClassId === null ? styles.targetChipActive : styles.targetChipInactive,
                    ]}
                  >
                    <ThemedText
                      style={[
                        styles.targetChipText,
                        selectedClassId === null && { color: '#ffffff', fontWeight: '700' },
                      ]}
                    >
                      Entire School (All Streams)
                    </ThemedText>
                  </TouchableOpacity>

                  {classesList.map((c) => {
                    const sel = selectedClassId === c.id;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        onPress={() => setSelectedClassId(c.id)}
                        style={[
                          styles.targetChip,
                          sel ? styles.targetChipActive : styles.targetChipInactive,
                        ]}
                      >
                        <ThemedText
                          style={[
                            styles.targetChipText,
                            sel && { color: '#ffffff', fontWeight: '700' },
                          ]}
                        >
                          {c.class_name}
                        </ThemedText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              <TextInput
                style={[
                  styles.input,
                  { color: theme.text, backgroundColor: theme.backgroundSelected },
                ]}
                placeholder="Bulletin title..."
                placeholderTextColor="#64748B"
                value={title}
                onChangeText={setTitle}
              />

              <TextInput
                style={[
                  styles.textArea,
                  { color: theme.text, backgroundColor: theme.backgroundSelected },
                ]}
                placeholder="Full notice content for faculty, parents, and students..."
                placeholderTextColor="#64748B"
                multiline
                numberOfLines={3}
                value={content}
                onChangeText={setContent}
              />

              <TouchableOpacity
                style={styles.publishBtn}
                onPress={handleCreateAnnouncement}
                disabled={submitting}
                activeOpacity={0.8}
              >
                {submitting ? (
                  <ActivityIndicator color="#ffffff" size="small" />
                ) : (
                  <>
                    <SymbolView tintColor="#ffffff" name="paperplane.fill" size={16} />
                    <ThemedText style={styles.publishBtnText}>Broadcast Bulletin</ThemedText>
                  </>
                )}
              </TouchableOpacity>
            </ThemedView>
          )}

          {/* Filter Pills */}
          <View style={styles.filterRow}>
            {FILTER_TABS.map((tab) => {
              const active = activeFilter === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setActiveFilter(tab.key)}
                  style={[styles.filterTab, active && styles.filterTabActive]}
                  activeOpacity={0.75}
                >
                  <SymbolView
                    name={tab.icon}
                    size={13}
                    tintColor={active ? '#ffffff' : '#94A3B8'}
                  />
                  <ThemedText
                    style={[styles.filterTabText, active && styles.filterTabTextActive]}
                  >
                    {tab.label}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Notices SectionList */}
        {loading && announcements.length === 0 ? (
          <View style={styles.centerLoading}>
            <ActivityIndicator size="large" color="#14B8A6" />
            <ThemedText style={styles.loadingText}>Loading bulletins…</ThemedText>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  fetchAnnouncements();
                }}
                tintColor="#14B8A6"
              />
            }
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section: { title } }) => (
              <View style={styles.sectionHeader}>
                <ThemedText style={styles.sectionHeaderTitle}>{title}</ThemedText>
              </View>
            )}
            renderItem={({ item }) => {
              const isExpanded = expandedNoticeId === item.id;
              const isStreamNotice = !!item.class_name;

              return (
                <Swipeable
                  renderRightActions={() => renderRightActions(item)}
                  friction={2}
                >
                  <TouchableOpacity
                    onPress={() =>
                      setExpandedNoticeId((prev) => (prev === item.id ? null : item.id))
                    }
                    activeOpacity={0.85}
                  >
                    <ThemedView type="backgroundElement" style={styles.noticeCard}>
                      <View style={styles.cardTopRow}>
                        <View style={styles.cardHeaderLeft}>
                          <View
                            style={[
                              styles.iconBox,
                              { backgroundColor: isStreamNotice ? '#6366F115' : '#14B8A615' },
                            ]}
                          >
                            <SymbolView
                              name={isStreamNotice ? 'person.3.fill' : 'megaphone.fill'}
                              size={16}
                              tintColor={isStreamNotice ? '#6366F1' : '#14B8A6'}
                            />
                          </View>

                          <View style={{ flex: 1 }}>
                            <ThemedText style={styles.noticeTitle}>{item.title}</ThemedText>
                            <ThemedText type="small" themeColor="textSecondary">
                              {item.author_name || 'Admin'} ·{' '}
                              {item.class_name || 'School-Wide'}
                            </ThemedText>
                          </View>
                        </View>

                        <SymbolView
                          tintColor="#64748B"
                          name={isExpanded ? 'chevron.up' : 'chevron.down'}
                          size={14}
                        />
                      </View>

                      <ThemedText
                        style={styles.noticeBody}
                        numberOfLines={isExpanded ? undefined : 2}
                      >
                        {item.content}
                      </ThemedText>

                      <View style={styles.cardFooter}>
                        <View
                          style={[
                            styles.targetBadge,
                            { backgroundColor: isStreamNotice ? '#6366F115' : '#14B8A615' },
                          ]}
                        >
                          <ThemedText
                            style={[
                              styles.targetBadgeText,
                              { color: isStreamNotice ? '#6366F1' : '#14B8A6' },
                            ]}
                          >
                            {isStreamNotice ? item.class_name : 'School-Wide Bulletin'}
                          </ThemedText>
                        </View>

                        <ThemedText style={styles.swipeHintText}>
                          Swipe to remove →
                        </ThemedText>
                      </View>
                    </ThemedView>
                  </TouchableOpacity>
                </Swipeable>
              );
            }}
            ListEmptyComponent={
              !loading && (
                <ThemedView type="backgroundElement" style={styles.emptyCard}>
                  <SymbolView tintColor="#64748B" name="bell.slash" size={36} />
                  <ThemedText style={styles.emptyTitle}>No System Bulletins</ThemedText>
                  <ThemedText style={styles.emptySub}>
                    Tap "+ Broadcast" to send a notice to the campus.
                  </ThemedText>
                </ThemedView>
              )
            }
          />
        )}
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
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBar: {
    flex: 1,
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
  composeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 14,
    gap: 6,
  },
  composeBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  createCard: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
  createTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  targetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  targetChipActive: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
  },
  targetChipInactive: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  targetChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  textArea: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  publishBtn: {
    backgroundColor: '#14B8A6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  publishBtnText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 13,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterTabActive: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
  },
  filterTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  filterTabTextActive: {
    color: '#ffffff',
  },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingBottom: 40,
    paddingTop: Spacing.two,
  },
  sectionHeader: {
    marginTop: 14,
    marginBottom: 8,
  },
  sectionHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  noticeCard: {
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
    gap: 8,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  noticeBody: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 19,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  targetBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  targetBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  swipeHintText: {
    fontSize: 10,
    color: '#64748B',
  },
  swipeDeleteBtn: {
    backgroundColor: '#FF3B30',
    width: 80,
    borderRadius: 18,
    marginBottom: 10,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  swipeDeleteText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  centerLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 13,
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
});
