// ============================================================
// Parent Notifications / School Feed Screen – Premium Design
// Preserves: filter tabs, search, expandable notices, delete
// Upgrades: card design, swipeable delete, SectionList by date
// ============================================================

import React, { useState, useEffect, useContext, useRef } from 'react';
import {
  StyleSheet,
  SectionList,
  TextInput,
  ActivityIndicator,
  View,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
  ScrollView,
} from 'react-native';
import { AuthContext } from '@/context/AuthContext';
import { useSync } from '@/context/SyncContext';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

// ── Fallback demo data ──────────────────────────────────────
const FALLBACK_NOTICES = [
  {
    id: 1,
    title: 'End of Term Examinations Notice',
    content:
      'All parents are kindly reminded that end of term examinations commence next Monday. Please ensure students complete their revision guides.',
    author_name: 'School Admin',
    class_name: null,
    created_at: '15 Aug, 2026',
  },
  {
    id: 2,
    title: 'Teacher-Parent Consultation Day',
    content:
      'Consultation day will be held online and in-person at the main campus library from 9:00 AM to 3:00 PM.',
    author_name: 'Head Teacher',
    class_name: 'Senior 3',
    created_at: '15 Aug, 2026',
  },
  {
    id: 3,
    title: 'Sports Day Registration Open',
    content:
      'Sports day registration is now open for all academic streams S.1 to S.6. Interested students should submit forms to their stream teacher.',
    author_name: 'Sports Director',
    class_name: null,
    created_at: '15 Aug, 2026',
  },
];

/** Groups a flat array of notices into SectionList format by date label */
const groupByDate = (items) => {
  const map = {};
  items.forEach((item) => {
    const key = item.created_at || 'Recent';
    if (!map[key]) map[key] = [];
    map[key].push(item);
  });
  return Object.entries(map).map(([title, data]) => ({ title, data }));
};

// ── Filter tabs config ───────────────────────────────────────
const FILTER_TABS = [
  { key: 'all',    label: 'All',    icon: 'list.bullet' },
  { key: 'school', label: 'School', icon: 'building.columns.fill' },
  { key: 'stream', label: 'Class',  icon: 'person.3.fill' },
];

