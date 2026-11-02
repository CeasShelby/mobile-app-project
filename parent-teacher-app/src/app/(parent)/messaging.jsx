// ============================================================
// Parent Messaging Screen – Premium Design
// Preserves: contacts, search, filter, messages, send, image
// Upgrades: contact chips style, chat header, bubbles, input bar
// ============================================================

import React, { useState, useEffect, useRef, useContext } from 'react';
import {
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  View,
  ActivityIndicator,
  ScrollView,
  Linking,
  Alert,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { AuthContext } from '@/context/AuthContext';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';
import { API_URL } from '@/constants/api';
import { SymbolView } from 'expo-symbols';

// ── Role badge helper ────────────────────────────────────────
const ROLE_META = {
  TEACHER: { bg: '#6366F118', color: '#6366F1', label: 'Teacher' },
  ADMIN:   { bg: '#FF3B3018', color: '#FF3B30', label: 'Admin'   },
  STAFF:   { bg: '#FF950018', color: '#FF9500', label: 'Staff'   },
  PARENT:  { bg: '#14B8A618', color: '#14B8A6', label: 'Parent'  },
};

const getRoleMeta = (roleLabel) => {
  const key = (roleLabel || '').toUpperCase();
  for (const k in ROLE_META) {
    if (key.includes(k)) return ROLE_META[k];
  }
  return { bg: '#8E8E9318', color: '#8E8E93', label: roleLabel || 'Staff' };
};

const getInitials = (name) => {
  if (!name) return '??';
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

export default function ParentMessagingScreen() {
  const router = useRouter();
  const { user, token } = useContext(AuthContext);
  const theme = useTheme();

  const [contacts, setContacts]             = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages]             = useState([]);
  const [inputText, setInputText]           = useState('');
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery]       = useState('');
  const flatListRef = useRef(null);

  // ── 1. Fetch contacts ────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const response = await fetch(`${API_URL}/messaging/get_contacts.php`, {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });
        if (response.ok) {
          const data = await response.json();
          if (Array.isArray(data) && data.length > 0) {
            setContacts(data);
            setSelectedContact((prev) => {
              if (prev) {
                const found = data.find(
                  (c) => String(c.contact_user_id) === String(prev.contact_user_id)
                );
                if (found) return found;
              }
              return data[0];
            });
          }
        }
      } catch (err) {
        console.log('Failed to fetch contacts:', err.message);
      } finally {
        setLoadingContacts(false);
      }
    })();
  }, [token]);

  // ── 2. Fetch thread messages ─────────────────────────────
  useEffect(() => {
    if (!selectedContact) return;
    let isSubscribed = true;

    const fetchMessages = async () => {
      try {
        const response = await fetch(
          `${API_URL}/messaging/get_messages.php?other_user_id=${selectedContact.contact_user_id}`,
          {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }
        );
        if (response.ok && isSubscribed) {
          const json = await response.json();
          const data = Array.isArray(json) ? json : json?.data;
          if (Array.isArray(data)) setMessages(data);
        }
      } catch (err) {
        console.log('Error fetching messages:', err.message);
      } finally {
        if (isSubscribed) setLoadingMessages(false);
      }
    };

    setLoadingMessages(true);
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => {
      isSubscribed = false;
      clearInterval(interval);
    };
  }, [selectedContact, token]);

  // ── 3. Send message ──────────────────────────────────────
  const handleSend = async () => {
    if (!inputText.trim() || !selectedContact) return;

    const currentText = inputText.trim();
    setInputText('');

    const tempMsg = {
      id: Date.now(),
      sender_id: user?.id,
      receiver_id: selectedContact.contact_user_id,
      message_text: currentText,
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    };

    setMessages((prev) => [...prev, tempMsg]);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    setContacts((prev) =>
      prev.map((c) =>
        String(c.contact_user_id) === String(selectedContact.contact_user_id)
          ? { ...c, last_message: currentText, last_message_time: tempMsg.created_at }
          : c
      )
    );

    try {
      await fetch(`${API_URL}/messaging/send_message.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          receiver_id: selectedContact.contact_user_id,
          message_text: currentText,
        }),
      });
    } catch (err) {
      console.warn('Send message error:', err.message);
    }
  };

  // ── Filtered contacts ────────────────────────────────────
  const filteredContacts = contacts.filter((c) => {
    const matchCat =
      categoryFilter === 'Teachers'
        ? c.role_label === 'Teacher'
        : categoryFilter === 'Staff'
        ? c.role_label === 'Staff'
        : true;

    const q = searchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      c.full_name?.toLowerCase().includes(q) ||
      c.role_label?.toLowerCase().includes(q) ||
      c.subtitle?.toLowerCase().includes(q);

    return matchCat && matchSearch;
  });

  // ── Loading state ────────────────────────────────────────
  if (loadingContacts) {
    return (
      <ThemedView style={styles.loadingFull}>
        <ActivityIndicator size="large" color="#14B8A6" />
        <ThemedText style={styles.loadingText}>Loading contacts…</ThemedText>
      </ThemedView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      {/* ─── TOP HEADER: Search + Filter Chips ─── */}
      <View style={styles.topHeader}>
        {/* Search bar row */}
        <View style={styles.searchRow}>
          <TouchableOpacity
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(parent)')
            }
            style={[styles.backBtn, { backgroundColor: theme.backgroundElement }]}
            activeOpacity={0.7}
          >
            <SymbolView tintColor="#14B8A6" name="chevron.left" size={17} />
          </TouchableOpacity>

          <View style={[styles.searchBar, { backgroundColor: theme.backgroundElement }]}>
            <SymbolView tintColor="#64748B" name="magnifyingglass" size={14} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search teachers or staff…"
              placeholderTextColor="#64748B"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                <SymbolView tintColor="#64748B" name="xmark.circle.fill" size={14} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Category filter tabs */}
        <View style={styles.filterRow}>
          {['All', 'Teachers', 'Staff'].map((cat) => {
            const active = categoryFilter === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategoryFilter(cat)}
                style={[styles.filterTab, active && styles.filterTabActive]}
                activeOpacity={0.75}
              >
                <ThemedText
                  style={[styles.filterTabText, active && styles.filterTabTextActive]}
                >
                  {cat}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Horizontal contact chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.contactChipsRow}
        >
          {filteredContacts.map((c) => {
            const isSelected =
              String(selectedContact?.contact_user_id) === String(c.contact_user_id);
            const roleMeta = getRoleMeta(c.role_label);

            return (
              <TouchableOpacity
                key={c.contact_user_id}
                onPress={() => setSelectedContact(c)}
                style={[
                  styles.contactChip,
                  isSelected && styles.contactChipActive,
                ]}
                activeOpacity={0.75}
              >
                {/* Avatar */}
                <View style={[styles.chipAvatar, { backgroundColor: isSelected ? '#14B8A6' : '#CBD5E1' }]}>
                  <ThemedText
                    style={[styles.chipAvatarText, isSelected && { color: '#fff' }]}
                  >
                    {getInitials(c.full_name)}
                  </ThemedText>
                </View>

                {/* Info */}
                <View style={{ flex: 1, maxWidth: 130 }}>
                  <View style={styles.chipNameRow}>
                    <ThemedText
                      style={[styles.chipName, isSelected && { color: '#14B8A6' }]}
                      numberOfLines={1}
                    >
                      {c.full_name}
                    </ThemedText>
                    <View style={[styles.roleBadge, { backgroundColor: roleMeta.bg }]}>
                      <ThemedText style={[styles.roleBadgeText, { color: roleMeta.color }]}>
                        {roleMeta.label}
                      </ThemedText>
                    </View>
                  </View>
                  <ThemedText style={styles.chipLastMsg} numberOfLines={1}>
                    {c.last_message || c.subtitle || 'Subject Teacher'}
                  </ThemedText>
                </View>

                {/* Unread Badge */}
                {c.unread_count > 0 && (
                  <View style={styles.unreadBadge}>
                    <ThemedText style={styles.unreadBadgeText}>{c.unread_count}</ThemedText>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* ─── CHAT THREAD HEADER ─── */}
      {selectedContact && (
        <ThemedView type="backgroundElement" style={styles.chatHeader}>
          <TouchableOpacity
            onPress={() => setSelectedContact(null)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.chatHeaderBack}
          >
            <SymbolView tintColor="#14B8A6" name="chevron.left" size={18} />
          </TouchableOpacity>

          <View style={styles.chatHeaderAvatar}>
            <ThemedText style={styles.chatHeaderAvatarText}>
              {getInitials(selectedContact.full_name)}
            </ThemedText>
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.chatHeaderNameRow}>
              <ThemedText style={styles.chatHeaderName} numberOfLines={1}>
                {selectedContact.full_name}
              </ThemedText>
              {(() => {
                const m = getRoleMeta(selectedContact.role_label);
                return (
                  <View style={[styles.roleBadge, { backgroundColor: m.bg }]}>
                    <ThemedText style={[styles.roleBadgeText, { color: m.color }]}>
                      {m.label}
                    </ThemedText>
                  </View>
                );
              })()}
            </View>
            <ThemedText style={styles.chatHeaderSub} numberOfLines={1}>
              {selectedContact.subtitle || 'Secondary Stream Teacher'}
              {selectedContact.phone ? `  📞 ${selectedContact.phone}` : ''}
            </ThemedText>
          </View>

          <TouchableOpacity
            onPress={() => {
              if (selectedContact.phone) {
                Linking.openURL(`tel:${selectedContact.phone}`);
              } else {
                Alert.alert(
                  'Phone Call',
                  `No phone number registered for ${selectedContact.full_name}.`
                );
              }
            }}
            activeOpacity={0.75}
          >
            <SymbolView tintColor="#14B8A6" name="phone.circle.fill" size={30} />
          </TouchableOpacity>
        </ThemedView>
      )}

      {/* ─── MESSAGES LIST ─── */}
      {loadingMessages ? (
        <ActivityIndicator size="large" color="#14B8A6" style={{ marginTop: 40 }} />
      ) : messages.length === 0 ? (
        <ThemedView type="backgroundElement" style={styles.emptyChat}>
          <SymbolView tintColor="#64748B" name="bubble.left.and.bubble.right" size={36} />
          <ThemedText style={styles.emptyChatTitle}>No Messages Yet</ThemedText>
          <ThemedText style={styles.emptyChatText}>
            Send a message to start a conversation with{' '}
            {selectedContact?.full_name || 'your teacher'}.
          </ThemedText>
        </ThemedView>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          onLayout={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          renderItem={({ item }) => {
            const isMe = String(item.sender_id) === String(user?.id);
            const timeStr = item.created_at
              ? item.created_at.substring(11, 16)
              : '';
            const avatarPic = isMe
              ? user?.profile_picture || null
              : item.sender_profile_picture || selectedContact?.profile_picture || null;
            const avatarInitials = isMe
              ? getInitials(user?.full_name || 'ME')
              : getInitials(selectedContact?.full_name || 'U');

            return (
              <View style={[styles.messageRow, isMe ? styles.myRow : styles.otherRow]}>
                {/* Received: avatar on left */}
                {!isMe && (
                  <View
                    style={[
                      styles.msgAvatar,
                      { backgroundColor: '#6366F1', marginRight: 8 },
                    ]}
                  >
                    {avatarPic ? (
                      <Image source={{ uri: avatarPic }} style={styles.msgAvatarImg} />
                    ) : (
                      <ThemedText style={styles.msgAvatarInitials}>
                        {avatarInitials}
                      </ThemedText>
                    )}
                  </View>
                )}

                {/* Bubble */}
                <View
                  style={[
                    styles.bubble,
                    isMe
                      ? styles.myBubble
                      : [styles.otherBubble, { backgroundColor: theme.backgroundElement }],
                  ]}
                >
                  {item.image_url ? (
                    <Image
                      source={{ uri: item.image_url }}
                      style={styles.imageAttachment}
                    />
                  ) : null}

                  <ThemedText
                    style={[
                      styles.bubbleText,
                      { color: isMe ? '#fff' : theme.text },
                    ]}
                  >
                    {item.message_text}
                  </ThemedText>

                  <View style={styles.bubbleMeta}>
                    <ThemedText
                      style={[
                        styles.timeText,
                        { color: isMe ? '#ffffffbb' : '#94A3B8' },
                      ]}
                    >
                      {timeStr}
                    </ThemedText>
                    {isMe && (
                      <ThemedText style={styles.seenTick}>✓✓</ThemedText>
                    )}
                  </View>
                </View>

                {/* Sent: avatar on right */}
                {isMe && (
                  <View
                    style={[
                      styles.msgAvatar,
                      { backgroundColor: '#14B8A6', marginLeft: 8 },
                    ]}
                  >
                    {avatarPic ? (
                      <Image source={{ uri: avatarPic }} style={styles.msgAvatarImg} />
                    ) : (
                      <ThemedText style={styles.msgAvatarInitials}>
                        {avatarInitials}
                      </ThemedText>
                    )}
                  </View>
                )}
              </View>
            );
          }}
        />
      )}

      {/* ─── INPUT BAR ─── */}
      <ThemedView type="backgroundElement" style={styles.inputBar}>
        <TextInput
          style={[styles.input, { color: theme.text, borderColor: '#14B8A640' }]}
          placeholder={`Message ${selectedContact?.full_name || 'teacher'}…`}
          placeholderTextColor="#64748B"
          value={inputText}
          onChangeText={setInputText}
          multiline
        />
        <TouchableOpacity
          style={styles.sendBtn}
          onPress={handleSend}
          activeOpacity={0.8}
        >
          <SymbolView tintColor="#fff" name="paperplane.fill" size={18} />
        </TouchableOpacity>
      </ThemedView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  // ── Loading ───────────────────────────────────────────
  loadingFull: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: '#64748B', fontSize: 13 },

  // ── Top Header ────────────────────────────────────────
  topHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  searchInput: { flex: 1, fontSize: 13 },

  filterRow: { flexDirection: 'row', gap: 8 },
  filterTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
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

  // Contact chips
  contactChipsRow: { gap: 10, paddingVertical: 4 },
  contactChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#E2E8F0',
    minWidth: 170,
  },
  contactChipActive: {
    borderColor: '#14B8A640',
    backgroundColor: '#14B8A610',
  },
  chipAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipAvatarText: { fontSize: 11, fontWeight: '800', color: '#64748B' },
  chipNameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  chipName: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  chipLastMsg: { fontSize: 11, color: '#64748B', marginTop: 2 },

  // Role badge
  roleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  roleBadgeText: { fontSize: 9, fontWeight: '800' },

  // Unread badge
  unreadBadge: {
    backgroundColor: '#FF3B30',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  unreadBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },

  // ── Chat Header ───────────────────────────────────────
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#14B8A630',
  },
  chatHeaderBack: {
    width: 34,
    height: 34,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#14B8A610',
  },
  chatHeaderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#14B8A6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatHeaderAvatarText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  chatHeaderNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chatHeaderName: { fontSize: 15, fontWeight: '700', flexShrink: 1 },
  chatHeaderSub: { fontSize: 11, color: '#64748B', marginTop: 2 },

  // ── Empty Chat ────────────────────────────────────────
  emptyChat: {
    margin: 20,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyChatTitle: { fontSize: 15, fontWeight: '700', marginTop: 4 },
  emptyChatText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },

  // ── Messages ──────────────────────────────────────────
  messagesList: { padding: 16, gap: 4, paddingBottom: 10 },
  messageRow: {
    flexDirection: 'row',
    width: '100%',
    marginVertical: 3,
    alignItems: 'flex-end',
  },
  myRow: { justifyContent: 'flex-end' },
  otherRow: { justifyContent: 'flex-start' },

  msgAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    alignSelf: 'flex-end',
  },
  msgAvatarImg: { width: 30, height: 30, borderRadius: 15 },
  msgAvatarInitials: { color: '#fff', fontWeight: '800', fontSize: 10 },

  bubble: {
    maxWidth: '75%',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
    gap: 4,
  },
  myBubble: {
    backgroundColor: '#14B8A6',
    borderBottomRightRadius: 5,
    shadowColor: '#14B8A6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  otherBubble: {
    borderBottomLeftRadius: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  bubbleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  timeText: { fontSize: 9 },
  seenTick: { fontSize: 10, color: '#ffffffcc' },
  imageAttachment: {
    width: 200,
    height: 140,
    borderRadius: 12,
    marginBottom: 6,
  },

  // ── Input Bar ─────────────────────────────────────────
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 24 : 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 100,
    borderWidth: 1.5,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#14B8A6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#14B8A6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
});
