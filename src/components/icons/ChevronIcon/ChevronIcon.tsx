import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** One chevron pointing right. */
function ChevronIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M9 5l7 7-7 7" />
    </Icon>
  );
}

export default ChevronIcon;
