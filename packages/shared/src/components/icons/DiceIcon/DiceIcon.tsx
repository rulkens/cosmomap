import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A die: another draw of the chance parts. */
function DiceIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <rect x="4.5" y="4.5" width="15" height="15" rx="3" />
      <g fill="currentColor" stroke="none">
        <circle cx="9" cy="9" r="1.4" />
        <circle cx="12" cy="12" r="1.4" />
        <circle cx="15" cy="15" r="1.4" />
      </g>
    </Icon>
  );
}

export default DiceIcon;
