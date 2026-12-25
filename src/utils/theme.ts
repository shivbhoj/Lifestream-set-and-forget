export const COLORS = {
  primary: '#2563EB',      // blue-600
  primaryLight: '#EFF6FF', // blue-50
  danger: '#B91C1C',       // red-700
  dangerLight: '#FEF2F2',  // red-50
  warning: '#B45309',      // amber-700
  warningLight: '#FFFBEB', // amber-50
  success: '#15803D',      // green-700
  successLight: '#F0FDF4', // green-50
  text: '#111827',         // gray-900
  textMuted: '#4B5563',    // gray-600
  border: '#E5E7EB',       // gray-200
  borderStrong: '#6B7280', // gray-500
  background: '#F9FAFB',   // gray-50
  surface: '#FFFFFF',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const RADIUS = {
  sm: 6,
  md: 10,
  lg: 16,
  full: 9999,
} as const;

export const FONT = {
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 26,
} as const;
