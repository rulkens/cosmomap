import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** The kind of a curve: arm, spur or filament. */
function CurveKindIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 8c4-4 9-4 12 0" />
      <path d="M3 14c4-3 7-3 9-1" />
      <path d="M3 20c3-2 6-2 8 0" strokeDasharray="2 2.5" />
      <path d="M17 12a4 4 0 1 1-1.5 6.5M15.5 15.5v3h3" />
    </Icon>
  );
}

export default CurveKindIcon;
