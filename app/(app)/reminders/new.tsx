import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useAuth } from '../../../src/hooks/useAuth';
import { createReminder } from '../../../src/services/reminders';
import { scheduleAllNotifications } from '../../../src/services/notifications';
import {
  AccessibleButton,
  FormField,
  Heading,
  InlineAlert,
  SelectableChip,
} from '../../../src/components';
import {
  ALL_CATEGORIES,
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  type ReminderCategory,
} from '../../../src/types';
import { COLORS, SPACING, RADIUS, FONT } from '../../../src/utils/theme';

export default function NewReminderScreen() {
  const router = useRouter();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReminderCategory>('custom');
  const [expirationDate, setExpirationDate] = useState<Date>(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d;
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tagsInput, setTagsInput] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const formattedDate = expirationDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  function onDateChange(_: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selected) setExpirationDate(selected);
  }

  async function handleSave() {
    if (!title.trim()) {
      setTitleError('Please enter a title for your reminder.');
      setFormError('Please enter a title for your reminder.');
      return;
    }
    if (!user) return;

    setTitleError(null);
    setFormError(null);

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    setLoading(true);
    try {
      const reminder = await createReminder(user.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        expiration_date: expirationDate,
        tags,
      });

      // Schedule local notifications
      await scheduleAllNotifications(reminder);

      router.back();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Could not create reminder');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      {/* Navbar */}
      <View style={styles.nav}>
        <AccessibleButton
          variant="ghost"
          label="Cancel"
          onPress={() => router.back()}
          style={styles.navBack}
          textStyle={styles.navBackText}
        />
        <Heading level={1} style={styles.navTitle}>
          New Reminder
        </Heading>
        <AccessibleButton
          variant="ghost"
          label="Save"
          loading={loading}
          disabled={!title.trim()}
          onPress={handleSave}
          style={styles.navSave}
          textStyle={styles.navSaveText}
        />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {formError ? (
          <InlineAlert
            variant="error"
            title="Could not save reminder"
            message={formError}
            onDismiss={() => setFormError(null)}
          />
        ) : null}

        {/* Title */}
        <FormField
          label="Title"
          required
          error={titleError}
          placeholder="e.g. Renew passport"
          value={title}
          onChangeText={(text) => {
            setTitle(text);
            if (titleError) setTitleError(null);
            if (formError) setFormError(null);
          }}
          maxLength={120}
          editable={!loading}
        />

        {/* Category */}
        <View style={styles.field}>
          <Text style={styles.label}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.categoryRow}>
              {ALL_CATEGORIES.map((cat) => (
                <SelectableChip
                  key={cat}
                  icon={CATEGORY_ICONS[cat]}
                  label={CATEGORY_LABELS[cat]}
                  selected={category === cat}
                  onPress={() => setCategory(cat)}
                />
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Expiration date */}
        <View style={styles.field}>
          <Text style={styles.label}>Expiration / Deadline</Text>
          <AccessibleButton
            accessibilityLabel={`Expiration date: ${formattedDate}`}
            accessibilityHint="Opens date picker"
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateButtonText}>{formattedDate}</Text>
            <Text
              style={styles.dateButtonIcon}
              accessibilityElementsHidden={true}
              importantForAccessibility="no"
            >
              📅
            </Text>
          </AccessibleButton>

          {(showDatePicker || Platform.OS === 'ios') && (
            <DateTimePicker
              value={expirationDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              minimumDate={new Date()}
              onChange={onDateChange}
            />
          )}
        </View>

        {/* Description */}
        <FormField
          label="Description (optional)"
          placeholder="Any notes about this reminder..."
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
          editable={!loading}
        />

        {/* Tags */}
        <FormField
          label="Tags (optional, comma-separated)"
          placeholder="e.g. travel, documents, urgent"
          value={tagsInput}
          onChangeText={setTagsInput}
          autoCapitalize="none"
          editable={!loading}
        />

        {/* Intervals preview */}
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>
            <Text accessibilityElementsHidden={true} importantForAccessibility="no">
              {CATEGORY_ICONS[category]}{' '}
            </Text>
            Reminder schedule for{' '}
            <Text style={{ fontWeight: '800' }}>{CATEGORY_LABELS[category]}</Text>
          </Text>
          <Text style={styles.infoBody}>
            You&apos;ll be reminded at: {getIntervalPreview(category)} days before the deadline.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function getIntervalPreview(category: ReminderCategory): string {
  const intervals: Record<ReminderCategory, number[]> = {
    identity: [180, 90, 60, 30, 14, 7, 3, 1],
    vehicle: [60, 30, 14, 7, 3, 1],
    health: [30, 14, 7, 3, 1],
    finance: [30, 14, 7, 1],
    home: [90, 30, 7, 1],
    legal: [90, 30, 14, 7, 1],
    custom: [30, 7, 1],
  };
  return intervals[category].join(', ');
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  navBack: {
    minWidth: 60,
    alignItems: 'flex-start',
    paddingHorizontal: 0,
  },
  navBackText: {
    color: COLORS.textMuted,
    fontSize: FONT.md,
  },
  navTitle: {
    fontSize: FONT.lg,
    fontWeight: '700',
    color: COLORS.text,
  },
  navSave: {
    minWidth: 60,
    alignItems: 'flex-end',
    paddingHorizontal: 0,
  },
  navSaveText: {
    color: COLORS.primary,
    fontSize: FONT.md,
    fontWeight: '700',
  },
  content: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  field: {
    gap: SPACING.xs,
  },
  label: {
    fontSize: FONT.sm,
    fontWeight: '600',
    color: COLORS.text,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
  },
  dateButtonText: {
    fontSize: FONT.md,
    color: COLORS.text,
  },
  dateButtonIcon: {
    fontSize: 18,
  },
  infoBox: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 4,
    marginTop: SPACING.sm,
  },
  infoTitle: {
    fontSize: FONT.sm,
    color: COLORS.text,
  },
  infoBody: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
});
