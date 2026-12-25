import React from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { render, act } from '@testing-library/react-native';
import { useNotifications } from '../hooks/useNotifications';

function HookHarness({
  onRender,
}: {
  onRender: (val: ReturnType<typeof useNotifications>) => void;
}) {
  const value = useNotifications();
  onRender(value);
  return null;
}

describe('useNotifications', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  });

  it('requests permissions, schedules reminders across urgency levels, and cancels', async () => {
    let latest!: ReturnType<typeof useNotifications>;
    render(<HookHarness onRender={(v) => { latest = v; }} />);

    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'granted' });
    expect(await latest.requestPermissions()).toBe(true);

    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'denied' });
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({ status: 'granted' });
    expect(await latest.requestPermissions()).toBe(true);

    const trigger = new Date(Date.now() + 86400000);
    await act(async () => {
      await latest.scheduleReminder('r1', 'Passport', 1, trigger);
      await latest.scheduleReminder('r1', 'Passport', 5, trigger);
      await latest.scheduleReminder('r1', 'Passport', 30, trigger);
    });
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(3);

    (Notifications.getAllScheduledNotificationsAsync as jest.Mock).mockResolvedValueOnce([
      { identifier: 'r1-1d' },
      { identifier: 'r2-1d' },
    ]);
    await latest.cancelReminder('r1');
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('r1-1d');

    await latest.cancelAll();
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
  });

  it('configures Android notification channels on Android', () => {
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    render(<HookHarness onRender={() => {}} />);
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledTimes(3);
  });
});
