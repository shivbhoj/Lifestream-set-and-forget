import React, { useId } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  type TextInputProps,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { COLORS, FONT, RADIUS, SPACING } from '../utils/theme';

export interface FormFieldProps extends Omit<TextInputProps, 'style'> {
  /** Visible label text associated programmatically with the input. */
  label: string;
  /** Marks the field as required with a visual indicator and aria-required. */
  required?: boolean;
  /** Optional inline validation error message. */
  error?: string | null;
  /** Optional helper text shown below the input when there is no error. */
  helperText?: string;
  /** Optional explicit base ID for deterministic nativeID/aria-labelledby values. */
  id?: string;
  /** Optional outer container style. */
  containerStyle?: StyleProp<ViewStyle>;
  /** Optional label text style. */
  labelStyle?: StyleProp<TextStyle>;
  /** Optional TextInput style override. */
  inputStyle?: StyleProp<TextStyle>;
}

export const FormField = React.forwardRef<
  React.ElementRef<typeof TextInput>,
  FormFieldProps
>(function FormField(
  {
    label,
    required = false,
    error,
    helperText,
    id,
    containerStyle,
    labelStyle,
    inputStyle,
    accessibilityLabel,
    placeholderTextColor = COLORS.textMuted,
    multiline,
    ...inputProps
  },
  ref
) {
  const generatedId = useId();
  const baseId = id ?? `field-${generatedId}`;
  const labelId = `${baseId}-label`;
  const errorId = `${baseId}-error`;
  const helperId = `${baseId}-helper`;

  const hasError = Boolean(error);
  const describedBy = hasError ? errorId : helperText ? helperId : undefined;

  const webAriaProps: Record<string, unknown> = {
    'aria-required': required,
    'aria-invalid': hasError,
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
  };

  return (
    <View style={[styles.container, containerStyle]}>
      <Text nativeID={labelId} style={[styles.label, labelStyle]}>
        {label}
        {required ? (
          <Text
            style={styles.requiredMark}
            accessibilityElementsHidden={true}
            importantForAccessibility="no"
          >
            {' '}*
          </Text>
        ) : null}
      </Text>

      <TextInput
        ref={ref}
        accessibilityLabel={accessibilityLabel ?? (required ? `${label}, required` : label)}
        accessibilityLabelledBy={labelId}
        aria-labelledby={labelId}
        placeholderTextColor={placeholderTextColor}
        multiline={multiline}
        style={[
          styles.input,
          multiline && styles.textArea,
          hasError && styles.inputError,
          inputStyle,
        ]}
        {...webAriaProps}
        {...inputProps}
      />

      {hasError ? (
        <Text
          nativeID={errorId}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={styles.errorText}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text nativeID={helperId} style={styles.helperText}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },
  label: {
    fontSize: FONT.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  requiredMark: {
    color: COLORS.danger,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    minHeight: 44,
    fontSize: FONT.md,
    color: COLORS.text,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: COLORS.danger,
  },
  errorText: {
    fontSize: FONT.sm,
    color: COLORS.danger,
    fontWeight: '500',
  },
  helperText: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
  },
});
