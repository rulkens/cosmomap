import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** Two sheets: copy to the clipboard. */
function CopyIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M9 9h10.5v10.5H9zM15 9V4.5H4.5V15H9" />
    </Icon>
  );
}

export default CopyIcon;
