import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';
import styles from './ImageWipe.module.css';

export type ImageWipeProps = {
  /** Where the image lies on the canvas, CSS px. */
  readonly rect: DOMRectReadOnly;
  readonly src: string;
  /** The line's place across the image, 0 to 1: the image is left of it. */
  readonly position: number;
  readonly onPosition: (position: number) => void;
};

function ImageWipe({ rect, src, position, onPosition }: ImageWipeProps): ReactNode {
  const move = (next: number): void => onPosition(Math.max(0, Math.min(1, next)));
  const percent = Math.round(position * 100);

  const drag = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      move((event.clientX - rect.x) / rect.width);
    }
  };
  const step = (event: KeyboardEvent): void => {
    const next = {
      ArrowLeft: position - 0.01,
      ArrowRight: position + 0.01,
      ArrowDown: position - 0.01,
      ArrowUp: position + 0.01,
      PageDown: position - 0.1,
      PageUp: position + 0.1,
      Home: 0,
      End: 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  };

  return (
    <div
      className={styles.root}
      style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
    >
      <img
        className={styles.image}
        src={src}
        alt="Telescope image, stars removed"
        style={{ clipPath: `inset(0 ${100 - position * 100}% 0 0)` }}
      />
      <div
        className={styles.line}
        style={{ left: `${position * 100}%` }}
        role="slider"
        tabIndex={0}
        aria-label="Compare position"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${percent}% image`}
        onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={drag}
        onKeyDown={step}
      >
        <span className={styles.imageTag}>Image</span>
        <span className={styles.grip} aria-hidden>
          ◂▸
        </span>
        <span className={styles.volumeTag}>Volume</span>
      </div>
    </div>
  );
}

export default ImageWipe;
