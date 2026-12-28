import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../../../packages/shared/src/components/Icon/Icon';

/** A globe: a website. */
function GlobeIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17" />
    </Icon>
  );
}

export default GlobeIcon;
