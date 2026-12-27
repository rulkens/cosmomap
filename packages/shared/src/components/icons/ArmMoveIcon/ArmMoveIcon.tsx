import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A whole curve taken hold of and dragged. */
function ArmMoveIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 21c0-6 3-10 9-11" />
      <path d="M17 3v10M12 8h10M15.5 4.5 17 3l1.5 1.5M15.5 11.5 17 13l1.5-1.5M13.5 6.5 12 8l1.5 1.5M20.5 6.5 22 8l-1.5 1.5" />
    </Icon>
  );
}

export default ArmMoveIcon;
