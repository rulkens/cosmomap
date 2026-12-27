import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A star-forming region: a lumpy cloud round a hot star. */
function NebulaIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M12 3.5c3-.5 4 2 6 3s3 3.5 2 6-.5 5.5-3.5 6.5-4 2.5-6.5 1-5.5-1.5-6-4.5S2.5 11 5 8.5 9 4 12 3.5Z" />
      <path d="M12 8.5v7M8.5 12h7" />
    </Icon>
  );
}

export default NebulaIcon;
