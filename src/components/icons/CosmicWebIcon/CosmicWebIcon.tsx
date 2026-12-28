import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** Nodes joined by filaments. */
function CosmicWebIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M5 6l7 5 7-6M12 11l-6 8M12 11l7 7M6 19l13-1" />
      <g fill="currentColor" stroke="none">
        <circle cx="5" cy="6" r="1.7" />
        <circle cx="19" cy="5" r="1.7" />
        <circle cx="12" cy="11" r="2" />
        <circle cx="6" cy="19" r="1.7" />
        <circle cx="19" cy="18" r="1.7" />
      </g>
    </Icon>
  );
}

export default CosmicWebIcon;
