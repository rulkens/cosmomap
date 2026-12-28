import StructureRingsContainer from './StructureRingsContainer';
import { selectMilkyWayStructureItems } from '../../state/milkyWayStructures/selectors';

/** The Milky Way structures' row settings. */
function MilkyWayStructuresSectionContainer(): React.ReactElement {
  return (
    <StructureRingsContainer
      cluster="milkyWayStructures"
      selectItems={selectMilkyWayStructureItems}
    />
  );
}

export default MilkyWayStructuresSectionContainer;
