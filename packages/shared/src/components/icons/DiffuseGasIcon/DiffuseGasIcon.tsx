import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** Thin gas spread wide. */
function DiffuseGasIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <g fill="currentColor" stroke="none">
        <circle cx="6" cy="7" r="1" />
        <circle cx="12" cy="5" r="1.4" />
        <circle cx="18" cy="8" r="1" />
        <circle cx="4.5" cy="13" r="1.4" />
        <circle cx="10" cy="11" r="1" />
        <circle cx="15" cy="13" r="1.4" />
        <circle cx="20" cy="15" r="1" />
        <circle cx="8" cy="17" r="1.4" />
        <circle cx="13" cy="19" r="1" />
      </g>
    </Icon>
  );
}

export default DiffuseGasIcon;
