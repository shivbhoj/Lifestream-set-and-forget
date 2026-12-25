import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import { AccessibleButton } from '../../components';

describe('AccessibleButton', () => {
  it('renders with default button role, label, and 44x44 minimum target size', () => {
    const onPress = jest.fn();
    const { getByLabelText, getByText } = render(
      <AccessibleButton label="Save" onPress={onPress} />
    );

    const button = getByLabelText('Save');
    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityState).toEqual({ disabled: false, busy: false });
    expect(getByText('Save')).toBeTruthy();

    const flattened = StyleSheet.flatten(button.props.style);
    expect(flattened.minHeight).toBeGreaterThanOrEqual(44);
    expect(flattened.minWidth).toBeGreaterThanOrEqual(44);

    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('supports link role and custom accessibilityLabel with children', () => {
    const { getByLabelText } = render(
      <AccessibleButton
        accessibilityRole="link"
        accessibilityLabel="Go to sign up"
        variant="link"
      >
        <Text>Sign Up</Text>
      </AccessibleButton>
    );

    const link = getByLabelText('Go to sign up');
    expect(link.props.accessibilityRole).toBe('link');
  });

  it('exposes disabled and busy states while loading', () => {
    const { getByLabelText, queryByText } = render(
      <AccessibleButton label="Submit" variant="primary" loading />
    );

    const button = getByLabelText('Submit');
    expect(button.props.disabled).toBe(true);
    expect(button.props.accessibilityState).toEqual({ disabled: true, busy: true });
    expect(queryByText('Submit')).toBeNull();
  });

  it('supports danger, secondary, and ghost variants and disabled state', () => {
    const { getByLabelText } = render(
      <>
        <AccessibleButton label="Delete" variant="danger" disabled />
        <AccessibleButton label="Cancel" variant="secondary" />
        <AccessibleButton label="Skip" variant="ghost" loading />
      </>
    );

    expect(getByLabelText('Delete').props.accessibilityState).toEqual({
      disabled: true,
      busy: false,
    });
    expect(getByLabelText('Cancel').props.accessibilityRole).toBe('button');
    expect(getByLabelText('Skip').props.accessibilityState).toEqual({
      disabled: true,
      busy: true,
    });
  });
});
