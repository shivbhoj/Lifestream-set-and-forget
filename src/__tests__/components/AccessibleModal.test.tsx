import React from 'react';
import { Platform, Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { AccessibleModal, AccessibleButton } from '../../components';
import { handleModalTabKey } from '../../components/AccessibleModal';

describe('AccessibleModal', () => {
  const originalPlatformOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', {
      value: originalPlatformOS,
      configurable: true,
    });
    delete (global as Record<string, unknown>).document;
    delete (global as Record<string, unknown>).requestAnimationFrame;
    delete (global as Record<string, unknown>).cancelAnimationFrame;
  });

  it('does not render content when visible is false', () => {
    const { queryByText } = render(
      <AccessibleModal visible={false} onClose={jest.fn()} title="Hidden modal">
        <Text>Body</Text>
      </AccessibleModal>
    );
    expect(queryByText('Hidden modal')).toBeNull();
  });

  it('sets accessibilityViewIsModal and renders Heading title and description on native', () => {
    const onClose = jest.fn();
    const { getByTestId, getByText } = render(
      <AccessibleModal
        testID="confirm-modal"
        visible={true}
        onClose={onClose}
        title="Delete this reminder?"
        description="This cannot be undone."
      >
        <AccessibleButton label="Delete" onPress={jest.fn()} />
      </AccessibleModal>
    );

    const overlay = getByTestId('confirm-modal');
    expect(overlay.props.accessibilityViewIsModal).toBe(true);

    const title = getByText('Delete this reminder?');
    expect(title.props.accessibilityRole).toBe('header');
    expect(getByText('This cannot be undone.')).toBeTruthy();
  });

  it('handles web dialog semantics, Escape dismissal, and focus restoration', () => {
    Object.defineProperty(Platform, 'OS', {
      value: 'web',
      configurable: true,
    });

    const listeners: Record<string, ((e: KeyboardEvent) => void)[]> = {};
    const triggerFocus = jest.fn();

    const mockDocument = {
      activeElement: { focus: triggerFocus } as unknown,
      addEventListener: jest.fn((event: string, cb: (e: KeyboardEvent) => void) => {
        listeners[event] = listeners[event] ?? [];
        listeners[event].push(cb);
      }),
      removeEventListener: jest.fn((event: string, cb: (e: KeyboardEvent) => void) => {
        listeners[event] = (listeners[event] ?? []).filter((fn) => fn !== cb);
      }),
    };
    (global as Record<string, unknown>).document = mockDocument;
    (global as Record<string, unknown>).requestAnimationFrame = (cb: () => void) => {
      cb();
      return 1;
    };
    (global as Record<string, unknown>).cancelAnimationFrame = jest.fn();

    const onClose = jest.fn();
    const triggerRef = { current: { focus: triggerFocus } };

    const { rerender, getByTestId, unmount } = render(
      <AccessibleModal
        testID="web-modal"
        visible={true}
        onClose={onClose}
        title="Snooze until…"
        description="Pick a duration."
        triggerRef={triggerRef}
      >
        <AccessibleButton label="24 hours" onPress={jest.fn()} />
      </AccessibleModal>
    );

    const overlay = getByTestId('web-modal');
    const dialog = overlay.children[0] as { props: Record<string, unknown> };
    expect(dialog.props.role).toBe('dialog');
    expect(dialog.props['aria-modal']).toBe(true);
    expect(dialog.props['aria-labelledby']).toBeDefined();
    expect(dialog.props['aria-describedby']).toBeDefined();

    // Simulate Tab keydown on document
    const preventTab = jest.fn();
    listeners.keydown.forEach((cb) =>
      cb({ key: 'Tab', shiftKey: false, preventDefault: preventTab } as unknown as KeyboardEvent)
    );

    // Simulate Escape keydown
    const preventEscape = jest.fn();
    listeners.keydown.forEach((cb) =>
      cb({ key: 'Escape', preventDefault: preventEscape } as unknown as KeyboardEvent)
    );
    expect(preventEscape).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);

    // Close modal to verify focus restoration to triggerRef
    rerender(
      <AccessibleModal
        testID="web-modal"
        visible={false}
        onClose={onClose}
        title="Snooze until…"
        description="Pick a duration."
        triggerRef={triggerRef}
      >
        <AccessibleButton label="24 hours" onPress={jest.fn()} />
      </AccessibleModal>
    );
    expect(triggerFocus).toHaveBeenCalled();
    expect(mockDocument.removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));

    unmount();
  });

  it('restores focus to previousActiveElement when triggerRef is omitted', () => {
    Object.defineProperty(Platform, 'OS', {
      value: 'web',
      configurable: true,
    });

    const prevFocus = jest.fn();
    const mockDocument = {
      activeElement: { focus: prevFocus },
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };
    (global as Record<string, unknown>).document = mockDocument;

    const { rerender, getByText, unmount } = render(
      <AccessibleModal visible={true} onClose={jest.fn()} title="Info dialog">
        <Text>No buttons here</Text>
      </AccessibleModal>
    );

    expect(getByText('Info dialog').props.tabIndex).toBe(-1);

    rerender(
      <AccessibleModal visible={false} onClose={jest.fn()} title="Info dialog">
        <Text>No buttons here</Text>
      </AccessibleModal>
    );
    expect(prevFocus).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('traps Tab and Shift+Tab focus within the modal container', () => {
    const first = { focus: jest.fn() };
    const last = { focus: jest.fn() };
    const container = { querySelectorAll: jest.fn(() => [first, last]) };

    // Forward Tab from last wraps to first
    const prevent1 = jest.fn();
    handleModalTabKey({ shiftKey: false, preventDefault: prevent1 }, container, last);
    expect(prevent1).toHaveBeenCalled();
    expect(first.focus).toHaveBeenCalledTimes(1);

    // Shift+Tab from first wraps to last
    const prevent2 = jest.fn();
    handleModalTabKey({ shiftKey: true, preventDefault: prevent2 }, container, first);
    expect(prevent2).toHaveBeenCalled();
    expect(last.focus).toHaveBeenCalledTimes(1);

    // Empty focusable container prevents default safely
    const prevent3 = jest.fn();
    handleModalTabKey(
      { shiftKey: false, preventDefault: prevent3 },
      { querySelectorAll: () => [] },
      null
    );
    expect(prevent3).toHaveBeenCalled();

    // Null container is a no-op
    const prevent4 = jest.fn();
    handleModalTabKey({ shiftKey: false, preventDefault: prevent4 }, null, null);
    expect(prevent4).not.toHaveBeenCalled();
  });
});
