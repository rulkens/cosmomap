import { useState, type ReactNode } from 'react';
import CheckIcon from '../../../../../src/components/icons/CheckIcon/CheckIcon';
import CopyIcon from '../../../../../packages/shared/src/components/icons/CopyIcon/CopyIcon';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';

const FEEDBACK_CLEAR_MS = 1600;

export type CopyValuesButtonProps = {
  readonly label: string;
  readonly values: Record<string, unknown>;
};

/** Copies a section's live values as JSON. */
function CopyValuesButton({ label, values }: CopyValuesButtonProps): ReactNode {
  const [copied, setCopied] = useState(false);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(values, null, 2));
    } catch {
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), FEEDBACK_CLEAR_MS);
  };

  return (
    <ToolButton
      label={label}
      align="end"
      icon={copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      onClick={() => void copy()}
    />
  );
}

export default CopyValuesButton;
