/**
 * StarsSection — the star catalogs' settings: per-catalog visibility checkboxes, one per
 * `STAR_CATALOG_IDS` entry, and a default-closed "Advanced" sub-section with the shared
 * star-size and star-brightness sliders. Star-label visibility lives with Labels, and the
 * engine-tuning sliders in the Debug panel. Props only; `memo`'d.
 */

import { memo } from 'react';
import { STAR_CATALOG_IDS } from '../../../../data/starCatalog/starCatalogIds';
import { SOURCE_ENTRIES } from '../../../../data/sourceEntries';
import CollapsibleSection from '../../../../components/SettingsPanel/CollapsibleSection';
import Slider from '../../../../../packages/shared/src/components/common/Slider/Slider';
import styles from '../../../../components/SettingsPanel/SettingsPanel.module.css';
import type { StarCatalogId } from '../../@types/StarCatalogId';
import type { StarCatalogItemSettings } from '../../@types/StarCatalogItemSettings';
import type { SourceEntryBase } from '../../../../@types/data/SourceEntryBase';

// ── Props ──────────────────────────────────────────────────────────────────────

type StarsSectionProps = {
  /** Per-catalog visibility (+ inert `labelEnabled`), keyed by star catalog id. */
  items: Record<StarCatalogId, StarCatalogItemSettings>;
  /**
   * Per-catalog loaded star counts, keyed by star catalog id. Absent entries
   * (catalog not yet loaded) render the row without a count rather than a
   * misleading "0" — the same contract the Galaxies section's count chip keeps.
   */
  counts?: Partial<Record<StarCatalogId, number>>;
  /** Current star-billboard size in pixels (shared across every star catalog). */
  sizePx: number;
  /** Current star-brightness trim (shared; 1.0 = identity). */
  brightness: number;
  /** Called when the user toggles the master gate on or off. */
  /** Called when the user toggles a single star catalog on or off. */
  onToggleCatalog: (id: StarCatalogId, enabled: boolean) => void;
  /** Called when the user moves the star-size slider. */
  onSizeChange: (v: number) => void;
  /** Called when the user moves the star-brightness slider. */
  onBrightnessChange: (v: number) => void;
};

// ── StarsSection ─────────────────────────────────────────────────────────────

/**
 * Renders the star-catalogs group: a master gate toggle on the section header
 * and a default-open "Star catalogs" sub-section of per-catalog checkboxes.
 */
function StarsSection({
  items,
  counts,
  sizePx,
  brightness,
  onToggleCatalog,
  onSizeChange,
  onBrightnessChange,
}: StarsSectionProps) {
  return (
    <>
      <CollapsibleSection title="Star catalogs" defaultOpen>
        {STAR_CATALOG_IDS.map((id) => {
          // `plural` (not the singular `label`, which stays reserved for the
          // InfoCard source badge) — this row is a toggle-header list entry,
          // the same field the Labels section reads for its rows. Cast to the
          // shared base: `plural` is optional there, but individual registry
          // literals omit the key entirely when absent (bearsLabel: false),
          // which TS won't structurally unify across the SOURCE_ENTRIES union.
          const entry = SOURCE_ENTRIES.find((e) => e.id === id) as SourceEntryBase | undefined;
          const label = entry?.plural ?? entry?.label ?? id;
          const count = counts?.[id];
          return (
            <div className={styles.panelRow} key={id}>
              <label htmlFor={`toggle-star-catalog-${id}`}>
                {label}
                {count !== undefined && (
                  <span className={styles.sourceCount}>{count.toLocaleString()}</span>
                )}
              </label>
              <input
                id={`toggle-star-catalog-${id}`}
                type="checkbox"
                className={styles.toggle}
                checked={items[id].enabled}
                onChange={(e) => onToggleCatalog(id, e.target.checked)}
              />
            </div>
          );
        })}
      </CollapsibleSection>

      <CollapsibleSection title="Advanced">
        {/* Star size — shared star-billboard knob, twin of the Galaxies
            section's point-size slider (same 1–8 px range). */}
        <div className={styles.panelRow}>
          <Slider
            label="Star size"
            value={sizePx}
            min={1.0}
            max={8.0}
            step={0.1}
            onChange={onSizeChange}
            format={(v) => `${v.toFixed(1)} px`}
          />
        </div>

        {/* Star brightness — shared exposure trim, twin of the Galaxies
            brightness control (0.01–4 range). 1.0 is identity: the
            flux-glow shader's calibrated STAR_FLUX_EXPOSURE baseline unchanged.
            A scale-dependent exposure ramp handles the big cross-scale swing,
            so this stays a trim rather than a wide-range knob. */}
        <div className={styles.panelRow}>
          <Slider
            label="Star brightness"
            value={brightness}
            min={0.01}
            max={4}
            step={0.05}
            onChange={onBrightnessChange}
            format={(v) => `${v.toFixed(1)}×`}
          />
        </div>
      </CollapsibleSection>
    </>
  );
}

export default memo(StarsSection);
