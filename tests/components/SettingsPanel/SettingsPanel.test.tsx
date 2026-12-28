// @vitest-environment jsdom

/**
 * SettingsPanel — composition-order tests (D13).
 *
 * Every container is mocked to a marker `<div>` so the test asserts DOM
 * ORDER only, never a container's own rendering — those live in each
 * container's own test file. The Layers are passed as a prop, so a test installs a stub
 * Layer with a `ui` section without a real composition existing.
 */

import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { Provider } from 'react-redux';

vi.mock('../../../src/components/containers/TierChipContainer', () => ({
  default: () => <div data-testid="tier-chip" />,
}));
vi.mock('../../../src/components/containers/LabelsAndGuidesSectionContainer', () => ({
  default: () => <div data-testid="labels-section" />,
}));
vi.mock('../../../src/components/containers/DisplaySectionContainer', () => ({
  default: () => <div data-testid="display-section" />,
}));
vi.mock('../../../src/components/containers/CameraControlsSectionContainer', () => ({
  default: () => <div data-testid="camera-controls-section" />,
}));

import { createTestStore } from '../../support/createTestStore';
import type { Layer } from '../../../src/@types/engine/layer/Layer';
import { SettingsPanel } from '../../../src/components/SettingsPanel/SettingsPanel';

describe('SettingsPanel — composition order (D13)', () => {
  it('renders a present Layer’s row settings, headed by the row’s title, before the core sections', () => {
    const layers = [
      {
        name: 'stub',
        ui: [
          {
            slot: 'layerRow',
            content: {
              toggle: 'survey',
              title: 'Stub',
              Icon: () => null,
              Component: () => <div data-testid="stub-layer-section" />,
            },
          },
        ],
      },
    ] as unknown as readonly Layer<string, unknown>[];
    const { store } = createTestStore();
    const { getByTestId, getByText, container } = render(
      <Provider store={store}>
        <SettingsPanel layers={layers} />
      </Provider>,
    );

    const layerEl = getByTestId('stub-layer-section');
    expect(getByText('Stub')).toBeInTheDocument();
    const coreEl = getByTestId('labels-section');
    // DOCUMENT_POSITION_FOLLOWING: layerEl comes before coreEl.
    expect(layerEl.compareDocumentPosition(coreEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(container.querySelectorAll('[data-testid]').length).toBeGreaterThan(1);
  });

  it('renders nothing extra over the empty composition', () => {
    const { queryByTestId } = render(<SettingsPanel layers={[]} />);

    expect(queryByTestId('stub-layer-section')).toBeNull();
  });
});
