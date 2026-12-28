import StructureRingsContainer from './StructureRingsContainer';
import { selectStructureItems } from '../../state/structures/selectors';

/** The cosmic structures' row settings. */
function StructuresSectionContainer(): React.ReactElement {
  return <StructureRingsContainer cluster="structures" selectItems={selectStructureItems} />;
}

export default StructuresSectionContainer;
