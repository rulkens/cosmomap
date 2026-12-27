// @vitest-environment jsdom
//
// Every slider's ⓘ tip names the store path it writes, declared by hand at the
// call site (`document.look.field.tuning.arms.cloud.radialBias`). Nothing ties that string to
// the field, so a rename leaves the tip pointing at state that no longer
// exists and the panel keeps rendering happily.
//
// Resolving the path is not enough: a copy-pasted path resolves fine and still
// names the wrong field. So each slider is DRIVEN and the declared path has to
// be where the new value landed. That also sidesteps the optional-field
// problem — the arm knobs are not in a recipe
// until one is set, so a read alone would find `undefined`
// at a perfectly correct path.
//
// Mounted once per Hubble category: whole groups (SPIRAL ARMS, the
// lenticular-only dust-ring trio, POPULATIONS) render for some categories only.

import { describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import ControlsPanel from '../../../../../tools/galaxy-renderer/src/ui/ControlsPanel/ControlsPanel';
import {
  createGalaxyStore,
  type AppStore,
} from '../../../../../tools/galaxy-renderer/src/state/createStore';
import { DEFAULT_UI_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultUiState';
import { DEFAULT_SPIRAL_RECIPE } from '../../../../../tools/galaxy-renderer/src/data/defaultSpiralRecipe';
import { DEFAULT_EXTRAS_STATE } from '../../../../../tools/galaxy-renderer/src/data/defaultExtrasState';
import type { GalaxyModelName } from '../../../../../src/layers/milkyWay/@types/GalaxyModelName';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { startHistory } from '../../../../../src/utils/history/startHistory';
import type { GalaxyDocument } from '../../../../../src/layers/milkyWay/document/@types/GalaxyDocument';
import type { UiState } from '../../../../../tools/galaxy-renderer/@types/state/UiState';

const DOCUMENT: GalaxyDocument = {
  version: 6,
  galaxy: barredGalaxy,
  look: DEFAULT_GALAXY_LOOK,
};

/** One per `classifyHubbleType` family — each adds or drops a slider group. */
const HUBBLE_TYPES = ['SBb', 'Sb', 'S0', 'Irr', 'E0'];

const ALL_SECTIONS_OPEN = Object.fromEntries(
  Object.keys(DEFAULT_UI_STATE.openSections).map((section) => [section, true]),
) as UiState['openSections'];

function resolve(state: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (node, key) =>
        typeof node === 'object' && node !== null
          ? (node as Record<string, unknown>)[key]
          : undefined,
      state,
    );
}

function mountPanel(type: string, model: GalaxyModelName) {
  // A spiral recipe, so the arm knobs mount too.
  const look = {
    ...DEFAULT_GALAXY_LOOK,
    model,
    recipe: {
      ...DEFAULT_GALAXY_LOOK.recipe,
      arms: { kind: 'spiral', ...DEFAULT_SPIRAL_RECIPE } as const,
    },
  };
  const galaxy = { ...barredGalaxy, hubbleType: type };
  const store = createGalaxyStore({
    document: { galaxy: startHistory(galaxy), look },
    ui: {
      ...DEFAULT_UI_STATE,
      openSections: ALL_SECTIONS_OPEN,
      loaded: { ...DOCUMENT, galaxy, look },
    },
    // The satellite-count slider only mounts once the scatter is enabled.
    extras: { ...DEFAULT_EXTRAS_STATE, enabled: true },
  });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(Provider, { store, children });
  const { container } = render(
    createElement(ControlsPanel, {
      fade: null,
      orientationDiagnostics: null,
      getCamera: null,
    }),
    { wrapper },
  );
  return { store, container };
}

/**
 * Drives every tip-labelled slider in a mounted panel once, skipping paths
 * already checked in an earlier mount (shared across Hubble-category mounts,
 * where the SAME slider re-renders every time; a fresh Set per call keeps a
 * single-mount test's assertions self-contained).
 */
function sweepPanel(
  store: AppStore,
  container: HTMLElement,
  checked: Set<string>,
  stale: string[],
): void {
  const tips = Array.from(container.querySelectorAll('[role="tooltip"] code'));
  const paths = tips.map((tip) => tip.textContent ?? '');
  expect(tips).toHaveLength(container.querySelectorAll('[role="slider"]').length);
  // Within ONE panel no two sliders write the same field, so a repeat is a
  // copy-pasted path. Across panels repeats are the norm — hence the
  // per-mount check rather than a global one.
  expect(new Set(paths).size).toBe(paths.length);

  for (const tip of tips) {
    const path = tip.textContent ?? '';
    if (checked.has(path)) continue;
    checked.add(path);

    // Tip and pill are siblings under one ParamSlider root div.
    const pill = tip.closest('div')?.querySelector('[role="slider"]');
    if (!pill) throw new Error(`no slider beside the tip declaring '${path}'`);

    const before = resolve(store.getState(), path);
    fireEvent.keyDown(pill, { key: 'End' }); // -> max
    if (resolve(store.getState(), path) === before) {
      fireEvent.keyDown(pill, { key: 'Home' }); // already at max, so -> min
    }
    const after = resolve(store.getState(), path);
    if (typeof after !== 'number' || after === before) stale.push(path);
  }
}

describe('slider state paths', () => {
  // Legitimately slow: mounts the whole panel and drives every slider, five
  // times over (once per Hubble category). ~12s under load — sized ~3x that.
  it('every slider writes the field its tip names', () => {
    const checked = new Set<string>();
    const stale: string[] = [];

    for (const type of HUBBLE_TYPES) {
      for (const model of ['field', 'sprites'] as const) {
        const { store, container } = mountPanel(type, model);
        sweepPanel(store, container, checked, stale);
        cleanup();
      }
    }

    // MAP MODEL's sliders mount only with a galaxy open.
    const { store, container } = mountPanel('Sb', 'map');
    sweepPanel(store, container, new Set(), stale);
    cleanup();
    expect(stale).toEqual([]);
    // A floor, not a count: without it a panel that renders nothing at all
    // passes every assertion above vacuously.
    expect(checked.size).toBeGreaterThan(50);
  }, 90000);
});
