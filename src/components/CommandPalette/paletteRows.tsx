/**
 * paletteRows — the JSX table-dispatch vocabulary for the command palette:
 * `ROW_VIEW` turns a `ScoredRow` into its rendered parts for the shared <li>,
 * keyed on `kind`. `ScoredRow` lives outside this module so
 * the pure ranking pipeline imports it without React. Selection routing is in
 * `utils/palette/actionForRow`. ROW_VIEW composes ResultsList's CSS module, the
 * one component that renders these rows.
 */
import type { ReactNode } from 'react';
import { cardShotUrl } from '../../utils/palette/cardShotUrl';
import { SHOT_CARD_IDS } from '../../data/palette/shotCardIds';
import { paletteRowLabel } from '../../utils/palette/paletteRowLabel';
import type { ScoredRow } from '../../@types/palette/ScoredRow';
import type { LayerSearchEntry } from '../../@types/engine/layer/LayerSearchEntry';
import styles from './ResultsList.module.css';

/** A row's leading visual: its captured shot when it has one, else a letter glyph. */
function thumbOrGlyph(shotUrl: string | undefined, label: string): ReactNode {
  if (shotUrl !== undefined) {
    return <img className={styles.thumb} src={shotUrl} alt="" loading="lazy" />;
  }
  return (
    <span className={styles.glyph} aria-hidden="true">
      {label[0] ?? '·'}
    </span>
  );
}

/**
 * A layer row's picture: its own, else the captured card shot of the featured card that names
 * the same focus id (the id grammar the URL deep-link layer uses).
 */
function layerThumbnailUrl(entry: LayerSearchEntry): string | undefined {
  return entry.thumbnailUrl ?? (SHOT_CARD_IDS.has(entry.id) ? cardShotUrl(entry.id) : undefined);
}

/** What InfoCard's row renderer needs, computed per row kind. */
type RowView = {
  readonly key: string;
  readonly testid?: string;
  readonly leading: ReactNode;
  readonly primary: ReactNode;
  readonly secondary: ReactNode;
};

const EMPTY_ROW_VIEW: RowView = { key: '', leading: null, primary: null, secondary: null };

const EARTH_CHIP = <span className={styles.source}>Earth</span>;

/** Shared render for the `place` and `layer` arms; a place is always a glyph. */
function namedRowView(
  m: Extract<ScoredRow, { kind: 'place' | 'layer' }>,
  chip?: ReactNode,
): RowView {
  const primary = paletteRowLabel(m).name;
  const aliases = m.entry.names.slice(1);
  // Two catalogs can hold one galaxy under one focus id; the chip tells their rows apart.
  const key = m.kind === 'layer' ? `${m.entry.chip ?? ''}:${m.entry.id}` : m.entry.id;
  return {
    key: `${m.kind}:${key}`,
    testid: `${m.kind}-row-${m.entry.id}`,
    leading: thumbOrGlyph(m.kind === 'layer' ? layerThumbnailUrl(m.entry) : undefined, primary),
    primary,
    secondary: (
      <>
        {aliases.length > 0 && <span className={styles.secondary}>{aliases.join(' · ')}</span>}
        {chip}
      </>
    ),
  };
}

/**
 * ROW_VIEW — kind-specific leading visual and primary/secondary text; the list
 * renderer wraps every row in one identical <li>. The fallback RowView is
 * unreachable (the table is indexed by the row's own tag).
 */
export const ROW_VIEW: Record<ScoredRow['kind'], (m: ScoredRow) => RowView> = {
  // Exhibit row — letter glyph (no atlas thumb: an exhibit
  // is a scene takeover, not a picturable object).
  exhibit: (m) => {
    if (m.kind !== 'exhibit') return EMPTY_ROW_VIEW;
    return {
      key: `exhibit:${m.exhibit.id}`,
      testid: `exhibit-row-${m.exhibit.id}`,
      leading: (
        <span className={styles.glyph} aria-hidden="true">
          {m.exhibit.label[0] ?? '·'}
        </span>
      ),
      primary: paletteRowLabel(m).name,
      secondary: <span className={styles.source}>Exhibit</span>,
    };
  },
  // Tour row — same glyph treatment as an exhibit; a tour is a beat sequence,
  // not a picturable object either.
  tour: (m) => {
    if (m.kind !== 'tour') return EMPTY_ROW_VIEW;
    return {
      key: `tour:${m.tour.id}`,
      testid: `tour-row-${m.tour.id}`,
      leading: (
        <span className={styles.glyph} aria-hidden="true">
          {m.tour.label[0] ?? '·'}
        </span>
      ),
      primary: paletteRowLabel(m).name,
      secondary: <span className={styles.source}>Tour</span>,
    };
  },
  // The chip is the entry's own category tag (a craft's kind), never the publishing Layer's name.
  layer: (m) =>
    m.kind !== 'layer'
      ? EMPTY_ROW_VIEW
      : namedRowView(m, m.entry.chip && <span className={styles.source}>{m.entry.chip}</span>),
  place: (m) => (m.kind !== 'place' ? EMPTY_ROW_VIEW : namedRowView(m, EARTH_CHIP)),
  sky: (m) => {
    if (m.kind !== 'sky') return EMPTY_ROW_VIEW;
    const { name, kind } = paletteRowLabel(m);
    const where =
      m.spot === 'here'
        ? 'here'
        : `${m.spot.body}:${String(m.spot.lonRad)},${String(m.spot.latRad)}`;
    return {
      key: `sky:${where}`,
      testid: `sky-row-${m.place?.id ?? where}`,
      leading: (
        <span className={styles.glyph} aria-hidden="true">
          {name[0] ?? '·'}
        </span>
      ),
      primary: name,
      secondary: <span className={styles.source}>{kind}</span>,
    };
  },
};
