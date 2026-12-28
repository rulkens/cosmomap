import type { GeneratedMaps } from '../../../@types/galaxy/GeneratedMaps';
import type { DrawnArmsRequest } from '../../drawnArms/@types/DrawnArmsRequest';

/** A drawn galaxy's maps in two steps: the draft, then the finished ones once they have landed. */
export type PatchGenerator = {
  /** The best maps there are now; null if generating these failed. */
  generate(request: DrawnArmsRequest): Promise<GeneratedMaps | null>;
  /** True while finished maps are owed for the newest request. */
  finishing(): boolean;
  /** Takes up the finish the newest request is still owed, if `stop` dropped it. */
  resume(): void;
  /** Drops the finish owed; resolves once no draft or finish runs, so their renderers may go. */
  stop(): Promise<void>;
};
