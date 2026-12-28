import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Three stars in a dashed cloud. */
function NebulaIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="8.5" strokeDasharray="3 3.2" />
      <g fill="currentColor" stroke="none">
        <circle cx="10" cy="10" r="1.5" />
        <circle cx="14" cy="11" r="1.3" />
        <circle cx="11.5" cy="14.5" r="1.5" />
      </g>
    </Icon>
  );
}

export default NebulaIcon;
