import type { StructureCommand } from '../../../../@types/galaxy/edit/StructureCommand';
import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureResult } from '../../../../@types/galaxy/edit/StructureResult';
import type { StructureRules } from '../../../../@types/galaxy/edit/StructureRules';
import type { GalaxyOutline } from '../../../../@types/galaxy/GalaxyOutline';
import { centrePartName } from '../centrePartName';
import { centreParts } from '../centreParts';
import { normaliseOutline } from '../normaliseOutline';
import { patchEditing } from './patchEditing';

/** A new outline's half-axes in outer radii: a bar's where there is a bulge, else a bulge's. */
const NEW_BAR = { a: 0.35, b: 0.1 };
const NEW_BULGE = { a: 0.2, b: 0.16 };

/** The bulge and bar: their handles, adding them and stepping between them. */
export function outlineCommand(
  drawing: StructureDrawing,
  editing: StructureEditing,
  command: Extract<
    StructureCommand,
    { type: 'setOutline' | 'releaseOutline' | 'addOrStepOutline' }
  >,
  rules: StructureRules,
): StructureResult {
  const { centre } = drawing;
  const { pick } = editing;
  const held = pick?.type === 'outline' ? centreParts(centre)[pick.part] : undefined;
  const nothing = { drawing, editing, recut: null };
  /** `next` as the centre, `outline` picked under the name its shape now gives it. */
  const made = (next: readonly GalaxyOutline[], outline: GalaxyOutline): StructureResult => ({
    drawing: next === centre ? drawing : { ...drawing, centre: next },
    editing: patchEditing(editing, {
      pick: { type: 'outline', part: centrePartName(next, outline) },
      // A bulge asked for while drawing keeps the draft.
      ...(editing.tool === 'draw' ? {} : { tool: 'select', draft: [], draftParent: null }),
    }),
    recut: null,
  });
  const replaced = (was: GalaxyOutline, now: GalaxyOutline) =>
    made(
      centre.map((o) => (o === was ? now : o)),
      now,
    );

  switch (command.type) {
    case 'setOutline': {
      const was = centreParts(centre)[command.part];
      if (!was) return nothing;
      const [least, most] = rules.outlineAxis;
      const along = Math.min(most, Math.max(least, command.to.radius));
      const now =
        command.handle === 'a'
          ? { ...was, a: along, angle: command.to.angle }
          : { ...was, b: along };
      if (now.a === was.a && now.b === was.b && now.angle === was.angle) return made(centre, was);
      return replaced(was, now);
    }
    // Only now: swapping the axes under a held handle would hand the pointer the other one.
    case 'releaseOutline':
      return held && held.a < held.b ? replaced(held, normaliseOutline(held)) : nothing;
    case 'addOrStepOutline': {
      if (centre.length < 2) {
        const added = { angle: 0, ...(centreParts(centre).bulge ? NEW_BAR : NEW_BULGE) };
        return made([...centre, added], added);
      }
      const next = centre[held ? (centre.indexOf(held) + 1) % centre.length : 0]!;
      return made(centre, next);
    }
  }
}
