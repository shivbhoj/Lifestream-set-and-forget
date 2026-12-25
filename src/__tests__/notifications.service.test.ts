import * as Notifications from 'expo-notifications';
import {
  scheduleAllNotifications,
  cancelReminderNotifications,
} from '../services/notifications';
import type { Reminder } from '../types';

function makeReminder(overrides: Partial<Reminder> = {}): Reminder {
  const future = new Date();
  future.setDate(future.getDate() + 60);
  return {
    id: 'rem-1',
    user_id: 'user-1',
    title: 'Renew passport',
    description: null,
    category: 'identity',
    status: 'active',
    item_start_date: null,
    expiration_date: future.toISOString(),
    completed_at: null,
    reminder_intervals: [30, 7, 1],
    escalation_enabled: true,
    next_notification_at: null,
    last_notified_at: null,
    notification_count: 0,
    snooze_until: null,
    snooze_count: 0,
    max_snoozes: 3,
    tags: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('notifications service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('cancels existing notifications matching the reminder prefix', async () => {
    (Notifications.getAllScheduledNotificationsAsync as jest.Mock).mockResolvedValueOnce([
      { identifier: 'rem-1-30d' },
      { identifier: 'rem-1-7d' },
      { identifier: 'rem-2-1d' },
    ]);

    await cancelReminderNotifications('rem-1');

    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledTimes(2);
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('rem-1-30d');
    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith('rem-1-7d');
  });

  it('schedules all future notification triggers after cancelling old ones', async () => {
    (Notifications.getAllScheduledNotificationsAsync as jest.Mock).mockResolvedValueOnce([]);
    const reminder = makeReminder();

    await scheduleAllNotifications(reminder);

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(3);
  });
});
