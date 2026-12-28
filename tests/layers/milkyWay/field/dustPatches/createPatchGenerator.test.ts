/** Risk: two quilts share the GPU buffers at once, a drag quilts every step, or one failure or teardown breaks generation. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DrawnArmsRequest } from '../../../../../src/layers/milkyWay/field/drawnArms/@types/DrawnArmsRequest';
import type { GeneratedMaps } from '../../../../../src/layers/milkyWay/@types/galaxy/GeneratedMaps';
import { DUST_PATCHES_SETTLE_MS } from '../../../../../src/layers/milkyWay/field/dustPatches/data/dustPatches.constants';
import { createPatchGenerator } from '../../../../../src/layers/milkyWay/field/dustPatches/utils/createPatchGenerator';

const request = (radiusKpc: number, galaxy = 'g'): DrawnArmsRequest => ({
  arms: [],
  galaxy,
  radiusKpc,
  seed: 1,
  usualContrast: 1.48,
  rings: null,
  armOld: null,
  bar: null,
});
const patches = (radiusKpc: number) => ({ radiusKpc }) as unknown as GeneratedMaps;

const drafts = (r: DrawnArmsRequest) =>
  Promise.resolve({ draft: r.radiusKpc } as unknown as GeneratedMaps);

const setup = () => {
  const finish = vi.fn(async (r: DrawnArmsRequest) => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return patches(r.radiusKpc);
  });
  const onLanded = vi.fn();
  return { finish, onLanded, patcher: createPatchGenerator(drafts, finish, onLanded) };
};

describe('createPatchGenerator', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('answers with the draft, then with the finished maps once they have landed', async () => {
    const { finish, onLanded, patcher } = setup();
    expect(await patcher.generate(request(10))).toEqual({ draft: 10 });
    expect(patcher.finishing()).toBe(true);
    await vi.runAllTimersAsync();

    expect(onLanded).toHaveBeenCalledTimes(1);
    expect(await patcher.generate(request(10))).toEqual({ radiusKpc: 10 });
    expect(patcher.finishing()).toBe(false);
    expect(finish).toHaveBeenCalledTimes(1);
  });

  it('quilts an edited galaxy only once the edits pause, from the request alone', async () => {
    const { finish, patcher } = setup();
    await patcher.generate(request(10));
    await vi.runAllTimersAsync();
    for (const radius of [11, 12, 13]) {
      await patcher.generate(request(radius));
      await vi.advanceTimersByTimeAsync(DUST_PATCHES_SETTLE_MS / 2);
    }
    expect(finish).toHaveBeenCalledTimes(1);
    await vi.runAllTimersAsync();
    await patcher.generate(request(14, 'other'));
    await vi.runAllTimersAsync();

    expect(finish.mock.calls.map(([r]) => r.radiusKpc)).toEqual([10, 13, 14]);
    // the finished maps of an edit are the ones a link to it opens to
    expect(finish.mock.calls.every((call) => call.length === 1)).toBe(true);
  });

  it('keeps the stored maps of a galaxy that failed, and still generates the next', async () => {
    const finish = vi.fn((r: DrawnArmsRequest) =>
      r.radiusKpc === 10 ? Promise.reject(new Error('no library')) : Promise.resolve(patches(11)),
    );
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const patcher = createPatchGenerator(drafts, finish, () => {});
    await patcher.generate(request(10));
    await vi.runAllTimersAsync();
    // asked again by the reload the failure causes: no second run, or it would loop
    expect(await patcher.generate(request(10))).toBeNull();
    expect(patcher.finishing()).toBe(false);
    expect(finish).toHaveBeenCalledTimes(1);

    expect(await patcher.generate(request(11, 'other'))).toEqual({ draft: 11 });
    await vi.runAllTimersAsync();
    expect(await patcher.generate(request(11, 'other'))).toEqual({ radiusKpc: 11 });
  });

  it('finishes an edit that was undone before its quiet spell ended, then redone', async () => {
    const { patcher } = setup();
    await patcher.generate(request(10));
    await vi.runAllTimersAsync();
    await patcher.generate(request(11));
    await patcher.generate(request(10));
    await vi.runAllTimersAsync();
    await patcher.generate(request(11));
    await vi.runAllTimersAsync();

    expect(await patcher.generate(request(11))).toEqual({ radiusKpc: 11 });
    expect(patcher.finishing()).toBe(false);
  });

  it('says nothing of a finish that was running when it was stopped', async () => {
    let fail: (error: Error) => void = () => {};
    const finish = () => new Promise<GeneratedMaps>((_, reject) => (fail = reject));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onLanded = vi.fn();
    const patcher = createPatchGenerator(drafts, finish, onLanded);
    await patcher.generate(request(10));
    await vi.advanceTimersByTimeAsync(0);
    const settled = patcher.stop();
    fail(new Error('buffer destroyed'));
    await settled;

    expect(onLanded).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(patcher.finishing()).toBe(false);
  });

  // Its renderer is destroyed when `stop` resolves, and a draft under way paints with it.
  it('is stopped only once a draft under way is done', async () => {
    let done: (maps: GeneratedMaps) => void = () => {};
    const draft = () => new Promise<GeneratedMaps>((resolve) => (done = resolve));
    const patcher = createPatchGenerator(
      draft,
      async () => patches(1),
      () => {},
    );
    void patcher.generate(request(10));
    const stopped = vi.fn();
    void patcher.stop().then(stopped);
    await vi.advanceTimersByTimeAsync(0);
    expect(stopped).not.toHaveBeenCalled();
    done(patches(10));
    await vi.advanceTimersByTimeAsync(0);
    expect(stopped).toHaveBeenCalled();
  });

  it('takes a stopped finish up again when resumed', async () => {
    const { finish, patcher } = setup();
    await patcher.generate(request(10));
    await vi.runAllTimersAsync();
    await patcher.generate(request(11));
    void patcher.stop();
    await vi.runAllTimersAsync();
    expect(finish).toHaveBeenCalledTimes(1);

    patcher.resume();
    await vi.runAllTimersAsync();
    expect(await patcher.generate(request(11))).toEqual({ radiusKpc: 11 });
  });
});
