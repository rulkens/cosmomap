import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A few young stars. */
function StarClusterIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M9 4v7M5.5 7.5h7M16.5 11v6M13.5 14h6M8 16v4M6 18h4" />
    </Icon>
  );
}

export default StarClusterIcon;
