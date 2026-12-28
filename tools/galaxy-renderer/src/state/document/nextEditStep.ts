let steps = 0;

/** A history step of its own: edits pushed under one step are one undo entry. */
export function nextEditStep(of: string): string {
  return `${of}#${++steps}`;
}
