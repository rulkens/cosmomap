import { describe, it, expect } from 'vitest';
import { ABOUT_KEYS } from '../../../src/components/About/About.constants';
import { SHORTCUTS_BY_KEY } from '../../../src/state/input/keyboardShortcuts';

describe('the About screen keys', () => {
  it('lists only keys the app binds', () => {
    const unbound = ABOUT_KEYS.filter(({ shortcut }) => !(shortcut in SHORTCUTS_BY_KEY));
    expect(unbound).toEqual([]);
  });
});
