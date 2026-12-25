import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useAuth } from '../../../src/hooks/useAuth';
import {
  getReminder,
  updateReminder,
  completeReminder,
  snoozeReminder,
  deleteReminder,
} from '../../../src/services/reminders';
import {
  scheduleAllNotifications,
  cancelReminderNotifications,
} from '../../../src/services/notifications';
import {
  AccessibleButton,
  AccessibleModal,
  FormField,
  Heading,
  InlineAlert,
  SelectableChip,
} from '../../../src/components';
import type { Reminder, ReminderCategory } from '../../../src/types';
import { CATEGORY_ICONS, CATEGORY_LABELS, ALL_CATEGORIES } from '../../../src/types';
import { relativeDateLabel, formatDateLong } from '../../../src/utils/dates';
import { COLORS, SPACING, RADIUS, FONT } from '../../../src/utils/theme';

const SNOOZE_OPTIONS = [
  { label: '24 hours', hours: 24 },
  { label: '3 days', hours: 72 },
  { label: '1 week', hours: 168 },
];

export default function ReminderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showSnoozeModal, setShowSnoozeModal] = useState(false);
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);

  const completeTriggerRef = useRef<{ focus?: () => void } | null>(null);
  const snoozeTriggerRef = useRef<{ focus?: () => void } | null>(null);
  const deleteTriggerRef = useRef<{ focus?: () => void } | null>(null);

  // Editable fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReminderCategory>('custom');
  const [expirationDate, setExpirationDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tagsInput, setTagsInput] = useState('');

  const fetchReminder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setStatusError(null);
    try {
      const r = await getReminder(id);
      setReminder(r);
      setTitle(r.title);
      setDescription(r.description ?? '');
      setCategory(r.category);
      setExpirationDate(new Date(r.expiration_date));
      setTagsInput(r.tags.join(', '));
    } catch {
      setStatusError('Could not load reminder.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchReminder();
  }, [fetchReminder]);

  async function handleSave() {
    if (!title.trim()) {
      setTitleError('Please enter a title for your reminder.');
      setStatusError('Please enter a title for your reminder.');
      return;
    }
    if (!user || !id) return;
    setTitleError(null);
    setStatusError(null);
    const tags = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);
    setSaving(true);
    try {
      const updated = await updateReminder(user.id, id, {
        title: title.trim(),
        description: description.trim() || undefined,
        category,
        expiration_date: expirationDate,
        tags,
      });
      setReminder(updated);
      await cancelReminderNotifications(id);
      await scheduleAllNotifications(updated);
      setEditing(false);
    } catch (e: unknown) {
      setStatusError(e instanceof Error ? e.message : 'Could not save changes');
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmComplete() {
    if (!user || !id) return;
    setShowCompleteConfirm(false);
    setStatusError(null);
    setSaving(true);
    try {
      await completeReminder(user.id, id);
      await cancelReminderNotifications(id);
      router.back();
    } catch (e: unknown) {
      setStatusError(e instanceof Error ? e.message : 'Could not mark reminder as completed');
      setSaving(false);
    }
  }

  async function handleSnooze(hours: number) {
    if (!user || !id) return;
    setShowSnoozeModal(false);
    setStatusError(null);
    setSaving(true);
    try {
      const updated = await snoozeReminder(user.id, id, hours);
      setReminder(updated);
    } catch (e: unknown) {
      setStatusError(e instanceof Error ? e.message : 'Could not snooze');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!user || !id) return;
    setShowDeleteConfirm(false);
    setStatusError(null);
    setSaving(true);
    try {
      await cancelReminderNotifications(id);
      await deleteReminder(user.id, id);
      router.back();
    } catch (e: unknown) {
      setStatusError(e instanceof Error ? e.message : 'Could not delete');
      setSaving(false);
    }
  }

  function onDateChange(_: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selected) setExpirationDate(selected);
  }

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  if (!reminder) {
    return (
      <View style={styles.errorContainer}>
        {statusError ? (
          <InlineAlert variant="error" title="Error" message={statusError} />
        ) : null}
        <AccessibleButton
          variant="primary"
          label="Go Back"
          onPress={() => router.back()}
        />
      </View>
    );
  }

  const isOverdue = new Date(reminder.expiration_date) < new Date();
  const escalationWarning =
    reminder.snooze_count > 0 && reminder.snooze_count >= reminder.max_snoozes - 1;
  const formattedExpirationDate = expirationDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const maxSnoozesReached = reminder.snooze_count >= reminder.max_snoozes;

  return (
    <View style={styles.container}>
      {/* Nav */}
      <View style={styles.nav}>
        <AccessibleButton
          variant="ghost"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={styles.navBack}
        >
          <Text style={styles.navBackText}>‹ Back</Text>
        </AccessibleButton>
        <Heading level={1} style={styles.navTitle} numberOfLines={1}>
          {editing ? 'Edit Reminder' : reminder.title}
        </Heading>
        {editing ? (
          <AccessibleButton
            variant="ghost"
            label="Save"
            loading={saving}
            disabled={!title.trim()}
            onPress={handleSave}
            style={styles.navAction}
            textStyle={styles.navActionText}
          />
        ) : (
          <AccessibleButton
            variant="ghost"
            label="Edit"
            onPress={() => setEditing(true)}
            style={styles.navAction}
            textStyle={styles.navActionText}
          />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Status banners */}
        {statusError ? (
          <InlineAlert
            variant="error"
            title="Error"
            message={statusError}
            onDismiss={() => setStatusError(null)}
          />
        ) : null}
        {isOverdue && (
          <InlineAlert
            variant="error"
            message="This reminder is overdue"
          />
        )}
        {escalationWarning && (
          <InlineAlert
            variant="warning"
            message={`You've snoozed this ${reminder.snooze_count}×. One more snooze = escalation.`}
          />
        )}

        {editing ? (
          /* ---- Edit mode ---- */
          <View style={styles.editForm}>
            <FormField
              label="Title"
              required
              error={titleError}
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (titleError) setTitleError(null);
              }}
              maxLength={120}
              editable={!saving}
            />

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

            <View style={styles.field}>
              <Text style={styles.label}>Expiration Date</Text>
              <AccessibleButton
                accessibilityLabel={`Expiration Date: ${formattedExpirationDate}`}
                accessibilityHint="Opens date picker"
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.dateButtonText}>{formattedExpirationDate}</Text>
                <Text accessibilityElementsHidden={true} importantForAccessibility="no">
                  📅
                </Text>
              </AccessibleButton>
              {(showDatePicker || Platform.OS === 'ios') && editing && (
                <DateTimePicker
                  value={expirationDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  minimumDate={new Date()}
                  onChange={onDateChange}
                />
              )}
            </View>

            <FormField
              label="Description"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              editable={!saving}
            />

            <FormField
              label="Tags (comma-separated)"
              value={tagsInput}
              onChangeText={setTagsInput}
              autoCapitalize="none"
              editable={!saving}
            />
          </View>
        ) : (
          /* ---- View mode ---- */
          <View style={styles.detailView}>
            <View style={styles.detailHeader}>
              <Text
                style={styles.detailIcon}
                accessibilityElementsHidden={true}
                importantForAccessibility="no"
              >
                {CATEGORY_ICONS[reminder.category]}
              </Text>
              <View style={{ flex: 1 }}>
                <Heading level={2} style={styles.detailTitle}>
                  {reminder.title}
                </Heading>
                <Text style={styles.detailCategory}>{CATEGORY_LABELS[reminder.category]}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Expires</Text>
              <Text style={[styles.detailValue, isOverdue && { color: COLORS.danger, fontWeight: '700' }]}>
                {formatDateLong(reminder.expiration_date)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={styles.detailValue}>
                {relativeDateLabel(reminder.expiration_date)}
              </Text>
            </View>
            {reminder.description && (
              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Notes</Text>
                <Text style={styles.detailNote}>{reminder.description}</Text>
              </View>
            )}
            {reminder.tags.length > 0 && (
              <View style={styles.detailSection}>
                <Text style={styles.detailLabel}>Tags</Text>
                <View style={styles.tagRow}>
                  {reminder.tags.map((tag) => (
                    <View key={tag} style={styles.tag}>
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Snoozes used</Text>
              <Text style={styles.detailValue}>
                {reminder.snooze_count} / {reminder.max_snoozes}
              </Text>
            </View>
          </View>
        )}

        {/* Actions */}
        {!editing && (
          <View style={styles.actions}>
            <AccessibleButton
              ref={(node) => {
                completeTriggerRef.current = node as unknown as { focus?: () => void } | null;
              }}
              accessibilityLabel="Mark Complete"
              style={styles.actionComplete}
              onPress={() => setShowCompleteConfirm(true)}
              disabled={saving}
            >
              <Text style={styles.actionCompleteText}>
                <Text accessibilityElementsHidden={true} importantForAccessibility="no">
                  ✅{' '}
                </Text>
                Mark Complete
              </Text>
            </AccessibleButton>

            <AccessibleButton
              ref={(node) => {
                snoozeTriggerRef.current = node as unknown as { focus?: () => void } | null;
              }}
              accessibilityLabel={maxSnoozesReached ? 'Max snoozes reached' : 'Snooze'}
              style={styles.actionSnooze}
              onPress={() => setShowSnoozeModal(true)}
              disabled={saving || maxSnoozesReached}
            >
              <Text style={styles.actionSnoozeText}>
                <Text accessibilityElementsHidden={true} importantForAccessibility="no">
                  {maxSnoozesReached ? '🔔 ' : '😴 '}
                </Text>
                {maxSnoozesReached ? 'Max snoozes reached' : 'Snooze'}
              </Text>
            </AccessibleButton>

            <AccessibleButton
              ref={(node) => {
                deleteTriggerRef.current = node as unknown as { focus?: () => void } | null;
              }}
              accessibilityLabel="Delete"
              style={styles.actionDelete}
              onPress={() => setShowDeleteConfirm(true)}
              disabled={saving}
            >
              <Text style={styles.actionDeleteText}>
                <Text accessibilityElementsHidden={true} importantForAccessibility="no">
                  🗑{' '}
                </Text>
                Delete
              </Text>
            </AccessibleButton>
          </View>
        )}
      </ScrollView>

      {/* Complete confirm modal */}
      <AccessibleModal
        visible={showCompleteConfirm}
        onClose={() => setShowCompleteConfirm(false)}
        title="Mark as completed?"
        description="This will move the reminder to your archive."
        animationType="fade"
        triggerRef={completeTriggerRef}
      >
        <AccessibleButton
          style={styles.actionComplete}
          label="Complete"
          textStyle={styles.actionCompleteText}
          onPress={handleConfirmComplete}
        />
        <AccessibleButton
          variant="ghost"
          label="Cancel"
          style={styles.modalCancel}
          textStyle={styles.modalCancelText}
          onPress={() => setShowCompleteConfirm(false)}
        />
      </AccessibleModal>

      {/* Snooze modal */}
      <AccessibleModal
        visible={showSnoozeModal}
        onClose={() => setShowSnoozeModal(false)}
        title="Snooze until…"
        animationType="slide"
        triggerRef={snoozeTriggerRef}
      >
        {SNOOZE_OPTIONS.map((opt) => (
          <AccessibleButton
            key={opt.hours}
            label={opt.label}
            style={styles.modalOption}
            textStyle={styles.modalOptionText}
            onPress={() => handleSnooze(opt.hours)}
          />
        ))}
        <AccessibleButton
          variant="ghost"
          label="Cancel"
          style={styles.modalCancel}
          textStyle={styles.modalCancelText}
          onPress={() => setShowSnoozeModal(false)}
        />
      </AccessibleModal>

      {/* Delete confirm modal */}
      <AccessibleModal
        visible={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete this reminder?"
        description="This cannot be undone."
        animationType="fade"
        triggerRef={deleteTriggerRef}
      >
        <AccessibleButton
          variant="danger"
          label="Delete"
          style={styles.modalDelete}
          textStyle={styles.modalDeleteText}
          onPress={handleDelete}
        />
        <AccessibleButton
          variant="ghost"
          label="Cancel"
          style={styles.modalCancel}
          textStyle={styles.modalCancelText}
          onPress={() => setShowDeleteConfirm(false)}
        />
      </AccessibleModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  centerContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', padding: SPACING.lg, gap: SPACING.md, backgroundColor: COLORS.background },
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
  navBack: { minWidth: 60, alignItems: 'flex-start', paddingHorizontal: 0 },
  navBackText: { fontSize: FONT.md, color: COLORS.primary },
  navTitle: { fontSize: FONT.lg, fontWeight: '700', color: COLORS.text, flex: 1, textAlign: 'center' },
  navAction: { minWidth: 60, alignItems: 'flex-end', paddingHorizontal: 0 },
  navActionText: { fontSize: FONT.md, fontWeight: '700', color: COLORS.primary },
  content: { padding: SPACING.lg, gap: SPACING.md },
  detailView: { gap: SPACING.md },
  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.sm },
  detailIcon: { fontSize: 40 },
  detailTitle: { fontSize: FONT.xl, fontWeight: '800', color: COLORS.text },
  detailCategory: { fontSize: FONT.sm, color: COLORS.textMuted, marginTop: 2 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  detailSection: { paddingVertical: SPACING.sm },
  detailLabel: { fontSize: FONT.sm, color: COLORS.textMuted, fontWeight: '600' },
  detailValue: { fontSize: FONT.md, color: COLORS.text },
  detailNote: { fontSize: FONT.md, color: COLORS.text, marginTop: 4, lineHeight: 22 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  tag: { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  editForm: { gap: SPACING.md },
  field: { gap: SPACING.xs },
  label: { fontSize: FONT.sm, fontWeight: '600', color: COLORS.text },
  categoryRow: { flexDirection: 'row', gap: SPACING.sm, paddingVertical: SPACING.xs },
  dateButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 12 },
  dateButtonText: { fontSize: FONT.md, color: COLORS.text },
  actions: { gap: SPACING.sm, marginTop: SPACING.lg },
  actionComplete: { backgroundColor: COLORS.success, borderRadius: RADIUS.md, paddingVertical: 14, alignItems: 'center' },
  actionCompleteText: { color: '#fff', fontWeight: '700', fontSize: FONT.md },
  actionSnooze: { backgroundColor: COLORS.warningLight, borderRadius: RADIUS.md, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.warning },
  actionSnoozeText: { color: COLORS.warning, fontWeight: '700', fontSize: FONT.md },
  actionDelete: { backgroundColor: COLORS.dangerLight, borderRadius: RADIUS.md, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.danger },
  actionDeleteText: { color: COLORS.danger, fontWeight: '700', fontSize: FONT.md },
  modalOption: { paddingVertical: 14, borderRadius: RADIUS.md, backgroundColor: COLORS.background, alignItems: 'center' },
  modalOptionText: { fontSize: FONT.md, fontWeight: '600', color: COLORS.text },
  modalDelete: { paddingVertical: 14, borderRadius: RADIUS.md, backgroundColor: COLORS.danger, alignItems: 'center' },
  modalDeleteText: { color: '#fff', fontWeight: '700', fontSize: FONT.md },
  modalCancel: { paddingVertical: 14, alignItems: 'center' },
  modalCancelText: { fontSize: FONT.md, color: COLORS.textMuted },
});
