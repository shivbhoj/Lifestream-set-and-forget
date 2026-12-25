import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { useAuth } from '../hooks/useAuth';

const mockUnsubscribe = jest.fn();
let authStateCallback: ((event: string, session: unknown) => Promise<void>) | null = null;

const mockSingle = jest.fn();
const mockEq = jest.fn(() => ({ single: mockSingle }));
const mockSelect = jest.fn(() => ({ eq: mockEq }));

jest.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn((cb) => {
        authStateCallback = cb;
        return { data: { subscription: { unsubscribe: mockUnsubscribe } } };
      }),
      signInWithPassword: jest.fn(),
      signUp: jest.fn(),
      signOut: jest.fn(),
    },
    from: jest.fn(() => ({ select: mockSelect })),
  },
}));

const { supabase } = require('../lib/supabase');

function HookHarness({ onRender }: { onRender: (val: ReturnType<typeof useAuth>) => void }) {
  const value = useAuth();
  onRender(value);
  return null;
}

describe('useAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authStateCallback = null;
  });

  it('loads initial session and profile, and supports signIn, signUp, signOut, refreshProfile', async () => {
    const fakeProfile = { id: 'u1', display_name: 'Alex', onboarding_completed: true };
    supabase.auth.getSession.mockResolvedValueOnce({
      data: { session: { user: { id: 'u1', email: 'a@b.com' } } },
    });
    mockSingle.mockResolvedValue({ data: fakeProfile, error: null });
    supabase.auth.signInWithPassword.mockResolvedValueOnce({ error: null });
    supabase.auth.signUp.mockResolvedValueOnce({ error: null });
    supabase.auth.signOut.mockResolvedValueOnce({ error: null });

    let latest!: ReturnType<typeof useAuth>;
    const { unmount } = render(<HookHarness onRender={(v) => { latest = v; }} />);

    await waitFor(() => expect(latest.loading).toBe(false));
    expect(latest.profile).toEqual(fakeProfile);

    await act(async () => {
      await latest.signIn('a@b.com', 'secret123');
      await latest.signUp('a@b.com', 'secret123', 'Alex');
      await latest.refreshProfile();
      await latest.signOut();
    });

    // Simulate auth state change to signed out
    await act(async () => {
      await authStateCallback?.('SIGNED_OUT', null);
    });
    expect(latest.user).toBeNull();
    expect(latest.profile).toBeNull();

    // Simulate auth state change to signed in
    await act(async () => {
      await authStateCallback?.('SIGNED_IN', { user: { id: 'u1' } });
    });
    expect(latest.user?.id).toBe('u1');

    unmount();
    expect(mockUnsubscribe).toHaveBeenCalled();
  });

  it('handles null initial session and throws on auth errors', async () => {
    supabase.auth.getSession.mockResolvedValueOnce({ data: { session: null } });
    supabase.auth.signInWithPassword.mockResolvedValueOnce({ error: { message: 'Bad creds' } });
    supabase.auth.signUp.mockResolvedValueOnce({ error: { message: 'Email taken' } });
    supabase.auth.signOut.mockResolvedValueOnce({ error: { message: 'Signout fail' } });

    let latest!: ReturnType<typeof useAuth>;
    render(<HookHarness onRender={(v) => { latest = v; }} />);

    await waitFor(() => expect(latest.loading).toBe(false));
    await act(async () => {
      await expect(latest.signIn('a@b.com', 'bad')).rejects.toThrow('Bad creds');
      await expect(latest.signUp('a@b.com', 'bad', 'A')).rejects.toThrow('Email taken');
      await expect(latest.signOut()).rejects.toThrow('Signout fail');
    });
  });
});
