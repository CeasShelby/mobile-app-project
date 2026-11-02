// ============================================================
// Teacher Dashboard – Premium Design
// Brand: Teal #14B8A6, Green #34C759 (teacher accent)
// ============================================================

import React, { useContext, useState, useRef } from 'react';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  View,
  Image,
  Animated,
} from 'react-native';
import { AuthContext } from '@/context/AuthContext';
import { TeacherClassContext } from '@/context/TeacherClassContext';
import { ActiveClassSelector } from '@/components/ActiveClassSelector';
import { NotificationCenterModal } from '@/components/NotificationCenterModal';
import { ProfileEditModal } from '@/components/ProfileEditModal';
import { QuickActionGrid } from '@/components/QuickActionGrid';
import { useSync } from '@/context/SyncContext';
import { useRouter } from 'expo-router';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { SymbolView } from 'expo-symbols';

const getInitials = (name) => {
  if (!name) return 'TC';
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
};

export default function TeacherDashboard() {
  const router = useRouter();
  const { user, logout } = useContext(AuthContext);
  const { selectedClass } = useContext(TeacherClassContext);
  const { unreadCounts } = useSync();
  const theme = useTheme();

  const [showNotifModal, setShowNotifModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.container}>

        {/* ─── HERO CARD ─── */}
        <ThemedView type="backgroundElement" style={styles.heroCard}>
          {/* Top Row */}
          <View style={styles.heroTopRow}>
            <View style={styles.brandRow}>
              <Image
                source={require('@/assets/images/app-logo.png')}
                style={styles.brandLogo}
                resizeMode="contain"
              />
              <View style={styles.portalPill}>
                <ThemedText style={styles.portalPillText}>Teacher Portal</ThemedText>
              </View>
            </View>

            <View style={styles.heroActions}>
              <TouchableOpacity
                onPress={() => setShowProfileModal(true)}
                style={[styles.iconBtn, { backgroundColor: '#34C75918' }]}
                activeOpacity={0.7}
              >
                <SymbolView tintColor="#34C759" name="person.crop.circle" size={19} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setShowNotifModal(true)}
                style={[styles.iconBtn, { backgroundColor: '#6366F118' }]}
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

          {/* Greeting Row */}
          <View style={styles.greetingRow}>
            <View style={styles.greetingAvatar}>
              <ThemedText style={styles.greetingAvatarText}>
                {getInitials(user?.full_name)}
              </ThemedText>
            </View>
            <View style={{ flex: 1 }}>
              <ThemedText style={styles.greetingHello}>{getGreeting()},</ThemedText>
              <ThemedText style={styles.greetingName} numberOfLines={1}>
                {user?.full_name || 'Teacher'}
              </ThemedText>
              <View style={styles.greetingMeta}>
                <View style={[styles.activeDot, { backgroundColor: '#34C759' }]} />
                <ThemedText style={styles.greetingMetaText}>
                  {user?.specialization || 'Secondary Education'}
                  {user?.employee_number ? `  ·  ${user.employee_number}` : ''}
                </ThemedText>
              </View>
            </View>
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

        {/* ─── ACTIVE CLASS SELECTOR ─── */}
        <View style={styles.selectorWrapper}>
          <ActiveClassSelector title="ACTIVE SECONDARY CLASS SESSION (S.1–S.6)" />
        </View>

        {/* ─── CLASS STREAM STATS ─── */}
        <View style={styles.sectionHeaderRow}>
          <ThemedText style={styles.sectionLabel}>
            STREAM OVERVIEW
          </ThemedText>
          {selectedClass && (
            <View style={styles.classBadge}>
              <ThemedText style={styles.classBadgeText}>
                {selectedClass.class_name}
              </ThemedText>
            </View>
          )}
        </View>

        <View style={styles.statsRow}>
          {/* Students Count */}
          <ThemedView type="backgroundElement" style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#34C75918' }]}>
              <SymbolView tintColor="#34C759" name="person.3.fill" size={20} />
            </View>
            <ThemedText style={[styles.statValue, { color: '#34C759' }]}>
              {selectedClass ? selectedClass.student_count : 0}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Enrolled</ThemedText>
          </ThemedView>

          {/* Academic Cycle */}
          <ThemedView type="backgroundElement" style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#14B8A618' }]}>
              <SymbolView tintColor="#14B8A6" name="graduationcap.fill" size={20} />
            </View>
            <ThemedText style={[styles.statValue, { color: '#14B8A6', fontSize: 14 }]}>
              {selectedClass?.grade_level >= 5 ? 'A-Level' : 'O-Level'}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Cycle</ThemedText>
          </ThemedView>

          {/* Unread Notifications */}
          <ThemedView type="backgroundElement" style={styles.statCard}>
            <View style={[styles.statIconBox, { backgroundColor: '#FF950018' }]}>
              <SymbolView tintColor="#FF9500" name="bell.badge.fill" size={20} />
            </View>
            <ThemedText style={[styles.statValue, { color: '#FF9500' }]}>
              {unreadCounts?.total_unread || 0}
            </ThemedText>
            <ThemedText style={styles.statLabel}>Unread</ThemedText>
          </ThemedView>
        </View>

        {/* ─── QUICK ACTIONS ─── */}
        <View style={styles.sectionHeaderRow}>
          <ThemedText style={styles.sectionLabel}>RAPID CLASS ACTIONS</ThemedText>
          <SymbolView tintColor="#64748B" name="bolt.circle.fill" size={14} />
        </View>

        {/* Action Grid */}
        <View style={styles.actionsGrid}>
          {[
            {
              title: 'Take Roll Call',
              icon: 'checkmark.circle.badge.questionmark.fill',
              color: '#34C759',
              bg: '#34C75915',
              onPress: () => router.push('/(teacher)/attendance'),
            },
            {
              title: 'Record Marks',
              icon: 'plus.square.fill.on.square.fill',
              color: '#6366F1',
              bg: '#6366F115',
              onPress: () => router.push('/(teacher)/progress'),
            },
            {
              title: 'Contact Parents',
              icon: 'paperplane.fill',
              color: '#FF9500',
              bg: '#FF950015',
              onPress: () => router.push('/(teacher)/messaging'),
            },
            {
              title: 'Post Notice',
              icon: 'megaphone.fill',
              color: '#FF3B30',
              bg: '#FF3B3015',
              badge: unreadCounts?.total_unread > 0 ? `${unreadCounts.total_unread}` : null,
              onPress: () => setShowNotifModal(true),
            },
            {
              title: 'My Profile',
              icon: 'person.crop.circle.fill',
              color: '#14B8A6',
              bg: '#14B8A615',
              onPress: () => setShowProfileModal(true),
            },
            {
              title: 'Notices Board',
              icon: 'newspaper.fill',
              color: '#8B5CF6',
              bg: '#8B5CF615',
              onPress: () => router.push('/(teacher)/notifications'),
            },
          ].map((action) => (
            <TouchableOpacity
              key={action.title}
              style={styles.actionCard}
              onPress={action.onPress}
              activeOpacity={0.8}
            >
              <ThemedView type="backgroundElement" style={styles.actionCardInner}>
                <View style={[styles.actionIconCircle, { backgroundColor: action.bg }]}>
                  <SymbolView tintColor={action.color} name={action.icon} size={22} />
                  {action.badge && (
                    <View style={styles.actionBadge}>
                      <ThemedText style={styles.actionBadgeText}>{action.badge}</ThemedText>
                    </View>
                  )}
                </View>
                <ThemedText style={styles.actionTitle} numberOfLines={2}>
                  {action.title}
                </ThemedText>
              </ThemedView>
            </TouchableOpacity>
          ))}
        </View>

        {/* ─── TIP CARD ─── */}
        <View style={styles.tipCard}>
          <SymbolView tintColor="#34C759" name="lightbulb.fill" size={16} />
          <ThemedText style={styles.tipText}>
            Use "Take Roll Call" daily before first lesson. Parents are notified
            automatically when a student is marked absent or late.
          </ThemedText>
        </View>

        <View style={{ height: 40 }} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  container: { padding: 16, gap: 14, paddingBottom: 80 },

  // ── Hero ────────────────────────────────────────────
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
    borderColor: '#34C75920',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandLogo: { width: 36, height: 36, borderRadius: 10 },
  portalPill: {
    backgroundColor: '#34C75918',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  portalPillText: { color: '#34C759', fontWeight: '700', fontSize: 11, letterSpacing: 0.3 },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  badgeDotText: { color: '#fff', fontSize: 9, fontWeight: '800', includeFontPadding: false },

  greetingRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  greetingAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#34C75922',
    borderWidth: 2.5,
    borderColor: '#34C75940',
    justifyContent: 'center',
    alignItems: 'center',
  },
  greetingAvatarText: { color: '#34C759', fontWeight: '800', fontSize: 18 },
  greetingHello: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  greetingName: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  greetingMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  activeDot: { width: 7, height: 7, borderRadius: 4 },
  greetingMetaText: { fontSize: 12, color: '#64748B' },

  // ── Class Selector Wrapper ─────────────────────────
  selectorWrapper: { gap: 4 },

  // ── Section Headers ────────────────────────────────
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#64748B',
  },
  classBadge: {
    backgroundColor: '#34C75918',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  classBadgeText: { color: '#34C759', fontWeight: '700', fontSize: 11 },

  // ── Stats Row ──────────────────────────────────────
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 11, color: '#64748B', fontWeight: '600' },

  // ── Actions Grid ───────────────────────────────────
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionCard: { width: '30.5%' },
  actionCardInner: {
    borderRadius: 18,
    padding: 14,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    minHeight: 110,
    justifyContent: 'center',
  },
  actionIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#FF3B30',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  actionBadgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  actionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center',
  },

  // ── Tip Card ───────────────────────────────────────
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#34C75910',
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#34C75925',
  },
  tipText: { flex: 1, fontSize: 12, color: '#64748B', lineHeight: 18 },
});
