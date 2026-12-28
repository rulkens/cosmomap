import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A planet on a tilted orbit around its star. */
function PlanetOrbitIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="2.6" />
      <ellipse cx="12" cy="12" rx="9" ry="4.2" transform="rotate(-25 12 12)" />
      <g fill="currentColor" stroke="none">
        <circle cx="19.4" cy="7.2" r="1.5" />
      </g>
    </Icon>
  );
}

export default PlanetOrbitIcon;
