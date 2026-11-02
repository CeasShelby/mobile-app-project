import '@/global.css';
import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F172A',
    background: 'transparent',    // Gradient is painted once in the root layout
    surface: '#F4F8FA',           // Solid fallback for modals, sticky headers, bottom bars
    backgroundElement: 'rgba(255,255,255,0.92)', // Frosted white card over the gradient
    backgroundSelected: '#E2E8F0', // Defined active pills / buttons
    textSecondary: '#475569',      // Slate 600 - crisp, readable secondary text
    primaryTeal: '#0D9488',
    tealAccent: '#14B8A6',
    primaryViolet: '#6366F1',
    violetAccent: '#7C3AED',
    border: '#E2E8F0',            // Solid, crisp card & element boundary
  },
  dark: {
    text: '#F8FAFC',
    background: '#0B1120',        // Deep midnight canvas
    surface: '#0B1120',           // Same as background in dark mode
    backgroundElement: '#1E293B', // Elevated slate card surface
    backgroundSelected: '#334155', // Active pill surface
    textSecondary: '#94A3B8',      // Slate 400 - high contrast dark mode text
    primaryTeal: '#14B8A6',
    tealAccent: '#2DD4BF',
    primaryViolet: '#8B5CF6',
    violetAccent: '#A78BFA',
    border: '#334155',            // Subtle midnight card border
  },
};

// Light-theme screen gradient (matches the SaaS reference): teal-blue top -> icy white bottom
export const LightGradient = ['#2E7C98', '#5B9FB8', '#8DBBCB', '#B9D6E0', '#DDEAF0', '#EEF4F7'];
export const LightGradientLocations = [0, 0.18, 0.4, 0.62, 0.82, 1];

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
};

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
