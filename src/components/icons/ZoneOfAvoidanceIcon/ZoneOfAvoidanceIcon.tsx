import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Two wedges meeting at the observer. */
function ZoneOfAvoidanceIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M12 12 4 7v10zM12 12l8-5v10z" />
    </Icon>
  );
}

export default ZoneOfAvoidanceIcon;
