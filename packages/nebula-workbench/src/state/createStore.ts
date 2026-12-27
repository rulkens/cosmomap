import { combineReducers, configureStore } from '@reduxjs/toolkit';
import type { AppState } from '../../@types/state/AppState';
import bakeReducer from './slices/bakeSlice';
import lookReducer from './slices/lookSlice';
import nebulaReducer from './slices/nebulaSlice';
import postReducer from './slices/postSlice';
import recipeReducer from './slices/recipeSlice';
import uiReducer from './slices/uiSlice';

/** A fresh store per call, so no run's state leaks into the next. */
export function createNebulaStore(preloaded?: Partial<AppState>) {
  return configureStore({
    reducer: combineReducers({
      nebula: nebulaReducer,
      look: lookReducer,
      post: postReducer,
      recipe: recipeReducer,
      bake: bakeReducer,
      ui: uiReducer,
    }),
    preloadedState: preloaded,
  });
}
