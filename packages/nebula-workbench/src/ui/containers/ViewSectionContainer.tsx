import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { volumeChosen } from '../../state/slices/nebulaSlice';
import { postPatched } from '../../state/slices/postSlice';
import { sectionToggled, viewRequested } from '../../state/slices/uiSlice';
import ViewSection from '../ViewSection/ViewSection';

function ViewSectionContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.ui.openSections.view);
  const post = useAppSelector((state) => state.post);
  const choice = useAppSelector((state) => state.nebula.choice);
  const hasDraft = useAppSelector(
    (state) =>
      state.nebula.listing.find((entry) => entry.id === state.nebula.id)?.hasDraft ?? false,
  );

  return (
    <ViewSection
      open={open}
      onToggle={() => dispatch(sectionToggled('view'))}
      choice={choice}
      hasDraft={hasDraft}
      post={post}
      onView={(view) => dispatch(viewRequested(view))}
      onChoose={(next) => dispatch(volumeChosen(next))}
      onPost={(patch) => dispatch(postPatched(patch))}
    />
  );
}

export default ViewSectionContainer;
