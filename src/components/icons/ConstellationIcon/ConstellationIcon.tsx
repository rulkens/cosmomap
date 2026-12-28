import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Four stars joined by lines. */
function ConstellationIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M5 17.5 9.5 10l6 2.5L19 5.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="5" cy="17.5" r="1.9" />
        <circle cx="9.5" cy="10" r="1.9" />
        <circle cx="15.5" cy="12.5" r="1.9" />
        <circle cx="19" cy="5.5" r="1.9" />
      </g>
    </Icon>
  );
}

export default ConstellationIcon;
