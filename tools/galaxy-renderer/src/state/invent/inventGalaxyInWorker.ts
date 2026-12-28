import type { inventGalaxy } from '../../../../galaxy-invent/utils/inventGalaxy';
import InventGalaxyWorker from './inventGalaxy.worker?worker';

/** `inventGalaxy` on a worker of its own, gone when it has answered. */
export function inventGalaxyInWorker(
  ...args: Parameters<typeof inventGalaxy>
): Promise<ReturnType<typeof inventGalaxy>> {
  return new Promise((resolve, reject) => {
    const worker = new InventGalaxyWorker();
    const settle = (finish: () => void): void => {
      worker.terminate();
      finish();
    };
    worker.onmessage = ({ data }) => settle(() => resolve(data));
    worker.onerror = (error) => settle(() => reject(error));
    worker.postMessage(args);
  });
}
