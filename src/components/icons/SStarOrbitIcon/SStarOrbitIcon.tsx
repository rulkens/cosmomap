import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A star on a long, eccentric orbit around a compact centre. */
function SStarOrbitIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(35 12 12)" />
      <g fill="currentColor" stroke="none">
        <circle cx="7" cy="8.5" r="2.2" />
        <circle cx="19" cy="17" r="1.4" />
      </g>
    </Icon>
  );
}

export default SStarOrbitIcon;
