import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../../packages/shared/src/components/Icon/Icon';
import type { GALAXY_TYPES } from '../../data/galaxyTypes';
import { SPIRAL_ICON_SHAPES } from '../../data/spiralIconShapes';
import { spiralArmPath } from '../../utils/spiralArmPath';

export type GalaxyTypeIconProps = Pick<IconProps, 'size'> & {
  readonly type: (typeof GALAXY_TYPES)[number];
};

const RIM = 10.5;

/** A Hubble type as its outline, computed so the sixteen stay one family. */
function GalaxyTypeIcon({ type, size }: GalaxyTypeIconProps): ReactNode {
  if (type === 'S0') {
    // Edge on, the bulge proud of the disc: a lens that closes round its dot reads as an eye.
    return (
      <Icon size={size}>
        <path d="M1 12Q12 7 23 12Q12 17 1 12Z" />
        <g fill="currentColor" stroke="none">
          <circle cx="12" cy="12" r="5" />
        </g>
      </Icon>
    );
  }
  if (type === 'Irr') {
    return (
      <Icon size={size}>
        <path d="M3 13C2 8 7 7 10 4.5S17 3 18 7s4.5 5 3 9-6 2-9 4.5S4 18 3 13Z" />
        <g fill="currentColor" stroke="none">
          <circle cx="9" cy="11" r="2.6" />
          <circle cx="15" cy="9" r="1.5" />
          <circle cx="13.5" cy="15.5" r="1.8" />
          <circle cx="7.5" cy="16" r="1" />
        </g>
      </Icon>
    );
  }
  if (type.startsWith('E')) {
    // En is defined by its axis ratio, 1 - n/10.
    const ry = RIM * (1 - Number(type.slice(1)) / 10);
    return (
      <Icon size={size}>
        <g fill="currentColor" fillOpacity="0.25" stroke="none">
          <ellipse cx="12" cy="12" rx={RIM} ry={ry} />
        </g>
        <ellipse cx="12" cy="12" rx={RIM} ry={ry} />
        <ellipse cx="12" cy="12" rx={RIM / 2} ry={ry / 2} />
      </Icon>
    );
  }
  const { core, start, turns } = SPIRAL_ICON_SHAPES[type as keyof typeof SPIRAL_ICON_SHAPES];
  const arm = spiralArmPath(start, RIM, turns);
  return (
    <Icon size={size}>
      <path d={arm} />
      <path d={arm} transform="rotate(180 12 12)" />
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="12" r={core} />
        {start > core && <rect x={12 - start} y="10.5" width={2 * start} height="3" rx="1.5" />}
      </g>
    </Icon>
  );
}

export default GalaxyTypeIcon;
