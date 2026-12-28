import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A shell around the observer. */
function CosmicHorizonIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="8.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="12" r="1.5" />
      </g>
    </Icon>
  );
}

export default CosmicHorizonIcon;
