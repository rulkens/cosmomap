import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Two chevrons pointing right. */
function DoubleChevronIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M6 6l6 6-6 6M13 6l6 6-6 6" />
    </Icon>
  );
}

export default DoubleChevronIcon;
