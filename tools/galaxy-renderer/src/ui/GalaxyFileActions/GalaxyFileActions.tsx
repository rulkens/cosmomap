import { useRef, type ChangeEvent, type ReactNode } from 'react';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import AlertIcon from '../../../../../src/components/icons/AlertIcon/AlertIcon';
import CheckIcon from '../../../../../src/components/icons/CheckIcon/CheckIcon';
import CloseIcon from '../../../../../src/components/icons/CloseIcon/CloseIcon';
import FolderOpenIcon from '../../../../../src/components/icons/FolderOpenIcon/FolderOpenIcon';
import ImportIcon from '../../../../../src/components/icons/ImportIcon/ImportIcon';
import CopyIcon from '../../../../../packages/shared/src/components/icons/CopyIcon/CopyIcon';
import { serializeGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { withCurves } from '../../../../../src/layers/milkyWay/document/utils/arms/withCurves';
import { namedCurves } from '../../../../../src/utils/galaxy/structure/curves/namedCurves';
import { parseGalaxyTrace } from '../../presets/parseGalaxyTrace';
import { nextEditStep } from '../../state/document/nextEditStep';
import { claimOpen } from '../../state/document/claimOpen';
import { openGalaxyFile } from '../../state/document/openGalaxyFile';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { galaxyEdited } from '../../state/slices/documentSlice';
import { copyFeedbackSet, openProblemSet } from '../../state/slices/uiSlice';
import styles from './GalaxyFileActions.module.css';

/**
 * GalaxyFileActions — the open galaxy as a file: download and copy write the galaxy document,
 * open reads one back, or a `trace.json` whose arms replace the galaxy's. A box over the panel
 * says why a file, or the link, did not open.
 */
const FEEDBACK_CLEAR_MS = 1600;

function GalaxyFileActions(): ReactNode {
  const dispatch = useAppDispatch();
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);
  const look = useAppSelector((state) => state.document.look);
  const view = useAppSelector((state) => state.view);
  const copyFeedback = useAppSelector((state) => state.ui.copyFeedback);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const refused = useAppSelector((state) => state.ui.openProblem);
  const setRefused = (why: string): void => {
    dispatch(openProblemSet(why));
  };

  const opened = copyFeedback === 'loaded ✓' || copyFeedback === 'traced ✓';

  const json = (): string => {
    const { exposure, colourStrength, whiteBalanceK, tint, saturation, contrast, vignette } = view;
    return serializeGalaxyDocument({
      version: 6,
      galaxy: galaxy!,
      look,
      view: { exposure, colourStrength, whiteBalanceK, tint, saturation, contrast, vignette },
    });
  };

  const say = (feedback: string): void => {
    dispatch(copyFeedbackSet(feedback));
    setTimeout(() => dispatch(copyFeedbackSet('')), FEEDBACK_CLEAR_MS);
  };

  const handleDownload = (): void => {
    const url = URL.createObjectURL(new Blob([json()], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `galaxy-${galaxy!.hubbleType}-${Date.now()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow re-selecting the same filename later
    if (!file) return;
    // Ahead of any invention or preset still loading, and behind any pick made while this is read.
    const current = claimOpen();

    const reader = new FileReader();
    reader.onload = () => {
      if (!current()) return;
      setRefused('');
      const text = String(reader.result);
      const traced = parseGalaxyTrace(text);
      if (traced && galaxy) {
        const next = withCurves(galaxy, () => namedCurves(traced));
        dispatch(galaxyEdited({ galaxy: next, step: nextEditStep('trace') }));
        say('traced ✓');
        return;
      }
      const error = openGalaxyFile(text, dispatch);
      setRefused(
        error
          ? `This isn't a galaxy file (${error}). Choose a .json you downloaded here, or a trace.json.`
          : '',
      );
      say(error ? 'invalid file' : 'loaded ✓');
    };
    reader.readAsText(file);
  };

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(json());
      setRefused('');
      say('copied ✓');
    } catch {
      setRefused('The browser did not allow copying.');
      say('failed');
    }
  };

  return (
    <div className={styles.root} data-group>
      <ToolButton
        label="Download the galaxy"
        tip="Download the galaxy and its look as a .json file"
        align="end"
        disabled={!galaxy}
        icon={<ImportIcon size={14} />}
        onClick={handleDownload}
      />
      <ToolButton
        label="Open a file"
        tip="Open a galaxy .json, or take the arms of a trace.json"
        align="end"
        icon={opened ? <CheckIcon size={14} /> : <FolderOpenIcon size={14} />}
        onClick={() => fileInputRef.current?.click()}
      />
      <ToolButton
        label="Copy the galaxy"
        tip="Copy the galaxy and its look as JSON"
        align="end"
        disabled={!galaxy}
        icon={copyFeedback === 'copied ✓' ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
        onClick={() => void handleCopy()}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className={styles.hiddenInput}
        onChange={handleFileChange}
      />
      <span role="status" className={styles.status}>
        {copyFeedback}
      </span>
      {refused && (
        <div className={styles.error} role="alert">
          <AlertIcon size={14} />
          <span className={styles.errorText}>{refused}</span>
          <ToolButton
            label="Dismiss"
            align="end"
            icon={<CloseIcon size={14} />}
            onClick={() => setRefused('')}
          />
        </div>
      )}
    </div>
  );
}

export default GalaxyFileActions;
