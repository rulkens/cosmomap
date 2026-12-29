// @vitest-environment jsdom

import { describe, it, expect, vi } from 'vitest';
import { fireEvent } from '@testing-library/react';
import { createKeyboardListener } from '../../../src/services/input/createKeyboardListener';

const pressEscape = () => fireEvent.keyDown(document.body, { key: 'Escape', keyCode: 27 });

describe('createKeyboardListener', () => {
  // The open popover's own Esc must not also close the info card behind it.
  it('leaves Esc to an open popover, and takes it otherwise', () => {
    const channel = createKeyboardListener([{ keys: 'escape', preventDefault: true }]);
    const emitted = vi.fn<(key: unknown) => void>();
    const take = () => channel.take(emitted);

    const open = vi
      .spyOn(document, 'querySelector')
      .mockImplementation((selector) => (selector === ':popover-open' ? document.body : null));
    take();
    // Not prevented: preventing it would keep the browser from closing the popover.
    expect(pressEscape()).toBe(true);
    expect(emitted).not.toHaveBeenCalled();

    open.mockReturnValue(null);
    pressEscape();
    expect(emitted).toHaveBeenCalledExactlyOnceWith('escape');
    open.mockRestore();
    channel.close();
  });

  // Tab has to reach the dialog, and no shortcut may act on the app behind it.
  it('ignores every key while a modal dialog is open', () => {
    const channel = createKeyboardListener([{ keys: 'tab', preventDefault: true }]);
    const emitted = vi.fn<(key: unknown) => void>();
    channel.take(emitted);

    const open = vi
      .spyOn(document, 'querySelector')
      .mockImplementation((selector) => (selector === 'dialog:modal' ? document.body : null));
    expect(fireEvent.keyDown(document.body, { key: 'Tab', keyCode: 9 })).toBe(true);
    expect(emitted).not.toHaveBeenCalled();

    open.mockRestore();
    channel.close();
  });
});
