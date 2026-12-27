import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** One more arm, a copy set beside the first. */
function ArmAddIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 20C4 12 9 7 17 7" />
      <path d="M9 21c.8-4.5 3.5-7.2 8-8" strokeDasharray="2 2.5" />
      <path d="M19 15v6M16 18h6" />
    </Icon>
  );
}

export default ArmAddIcon;
