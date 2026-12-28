import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Three flow lines curling at their ends. */
function FlowIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3.5 8h11a3 3 0 1 0-3-3M3.5 12.5h15M3.5 17h8a2.5 2.5 0 1 1-2.5 2.5" />
    </Icon>
  );
}

export default FlowIcon;