export default function ParentNotificationsScreen() {
  const { token } = useContext(AuthContext);
  const { markNotificationsRead } = useSync();
  const theme = useTheme();

  const [announcements, setAnnouncements]     = useState([]);
  const [loading, setLoading]                 = useState(true);
  const [refreshing, setRefreshing]           = useState(false);
  const [activeFilter, setActiveFilter]       = useState('all');
  const [searchQuery, setSearchQuery]         = useState('');
  const [expandedNoticeId, setExpandedNoticeId] = useState(null);

  // ── Fetch announcements ──────────────────────────────────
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

      if (!response.ok) throw new Error('API returned error');

      const resJson = await response.json();
      const list = resJson.data || resJson;
      setAnnouncements(Array.isArray(list) && list.length > 0 ? list : FALLBACK_NOTICES);
      markNotificationsRead();
    } catch (err) {
      console.log('Noticeboard API notice:', err.message);
      setAnnouncements(FALLBACK_NOTICES);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ── Delete notice ─────────────────────────────────────────
  const handleDelete = async (id) => {
    const doDelete = () => {
      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      fetch(`${API_URL}/notifications/delete_announcement.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id }),
      }).catch((err) => console.log('Delete notice error:', err.message));
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Remove this notice?')) doDelete();
    } else {
      Alert.alert('Remove Notice', 'Are you sure you want to remove this notice?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: doDelete },
      ]);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [token]);

  // ── Filter & Search ──────────────────────────────────────
  const filtered = announcements.filter((item) => {
    const matchCategory =
      activeFilter === 'school'
        ? !item.class_name && !item.class_id
        : activeFilter === 'stream'
        ? !!item.class_name || !!item.class_id
        : true;

    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      item.title?.toLowerCase().includes(q) ||
      item.content?.toLowerCase().includes(q) ||
      item.author_name?.toLowerCase().includes(q) ||
      item.class_name?.toLowerCase().includes(q);

    return matchCategory && matchSearch;
  });

  const sections = groupByDate(filtered);

  // ── Swipe Delete Action ──────────────────────────────────
  const renderDeleteAction = (id) => (
    <TouchableOpacity
      style={styles.swipeDeleteBtn}
      onPress={() => handleDelete(id)}
      activeOpacity={0.85}
    >
      <SymbolView tintColor="#fff" name="trash.fill" size={18} />
      <ThemedText style={styles.swipeDeleteText}>Remove</ThemedText>
    </TouchableOpacity>
  );

  // ── Loading state ────────────────────────────────────────
  if (loading && announcements.length === 0) {
    return (
      <ThemedView style={styles.loadingFull}>
        <ActivityIndicator size="large" color="#14B8A6" />
        <ThemedText style={styles.loadingText}>Loading notices…</ThemedText>
      </ThemedView>
    );
  }

  // ── List Header ──────────────────────────────────────────
  const ListHeader = (
    <View style={styles.listHeader}>
      {/* Hero Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroIconCircle}>
          <SymbolView tintColor="#14B8A6" name="megaphone.fill" size={22} />
        </View>
        <View>
          <ThemedText style={styles.heroTitle}>School Feed</ThemedText>
          <ThemedText style={styles.heroSub}>
            Announcements &amp; Notices
          </ThemedText>
        </View>
        <TouchableOpacity
          style={styles.markReadBtn}
          onPress={() => {
            markNotificationsRead();
            Alert.alert('✅ Done', 'All notifications marked as read.');
          }}
          activeOpacity={0.75}
        >
          <SymbolView tintColor="#14B8A6" name="checkmark.circle.fill" size={14} />
          <ThemedText style={styles.markReadText}>Mark Read</ThemedText>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBar, { backgroundColor: theme.backgroundElement }]}>
        <SymbolView tintColor="#64748B" name="magnifyingglass" size={15} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Search notices…"
          placeholderTextColor="#64748B"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
            <SymbolView tintColor="#64748B" name="xmark.circle.fill" size={15} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterTabsRow}>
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
                tintColor={active ? '#fff' : '#94A3B8'}
                name={tab.icon}
                size={12}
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
  );

  // ── Empty State ──────────────────────────────────────────
  const ListEmpty = (
    <View style={styles.emptyState}>
      <SymbolView tintColor="#64748B" name="bell.slash.fill" size={38} />
      <ThemedText style={styles.emptyTitle}>No Notices Found</ThemedText>
      <ThemedText style={styles.emptyText}>
        {searchQuery
          ? `No results for "${searchQuery}"`
          : 'No notices in this category yet.'}
      </ThemedText>
    </View>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchAnnouncements();
              }}
              tintColor="#14B8A6"
              colors={['#14B8A6']}
            />
          }
          ListHeaderComponent={ListHeader}
          ListEmptyComponent={ListEmpty}

          // ── Date Section Header ───────────────────────
          renderSectionHeader={({ section: { title, data } }) => (
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLine} />
              <ThemedText style={styles.sectionHeaderText}>{title}</ThemedText>
              <View style={styles.sectionHeaderLine} />
            </View>
          )}

          // ── Notice Card ───────────────────────────────
          renderItem={({ item }) => {
            const isExpanded = expandedNoticeId === item.id;
            const isClassNotice = !!item.class_name || !!item.class_id;

            return (
              <Swipeable
                renderRightActions={() => renderDeleteAction(item.id)}
                overshootRight={false}
                friction={2}
              >
                <ThemedView type="backgroundElement" style={[
                  styles.noticeCard,
                  isExpanded && styles.noticeCardExpanded,
                ]}>
                  {/* Category tag + date row */}
                  <View style={styles.noticeMeta}>
                    <View style={[
                      styles.categoryTag,
                      { backgroundColor: isClassNotice ? '#6366F118' : '#14B8A618' },
                    ]}>
                      <SymbolView
                        tintColor={isClassNotice ? '#6366F1' : '#14B8A6'}
                        name={isClassNotice ? 'person.3.fill' : 'building.columns.fill'}
                        size={10}
                      />
                      <ThemedText style={[
                        styles.categoryTagText,
                        { color: isClassNotice ? '#6366F1' : '#14B8A6' },
                      ]}>
                        {isClassNotice ? item.class_name : 'School Bulletin'}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.noticeDateText}>
                      {item.created_at || '—'}
                    </ThemedText>
                  </View>

                  {/* Notice Title */}
                  <ThemedText style={styles.noticeTitle} numberOfLines={isExpanded ? 0 : 2}>
                    {item.title}
                  </ThemedText>

                  {/* Expanded content */}
                  {isExpanded && (
                    <View style={styles.expandedContent}>
                      <ThemedText style={styles.noticeBody}>{item.content}</ThemedText>
                      <View style={styles.expandedFooter}>
                        <ThemedText style={styles.authorLabel}>
                          By{' '}
                          <ThemedText style={styles.authorName}>
                            {item.author_name || 'Admin'}
                          </ThemedText>
                        </ThemedText>
                        <TouchableOpacity
                          onPress={() => handleDelete(item.id)}
                          style={styles.inlineDeleteBtn}
                          activeOpacity={0.7}
                        >
                          <SymbolView tintColor="#FF3B30" name="trash.fill" size={13} />
                          <ThemedText style={styles.inlineDeleteText}>Remove</ThemedText>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {/* Bottom Row: Read More + Swipe hint */}
                  <View style={styles.noticeFooterRow}>
                    <TouchableOpacity
                      onPress={() =>
                        setExpandedNoticeId((prev) =>
                          prev === item.id ? null : item.id
                        )
                      }
                      style={[
                        styles.readMoreBtn,
                        isExpanded && styles.readMoreBtnActive,
                      ]}
                      activeOpacity={0.75}
                    >
                      <SymbolView
                        name={isExpanded ? 'minus.circle.fill' : 'plus.circle.fill'}
                        tintColor={isExpanded ? '#14B8A6' : '#6366F1'}
                        size={13}
                      />
                      <ThemedText
                        style={[
                          styles.readMoreText,
                          { color: isExpanded ? '#14B8A6' : '#6366F1' },
                        ]}
                      >
                        {isExpanded ? 'LESS DETAILS' : 'READ MORE'}
                      </ThemedText>
                    </TouchableOpacity>

                    {!isExpanded && (
                      <ThemedText style={styles.swipeHint}>← swipe to remove</ThemedText>
                    )}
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
  listContent: { paddingHorizontal: 16, paddingBottom: 80 },

  // ── Loading ──────────────────────────────────────────
  loadingFull: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: '#64748B', fontSize: 13 },

  // ── List Header ──────────────────────────────────────
  listHeader: { gap: 14, paddingTop: 16, paddingBottom: 4 },

  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#14B8A610',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#14B8A625',
  },
  heroIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#14B8A620',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitle: { fontSize: 17, fontWeight: '800' },
  heroSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  markReadBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#14B8A615',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  markReadText: { color: '#14B8A6', fontWeight: '700', fontSize: 11 },

  // Search bar
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  searchInput: { flex: 1, fontSize: 14 },

  // Filter tabs
  filterTabsRow: { flexDirection: 'row', gap: 8 },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  filterTabActive: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
  },
  filterTabText: { fontSize: 12, fontWeight: '700', color: '#64748B' },
  filterTabTextActive: { color: '#fff' },

  // ── Section Header ────────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionHeaderLine: { flex: 1, height: 1, backgroundColor: '#CBD5E1' },
  sectionHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
  },

  // ── Notice Card ───────────────────────────────────────
  noticeCard: {
    borderRadius: 18,
    padding: 16,
    gap: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  noticeCardExpanded: {
    borderColor: '#14B8A640',
    borderWidth: 1.5,
  },

  noticeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  categoryTagText: { fontSize: 10, fontWeight: '700' },
  noticeDateText: { fontSize: 11, color: '#64748B' },

  noticeTitle: { fontSize: 14, fontWeight: '700', lineHeight: 20 },

  expandedContent: {
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  noticeBody: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 20,
  },
  expandedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authorLabel: { fontSize: 11, color: '#64748B' },
  authorName: { color: '#14B8A6', fontWeight: '700' },
  inlineDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inlineDeleteText: { color: '#FF3B30', fontWeight: '700', fontSize: 12 },

  noticeFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  readMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.5,
    borderColor: '#6366F150',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
  },
  readMoreBtnActive: {
    borderColor: '#14B8A650',
  },
  readMoreText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.3 },
  swipeHint: { fontSize: 10, color: '#CBD5E1', fontStyle: 'italic' },

  // ── Swipe Delete ──────────────────────────────────────
  swipeDeleteBtn: {
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FF3B30',
    borderRadius: 18,
    marginBottom: 10,
    gap: 4,
  },
  swipeDeleteText: { color: '#fff', fontWeight: '700', fontSize: 11 },

  // ── Empty State ───────────────────────────────────────
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 6 },
  emptyText: { fontSize: 13, color: '#64748B', textAlign: 'center' },
});
