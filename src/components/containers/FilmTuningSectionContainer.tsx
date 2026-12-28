/** FilmTuningSectionContainer — store boundary for the DebugPanel film-look board. */

import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import FilmTuningSection from '../DebugPanel/FilmTuningSection/FilmTuningSection';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { selectFilm } from '../../state/settings/selectors';
import {
  setFilmColourStrength,
  setFilmEnabled,
  setFilmLetterbox,
  setFilmLetterboxAspect,
  tuneFilmGlow,
  tuneFilmGrade,
} from '../../state/settings/core/filmSlice';
import type { FilmGrade } from '../../@types/settings/FilmGrade';
import type { FilmGlow } from '../../@types/settings/FilmGlow';

function FilmTuningSectionContainer(): ReactNode {
  const dispatch = useAppDispatch();
  const { enabled, letterbox, letterboxAspect, colourStrength, grade, glow } =
    useAppSelector(selectFilm);

  const onEnabledChange = useCallback((on: boolean) => dispatch(setFilmEnabled(on)), [dispatch]);
  const onLetterboxChange = useCallback(
    (on: boolean) => dispatch(setFilmLetterbox(on)),
    [dispatch],
  );
  const onLetterboxAspectChange = useCallback(
    (aspect: number) => dispatch(setFilmLetterboxAspect(aspect)),
    [dispatch],
  );
  const onColourStrengthChange = useCallback(
    (strength: number) => dispatch(setFilmColourStrength(strength)),
    [dispatch],
  );
  const onGradeChange = useCallback(
    (tuning: Partial<FilmGrade>) => dispatch(tuneFilmGrade(tuning)),
    [dispatch],
  );
  const onGlowChange = useCallback(
    (tuning: Partial<FilmGlow>) => dispatch(tuneFilmGlow(tuning)),
    [dispatch],
  );

  return (
    <FilmTuningSection
      enabled={enabled}
      letterbox={letterbox}
      letterboxAspect={letterboxAspect}
      colourStrength={colourStrength}
      grade={grade}
      glow={glow}
      onEnabledChange={onEnabledChange}
      onLetterboxChange={onLetterboxChange}
      onLetterboxAspectChange={onLetterboxAspectChange}
      onColourStrengthChange={onColourStrengthChange}
      onGradeChange={onGradeChange}
      onGlowChange={onGlowChange}
    />
  );
}

export default memo(FilmTuningSectionContainer);
