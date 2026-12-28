import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A tilted satellite with two solar panels. */
function SatelliteIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <rect x="9.5" y="9.5" width="5" height="5" rx="1" transform="rotate(45 12 12)" />
      <path d="M5 8.5 8.5 5M3.5 7l5 5M15.5 12l5 5M15.5 19l3.5-3.5M7 3.5l5 5M12 15.5l5 5" />
    </Icon>
  );
}

export default SatelliteIcon;
