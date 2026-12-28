import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Threads branching from a knot. */
function FilamentsIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 5c5 1 6 5 9 7s7 1 9-3M12 12c-1 4-4 6-8 7M12 12c2 3 3 6 8 8" />
    </Icon>
  );
}

export default FilamentsIcon;
