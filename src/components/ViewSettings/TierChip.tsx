import { type ReactNode } from 'react';
import type { Tier } from '../../../packages/shared/src/@types/data/Tier';
import styles from './TierChip.module.css';

type TierChipProps = {
  tier: Tier;
  onTierChange: (tier: Tier) => void;
};

const TIER_OPTIONS: readonly { tier: Tier; label: string }[] = [
  { tier: 'small', label: 'Small' },
  { tier: 'medium', label: 'Medium' },
  { tier: 'large', label: 'Large' },
];

/** The data tier dropdown, in the view settings. */
export function TierChip({ tier, onTierChange }: TierChipProps): ReactNode {
  return (
    <label className={styles.chip} aria-label="Data tier">
      <span className={styles.caption} aria-hidden="true">
        Tier
      </span>
      <select
        className={styles.select}
        value={tier}
        onChange={(e) => {
          const next = e.target.value as Tier;
          // Re-picking the active tier would re-fetch and re-upload the catalogs.
          if (next !== tier) onTierChange(next);
        }}
      >
        {TIER_OPTIONS.map((o) => (
          <option key={o.tier} value={o.tier}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
