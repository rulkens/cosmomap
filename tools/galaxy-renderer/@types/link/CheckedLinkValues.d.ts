/** A link's bag of values, sorted by what became of each. */
export type CheckedLinkValues = {
  readonly values: Readonly<Record<string, unknown>>;
  /** Unreadable: the wrong type, or no finite number. */
  readonly refused: readonly string[];
  /** Names this tool does not have, and values held back to their range. */
  readonly ignored: readonly string[];
};
