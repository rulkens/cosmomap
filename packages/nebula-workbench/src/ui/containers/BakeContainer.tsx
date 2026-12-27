import type { ReactNode } from 'react';
import { bakeDraft } from '../../state/commands/bakeDraft';
import { useAppDispatch, useAppSelector, useAppStore } from '../../state/hooks';
import { bakeEnded } from '../../state/slices/bakeSlice';
import BakeButton from '../BakeButton/BakeButton';
import BakeLog from '../BakeLog/BakeLog';

function BakeContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const id = useAppSelector((state) => state.nebula.id);
  const bake = useAppSelector((state) => state.bake);

  if (!id) return null;
  return (
    <>
      <BakeButton
        id={id}
        running={bake.running}
        onBake={() => void bakeDraft(store)}
        onStop={() => dispatch(bakeEnded())}
      />
      <BakeLog
        running={bake.running}
        startedAt={bake.startedAt}
        line={bake.line}
        error={bake.error}
      />
    </>
  );
}

export default BakeContainer;
