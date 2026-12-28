import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A rocket with its two fins. */
function RocketIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M12 3.5c3 2.4 4 5.5 4 8.5l-1.5 4h-5L8 12c0-3 1-6.1 4-8.5zM8 12l-3 3.5v3l4.5-2.5M16 12l3 3.5v3l-4.5-2.5" />
      <circle cx="12" cy="10" r="1.4" />
    </Icon>
  );
}

export default RocketIcon;
