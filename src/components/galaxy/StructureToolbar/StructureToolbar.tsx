/** The strip of editing tools: every action of the table that has an icon. */
import { Fragment, memo, type ReactNode } from 'react';
import ToolButton from '../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import type { StructureAction } from '../../../@types/galaxy/edit/StructureAction';
import type { StructureEnv } from '../../../@types/galaxy/edit/StructureEnv';
import { STRUCTURE_ACTIONS } from './data/structureActions.constants';
import { TOOLBAR_GROUP_STARTS } from './data/toolbarGroupStarts.constants';
import { printedKey } from './utils/printedKey';
import styles from './StructureToolbar.module.css';

export type StructureToolbarProps = {
  readonly env: StructureEnv;
  /** False while there is nothing to work on. */
  readonly ready: boolean;
  /** Why only Face-on, the way out, can be pressed: every other tooltip says it. */
  readonly blocked?: string;
  /** The side the tooltips open to: the one the host leaves free. */
  readonly tipSide: 'left' | 'right';
  readonly onAction: (action: StructureAction) => void;
  /** The tool's own buttons, after the shared ones. */
  readonly extra?: ReactNode;
};

function StructureToolbar({
  env,
  ready,
  blocked,
  tipSide,
  onAction,
  extra,
}: StructureToolbarProps) {
  return (
    <div className={styles.root} role="toolbar" aria-label="Tools" aria-orientation="vertical">
      {STRUCTURE_ACTIONS.map((action) => {
        const { id, icon: Glyph, keys } = action;
        if (!Glyph || action.shown?.(env) === false) return null;
        const why = id === 'faceOn' ? undefined : blocked;
        return (
          <Fragment key={id}>
            {TOOLBAR_GROUP_STARTS.includes(id) && <hr />}
            <ToolButton
              strip={tipSide}
              align="start"
              icon={<Glyph size={16} />}
              label={action.label}
              tip={why ?? action.tip}
              keys={keys[0] === undefined ? undefined : printedKey(keys[0])}
              pressed={action.pressed?.(env)}
              disabled={!ready || why !== undefined || !action.enabled(env)}
              onClick={() => onAction(action)}
            />
          </Fragment>
        );
      })}
      {extra}
    </div>
  );
}

export default memo(StructureToolbar);
