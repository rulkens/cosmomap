import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A planet with its tilted axis sticking out at both poles. */
function PlanetAxisIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="5.5" />
      <path d="M14.3 7 16.4 2.5M9.7 17 7.6 21.5" />
    </Icon>
  );
}

export default PlanetAxisIcon;
