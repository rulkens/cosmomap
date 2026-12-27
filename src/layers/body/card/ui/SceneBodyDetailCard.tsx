import type { ReactNode } from 'react';
import BodyDetailCardContainer from './BodyDetailCardContainer';
import { BODY_FACT_SHEETS } from '../data/bodyFactSheets.constants';
import type { BodyDetailCardProps } from './BodyDetailCard/BodyDetailCard';

type SceneBodyDetailCardProps = Omit<BodyDetailCardProps, 'facts' | 'distanceMpc'>;

/** The body Layer's `detailCard`: the shared card with a planet's or moon's own fact sheet. */
function SceneBodyDetailCard(props: SceneBodyDetailCardProps): ReactNode {
  return <BodyDetailCardContainer {...props} facts={BODY_FACT_SHEETS[props.target.id]} />;
}

export default SceneBodyDetailCard;
