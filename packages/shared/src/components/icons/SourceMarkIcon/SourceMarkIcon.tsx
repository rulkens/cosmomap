import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

export type SourceMarkIconProps = Pick<IconProps, 'size'> & {
  readonly shape: 'full' | 'half' | 'ring' | 'star' | 'pencil';
};

const SHAPES: Readonly<Record<SourceMarkIconProps['shape'], ReactNode>> = {
  full: <circle cx="12" cy="12" r="5.5" fill="currentColor" />,
  half: (
    <>
      <circle cx="12" cy="12" r="5.5" />
      <path d="M12 6.500a5.500 5.500 0 0 0 0 11z" fill="currentColor" />
    </>
  ),
  ring: <circle cx="12" cy="12" r="5.5" />,
  star: <path d="M12 6v12M6.800 9l10.400 6M17.200 9l-10.400 6" />,
  pencil: <path d="M6 18l1-4 8-8a2.100 2.100 0 0 1 3 3l-8 8z" />,
};

/** Where a value came from: how full the mark is says how sure. */
function SourceMarkIcon({ size, shape }: SourceMarkIconProps): ReactNode {
  return <Icon size={size}>{SHAPES[shape]}</Icon>;
}

export default SourceMarkIcon;
