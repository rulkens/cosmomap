import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Two long curved star trails. */
function StreamIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M4 18C6 9 13 4.5 20 6M7.5 20c1.5-6.5 6.5-10 12.5-9.5" />
    </Icon>
  );
}

export default StreamIcon;
