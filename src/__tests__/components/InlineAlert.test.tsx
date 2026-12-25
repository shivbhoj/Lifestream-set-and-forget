import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { InlineAlert } from '../../components';

describe('InlineAlert', () => {
  it('uses assertive alert semantics for error and warning variants', () => {
    const { getByTestId, getByText } = render(
      <>
        <InlineAlert
          testID="err-alert"
          variant="error"
          title="Sign in failed"
          message="Invalid credentials."
        />
        <InlineAlert
          testID="warn-alert"
          variant="warning"
          message="One more snooze will escalate."
        />
      </>
    );

    const err = getByTestId('err-alert');
    expect(err.props.accessibilityRole).toBe('alert');
    expect(err.props.accessibilityLiveRegion).toBe('assertive');
    expect(getByText('Sign in failed')).toBeTruthy();
    expect(getByText('Invalid credentials.')).toBeTruthy();

    const warn = getByTestId('warn-alert');
    expect(warn.props.accessibilityRole).toBe('alert');
    expect(warn.props.accessibilityLiveRegion).toBe('assertive');
  });

  it('uses polite status semantics for info and success variants', () => {
    const { getByTestId } = render(
      <>
        <InlineAlert testID="info-alert" message="Default info alert" />
        <InlineAlert
          testID="success-alert"
          variant="success"
          message="Notifications cleared."
        />
      </>
    );

    const info = getByTestId('info-alert');
    expect(info.props.accessibilityRole).toBe('status');
    expect(info.props.accessibilityLiveRegion).toBe('polite');

    const success = getByTestId('success-alert');
    expect(success.props.accessibilityRole).toBe('status');
    expect(success.props.accessibilityLiveRegion).toBe('polite');
  });

  it('renders an accessible dismiss button when onDismiss is provided', () => {
    const onDismiss = jest.fn();
    const { getByLabelText } = render(
      <InlineAlert
        variant="error"
        message="Something went wrong."
        onDismiss={onDismiss}
      />
    );

    fireEvent.press(getByLabelText('Dismiss message'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
