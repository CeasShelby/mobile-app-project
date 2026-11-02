import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useTheme } from '@/hooks/use-theme';
import { TeacherClassProvider } from '@/context/TeacherClassContext';
import { useSync } from '@/context/SyncContext';
import { HeaderBackButton } from '@/components/HeaderBackButton';

function TeacherTabs() {
  const theme = useTheme();
  const { unreadCounts } = useSync();

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        sceneStyle: { backgroundColor: 'transparent' },
        headerStyle: {
          backgroundColor: theme.background,
          shadowColor: 'transparent',
          elevation: 0,
          borderBottomWidth: 0,
        },
        headerTitleStyle: {
          fontWeight: '700',
          fontSize: 17,
          color: theme.background === 'transparent' ? '#FFFFFF' : theme.text,
        },
        headerTintColor: theme.background === 'transparent' ? '#FFFFFF' : theme.text,
        tabBarStyle: {
          backgroundColor: theme.backgroundElement,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? 24 : 10,
          height: Platform.OS === 'ios' ? 84 : 64,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
          elevation: 10,
        },
        tabBarActiveTintColor: '#14B8A6',
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarBadgeStyle: {
          backgroundColor: '#FF3B30',
          color: '#FFFFFF',
          fontSize: 10,
          fontWeight: 'bold',
          borderRadius: 10,
          minWidth: 18,
          height: 18,
          lineHeight: Platform.OS === 'ios' ? 18 : 16,
          textAlign: 'center',
          paddingHorizontal: 3,
          borderWidth: 0,
          borderColor: 'transparent',
          overflow: 'hidden',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Teacher Home (S.1–S.6)',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'house.fill', android: 'home', web: 'home' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Roll-Call Attendance',
          tabBarLabel: 'Attendance',
          headerLeft: () => <HeaderBackButton fallbackRoute="/(teacher)" label="Home" />,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'checkmark.circle.fill', android: 'fact_check', web: 'fact_check' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: 'Assessment Marks',
          tabBarLabel: 'Marks & Progress',
          headerLeft: () => <HeaderBackButton fallbackRoute="/(teacher)" label="Home" />,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'plus.square.fill', android: 'add_chart', web: 'add_chart' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="messaging"
        options={{
          title: 'Parent Chat Inbox',
          tabBarLabel: 'Messages',
          headerLeft: () => <HeaderBackButton fallbackRoute="/(teacher)" label="Home" />,
          tabBarBadge: unreadCounts?.unread_messages > 0 ? unreadCounts.unread_messages : undefined,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'bubble.left.and.bubble.right.fill', android: 'chat', web: 'chat' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'School Noticeboard',
          tabBarLabel: 'Notices',
          headerLeft: () => <HeaderBackButton fallbackRoute="/(teacher)" label="Home" />,
          tabBarBadge: unreadCounts?.unread_notifications > 0 ? unreadCounts.unread_notifications : undefined,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'megaphone.fill', android: 'campaign', web: 'campaign' }}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}

export default function TeacherLayout() {
  return (
    <TeacherClassProvider>
      <TeacherTabs />
    </TeacherClassProvider>
  );
}
