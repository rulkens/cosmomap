/** An irregular takes over 100 ms to invent (measured 2026-12-28), too long for the main thread. */
import { inventGalaxy } from '../../../../galaxy-invent/utils/inventGalaxy';

onmessage = ({ data }: MessageEvent<Parameters<typeof inventGalaxy>>) =>
  postMessage(inventGalaxy(...data));
