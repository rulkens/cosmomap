import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** An uneven shell around a point. */
function BubbleIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M12 4c4.5-.5 8 3 7.5 7.5S16 20 11.5 19.5 4 16 4.5 11.5 7.5 4.5 12 4z" />
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="12" r="1.5" />
      </g>
    </Icon>
  );
}

export default BubbleIcon;
