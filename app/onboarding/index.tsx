import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { useNotifications } from '../../src/hooks/useNotifications';
import { supabase } from '../../src/lib/supabase';
import {
  AccessibleButton,
  Heading,
  InlineAlert,
  SelectableChip,
} from '../../src/components';
import {
  ALL_CATEGORIES,
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  type ReminderCategory,
} from '../../src/types';
import { COLORS, SPACING, FONT } from '../../src/utils/theme';

const TOTAL_STEPS = 3;

interface OnboardingStatus {
  variant: 'warning' | 'error';
  title: string;
  message: string;
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { user, refreshProfile } = useAuth();
  const { requestPermissions } = useNotifications();

  const [step, setStep] = useState(1);
  const [selectedCategories, setSelectedCategories] = useState<ReminderCategory[]>([]);
  const [statusMessage, setStatusMessage] = useState<OnboardingStatus | null>(null);
  const [loading, setLoading] = useState(false);

  function toggleCategory(cat: ReminderCategory) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  }

  async function handleEnableNotifications() {
    setStatusMessage(null);
    const granted = await requestPermissions();
    if (!granted) {
      setStatusMessage({
        variant: 'warning',
        title: 'Notifications off',
        message: 'You can enable them later in Settings → Notifications.',
      });
    }
    await finishOnboarding(granted);
  }

  async function finishOnboarding(notifEnabled: boolean) {
    if (!user) return;
    setLoading(true);
    try {
      await supabase
        .from('profiles')
        .update({
          onboarding_completed: true,
          selected_categories: selectedCategories,
          notification_channels: notifEnabled ? ['push'] : [],
        })
        .eq('id', user.id);
      await refreshProfile();
      router.replace('/(app)');
    } catch {
      setStatusMessage({
        variant: 'error',
        title: 'Error',
        message: 'Could not save your preferences. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      {/* Progress bar */}
      <View
        style={styles.progressRow}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={`Step ${step} of ${TOTAL_STEPS}`}
        accessibilityValue={{ min: 1, max: TOTAL_STEPS, now: step }}
      >
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <View
            key={i}
            style={[styles.progressDot, i + 1 <= step && styles.progressDotActive]}
          />
        ))}
      </View>

      {/* Step 1 — Pick categories */}
      {step === 1 && (
        <ScrollView contentContainerStyle={styles.stepContent}>
          <Heading level={1} style={styles.stepTitle}>
            What do you want to track?
          </Heading>
          <Text style={styles.stepSubtitle}>
            Pick the life areas you care about. You can always change this later.
          </Text>

          <View style={styles.categoryGrid}>
            {ALL_CATEGORIES.map((cat) => {
              const selected = selectedCategories.includes(cat);
              return (
                <SelectableChip
                  key={cat}
                  icon={CATEGORY_ICONS[cat]}
                  label={CATEGORY_LABELS[cat]}
                  selected={selected}
                  onPress={() => toggleCategory(cat)}
                />
              );
            })}
          </View>

          <AccessibleButton
            variant="primary"
            label="Continue"
            onPress={() => setStep(2)}
            disabled={selectedCategories.length === 0}
            style={styles.button}
          />
        </ScrollView>
      )}

      {/* Step 2 — How it works */}
      {step === 2 && (
        <View style={styles.stepContent}>
          <Heading level={1} style={styles.stepTitle}>
            How Lifestream works
          </Heading>
          <Text style={styles.stepSubtitle}>
            Add a deadline once. We handle the rest — escalating reminders until you act.
          </Text>

          <View style={styles.featureList}>
            {[
              { icon: '📅', label: 'Smart intervals', desc: 'Reminders ramp up as your deadline approaches' },
              { icon: '🔔', label: 'Escalating nudges', desc: 'Snooze too many times? We turn up the pressure' },
              { icon: '✅', label: 'One-tap complete', desc: 'Mark done and reset — or set the next cycle' },
            ].map((f) => (
              <View key={f.label} style={styles.featureRow}>
                <Text
                  style={styles.featureIcon}
                  accessibilityElementsHidden={true}
                  importantForAccessibility="no"
                >
                  {f.icon}
                </Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.featureLabel}>{f.label}</Text>
                  <Text style={styles.featureDesc}>{f.desc}</Text>
                </View>
              </View>
            ))}
          </View>

          <AccessibleButton
            variant="primary"
            label="Got it"
            onPress={() => setStep(3)}
            style={styles.button}
          />
        </View>
      )}

      {/* Step 3 — Notifications */}
      {step === 3 && (
        <View style={styles.stepContent}>
          <Heading level={1} style={styles.stepTitle}>
            Enable reminders
          </Heading>
          <Text style={styles.stepSubtitle}>
            Allow notifications so Lifestream can nudge you before deadlines hit.
          </Text>

          {statusMessage ? (
            <InlineAlert
              variant={statusMessage.variant}
              title={statusMessage.title}
              message={statusMessage.message}
              onDismiss={() => setStatusMessage(null)}
              style={styles.statusAlert}
            />
          ) : null}

          <View style={styles.notifIllustration}>
            <Text
              style={{ fontSize: 64 }}
              accessibilityElementsHidden={true}
              importantForAccessibility="no"
            >
              🔔
            </Text>
          </View>

          <AccessibleButton
            variant="primary"
            label="Enable Notifications"
            loading={loading}
            onPress={handleEnableNotifications}
            style={styles.button}
          />

          <AccessibleButton
            variant="ghost"
            label="Skip for now"
            disabled={loading}
            onPress={() => finishOnboarding(false)}
            style={styles.skipButton}
            textStyle={styles.skipText}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: 60,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  progressDotActive: {
    backgroundColor: COLORS.primary,
    width: 24,
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  stepTitle: {
    fontSize: FONT.xxl,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  stepSubtitle: {
    fontSize: FONT.md,
    color: COLORS.textMuted,
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  statusAlert: {
    marginBottom: SPACING.md,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  featureList: {
    gap: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  featureIcon: {
    fontSize: 28,
    marginTop: 2,
  },
  featureLabel: {
    fontSize: FONT.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  featureDesc: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  notifIllustration: {
    alignItems: 'center',
    marginVertical: SPACING.xxl,
  },
  button: {
    paddingVertical: 14,
    marginBottom: SPACING.md,
  },
  skipButton: {
    alignItems: 'center',
  },
  skipText: {
    color: COLORS.textMuted,
    fontSize: FONT.sm,
  },
});
