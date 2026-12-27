import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A globular cluster: a ball of stars, dense at the middle. */
function GlobularIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="12" r="2.6" />
        <circle cx="12" cy="6.5" r="1.3" />
        <circle cx="17" cy="9" r="1.3" />
        <circle cx="17" cy="15" r="1.3" />
        <circle cx="12" cy="17.5" r="1.3" />
        <circle cx="7" cy="15" r="1.3" />
        <circle cx="7" cy="9" r="1.3" />
        <circle cx="20" cy="4.5" r="0.9" />
        <circle cx="4" cy="19.5" r="0.9" />
        <circle cx="3.5" cy="7" r="0.9" />
        <circle cx="20.5" cy="18" r="0.9" />
      </g>
    </Icon>
  );
}

export default GlobularIcon;
