/** The About screen's shortcut list: `shortcut` is the key as `SHORTCUTS_BY_KEY` names it. */
export const ABOUT_KEYS = [
  { shortcut: '/', cap: '/', does: 'Search' },
  { shortcut: 'h', cap: 'H', does: 'Fly home to Earth' },
  { shortcut: 'f', cap: 'F', does: 'Fly to the selection' },
  { shortcut: 's', cap: 'S', does: 'Stand on the ground' },
  { shortcut: 'escape', cap: 'Esc', does: 'Close the card' },
  { shortcut: 'tab', cap: 'Tab', does: 'Hide the interface' },
] as const;
