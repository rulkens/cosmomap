import type { ReactNode } from 'react';
import BodyDetailCardContainer from './BodyDetailCardContainer';
import { BODY_FACT_SHEETS } from '../data/bodyFactSheets.constants';
import { BODY_BODY_ROWS } from '../../bodies/bodyBodyRows';
import type { BodyDetailCardProps } from './BodyDetailCard/BodyDetailCard';

type SceneBodyDetailCardProps = Omit<BodyDetailCardProps, 'facts' | 'massKg' | 'distanceMpc'>;

/** The body Layer's `detailCard`: the shared card with a planet's or moon's own facts. */
function SceneBodyDetailCard(props: SceneBodyDetailCardProps): ReactNode {
  const { id } = props.target;
  return (
    <BodyDetailCardContainer
      {...props}
      facts={BODY_FACT_SHEETS[id]}
      massKg={BODY_BODY_ROWS.find((row) => row.body.id === id)?.massKg}
    />
  );
}

export default SceneBodyDetailCard;
