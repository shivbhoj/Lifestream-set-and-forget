import { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../../src/hooks/useAuth';
import { useNotifications } from '../../src/hooks/useNotifications';
import { supabase } from '../../src/lib/supabase';
import {
  AccessibleButton,
  AccessibleModal,
  Heading,
  InlineAlert,
  type InlineAlertVariant,
} from '../../src/components';
import { COLORS, SPACING, RADIUS, FONT } from '../../src/utils/theme';

interface SettingsStatus {
  variant: InlineAlertVariant;
  title: string;
  message: string;
}

export default function SettingsScreen() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { requestPermissions, cancelAll } = useNotifications();
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [statusMessage, setStatusMessage] = useState<SettingsStatus | null>(null);
  const clearTriggerRef = useRef<{ focus?: () => void } | null>(null);

  const escalationEnabled = profile?.escalation_enabled ?? true;

  async function toggleEscalation(val: boolean) {
    if (!user) return;
    setSaving(true);
    setStatusMessage(null);
    try {
      await supabase
        .from('profiles')
        .update({ escalation_enabled: val })
        .eq('id', user.id);
      await refreshProfile();
    } catch {
      setStatusMessage({
        variant: 'error',
        title: 'Error',
        message: 'Could not update setting.',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleRequestNotifications() {
    const granted = await requestPermissions();
    setStatusMessage(
      granted
        ? {
            variant: 'success',
            title: 'Notifications enabled',
            message: 'You will receive reminder notifications.',
          }
        : {
            variant: 'warning',
            title: 'Notifications blocked',
            message: 'Go to your device Settings to enable notifications for Lifestream.',
          }
    );
  }

  async function handleConfirmClearAll() {
    setClearing(true);
    try {
      await cancelAll();
      setShowClearConfirm(false);
      setStatusMessage({
        variant: 'success',
        title: 'Done',
        message: 'All scheduled notifications cleared.',
      });
    } catch {
      setShowClearConfirm(false);
      setStatusMessage({
        variant: 'error',
        title: 'Error',
        message: 'Could not clear scheduled notifications.',
      });
    } finally {
      setClearing(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Heading level={1} style={styles.pageTitle}>
        Settings
      </Heading>

      {statusMessage ? (
        <InlineAlert
          variant={statusMessage.variant}
          title={statusMessage.title}
          message={statusMessage.message}
          onDismiss={() => setStatusMessage(null)}
        />
      ) : null}

      {/* Account */}
      <View style={styles.section}>
        <Heading level={2} style={styles.sectionTitle}>
          Account
        </Heading>
        <View style={styles.card}>
          <View style={styles.row}>
            <View>
              <Text style={styles.rowLabel}>{profile?.display_name ?? 'User'}</Text>
              <Text style={styles.rowSub}>{user?.email}</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <Text style={styles.rowValue}>
            {profile?.subscription === 'pro' ? (
              <>
                <Text accessibilityElementsHidden={true} importantForAccessibility="no">
                  ⭐{' '}
                </Text>
                Pro
              </>
            ) : (
              'Free plan'
            )}
          </Text>
        </View>
      </View>

      {/* Notifications */}
      <View style={styles.section}>
        <Heading level={2} style={styles.sectionTitle}>
          Notifications
        </Heading>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchLabelGroup}>
              <Text style={styles.rowLabel}>Escalating nudges</Text>
              <Text style={styles.rowSub}>
                Increase urgency when you keep snoozing
              </Text>
            </View>
            {saving ? (
              <ActivityIndicator color={COLORS.primary} />
            ) : (
              <Switch
                value={escalationEnabled}
                onValueChange={toggleEscalation}
                trackColor={{ false: COLORS.border, true: COLORS.primary }}
                thumbColor="#fff"
                accessibilityRole="switch"
                accessibilityLabel="Escalating nudges"
                accessibilityState={{ checked: escalationEnabled }}
              />
            )}
          </View>
          <View style={styles.divider} />
          <AccessibleButton
            accessibilityLabel="Enable notifications"
            style={styles.rowButton}
            onPress={handleRequestNotifications}
          >
            <Text style={styles.rowLabel}>Enable notifications</Text>
            <Text
              style={styles.rowChevron}
              accessibilityElementsHidden={true}
              importantForAccessibility="no"
            >
              ›
            </Text>
          </AccessibleButton>
          <View style={styles.divider} />
          <AccessibleButton
            ref={(node) => {
              clearTriggerRef.current = node as unknown as { focus?: () => void } | null;
            }}
            accessibilityLabel="Clear all scheduled notifications"
            style={styles.rowButton}
            onPress={() => setShowClearConfirm(true)}
          >
            <Text style={[styles.rowLabel, { color: COLORS.danger }]}>
              Clear all scheduled notifications
            </Text>
          </AccessibleButton>
        </View>
      </View>

      {/* Quiet hours info */}
      <View style={styles.section}>
        <Heading level={2} style={styles.sectionTitle}>
          Quiet Hours
        </Heading>
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.rowLabel}>No notifications between</Text>
            <Text style={styles.rowValue}>
              {profile?.quiet_hours_start ?? '22:00'} – {profile?.quiet_hours_end ?? '08:00'}
            </Text>
          </View>
          <View style={styles.divider} />
          <Text style={styles.infoText}>
            Quiet hours editing coming in a future update.
          </Text>
        </View>
      </View>

      {/* Sign out */}
      <AccessibleButton
        label="Sign Out"
        style={styles.signOutButton}
        textStyle={styles.signOutText}
        onPress={signOut}
      />

      <Text style={styles.version}>Lifestream v1.0.0 · Phase 1 Alpha</Text>

      {/* Clear notifications confirmation modal */}
      <AccessibleModal
        visible={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        title="Clear all notifications?"
        description="All scheduled reminders will be cleared from your device. Your reminder data is safe."
        triggerRef={clearTriggerRef}
      >
        <AccessibleButton
          variant="danger"
          label="Clear"
          loading={clearing}
          onPress={handleConfirmClearAll}
        />
        <AccessibleButton
          variant="ghost"
          label="Cancel"
          disabled={clearing}
          onPress={() => setShowClearConfirm(false)}
        />
      </AccessibleModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingTop: 60,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    gap: SPACING.xl,
  },
  pageTitle: {
    fontSize: FONT.xxl,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT.sm,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
  },
  rowButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    width: '100%',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
  },
  switchLabelGroup: {
    flex: 1,
    marginRight: SPACING.md,
  },
  rowLabel: {
    fontSize: FONT.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  rowSub: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  rowValue: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    padding: SPACING.md,
  },
  rowChevron: {
    fontSize: 20,
    color: COLORS.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.md,
  },
  infoText: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    padding: SPACING.md,
    paddingTop: SPACING.sm,
  },
  signOutButton: {
    backgroundColor: COLORS.dangerLight,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  signOutText: {
    color: COLORS.danger,
    fontWeight: '700',
    fontSize: FONT.md,
  },
  version: {
    textAlign: 'center',
    fontSize: FONT.sm,
    color: COLORS.textMuted,
  },
});
