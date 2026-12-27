/** What an action asks of the tool, which owns undo, what is on screen and the way out. */
export type StructureRequest = {
  readonly type: 'undo' | 'redo' | 'hide' | 'leave' | 'faceOn';
};
