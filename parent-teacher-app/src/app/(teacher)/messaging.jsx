// ============================================================
// Teacher Messaging Screen – Premium Design
// Contacts: Parents, Admins, Faculty
// Design: Floating contact chips, clean bubbles, attachment bar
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

// Role badge helper
const ROLE_META = {
  PARENT:  { bg: '#14B8A618', color: '#14B8A6', label: 'Parent'  },
  TEACHER: { bg: '#6366F118', color: '#6366F1', label: 'Teacher' },
  ADMIN:   { bg: '#FF3B3018', color: '#FF3B30', label: 'Admin'   },
  STAFF:   { bg: '#FF950018', color: '#FF9500', label: 'Staff'   },
};

const getRoleMeta = (roleLabel) => {
  const key = (roleLabel || '').toUpperCase();
  for (const k in ROLE_META) {
    if (key.includes(k)) return ROLE_META[k];
  }
  return { bg: '#8E8E9318', color: '#8E8E93', label: roleLabel || 'User' };
};

const getInitials = (name) => {
  if (!name) return '??';
  const parts = name.trim().split(' ');
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

export default function TeacherMessagingScreen() {
  const router = useRouter();
  const { user, token } = useContext(AuthContext);
  const theme = useTheme();

  const [contacts, setContacts] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sendingImage, setSendingImage] = useState(false);
  const flatListRef = useRef(null);

  // 1. Fetch contacts
  useEffect(() => {
    const fetchContacts = async () => {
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
        console.log('Failed to fetch teacher contacts:', err.message);
      } finally {
        setLoadingContacts(false);
      }
    };

    fetchContacts();
  }, [token]);

  // 2. Fetch thread messages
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
          if (Array.isArray(data)) {
            setMessages(data);
          }
        }
      } catch (err) {
        console.log('Error fetching thread messages:', err.message);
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
      prev.map((c) => {
        if (String(c.contact_user_id) === String(selectedContact.contact_user_id)) {
          return { ...c, last_message: currentText, last_message_time: tempMsg.created_at };
        }
        return c;
      })
    );

    try {
      const response = await fetch(`${API_URL}/messaging/send_message.php`, {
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

      if (!response.ok) {
        console.warn('Backend send_message error:', response.status);
      }
    } catch (err) {
      console.warn('Network issue sending message:', err.message);
    }
  };

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera roll permissions are required to share pictures.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const selectedAsset = result.assets[0];
        setSendingImage(true);

        const formData = new FormData();
        formData.append('receiver_id', selectedContact.contact_user_id);
        formData.append('attachment', {
          uri: selectedAsset.uri,
          name: 'attachment.jpg',
          type: 'image/jpeg',
        });

        const res = await fetch(`${API_URL}/messaging/send_message.php`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        if (res.ok) {
          // Re-fetch
          const rJson = await res.json();
          if (rJson.data) {
            setMessages((prev) => [...prev, rJson.data]);
            setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
          }
        }
      }
    } catch (err) {
      Alert.alert('Upload Error', err.message || 'Could not upload attachment.');
    } finally {
      setSendingImage(false);
    }
  };

  const filteredContacts = contacts.filter((c) => {
    const roleUpper = (c.role_label || '').toUpperCase();
    const matchesCategory =
      categoryFilter === 'Parents'
        ? roleUpper === 'PARENT'
        : categoryFilter === 'Teachers'
        ? roleUpper === 'TEACHER'
        : categoryFilter === 'Staff'
        ? roleUpper === 'STAFF' || roleUpper === 'ADMIN'
        : true;

    const matchesSearch =
      !searchQuery.trim() ||
      (c.full_name && c.full_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.role_label && c.role_label.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.subtitle && c.subtitle.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  if (loadingContacts) {
    return (
      <ThemedView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#14B8A6" />
        <ThemedText style={{ color: '#64748B', marginTop: 10 }}>Loading conversation inbox…</ThemedText>
      </ThemedView>
    );
  }

  const selectedRole = selectedContact ? getRoleMeta(selectedContact.role_label) : null;

  return (
    <ThemedView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Top Header Block */}
      <View style={styles.topHeader}>
        {/* Search Row */}
        <View style={styles.searchRow}>
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/(teacher)'))}
            style={[styles.backBtn, { backgroundColor: theme.backgroundElement }]}
            activeOpacity={0.7}
          >
            <SymbolView tintColor="#14B8A6" name="chevron.left" size={17} />
          </TouchableOpacity>

          <View style={[styles.searchBar, { backgroundColor: theme.backgroundElement }]}>
            <SymbolView tintColor="#64748B" name="magnifyingglass" size={14} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search parents, teachers or staff…"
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

        {/* Category Filter Tabs */}
        <View style={styles.filterRow}>
          {['All', 'Parents', 'Teachers', 'Staff'].map((cat) => {
            const active = categoryFilter === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategoryFilter(cat)}
                style={[styles.filterTab, active && styles.filterTabActive]}
                activeOpacity={0.75}
              >
                <ThemedText style={[styles.filterTabText, active && styles.filterTabTextActive]}>
                  {cat}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Horizontal Contact Chips */}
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
                style={[styles.contactChip, isSelected && styles.contactChipActive]}
                activeOpacity={0.75}
              >
                {/* Avatar */}
                <View
                  style={[
                    styles.chipAvatar,
                    { backgroundColor: isSelected ? '#14B8A6' : '#CBD5E1' },
                  ]}
                >
                  <ThemedText style={[styles.chipAvatarText, isSelected && { color: '#fff' }]}>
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
                    {c.last_message || c.subtitle || 'Active user'}
                  </ThemedText>
                </View>

                {/* Unread badge */}
                {c.unread_count > 0 && (
                  <View style={styles.unreadBadge}>
                    <ThemedText style={styles.unreadBadgeText}>
                      {c.unread_count > 9 ? '9+' : c.unread_count}
                    </ThemedText>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Selected Contact Banner Header */}
      {selectedContact && (
        <ThemedView type="backgroundElement" style={styles.chatHeaderCard}>
          <View style={styles.chatHeaderAvatar}>
            <ThemedText style={styles.chatHeaderAvatarText}>
              {getInitials(selectedContact.full_name)}
            </ThemedText>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <ThemedText style={styles.chatHeaderName}>
                {selectedContact.full_name}
              </ThemedText>
              <View style={[styles.roleBadge, { backgroundColor: selectedRole?.bg }]}>
                <ThemedText style={[styles.roleBadgeText, { color: selectedRole?.color }]}>
                  {selectedRole?.label}
                </ThemedText>
              </View>
            </View>
            <ThemedText style={styles.chatHeaderSub} numberOfLines={1}>
              {selectedContact.subtitle || 'Direct Consultation Thread'}
            </ThemedText>
          </View>

          {selectedContact.phone ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(`tel:${selectedContact.phone}`)}
              style={styles.callBtn}
              activeOpacity={0.7}
            >
              <SymbolView tintColor="#34C759" name="phone.fill" size={16} />
            </TouchableOpacity>
          ) : null}
        </ThemedView>
      )}

      {/* Message Stream */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          !loadingMessages && (
            <View style={styles.emptyMessages}>
              <SymbolView tintColor="#64748B" name="bubble.left.and.bubble.right" size={36} />
              <ThemedText style={styles.emptyMessagesText}>
                No messages yet. Send a message to start the consultation.
              </ThemedText>
            </View>
          )
        }
        renderItem={({ item }) => {
          const isMe = String(item.sender_id) === String(user?.id);
          const time = item.created_at ? item.created_at.substring(11, 16) : '';

          return (
            <View style={[styles.bubbleWrapper, isMe ? styles.bubbleMe : styles.bubbleThem]}>
              <View
                style={[
                  styles.bubble,
                  isMe ? styles.bubbleMeInner : styles.bubbleThemInner,
                ]}
              >
                {item.attachment_url && (
                  <Image
                    source={{ uri: item.attachment_url }}
                    style={styles.messageImage}
                    resizeMode="cover"
                  />
                )}
                {item.message_text ? (
                  <ThemedText style={[styles.bubbleText, isMe && { color: '#ffffff' }]}>
                    {item.message_text}
                  </ThemedText>
                ) : null}
                {time ? (
                  <ThemedText
                    style={[
                      styles.bubbleTime,
                      isMe ? { color: '#ffffffaa' } : { color: '#64748B' },
                    ]}
                  >
                    {time}
                  </ThemedText>
                ) : null}
              </View>
            </View>
          );
        }}
      />

      {/* Input Toolbar */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <View style={[styles.inputBar, { backgroundColor: theme.backgroundElement }]}>
          <TouchableOpacity
            onPress={handlePickImage}
            style={styles.attachBtn}
            disabled={sendingImage}
            activeOpacity={0.7}
          >
            {sendingImage ? (
              <ActivityIndicator size="small" color="#14B8A6" />
            ) : (
              <SymbolView tintColor="#14B8A6" name="paperclip" size={20} />
            )}
          </TouchableOpacity>

          <TextInput
            style={[styles.msgInput, { color: theme.text }]}
            placeholder="Type a message…"
            placeholderTextColor="#64748B"
            value={inputText}
            onChangeText={setInputText}
            multiline
          />

          <TouchableOpacity
            onPress={handleSend}
            style={[
              styles.sendBtn,
              { backgroundColor: inputText.trim() ? '#14B8A6' : '#94A3B840' },
            ]}
            disabled={!inputText.trim()}
            activeOpacity={0.8}
          >
            <SymbolView tintColor="#ffffff" name="arrow.up" size={17} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topHeader: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 38,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
  },
  filterTabActive: {
    backgroundColor: '#14B8A6',
  },
  filterTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  filterTabTextActive: {
    color: '#ffffff',
  },
  contactChipsRow: {
    gap: 8,
    paddingVertical: 4,
  },
  contactChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  contactChipActive: {
    borderColor: '#14B8A6',
    backgroundColor: '#14B8A610',
  },
  chipAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipAvatarText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#14B8A6',
  },
  chipNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  chipName: {
    fontSize: 12,
    fontWeight: '700',
  },
  roleBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  roleBadgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  chipLastMsg: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  unreadBadge: {
    backgroundColor: '#FF3B30',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  unreadBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
  },
  chatHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  chatHeaderAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#14B8A620',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatHeaderAvatarText: {
    color: '#14B8A6',
    fontSize: 14,
    fontWeight: '800',
  },
  chatHeaderName: {
    fontSize: 14,
    fontWeight: '800',
  },
  chatHeaderSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  callBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#34C75915',
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagesList: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: 10,
  },
  emptyMessages: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  emptyMessagesText: {
    color: '#64748B',
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 240,
  },
  bubbleWrapper: {
    flexDirection: 'row',
  },
  bubbleMe: {
    justifyContent: 'flex-end',
  },
  bubbleThem: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  bubbleMeInner: {
    backgroundColor: '#14B8A6',
    borderBottomRightRadius: 4,
  },
  bubbleThemInner: {
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#1E293B',
  },
  bubbleTime: {
    fontSize: 9,
    alignSelf: 'flex-end',
  },
  messageImage: {
    width: 200,
    height: 150,
    borderRadius: 12,
    marginBottom: 6,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  attachBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  msgInput: {
    flex: 1,
    fontSize: 14,
    maxHeight: 90,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
