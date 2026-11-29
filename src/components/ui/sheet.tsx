import {
  useEffect,
  useRef,
  useState,
  type ElementRef,
  type ReactNode,
} from 'react';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/icon-button';
import { ModalBackdrop } from '@/components/ui/modal-backdrop';
import { Text } from '@/components/ui/text';
import { useDesktopLayout } from '@/utils/layout';

export interface SheetProps {
  visible: boolean;
  /** Backdrop tap / Android back / Escape close handler. */
  onClose: () => void;
  /** Accessible name for the sheet (required — the sheet is labelled). */
  label: string;
  title: string;
  children?: ReactNode;
  /** Actions rendered at the bottom, above the safe area and keyboard. */
  footer?: ReactNode;
  /** Backdrop tap-to-dismiss; default true. */
  dismissable?: boolean;
}

/** Elements that can receive focus inside the trap (web). */
const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Wrap focus within the sheet (web) so Tab/Shift+Tab never escape. */
function trapTab(event: KeyboardEvent, container: HTMLElement | null): void {
  if (!container) return;
  const focusables = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  );
  if (focusables.length === 0) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;

  if (event.shiftKey) {
    if (active === first || !container.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !container.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Bottom sheet on phone, centered dialog at `lg`+ (components.md §5).
 * `surface-overlay` panel over a `modal-backdrop` scrim; a drag handle with a
 * close-button (non-drag) alternative on phone. Modal role + focus trap on
 * web, Escape/Android-back dismiss, focus returns to the trigger, safe-area
 * inset padding, scrollable content, and reduced motion disables the
 * slide/fade animation.
 */
export function Sheet({
  visible,
  onClose,
  label,
  title,
  children,
  footer,
  dismissable = true,
}: SheetProps) {
  const isDesktop = useDesktopLayout();
  const insets = useSafeAreaInsets();
  const panelRef = useRef<ElementRef<typeof View> | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Respect the OS reduced-motion setting (0ms animation).
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReducedMotion(value);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Focus trap + Escape close + focus restoration (web only).
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current as unknown as HTMLElement | null;

    const focusTimer = setTimeout(() => {
      (
        panel?.querySelectorAll?.(FOCUSABLE_SELECTOR)?.[0] as
          | HTMLElement
          | undefined
      )?.focus();
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'Tab') {
        trapTab(event, panel);
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus();
    };
  }, [visible, onClose]);

  if (!visible) return null;

  const panelClass = isDesktop
    ? 'max-h-full w-full max-w-md rounded-2xl border border-line bg-surface-overlay'
    : 'max-h-full rounded-t-2xl border-t border-line bg-surface-overlay';

  const header = (
    <View
      className={
        isDesktop
          ? 'flex-row items-center gap-8 px-24 pt-24'
          : 'flex-row items-center gap-8 px-16 pt-12'
      }
    >
      <Text
        variant="title-3"
        color="fg"
        accessibilityRole="header"
        className="flex-1"
      >
        {title}
      </Text>
      <IconButton icon="close" label="Close" onPress={onClose} />
    </View>
  );

  const body = (
    <ScrollView
      className={isDesktop ? 'px-24 py-16' : 'px-16 py-16'}
      style={{ flexShrink: 1 }}
    >
      {children}
    </ScrollView>
  );

  const footerBar = footer ? (
    <View
      className={
        isDesktop
          ? 'flex-row justify-end gap-8 border-t border-line p-24'
          : 'flex-row gap-8 border-t border-line p-16'
      }
    >
      {footer}
    </View>
  ) : null;

  const panel = (
    <View
      ref={panelRef}
      accessible
      accessibilityRole="none"
      role="dialog"
      aria-modal
      accessibilityLabel={label}
      className={panelClass}
      style={isDesktop ? undefined : { paddingBottom: insets.bottom }}
    >
      {!isDesktop ? (
        <View className="items-center pt-8">
          <View className="h-4 w-40 rounded-full bg-line" />
        </View>
      ) : null}
      {header}
      {body}
      {footerBar}
    </View>
  );

  return (
    <Modal
      visible
      transparent
      animationType={reducedMotion ? 'none' : isDesktop ? 'fade' : 'slide'}
      onRequestClose={onClose}
      {...(Platform.OS === 'ios' ? { accessibilityViewIsModal: true } : {})}
    >
      {isDesktop ? (
        <View className="flex-1 items-center justify-center p-24">
          <ModalBackdrop onPress={dismissable ? onClose : undefined} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="w-full max-w-md"
          >
            {panel}
          </KeyboardAvoidingView>
        </View>
      ) : (
        <View className="flex-1 justify-end">
          <ModalBackdrop onPress={dismissable ? onClose : undefined} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {panel}
          </KeyboardAvoidingView>
        </View>
      )}
    </Modal>
  );
}
