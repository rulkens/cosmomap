import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  DEFAULT_BLOOM_STRENGTH,
  DEFAULT_EXPOSURE,
  DEFAULT_TONE_MAP_CURVE,
} from '../../../../../src/data/defaults';
import type { NebulaPost } from '../../../@types/engine/NebulaPost';

// The app's boot values, so the bench and the app show the same pixels for one look.
const INITIAL: NebulaPost = {
  exposure: DEFAULT_EXPOSURE,
  curve: DEFAULT_TONE_MAP_CURVE,
  bloom: DEFAULT_BLOOM_STRENGTH,
};

const postSlice = createSlice({
  name: 'post',
  initialState: INITIAL as NebulaPost,
  reducers: {
    postPatched(state, { payload }: PayloadAction<Partial<NebulaPost>>) {
      return { ...state, ...payload };
    },
  },
});

export const { postPatched } = postSlice.actions;
export default postSlice.reducer;
