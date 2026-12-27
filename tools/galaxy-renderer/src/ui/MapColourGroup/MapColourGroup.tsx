import type { ReactNode } from 'react';
import PanelSlider from '../PanelSlider/PanelSlider';
import PanelGroup from '../PanelGroup/PanelGroup';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { lookPatched } from '../../state/slices/documentSlice';
import { viewPatched } from '../../state/slices/viewSlice';
import { VIEW_RANGES } from '../../data/viewRanges.constants';
import { useRestore } from '../../state/useRestore';
import SparkleIcon from '../../../../../src/components/icons/SparkleIcon/SparkleIcon';

/** Brightness and colour of Field. */
function MapColourGroup(): ReactNode {
  const dispatch = useAppDispatch();
  const colourStrength = useAppSelector((state) => state.view.colourStrength);
  const field = useAppSelector((state) => state.document.look.field);
  const setBrightness = (exposure: number): void => {
    dispatch(lookPatched({ field: { ...field, exposure } }));
  };

  const onReset = useRestore(['document.look.field.exposure', 'view.colourStrength']);

  return (
    <PanelGroup title="Light and colour" icon={<SparkleIcon size={14} />} onReset={onReset}>
      <PanelSlider
        label="Galaxy brightness"
        value={field.exposure}
        min={0}
        max={3}
        step={0.01}
        format={(v) => `${v.toFixed(2)}×`}
        onChange={setBrightness}
        path="document.look.field.exposure"
      />
      <PanelSlider
        label="Colour strength"
        value={colourStrength}
        {...VIEW_RANGES.colourStrength}
        step={0.05}
        format={(v) => `${v.toFixed(2)}×`}
        onChange={(v) => dispatch(viewPatched({ colourStrength: v }))}
        path="view.colourStrength"
        info="1 = realistic, 2 = cinematic."
      />
    </PanelGroup>
  );
}

export default MapColourGroup;
