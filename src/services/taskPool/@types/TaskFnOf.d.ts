import type { APP_TASK_REGISTRY } from '../../../compositions/appTasks';
import type { TaskFn } from './TaskFn';
import type { TaskName } from './TaskName';

/** TaskFnOf: the function a row's module exports under the row's own key. */
export type TaskFnOf<N extends TaskName> =
  Awaited<ReturnType<(typeof APP_TASK_REGISTRY)[N]['load']>> extends infer M
    ? N extends keyof M
      ? M[N] extends infer F extends TaskFn
        ? F
        : never
      : never
    : never;
