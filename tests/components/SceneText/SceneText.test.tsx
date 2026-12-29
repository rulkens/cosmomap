// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import SceneText from '../../../src/components/SceneText/SceneText';

// jsdom has neither.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(cleanup);

function setup() {
  const onDismiss = vi.fn<() => void>();
  render(
    <SceneText labelledBy="t" onDismiss={onDismiss} onCover={() => {}}>
      <h1 id="t">Title</h1>
    </SceneText>,
  );
  return { onDismiss, dialog: screen.getByRole('dialog'), text: screen.getByText('Title') };
}

const press = (on: Element, releasedOn: Element = on) => {
  fireEvent.pointerDown(on);
  // The browser sends a click to the two ends' common ancestor.
  fireEvent.click(releasedOn);
};

describe('SceneText', () => {
  it('a click beside the text dismisses, a click on it does not', () => {
    const { onDismiss, dialog, text } = setup();
    press(text);
    expect(onDismiss).not.toHaveBeenCalled();
    press(dialog);
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('a selection dragged out of the text and released beside it does not dismiss', () => {
    const { onDismiss, dialog, text } = setup();
    press(text, dialog);
    expect(onDismiss).not.toHaveBeenCalled();
  });
});
