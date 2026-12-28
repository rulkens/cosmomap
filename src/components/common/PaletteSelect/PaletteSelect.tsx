/** A `<select>` over the scalar-field palette ids of `data/volume/scalarFieldPalettes.ts`. */
import type { ReactNode } from 'react';
import type { ScalarFieldPaletteId } from '../../../../packages/shared/src/@types/data/volume/ScalarFieldPaletteId';
import { PALETTE_IDS } from '../../../../packages/shared/src/data/volume/scalarFieldPalettes';
import styles from './PaletteSelect.module.css';

export type PaletteSelectProps = {
  /** Currently selected palette id; controlled. */
  value: ScalarFieldPaletteId;
  /** Fired with the user's new selection. */
  onChange: (id: ScalarFieldPaletteId) => void;
  /** Mirrors the native `<select disabled>`; defaults to `false`. */
  disabled?: boolean;
  /** Optional extra class to merge with the default styling. */
  className?: string;
};

export function PaletteSelect({
  value,
  onChange,
  disabled,
  className,
}: PaletteSelectProps): ReactNode {
  return (
    <select
      className={className ? `${styles.paletteSelect} ${className}` : styles.paletteSelect}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as ScalarFieldPaletteId)}
    >
      {PALETTE_IDS.map((id) => (
        <option key={id} value={id}>
          {id}
        </option>
      ))}
    </select>
  );
}
