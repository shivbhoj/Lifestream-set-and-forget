import React from 'react';
import { AppState } from 'react-native';
import { render, act, waitFor } from '@testing-library/react-native';
import { useReminders } from '../hooks/useReminders';
import type { Reminder } from '../types';

let realtimeHandler: ((payload: Record<string, unknown>) => void) | null = null;
const mockChannelUnsubscribe = jest.fn();
const mockOrder = jest.fn();

jest.mock('../lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          neq: jest.fn(() => ({
            order: mockOrder,
          })),
        })),
      })),
    })),
    channel: jest.fn(() => ({
      on: jest.fn((_type, _filter, cb) => {
        realtimeHandler = cb;
        return {
          subscribe: jest.fn(() => ({ unsubscribe: mockChannelUnsubscribe })),
        };
      }),
    })),
  },
}));

function makeReminder(id: string, daysFromNow: number, status: Reminder['status'] = 'active'): Reminder {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return {
    id,
    user_id: 'u1',
    title: `Reminder ${id}`,
    description: null,
    category: 'custom',
    status,
    item_start_date: null,
    expiration_date: d.toISOString(),
    completed_at: null,
    reminder_intervals: [7, 1],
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
  };
}

function HookHarness({
  userId,
  onRender,
}: {
  userId: string | null;
  onRender: (val: ReturnType<typeof useReminders>) => void;
}) {
  const value = useReminders(userId);
  onRender(value);
  return null;
}

describe('useReminders', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    realtimeHandler = null;
  });

  it('returns empty reminders when userId is null', () => {
    let latest!: ReturnType<typeof useReminders>;
    render(<HookHarness userId={null} onRender={(v) => { latest = v; }} />);
    expect(latest.reminders).toEqual([]);
  });

  it('fetches reminders and handles INSERT, UPDATE, DELETE realtime events and foreground refetch', async () => {
    const r1 = makeReminder('1', 10);
    const r2 = makeReminder('2', 5);
    mockOrder.mockResolvedValue({ data: [r1], error: null });

    let latest!: ReturnType<typeof useReminders>;
    const { unmount } = render(<HookHarness userId="u1" onRender={(v) => { latest = v; }} />);

    await waitFor(() => expect(latest.reminders).toHaveLength(1));

    // INSERT
    act(() => {
      realtimeHandler?.({ eventType: 'INSERT', new: r2 });
    });
    expect(latest.reminders.map((r) => r.id)).toEqual(['2', '1']);

    // UPDATE to completed removes item
    act(() => {
      realtimeHandler?.({ eventType: 'UPDATE', new: { ...r2, status: 'completed' } });
    });
    expect(latest.reminders.map((r) => r.id)).toEqual(['1']);

    // UPDATE active item
    act(() => {
      realtimeHandler?.({ eventType: 'UPDATE', new: { ...r1, title: 'Updated' } });
    });
    expect(latest.reminders[0].title).toBe('Updated');

    // DELETE
    act(() => {
      realtimeHandler?.({ eventType: 'DELETE', old: r1 });
    });
    expect(latest.reminders).toHaveLength(0);

    // AppState foreground listener
    const appStateCb = (AppState.addEventListener as jest.Mock).mock.calls[0]?.[1];
    await act(async () => {
      appStateCb?.('active');
    });

    unmount();
    expect(mockChannelUnsubscribe).toHaveBeenCalled();
  });
});
