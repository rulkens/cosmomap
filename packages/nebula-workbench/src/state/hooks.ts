import { useDispatch, useSelector, useStore, type TypedUseSelectorHook } from 'react-redux';
import type { AppStore } from '../../@types/state/AppStore';

export const useAppDispatch: () => AppStore['dispatch'] = useDispatch;
export const useAppSelector: TypedUseSelectorHook<ReturnType<AppStore['getState']>> = useSelector;
export const useAppStore: () => AppStore = useStore;
