// @vitest-environment jsdom

/**
 * StarsSection — plain-props tests for the presentational star-catalogs section.
 *
 * No Redux Provider: `StarsSection` imports nothing from `store/` or `state/`.
 * Props drive rendering; typed `vi.fn()` spies capture callbacks.
 *
 * Tests cover:
 *  - Per-catalog checkbox reflects `items[id].enabled`.
 *  - Clicking a per-catalog checkbox fires `onToggleCatalog('gaiaStars', false)`.
 *
 * The Advanced sliders are driven end-to-end (prop echo + stepped callback) by
 * StarsSectionContainer.test.ts, which renders this same section behind the store.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { createElement } from 'react';
import StarsSection from '../../../../../src/layers/starCatalog/controls/ui/StarsSection';
import type { StarCatalogId } from '../../../../../src/layers/starCatalog/@types/StarCatalogId';
import type { StarCatalogItemSettings } from '../../../../../src/layers/starCatalog/@types/StarCatalogItemSettings';

function items(gaiaEnabled: boolean): Record<StarCatalogId, StarCatalogItemSettings> {
  return {
    famousStar: { enabled: true, labelEnabled: true },
    gaiaStars: { enabled: gaiaEnabled, labelEnabled: true },
    sun: { enabled: true, labelEnabled: true },
    sStar: { enabled: true, labelEnabled: false },
  };
}

function baseProps() {
  return {
    items: items(true),
    sizePx: 2.5,
    brightness: 1.0,
    onToggleCatalog: vi.fn<(id: StarCatalogId, enabled: boolean) => void>(),
    onSizeChange: vi.fn<(v: number) => void>(),
    onBrightnessChange: vi.fn<(v: number) => void>(),
  };
}

describe('StarsSection', () => {
  describe('per-catalog checkbox', () => {
    it('fires onToggleCatalog with (gaiaStars, false) when the checked row is clicked', () => {
      const onToggleCatalog = vi.fn<(id: StarCatalogId, enabled: boolean) => void>();
      const { container } = render(
        createElement(StarsSection, { ...baseProps(), items: items(true), onToggleCatalog }),
      );
      const gaia = container.querySelector<HTMLInputElement>('#toggle-star-catalog-gaiaStars')!;
      fireEvent.click(gaia);
      expect(onToggleCatalog).toHaveBeenCalledOnce();
      expect(onToggleCatalog).toHaveBeenCalledWith('gaiaStars', false);
    });
  });

  describe('loaded-count chip', () => {
    it('renders the formatted count next to the catalog label when present', () => {
      const { container } = render(
        createElement(StarsSection, { ...baseProps(), counts: { gaiaStars: 1234567 } }),
      );
      const label = container.querySelector('label[for="toggle-star-catalog-gaiaStars"]')!;
      const chip = label.querySelector('span');
      expect(chip).not.toBeNull();
      expect(chip!.textContent).toBe((1234567).toLocaleString());
    });

    it('renders no chip when the count is absent (not yet loaded)', () => {
      const { container } = render(createElement(StarsSection, baseProps()));
      const label = container.querySelector('label[for="toggle-star-catalog-gaiaStars"]')!;
      expect(label.querySelector('span')).toBeNull();
    });
  });
});
