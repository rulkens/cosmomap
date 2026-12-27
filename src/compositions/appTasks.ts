import type { TaskRow } from '../services/taskPool/@types/TaskRow';

/**
 * APP_TASK_REGISTRY: every function that runs off the main thread. Row key = the task module's
 * single export. Rows import lazily so a task's code is fetched by a worker, never the main bundle.
 * `ping` is the pool's smoke row: the tests run the real pool through it.
 */
export const APP_TASK_REGISTRY = {
  ping: { load: () => import('../services/taskPool/pingTask.task') },
  pointBuffer: {
    load: () =>
      import('../layers/galaxyCatalog/pointSprites/utils/buildPointInterleavedBuffer.task'),
  },
  asteroidCatalog: {
    load: () => import('../layers/asteroids/catalog/load/parseAsteroidCatalog.task'),
  },
  earthMesh: { load: () => import('../layers/body/earth/tasks/earthMesh.task') },
  deflectionLut: { load: () => import('../layers/blackHoles/lensing/tasks/deflectionLut.task') },
  sampledTrails: { load: () => import('../utils/trails/sampledTrails.task') },
  dustNetInputs: {
    load: () => import('../layers/milkyWay/field/dustNet/tasks/dustNetInputs.task'),
  },
  dustPatchesLibrary: {
    load: () => import('../layers/milkyWay/field/dustPatches/tasks/dustPatchesLibrary.task'),
  },
  drawnMaps: { load: () => import('../layers/milkyWay/field/dustPatches/tasks/drawnMaps.task') },
  fieldModel: { load: () => import('../layers/milkyWay/field/tasks/fieldModel.task') },
  mapModel: { load: () => import('../layers/milkyWay/field/tasks/mapModel.task') },
  starBlock: { load: () => import('../layers/milkyWay/field/tasks/starBlock.task') },
  youngClump: { load: () => import('../layers/milkyWay/field/tasks/youngClump.task') },
  inventGalaxy: { load: () => import('../layers/milkyWay/document/tasks/inventGalaxy.task') },
} as const satisfies Record<string, TaskRow>;
