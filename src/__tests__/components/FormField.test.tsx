import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { FormField } from '../../components';

describe('FormField', () => {
  it('associates label nativeID with TextInput accessibilityLabelledBy and accessibilityLabel', () => {
    const onChangeText = jest.fn();
    const { getByLabelText, getByText } = render(
      <FormField
        id="email"
        label="Email"
        required
        value=""
        onChangeText={onChangeText}
      />
    );

    const label = getByText(/Email/);
    expect(label.props.nativeID).toBe('email-label');

    const input = getByLabelText(/Email/);
    expect(input.props.accessibilityLabel).toBe('Email, required');
    expect(input.props.accessibilityLabelledBy).toBe('email-label');
    expect(input.props['aria-labelledby']).toBe('email-label');
    expect(input.props['aria-required']).toBe(true);
    expect(input.props['aria-invalid']).toBe(false);

    fireEvent.changeText(input, 'user@example.com');
    expect(onChangeText).toHaveBeenCalledWith('user@example.com');
  });

  it('renders inline error message and marks input aria-invalid', () => {
    const { getByLabelText, getByText } = render(
      <FormField
        id="password"
        label="Password"
        error="Password must be at least 8 characters."
        helperText="Use 8+ chars"
      />
    );

    const input = getByLabelText('Password');
    expect(input.props['aria-invalid']).toBe(true);
    expect(input.props['aria-describedby']).toBe('password-error');

    const errorText = getByText('Password must be at least 8 characters.');
    expect(errorText.props.nativeID).toBe('password-error');
    expect(errorText.props.accessibilityRole).toBe('alert');
    expect(errorText.props.accessibilityLiveRegion).toBe('assertive');
  });

  it('renders helperText when no error is present and supports multiline', () => {
    const { getByLabelText, getByText } = render(
      <FormField
        label="Notes"
        helperText="Optional details"
        multiline
        numberOfLines={3}
      />
    );

    const input = getByLabelText('Notes');
    expect(input.props.multiline).toBe(true);
    expect(input.props['aria-describedby']).toContain('-helper');
    expect(getByText('Optional details')).toBeTruthy();
  });
});
