import type { ReactNode } from 'react';
import type { IconProps } from '../../Icon/Icon';
import UndoIcon from '../UndoIcon/UndoIcon';

/** One step forward again. */
function RedoIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return <UndoIcon size={size} redo />;
}

export default RedoIcon;
