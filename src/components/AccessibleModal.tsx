import React, { useEffect, useId, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  Platform,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS, FONT, RADIUS, SPACING } from '../utils/theme';
import { Heading } from './Heading';

interface FocusableElement {
  focus?: () => void;
}

interface WebContainerNode extends FocusableElement {
  querySelectorAll?: (selector: string) => ArrayLike<FocusableElement>;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [role="button"]:not([aria-disabled="true"])';

export interface AccessibleModalProps {
  /** Controls whether the modal is visible. */
  visible: boolean;
  /** Called when the user dismisses the modal via Escape, hardware back, or backdrop. */
  onClose: () => void;
  /** Accessible dialog title rendered with Heading. */
  title: string;
  /** Optional supporting description linked via aria-describedby. */
  description?: string;
  /** Modal presentation animation. */
  animationType?: 'none' | 'slide' | 'fade';
  /** Optional ref to the control that opened the modal for focus restoration on close. */
  triggerRef?: React.RefObject<FocusableElement | null>;
  /** Optional style override for the modal sheet container. */
  sheetStyle?: StyleProp<ViewStyle>;
  testID?: string;
  children: React.ReactNode;
}

export function handleModalTabKey(
  event: Pick<KeyboardEvent, 'shiftKey' | 'preventDefault'>,
  container: WebContainerNode | null,
  activeElement: FocusableElement | null
): void {
  if (!container?.querySelectorAll) return;

  const focusables = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR));
  if (focusables.length === 0) {
    event.preventDefault();
    return;
  }

  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (event.shiftKey) {
    if (activeElement === first || !focusables.includes(activeElement as FocusableElement)) {
      event.preventDefault();
      last.focus?.();
    }
  } else if (activeElement === last || !focusables.includes(activeElement as FocusableElement)) {
    event.preventDefault();
    first.focus?.();
  }
}

export function AccessibleModal({
  visible,
  onClose,
  title,
  description,
  animationType = 'fade',
  triggerRef,
  sheetStyle,
  testID,
  children,
}: AccessibleModalProps) {
  const modalId = useId();
  const titleId = `modal-title-${modalId}`;
  const descriptionId = `modal-desc-${modalId}`;

  const dialogRef = useRef<WebContainerNode | null>(null);
  const titleRef = useRef<FocusableElement | null>(null);
  const previousActiveElementRef = useRef<FocusableElement | null>(null);
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }

    if (visible) {
      wasVisibleRef.current = true;
      previousActiveElementRef.current =
        (document.activeElement as FocusableElement | null) ?? null;

      // Move initial focus to the first focusable control or the dialog title.
      const focusInitial = () => {
        const container = dialogRef.current;
        if (container?.querySelectorAll) {
          const focusables = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR));
          if (focusables.length > 0 && typeof focusables[0].focus === 'function') {
            focusables[0].focus();
            return;
          }
        }
        if (titleRef.current && typeof titleRef.current.focus === 'function') {
          titleRef.current.focus();
        }
      };

      const frameId =
        typeof requestAnimationFrame === 'function'
          ? requestAnimationFrame(focusInitial)
          : null;
      if (frameId === null) {
        focusInitial();
      }

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onClose();
          return;
        }

        if (event.key === 'Tab') {
          handleModalTabKey(
            event,
            dialogRef.current,
            (document.activeElement as FocusableElement | null) ?? null
          );
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => {
        if (frameId !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(frameId);
        }
        if (typeof document !== 'undefined') {
          document.removeEventListener('keydown', handleKeyDown);
        }
      };
    }

    if (wasVisibleRef.current) {
      wasVisibleRef.current = false;
      const restoreTarget = triggerRef?.current ?? previousActiveElementRef.current;
      previousActiveElementRef.current = null;
      if (restoreTarget && typeof restoreTarget.focus === 'function') {
        restoreTarget.focus();
      }
    }
  }, [visible, onClose, triggerRef]);

  // Clean up stored element refs on unmount to avoid retaining detached DOM nodes.
  useEffect(() => {
    return () => {
      previousActiveElementRef.current = null;
      wasVisibleRef.current = false;
    };
  }, []);

  const webDialogProps: Record<string, unknown> =
    Platform.OS === 'web'
      ? {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': titleId,
          ...(description ? { 'aria-describedby': descriptionId } : {}),
        }
      : {};

  const webTitleProps: Record<string, unknown> =
    Platform.OS === 'web' ? { tabIndex: -1 } : {};

  return (
    <Modal
      visible={visible}
      transparent
      animationType={animationType}
      onRequestClose={onClose}
    >
      <View
        style={styles.overlay}
        accessibilityViewIsModal={true}
        testID={testID}
      >
        <View
          ref={(node) => {
            dialogRef.current = node as unknown as WebContainerNode | null;
          }}
          style={[styles.sheet, sheetStyle]}
          {...webDialogProps}
        >
          <Heading
            ref={(node) => {
              titleRef.current = node as unknown as FocusableElement | null;
            }}
            level={2}
            nativeID={titleId}
            style={styles.title}
            {...webTitleProps}
          >
            {title}
          </Heading>
          {description ? (
            <Text nativeID={descriptionId} style={styles.description}>
              {description}
            </Text>
          ) : null}
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  title: {
    fontSize: FONT.lg,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  description: {
    fontSize: FONT.md,
    color: COLORS.textMuted,
    marginBottom: SPACING.sm,
  },
});
