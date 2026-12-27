import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A point added on a line. */
function AddPointIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 20C6 12 12 8 21 8" />
      <circle cx="9.5" cy="12.3" r="2.6" />
      <path d="M17 13v7M13.5 16.5h7" />
    </Icon>
  );
}

export default AddPointIcon;
