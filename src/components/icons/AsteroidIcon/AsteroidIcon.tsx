import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A cratered rock. */
function AsteroidIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M9 5.5l5-1.5 4.5 3.5.5 5-3 5-6 1.5-5-3.5-.5-5z" />
      <g fill="currentColor" stroke="none">
        <circle cx="10" cy="10" r="1.3" />
        <circle cx="14.5" cy="13.5" r="1.7" />
      </g>
    </Icon>
  );
}

export default AsteroidIcon;
