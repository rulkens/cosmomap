import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A pencil: change it by hand. */
function EditIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M4.500 19.500l1-4.500L16 4.500a2.100 2.100 0 0 1 3 3L8.500 18zM14 6.500l3 3" />
    </Icon>
  );
}

export default EditIcon;
