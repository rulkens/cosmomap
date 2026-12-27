import type { ReactNode } from 'react';
import PanelSlider from '../PanelSlider/PanelSlider';
import type { MapLook } from '../../../../../src/layers/milkyWay/document/@types/look/MapLook';
import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { MEASURE_ROWS } from '../../data/measureRows';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { lookPatched } from '../../state/slices/documentSlice';
import { viewPatched } from '../../state/slices/viewSlice';
import PanelRow from '../PanelRow/PanelRow';
import ToggleRow from '../ToggleRow/ToggleRow';
import MeasureGroup from '../MeasureGroup/MeasureGroup';
import styles from './MapModelSection.module.css';
import DiscRingIcon from '../../../../../packages/shared/src/components/icons/DiscRingIcon/DiscRingIcon';
import SpiralIcon from '../../../../../src/components/icons/SpiralIcon/SpiralIcon';
import DustIcon from '../../../../../packages/shared/src/components/icons/DustIcon/DustIcon';
import BulgeIcon from '../../../../../packages/shared/src/components/icons/BulgeIcon/BulgeIcon';
import SparkleIcon from '../../../../../src/components/icons/SparkleIcon/SparkleIcon';
import BarIcon from '../../../../../packages/shared/src/components/icons/BarIcon/BarIcon';
import StarClusterIcon from '../../../../../packages/shared/src/components/icons/StarClusterIcon/StarClusterIcon';

const DUST_PATHS = ['dustDetail', 'dustContrast', 'network', 'sharpen', 'quality.nearClouds'].map(
  (key) => `document.look.map.${key}`,
);

const twoPlaces = (v: number): string => v.toFixed(2);

/** MAP MODEL's settings: the open galaxy's own values, then how Map draws them. */
function MapModelSection(): ReactNode {
  const dispatch = useAppDispatch();
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);
  const map = useAppSelector((state) => state.document.look.map);
  const colourStrength = useAppSelector((state) => state.view.colourStrength);

  if (!galaxy) {
    return <p className={styles.none}>Open a galaxy from the list to change it here.</p>;
  }
  const armCount = GALAXY_MEASURES['arms.count'].read(galaxy);
  const patchMap = (patch: Partial<MapLook>): void => {
    dispatch(lookPatched({ map: { ...map, ...patch } }));
  };

  return (
    <div className={styles.root}>
      <MeasureGroup title="Shape" icon={<DiscRingIcon size={14} />} rows={MEASURE_ROWS.shape} />
      <MeasureGroup title="Arms" icon={<SpiralIcon size={14} />} rows={MEASURE_ROWS.arms}>
        <PanelRow label="Arms drawn" info="Add and remove them in Edit structure.">
          <span className={styles.count}>{armCount ?? 'none'}</span>
        </PanelRow>
      </MeasureGroup>
      <MeasureGroup
        title="Centre"
        icon={<BulgeIcon size={14} />}
        info="A bulge is a round ball of old stars; a bar is a long, flat one."
        parts={[
          { title: 'Bulge', rows: MEASURE_ROWS.bulge },
          { title: 'Bar', icon: <BarIcon size={14} />, rows: MEASURE_ROWS.bar },
        ]}
      />
      <MeasureGroup
        title="Dust"
        icon={<DustIcon size={14} />}
        rows={MEASURE_ROWS.dust}
        paths={DUST_PATHS}
      >
        <PanelSlider
          label="Fine detail"
          value={map.dustDetail}
          min={0}
          max={2}
          step={0.05}
          format={twoPlaces}
          onChange={(dustDetail) => patchMap({ dustDetail })}
          path="document.look.map.dustDetail"
          info="Filaments and feathers inside the lanes: 0 smooth, 2 exaggerated."
        />
        <PanelSlider
          label="Cloud contrast"
          value={map.dustContrast}
          min={0.5}
          max={2}
          step={0.05}
          format={twoPlaces}
          onChange={(dustContrast) => patchMap({ dustContrast })}
          path="document.look.map.dustContrast"
          info="Clouds against gaps at the same total dust: hazy or patchy."
        />
        <ToggleRow
          label="Network detail"
          info="Off shows the coarse guide the network refines."
          path="document.look.map.network"
          checked={map.network}
          onChange={(network) => patchMap({ network })}
        />
        <ToggleRow
          label="Near-camera clouds"
          info="Small clouds that appear when you fly close."
          path="document.look.map.quality.nearClouds"
          checked={map.quality.nearClouds}
          onChange={(nearClouds) => patchMap({ quality: { ...map.quality, nearClouds } })}
        />
        <ToggleRow
          label="Sharpen lanes"
          info="Off softens the lanes of a disc seen near face-on."
          path="document.look.map.sharpen"
          checked={map.sharpen}
          onChange={(sharpen) => patchMap({ sharpen })}
        />
      </MeasureGroup>
      <MeasureGroup
        title="Stars"
        icon={<StarClusterIcon size={14} />}
        paths={['document.look.map.stars']}
      >
        <PanelSlider
          label="Point size"
          value={map.stars.size}
          min={1}
          max={4}
          step={0.1}
          format={(v) => `${v.toFixed(1)} px`}
          onChange={(size) => patchMap({ stars: { ...map.stars, size } })}
          path="document.look.map.stars.size"
          info="Width of a single star in screen pixels."
        />
        <PanelSlider
          label="Brightness"
          value={map.stars.brightness}
          min={0.25}
          max={4}
          step={0.05}
          format={(v) => `${v.toFixed(2)}×`}
          onChange={(brightness) => patchMap({ stars: { ...map.stars, brightness } })}
          path="document.look.map.stars.brightness"
          info="How bright the single stars are drawn."
        />
      </MeasureGroup>
      <MeasureGroup
        title="Light and colour"
        icon={<SparkleIcon size={14} />}
        rows={MEASURE_ROWS.colour}
        paths={['view.colourStrength']}
      >
        <PanelSlider
          label="Colour strength"
          value={colourStrength}
          min={1}
          max={3}
          step={0.05}
          format={(v) => `${v.toFixed(2)}×`}
          onChange={(v) => dispatch(viewPatched({ colourStrength: v }))}
          path="view.colourStrength"
          info="1 = realistic, 2 = cinematic."
        />
      </MeasureGroup>
    </div>
  );
}

export default MapModelSection;
