import { useState, type ReactNode } from 'react';
import AlertIcon from '../../../../../src/components/icons/AlertIcon/AlertIcon';
import CheckIcon from '../../../../../src/components/icons/CheckIcon/CheckIcon';
import LinkIcon from '../../../../../packages/shared/src/components/icons/LinkIcon/LinkIcon';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import styles from './ViewLink.module.css';

const FEEDBACK_CLEAR_MS = 1600;

export type ViewLinkProps = {
  readonly linkable: boolean;
  /** False until the engine is up. */
  readonly ready: boolean;
  /** The query and fragment of this view, null when unlinkable. */
  readonly compose: () => string | null;
};

/** Copies a link to exactly this view. */
function ViewLink({ linkable, ready, compose }: ViewLinkProps): ReactNode {
  const [feedback, setFeedback] = useState<'' | 'Link copied' | 'Copy failed'>('');

  const copy = async (): Promise<void> => {
    const link = compose();
    if (link === null) return;
    try {
      const { origin, pathname } = window.location;
      await navigator.clipboard.writeText(`${origin}${pathname}${link}`);
      setFeedback('Link copied');
    } catch {
      setFeedback('Copy failed');
    }
    setTimeout(() => setFeedback(''), FEEDBACK_CLEAR_MS);
  };

  return (
    <>
      <ToolButton
        label="Copy view link"
        tip={
          !linkable
            ? 'No link: a loaded file or traced image exists only in this tab'
            : feedback || 'Copy a link to this galaxy, camera and settings'
        }
        align="end"
        disabled={!ready || !linkable}
        onClick={() => void copy()}
        icon={
          feedback === 'Copy failed' ? (
            <AlertIcon size={14} />
          ) : feedback ? (
            <CheckIcon size={14} />
          ) : (
            <LinkIcon size={14} />
          )
        }
      />
      <span role="status" className={styles.status}>
        {feedback}
      </span>
    </>
  );
}

export default ViewLink;
