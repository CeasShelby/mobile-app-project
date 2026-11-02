import React from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider } from '@/context/AuthContext';
import { SyncProvider } from '@/context/SyncContext';
import { ThemeProvider, useThemeContext } from '@/context/ThemeContext';
import { Colors, LightGradient, LightGradientLocations } from '@/constants/theme';
import { StatusBar } from 'expo-status-bar';

SplashScreen.preventAutoHideAsync();

function MainAppLayout() {
  const { isDark } = useThemeContext();
  return (
    <View style={{ flex: 1, backgroundColor: isDark ? Colors.dark.background : LightGradient[LightGradient.length - 1] }}>
      <StatusBar style="light" />
      {!isDark && (
        <LinearGradient
          colors={LightGradient}
          locations={LightGradientLocations}
          style={StyleSheet.absoluteFill}
        />
      )}
      <AnimatedSplashOverlay />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
    </View>
  );
}

export default function TabLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SyncProvider>
          <MainAppLayout />
        </SyncProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
