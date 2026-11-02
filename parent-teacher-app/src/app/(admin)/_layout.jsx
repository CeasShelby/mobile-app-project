import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useTheme } from '@/hooks/use-theme';
import { useSync } from '@/context/SyncContext';
import { HeaderBackButton } from '@/components/HeaderBackButton';

export default function AdminLayout() {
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
          title: 'Admin Hub',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'lock.shield.fill', android: 'admin_panel_settings', web: 'admin_panel_settings' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="teachers"
        options={{
          title: 'Manage Teachers',
          tabBarLabel: 'Teachers',
          headerLeft: () => <HeaderBackButton fallbackRoute="/(admin)" label="Home" />,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'person.badge.key.fill', android: 'supervisor_account', web: 'supervisor_account' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="parents"
        options={{
          title: 'Manage Parents',
          tabBarLabel: 'Parents',
          headerLeft: () => <HeaderBackButton fallbackRoute="/(admin)" label="Home" />,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'person.2.fill', android: 'people', web: 'people' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="students"
        options={{
          title: 'Manage Students',
          tabBarLabel: 'Students',
          headerLeft: () => <HeaderBackButton fallbackRoute="/(admin)" label="Home" />,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'graduationcap.fill', android: 'school', web: 'school' }}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'System Bulletins',
          tabBarLabel: 'Bulletins',
          headerLeft: () => <HeaderBackButton fallbackRoute="/(admin)" label="Home" />,
          tabBarBadge: unreadCounts?.unread_notifications > 0 ? unreadCounts.unread_notifications : undefined,
          tabBarIcon: ({ color, size }) => (
            <SymbolView
              tintColor={color}
              name={{ ios: 'bell.badge.fill', android: 'notifications_active', web: 'notifications_active' }}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
