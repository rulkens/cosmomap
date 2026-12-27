import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A turn anticlockwise: back to the loaded values. */
function ResetIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M5.5 8.500A7.500 7.500 0 1 1 4.500 12M5 4v5h5" />
    </Icon>
  );
}

export default ResetIcon;
