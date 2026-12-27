import type { ReactNode } from 'react';
import ParamSlider, {
  type ParamSliderProps,
} from '../../../../../packages/shared/src/components/common/ParamSlider/ParamSlider';
import { useRestore } from '../../state/useRestore';

export type PanelSliderProps = Omit<ParamSliderProps, 'onReset'>;

/** A `ParamSlider` on a setting, with the way back its `path` implies. */
function PanelSlider(props: PanelSliderProps): ReactNode {
  return <ParamSlider {...props} onReset={useRestore([props.path])} />;
}

export default PanelSlider;
