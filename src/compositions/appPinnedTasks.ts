import type { TaskName } from '../services/taskPool/@types/TaskName';

/**
 * APP_PINNED_TASKS: tasks whose every call goes to worker 0, because they keep state in their
 * module scope. It lives apart from `APP_TASK_REGISTRY` so the main thread can read it without
 * importing the task loaders: a main-graph reference to a loader makes Vite emit a second,
 * never-fetched copy of the task chunk.
 */
export const APP_PINNED_TASKS: ReadonlySet<TaskName> = new Set<TaskName>([
  'fieldModel',
  'mapModel',
]);
