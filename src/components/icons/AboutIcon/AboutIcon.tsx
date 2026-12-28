import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A plain serif i. */
function AboutIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M9.4 10.2H12V19.2M8.8 19.2h6.4" />
      <g fill="currentColor" stroke="none">
        <circle cx="11.8" cy="5.4" r="1.6" />
      </g>
    </Icon>
  );
}

export default AboutIcon;
