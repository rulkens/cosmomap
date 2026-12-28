/**
 * Whether a key press is the plain Tab that hides a drawing over a picture, to compare the two.
 * Shift+Tab, and Tab in a field or a dialog, stay the browser's.
 */
export function isHideDrawingKey(e: KeyboardEvent): boolean {
  if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return false;
  return !(e.target as Element).closest?.('select, textarea, dialog, [popover]');
}
