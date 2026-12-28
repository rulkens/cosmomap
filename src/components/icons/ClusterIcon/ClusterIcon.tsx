import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A large and a small ring. */
function ClusterIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="9" cy="10" r="5.5" />
      <circle cx="17" cy="16.5" r="3.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="9" cy="10" r="1.4" />
      </g>
    </Icon>
  );
}

export default ClusterIcon;
