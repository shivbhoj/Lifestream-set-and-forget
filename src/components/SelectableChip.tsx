import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { COLORS, FONT, RADIUS, SPACING } from '../utils/theme';

export interface SelectableChipProps {
  /** Visible text label of the chip. */
  label: string;
  /** Optional decorative emoji or icon rendered before the label. */
  icon?: string;
  /** Whether the chip is currently selected. */
  selected: boolean;
  /** Handler invoked when the chip is pressed. */
  onPress: () => void;
  /** Disables interaction when true. */
  disabled?: boolean;
  /** Optional explicit accessibility label (defaults to `label`). */
  accessibilityLabel?: string;
  /** Optional accessibility hint. */
  accessibilityHint?: string;
  /** Optional container style override. */
  style?: StyleProp<ViewStyle>;
  /** Optional label text style override. */
  labelStyle?: StyleProp<TextStyle>;
  testID?: string;
}

export function SelectableChip({
  label,
  icon,
  selected,
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  labelStyle,
  testID,
}: SelectableChipProps) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        selected && styles.chipSelected,
        disabled && styles.chipDisabled,
        style,
      ]}
      testID={testID}
    >
      {icon ? (
        <Text
          style={styles.icon}
          accessibilityElementsHidden={true}
          importantForAccessibility="no"
        >
          {icon}
        </Text>
      ) : null}
      <Text
        style={[
          styles.label,
          selected && styles.labelSelected,
          labelStyle,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  chipDisabled: {
    opacity: 0.5,
  },
  icon: {
    fontSize: 16,
  },
  label: {
    fontSize: FONT.sm,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  labelSelected: {
    color: COLORS.primary,
  },
});
