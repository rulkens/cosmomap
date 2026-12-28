// @vitest-environment jsdom

/** SatellitesSection: plain props, no store. Each class switch reflects and writes its own class. */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import SatellitesSection from '../../../../../src/layers/satellites/controls/ui/SatellitesSection';
import type { SatelliteClass } from '../../../../../src/@types/satellites/SatelliteClass';

const items = (debris: boolean) => ({
  active: { enabled: true },
  debris: { enabled: debris },
  other: { enabled: true },
});
const props = (over: Partial<Parameters<typeof SatellitesSection>[0]> = {}) => ({
  items: items(true),
  onToggleClass: vi.fn<(cls: SatelliteClass, on: boolean) => void>(),
  ...over,
});
describe('SatellitesSection', () => {
  it('switches one class off without touching the others', () => {
    const onToggleClass = vi.fn<(cls: SatelliteClass, on: boolean) => void>();
    const { container } = render(createElement(SatellitesSection, props({ onToggleClass })));
    const debris = container.querySelector<HTMLInputElement>('#toggle-satellite-class-debris')!;
    expect(debris.checked).toBe(true);
    fireEvent.click(debris);
    expect(onToggleClass).toHaveBeenCalledExactlyOnceWith('debris', false);
  });
});
