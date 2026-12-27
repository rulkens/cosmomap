import type { APP_TASK_REGISTRY } from '../../../compositions/appTasks';

/** TaskName: a row key of `APP_TASK_REGISTRY`. */
export type TaskName = keyof typeof APP_TASK_REGISTRY;
