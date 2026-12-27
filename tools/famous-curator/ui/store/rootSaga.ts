import { watchListSaga } from '../state/list/watchListSaga';
import { watchSaveSaga } from '../state/save/watchSaveSaga';
import { watchSubjectSaga } from '../state/subject/watchSubjectSaga';
import { watchViewSaga } from '../state/view/watchViewSaga';
import { guardedSaga } from './guardedSaga';

export function* rootSaga() {
  const watchers = [watchSaveSaga, watchListSaga, watchSubjectSaga, watchViewSaga];
  for (const watcher of watchers) yield* guardedSaga(watcher);
}
