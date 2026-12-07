/**
 * Use as `ref={focusOnDesktop}` instead of `autoFocus`.
 * Only focuses on devices with a mouse. On phones a focus that the user did not tap
 * opens no keyboard, and in an iPhone Home Screen app (iOS 17–18) it can leave the
 * keyboard stuck closed for every input until the app is restarted.
 * Defined once at module level, so React calls it only when the element mounts.
 */
export function focusOnDesktop(el: HTMLInputElement | HTMLTextAreaElement | null) {
  if (el && window.matchMedia("(pointer: fine)").matches) el.focus({ preventScroll: true });
}
