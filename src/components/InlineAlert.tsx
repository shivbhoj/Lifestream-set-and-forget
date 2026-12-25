import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type AccessibilityRole,
} from 'react-native';
import { COLORS, FONT, RADIUS, SPACING } from '../utils/theme';
import { AccessibleButton } from './AccessibleButton';

export type InlineAlertVariant = 'error' | 'warning' | 'info' | 'success';

export interface InlineAlertProps {
  /** Visual and semantic severity variant. */
  variant?: InlineAlertVariant;
  /** Optional bold heading line inside the alert. */
  title?: string;
  /** Primary alert or status message. */
  message: string;
  /** Optional callback to render a dismiss button. */
  onDismiss?: () => void;
  /** Optional container style override. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const VARIANT_CONFIG: Record<
  InlineAlertVariant,
  {
    bg: string;
    border: string;
    text: string;
    assertive: boolean;
  }
> = {
  error: {
    bg: COLORS.dangerLight,
    border: COLORS.danger,
    text: COLORS.danger,
    assertive: true,
  },
  warning: {
    bg: COLORS.warningLight,
    border: COLORS.warning,
    text: COLORS.warning,
    assertive: true,
  },
  info: {
    bg: COLORS.primaryLight,
    border: COLORS.primary,
    text: COLORS.primary,
    assertive: false,
  },
  success: {
    bg: COLORS.successLight,
    border: COLORS.success,
    text: COLORS.success,
    assertive: false,
  },
};

export function InlineAlert({
  variant = 'info',
  title,
  message,
  onDismiss,
  style,
  testID,
}: InlineAlertProps) {
  const config = VARIANT_CONFIG[variant];
  const liveRegion = config.assertive ? 'assertive' : 'polite';
  const role = config.assertive ? 'alert' : 'status';

  return (
    <View
      accessibilityRole={role as AccessibilityRole}
      role={role}
      accessibilityLiveRegion={liveRegion}
      aria-live={liveRegion}
      style={[
        styles.container,
        {
          backgroundColor: config.bg,
          borderColor: config.border,
        },
        style,
      ]}
      testID={testID}
    >
      <View style={styles.content}>
        {title ? (
          <Text style={[styles.title, { color: config.text }]}>{title}</Text>
        ) : null}
        <Text style={[styles.message, { color: config.text }]}>{message}</Text>
      </View>

      {onDismiss ? (
        <AccessibleButton
          accessibilityLabel="Dismiss message"
          onPress={onDismiss}
          style={styles.dismissButton}
        >
          <Text
            style={[styles.dismissText, { color: config.text }]}
            accessibilityElementsHidden={true}
            importantForAccessibility="no"
          >
            ✕
          </Text>
        </AccessibleButton>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  content: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: FONT.sm,
    fontWeight: '700',
  },
  message: {
    fontSize: FONT.sm,
    fontWeight: '500',
    lineHeight: 20,
  },
  dismissButton: {
    minWidth: 44,
    minHeight: 44,
    marginRight: -SPACING.sm,
    marginVertical: -SPACING.sm,
  },
  dismissText: {
    fontSize: FONT.md,
    fontWeight: '700',
  },
});
