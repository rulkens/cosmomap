import type { ReactNode } from 'react';
import BodyDetailCardContainer from '../../../body/card/ui/BodyDetailCardContainer';
import { CRAFT_FACT_SHEETS } from '../data/craftFactSheets.constants';
import type { BodyDetailCardProps } from '../../../body/card/ui/BodyDetailCard/BodyDetailCard';

type CraftDetailCardProps = Omit<BodyDetailCardProps, 'facts' | 'massKg' | 'distanceMpc'>;

/** The missions Layer's `detailCard`: the shared body card with a craft's own facts. */
function CraftDetailCard(props: CraftDetailCardProps): ReactNode {
  return <BodyDetailCardContainer {...props} facts={CRAFT_FACT_SHEETS[props.target.id]} />;
}

export default CraftDetailCard;
