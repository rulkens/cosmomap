import { fetchWithProgress } from '../../../../../../packages/shared/src/services/loading/fetchWithProgress';
import type { PaintTemplates } from '../@types/PaintTemplates';
import { DRAWN_ARMS_TEMPLATES_URL } from '../data/drawnArms.constants';

export async function fetchPaintTemplates(): Promise<PaintTemplates> {
  const { signal } = new AbortController();
  const bytes = await fetchWithProgress(DRAWN_ARMS_TEMPLATES_URL, signal, () => {});
  return JSON.parse(new TextDecoder().decode(bytes));
}
