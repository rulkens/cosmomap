// @vitest-environment jsdom

/**
 * StructuresSection, plain props: one checkbox per category in the items record, each writing
 * its own category. Toggle controlled checkboxes with `fireEvent.click`, never `.change`.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { createElement } from 'react';
import StructuresSection from '../../../../../../src/layers/structure/controls/ui/StructuresSection/StructuresSection';
import type { StructureId } from '../../../../../../src/@types/data/structure/StructureId';

const items = {
  'galaxy-cluster': { enabled: true, labelEnabled: true },
  supercluster: { enabled: false, labelEnabled: true },
};

function renderSection(over: Partial<Parameters<typeof StructuresSection>[0]> = {}) {
  const onToggle = vi.fn<(category: StructureId, visible: boolean) => void>();
  const { container } = render(createElement(StructuresSection, { items, onToggle, ...over }));
  const box = (id: StructureId) =>
    container.querySelector<HTMLInputElement>(`#toggle-marker-${id}`)!;
  const label = (id: StructureId) =>
    container.querySelector<HTMLLabelElement>(`label[for="toggle-marker-${id}"]`)!;
  return { onToggle, box, label };
}

describe('StructuresSection', () => {
  it('each checkbox reflects and writes its own category', () => {
    const { onToggle, box } = renderSection();
    expect(box('galaxy-cluster').checked).toBe(true);
    expect(box('supercluster').checked).toBe(false);

    fireEvent.click(box('galaxy-cluster'));
    expect(onToggle).toHaveBeenCalledExactlyOnceWith('galaxy-cluster', false);
  });

  it('shows a count where one is loaded, and none otherwise', () => {
    const { label } = renderSection({ structureCounts: { 'galaxy-cluster': 375 } });
    expect(label('galaxy-cluster').textContent).toContain('375');
    expect(label('supercluster').textContent).not.toMatch(/\d/);
  });
});
