import { useEffect, useRef, useState, type ReactNode } from 'react';
import GpuBootStatus from '@cosmomap/shared/src/components/GpuBootStatus/GpuBootStatus';
import type { GpuBootState } from '@cosmomap/shared/src/@types/components/GpuBootState';
import type { PerfReport } from '@cosmomap/shared/src/@types/engine/PerfReport';
import { createNebulaEngine } from '../../engine/createNebulaEngine';
import type { NebulaEngineHandle } from '../../../@types/engine/NebulaEngineHandle';
import styles from './Viewport.module.css';

export type ViewportProps = {
  readonly insetRightPx: number;
  /** The engine once it draws, null as it goes. */
  readonly onEngine: (engine: NebulaEngineHandle | null) => void;
  readonly onPerf: (report: PerfReport) => void;
};

function Viewport({ insetRightPx, onEngine, onPerf }: ViewportProps): ReactNode {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<GpuBootState>('loading');
  const [errorDetail, setErrorDetail] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let handle: NebulaEngineHandle | null = null;

    createNebulaEngine(canvas, { onPerf, insetRightPx }).then(
      (engine) => {
        if (disposed) return engine.dispose();
        handle = engine;
        setStatus('live');
        onEngine(engine);
      },
      (error: unknown) => {
        if (disposed) return;
        setErrorDetail(error instanceof Error ? error.message : String(error));
        setStatus(navigator.gpu ? 'error' : 'no-webgpu');
      },
    );

    return () => {
      disposed = true;
      handle?.dispose();
      onEngine(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- boot once: the props are read only here
  }, []);

  return (
    <div className={styles.root}>
      <canvas ref={canvasRef} className={styles.canvas} />
      <GpuBootStatus
        status={status}
        loadingLabel="Starting WebGPU…"
        explanation="This bench raymarches a nebula on the GPU and needs a browser with WebGPU enabled."
        errorDetail={errorDetail}
      />
    </div>
  );
}

export default Viewport;
