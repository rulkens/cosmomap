import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** The map of the interstellar medium: clouds on a sheet. */
function CloudMapIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M7 10.5c2-3 4 0 6-1.5s3-1 4 .5M7 16c1.5-2.5 4-1 5.5 0s3 .5 4.5-1.5" />
    </Icon>
  );
}

export default CloudMapIcon;
