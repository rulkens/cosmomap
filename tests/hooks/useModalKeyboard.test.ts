// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useModalKeyboard } from '../../src/hooks/useModalKeyboard';

const press = (key: string) =>
  document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

function layer(active: boolean) {
  const root = document.createElement('div');
  root.tabIndex = -1;
  document.body.append(root);
  const onDismiss = vi.fn();
  const hook = renderHook(() => useModalKeyboard({ current: root }, active, onDismiss));
  return { root, onDismiss, hook };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('useModalKeyboard', () => {
  it('dismisses on Esc and lets no key reach the shortcuts on document', () => {
    const global = vi.fn();
    document.addEventListener('keydown', global);
    const { onDismiss, hook } = layer(true);

    press('Escape');
    press('h');

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(global).not.toHaveBeenCalled();
    hook.unmount();
    document.removeEventListener('keydown', global);
  });

  it('leaves the keys alone while another layer stands in front', () => {
    const { onDismiss, hook } = layer(false);
    press('Escape');
    expect(onDismiss).not.toHaveBeenCalled();
    hook.unmount();
  });

  it('gives focus back to what had it before the layer opened', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const { root, hook } = layer(true);
    expect(document.activeElement).toBe(root);

    hook.unmount();
    expect(document.activeElement).toBe(opener);
  });
});
