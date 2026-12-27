import type { ReactNode } from 'react';
import { nebulaBakeUrl } from '../../utils/nebulaBakeUrl';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { wipeMoved } from '../../state/slices/uiSlice';
import ImageWipe from '../ImageWipe/ImageWipe';

export type ImageWipeContainerProps = {
  readonly rect: DOMRectReadOnly;
};

function ImageWipeContainer({ rect }: ImageWipeContainerProps): ReactNode {
  const dispatch = useAppDispatch();
  const position = useAppSelector((state) => state.ui.wipe);
  const id = useAppSelector((state) => state.nebula.id);
  const choice = useAppSelector((state) => state.nebula.choice);

  const stamp = useAppSelector((state) => state.nebula.draftStamp);

  if (!id) return null;
  return (
    <ImageWipe
      rect={rect}
      src={`${nebulaBakeUrl(id, choice, 'starless.png')}?v=${stamp}`}
      position={position}
      onPosition={(next) => dispatch(wipeMoved(next))}
    />
  );
}

export default ImageWipeContainer;
