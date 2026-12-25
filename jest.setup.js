'use strict';

// Minimal environment shims expected by React Native internals.
if (typeof global.__DEV__ === 'undefined') {
  global.__DEV__ = true;
}

// Mock react-native-url-polyfill so supabase.ts's polyfill import is a no-op.
jest.mock('react-native-url-polyfill/auto', () => {});

// Mock react-native with lightweight host components and APIs our source files reference
// so we never trigger TurboModule lookups for SettingsManager etc.
jest.mock('react-native', () => {
  const React = require('react');

  function flattenStyle(style) {
    if (!style) return {};
    if (!Array.isArray(style)) return style;
    return style.reduce((acc, item) => {
      if (!item) return acc;
      return Object.assign(acc, flattenStyle(item));
    }, {});
  }

  function createHostComponent(name) {
    const Component = React.forwardRef(function MockRNComponent(props, ref) {
      return React.createElement(name, { ...props, ref }, props.children);
    });
    Component.displayName = name;
    return Component;
  }

  const Modal = React.forwardRef(function Modal(props, ref) {
    if (!props.visible) return null;
    return React.createElement('Modal', { ...props, ref }, props.children);
  });
  Modal.displayName = 'Modal';

  return {
    View: createHostComponent('View'),
    Text: createHostComponent('Text'),
    TextInput: createHostComponent('TextInput'),
    TouchableOpacity: createHostComponent('TouchableOpacity'),
    ScrollView: createHostComponent('ScrollView'),
    KeyboardAvoidingView: createHostComponent('KeyboardAvoidingView'),
    ActivityIndicator: createHostComponent('ActivityIndicator'),
    Switch: createHostComponent('Switch'),
    RefreshControl: createHostComponent('RefreshControl'),
    SectionList: createHostComponent('SectionList'),
    Modal,
    AccessibilityInfo: {
      announceForAccessibility: jest.fn(),
      isScreenReaderEnabled: jest.fn(() => Promise.resolve(false)),
    },
    AppState: {
      addEventListener: jest.fn(() => ({ remove: jest.fn() })),
      currentState: 'active',
    },
    Alert: { alert: jest.fn() },
    Platform: { OS: 'ios', select: jest.fn((obj) => obj.ios) },
    StyleSheet: {
      create: jest.fn((s) => s),
      flatten: jest.fn(flattenStyle),
    },
  };
});

// Mock expo-notifications so notification tests don't need a real Expo runtime.
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notif-id')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  cancelAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve()),
  getAllScheduledNotificationsAsync: jest.fn(() => Promise.resolve([])),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  AndroidImportance: { MAX: 5, HIGH: 4, DEFAULT: 3 },
}));
