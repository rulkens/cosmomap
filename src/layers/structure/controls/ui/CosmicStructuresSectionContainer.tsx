import StructureRingsContainer from './StructureRingsContainer';
import { selectCosmicStructureItems } from '../../state/cosmicStructures/selectors';

/** The cosmic structures' row settings. */
function CosmicStructuresSectionContainer(): React.ReactElement {
  return (
    <StructureRingsContainer cluster="cosmicStructures" selectItems={selectCosmicStructureItems} />
  );
}

export default CosmicStructuresSectionContainer;
