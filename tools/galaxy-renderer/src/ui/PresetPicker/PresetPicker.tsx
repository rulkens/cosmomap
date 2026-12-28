import type { ReactNode } from 'react';
import Select from '../../../../../src/components/common/Select/Select';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import ChevronLeftIcon from '../../../../../packages/shared/src/components/icons/ChevronLeftIcon/ChevronLeftIcon';
import ChevronRightIcon from '../../../../../packages/shared/src/components/icons/ChevronRightIcon/ChevronRightIcon';
import { fetchGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/fetchGalaxyDocument';
import type { GalaxyPresetEntry } from '../../../@types/data/GalaxyPresetEntry';
import { GALAXY_PRESETS } from '../../data/galaxyPresets';
import { claimOpen } from '../../state/document/claimOpen';
import { openGalaxyDocument } from '../../state/document/openGalaxyDocument';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { openProblemSet, presetSelected } from '../../state/slices/uiSlice';
import styles from './PresetPicker.module.css';

const IDS: readonly string[] = ['', ...GALAXY_PRESETS.map((preset) => preset.id)];

const LABELS: Readonly<Record<string, string>> = {
  '': 'Choose a galaxy',
  ...Object.fromEntries(GALAXY_PRESETS.map(({ id, label }) => [id, label])),
};

/**
 * PresetPicker — the ready-made galaxies: the shared `Select` (type-ahead and arrow keys)
 * with previous / next steps.
 */
function PresetPicker(): ReactNode {
  const dispatch = useAppDispatch();
  const selected = useAppSelector((state) => state.ui.presetId);
  const index = GALAXY_PRESETS.findIndex((preset) => preset.id === selected);

  const pick = async (preset: GalaxyPresetEntry): Promise<void> => {
    const current = claimOpen();
    dispatch(presetSelected(preset.id));
    try {
      const url = await preset.url();
      const { document, text } = await fetchGalaxyDocument(url);
      // Stepping faster than the files arrive: only the last pick may land.
      if (!current()) return;
      openGalaxyDocument(document, dispatch, { url, json: text });
      dispatch(presetSelected(preset.id));
    } catch (error) {
      if (!current()) return;
      const why = error instanceof Error ? error.message : String(error);
      dispatch(openProblemSet(`${preset.label} could not be opened: ${why}`));
    }
  };

  const step = (by: 1 | -1): void => {
    const count = GALAXY_PRESETS.length;
    const from = index === -1 && by === -1 ? 0 : index;
    void pick(GALAXY_PRESETS[(from + by + count) % count]!);
  };

  if (GALAXY_PRESETS.length === 0) return null;

  return (
    <div className={styles.root}>
      <ToolButton
        label="Previous galaxy"
        align="start"
        icon={<ChevronLeftIcon size={14} />}
        onClick={() => step(-1)}
      />
      <Select
        aria-label="Galaxy preset"
        value={selected}
        options={IDS}
        labels={LABELS}
        onChange={(id) => {
          const preset = GALAXY_PRESETS.find((entry) => entry.id === id);
          if (preset) void pick(preset);
        }}
      />
      <ToolButton
        label="Next galaxy"
        align="end"
        icon={<ChevronRightIcon size={14} />}
        onClick={() => step(1)}
      />
    </div>
  );
}

export default PresetPicker;
