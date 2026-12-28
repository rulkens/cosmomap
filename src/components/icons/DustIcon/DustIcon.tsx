import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Two drifting bands. */
function DustIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3.5 9c2.5-3 5.5-3 8.5 0s6 3 8.5 0M3.5 15c2.5-3 5.5-3 8.5 0s6 3 8.5 0" />
    </Icon>
  );
}

export default DustIcon;
