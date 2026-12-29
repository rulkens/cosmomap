import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A filled heart. */
function HeartIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <g fill="currentColor" stroke="none">
        <path d="M12 21C5.5 16.2 2 12.6 2 8.4 2 5.3 4.4 3 7.3 3 9.2 3 11 4 12 5.7 13 4 14.8 3 16.7 3 19.6 3 22 5.3 22 8.4 22 12.6 18.5 16.2 12 21z" />
      </g>
    </Icon>
  );
}

export default HeartIcon;
