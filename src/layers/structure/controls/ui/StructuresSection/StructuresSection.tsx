/**
 * StructuresSection — one scale's ring checkboxes, one per category. Names are a separate axis
 * (Labels), and famous galaxies have no ring. Props only; `memo`'d.
 */

import { memo } from 'react';
import { CATEGORY_DISPLAY_INFO } from '../../../../../data/structure/categoryDisplayInfo';
import styles from '../../../../../components/SettingsPanel/SettingsPanel.module.css';
import type { StructureId } from '../../../../../@types/data/structure/StructureId';
import type { StructureItemSettings } from '../../../@types/StructureItemSettings';

type StructuresSectionProps = {
  /** One row per category, in the record's (registry) order. */
  items: Readonly<Partial<Record<StructureId, StructureItemSettings>>>;
  onToggle: (category: StructureId, visible: boolean) => void;
  /** Loaded counts; an absent category renders without one rather than a misleading "0". */
  structureCounts?: Partial<Record<StructureId, number>>;
};

function StructuresSection({ items, onToggle, structureCounts }: StructuresSectionProps) {
  return (
    <>
      {(Object.keys(items) as StructureId[]).map((cat) => {
        const count = structureCounts?.[cat];
        return (
          <div className={styles.panelRow} key={`marker-${cat}`}>
            <label htmlFor={`toggle-marker-${cat}`}>
              {CATEGORY_DISPLAY_INFO[cat].plural}
              {count !== undefined && (
                <span className={styles.sourceCount}>{count.toLocaleString()}</span>
              )}
            </label>
            <input
              id={`toggle-marker-${cat}`}
              type="checkbox"
              className={styles.toggle}
              checked={items[cat]?.enabled ?? false}
              onChange={(e) => onToggle(cat, e.target.checked)}
            />
          </div>
        );
      })}
    </>
  );
}

export default memo(StructuresSection);
