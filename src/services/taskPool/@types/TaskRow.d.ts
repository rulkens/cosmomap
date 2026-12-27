import type { TaskFn } from './TaskFn';

/**
 * TaskRow: one `APP_TASK_REGISTRY` entry. `load` is a lazy `import()` so a task's code reaches only the
 * worker; its module's single export is named for the row key. A task that keeps state in its
 * module scope is pinned to worker 0 through `APP_PINNED_TASKS`, not here: rows are not main-safe.
 */
export type TaskRow = {
  readonly load: () => Promise<Record<string, TaskFn>>;
};
