import React from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  type TouchableOpacityProps,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
  type AccessibilityState,
} from 'react-native';
import { COLORS, FONT, RADIUS, SPACING } from '../utils/theme';

export type AccessibleButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'link';

export interface AccessibleButtonProps
  extends Omit<TouchableOpacityProps, 'accessibilityRole' | 'style'> {
  /** Visible button label; also used as default accessibilityLabel when accessibilityLabel is omitted. */
  label?: string;
  /** Explicit accessible name. Required when children do not provide a string label. */
  accessibilityLabel?: string;
  /** Semantic role; defaults to "button". */
  accessibilityRole?: 'button' | 'link';
  /** Shows a loading indicator, disables interaction, and exposes accessibilityState.busy = true. */
  loading?: boolean;
  /** Optional visual style preset using theme tokens. */
  variant?: AccessibleButtonVariant;
  /** Optional container style overrides. */
  style?: StyleProp<ViewStyle>;
  /** Optional text style overrides when rendering `label`. */
  textStyle?: StyleProp<TextStyle>;
  /** Custom activity indicator color when `loading` is true. */
  loadingIndicatorColor?: string;
  children?: React.ReactNode;
}

export const AccessibleButton = React.forwardRef<
  React.ElementRef<typeof TouchableOpacity>,
  AccessibleButtonProps
>(function AccessibleButton(
  {
    label,
    accessibilityLabel,
    accessibilityRole = 'button',
    accessibilityHint,
    accessibilityState,
    loading = false,
    disabled = false,
    variant,
    style,
    textStyle,
    loadingIndicatorColor,
    children,
    ...rest
  },
  ref
) {
  const isDisabled = Boolean(disabled || loading);
  const resolvedLabel = accessibilityLabel ?? label;

  const mergedAccessibilityState: AccessibilityState = {
    ...accessibilityState,
    disabled: isDisabled,
    busy: Boolean(loading),
  };

  const indicatorColor =
    loadingIndicatorColor ??
    (variant === 'primary' || variant === 'danger' ? '#fff' : COLORS.primary);

  return (
    <TouchableOpacity
      ref={ref}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={resolvedLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={mergedAccessibilityState}
      disabled={isDisabled}
      style={[
        styles.base,
        variant ? variantStyles[variant] : undefined,
        isDisabled && styles.disabled,
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={indicatorColor} size="small" />
      ) : children !== undefined ? (
        children
      ) : (
        <Text
          style={[
            styles.labelBase,
            variant ? variantTextStyles[variant] : undefined,
            textStyle,
          ]}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  labelBase: {
    fontSize: FONT.md,
    fontWeight: '600',
    color: COLORS.text,
  },
});

const variantStyles = StyleSheet.create({
  primary: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
  },
  secondary: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
  },
  danger: {
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    paddingHorizontal: SPACING.md,
  },
  ghost: {
    backgroundColor: 'transparent',
    paddingHorizontal: SPACING.sm,
  },
  link: {
    backgroundColor: 'transparent',
    paddingHorizontal: SPACING.xs,
  },
});

const variantTextStyles = StyleSheet.create({
  primary: {
    color: '#fff',
    fontWeight: '700',
  },
  secondary: {
    color: COLORS.text,
    fontWeight: '600',
  },
  danger: {
    color: '#fff',
    fontWeight: '700',
  },
  ghost: {
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  link: {
    color: COLORS.primary,
    fontSize: FONT.sm,
    fontWeight: '600',
  },
});
