/** One visibility switch to write: `settings[cluster][field]`, or that field of one item row. */
export type SetVisibilityPayload = {
  readonly cluster: string;
  readonly item?: string;
  readonly field: 'enabled' | 'labelEnabled';
  readonly on: boolean;
  /** Show this item of a hidden layer alone: under an off section switch, the section goes on
   * and every other item off. Under a section that is on it changes nothing else. */
  readonly reveal?: true;
  /** A cue's duration (ms) for the fade this write starts: `0` snaps, absent means the default
   * durations. Read by the reactive fade sync, never stored. */
  readonly overMs?: number;
};
