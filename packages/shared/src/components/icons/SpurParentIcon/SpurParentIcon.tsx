import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A spur tied to the arm it leaves. */
function SpurParentIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 21C4 12 11 5 21 4" />
      <path d="M8.5 11.5c4 0 7.5 2.5 9 7.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="8.5" cy="11.5" r="2.2" />
      </g>
    </Icon>
  );
}

export default SpurParentIcon;
