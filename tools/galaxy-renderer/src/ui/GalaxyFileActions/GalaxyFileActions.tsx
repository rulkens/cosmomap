import { useRef, type ChangeEvent, type ReactNode } from 'react';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import AlertIcon from '../../../../../src/components/icons/AlertIcon/AlertIcon';
import CheckIcon from '../../../../../src/components/icons/CheckIcon/CheckIcon';
import CloseIcon from '../../../../../src/components/icons/CloseIcon/CloseIcon';
import FolderOpenIcon from '../../../../../src/components/icons/FolderOpenIcon/FolderOpenIcon';
import ImportIcon from '../../../../../src/components/icons/ImportIcon/ImportIcon';
import CopyIcon from '../../../../../packages/shared/src/components/icons/CopyIcon/CopyIcon';
import type { GalaxyMapsFile } from '../../../../../src/layers/milkyWay/@types/galaxy/maps/GalaxyMapsFile';
import { GALAXY_MAP_WIDE_BITS } from '../../../../../src/layers/milkyWay/document/data/maps/galaxyMapWideBits.constants';
import { areUnpaintedMaps } from '../../../../../src/layers/milkyWay/document/utils/invent/areUnpaintedMaps';
import { packGalaxyMaps } from '../../../../../src/layers/milkyWay/document/utils/maps/packGalaxyMaps';
import { parseGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/parseGalaxyDocument';
import { serializeGalaxyDocument } from '../../../../../src/layers/milkyWay/document/utils/serializeGalaxyDocument';
import { withCurves } from '../../../../../src/layers/milkyWay/document/utils/arms/withCurves';
import { namedCurves } from '../../../../../src/utils/galaxy/structure/curves/namedCurves';
import { parseGalaxyTrace } from '../../presets/parseGalaxyTrace';
import { nextEditStep } from '../../state/document/nextEditStep';
import { claimOpen } from '../../state/document/claimOpen';
import { openedMapsOf } from '../../state/document/openedMapsOf';
import { openGalaxyDocument } from '../../state/document/openGalaxyDocument';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { galaxyEdited } from '../../state/slices/documentSlice';
import { copyFeedbackSet, openProblemSet } from '../../state/slices/uiSlice';
import styles from './GalaxyFileActions.module.css';

/**
 * GalaxyFileActions — the open galaxy as a file: download and copy write its JSON, open reads one
 * back, or a `trace.json` whose arms replace the galaxy's. A box over the panel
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

  // An invented galaxy that is not painted has maps and no file of them yet.
  const unsavedMaps = (): boolean => !galaxy!.maps.file && !areUnpaintedMaps(galaxy!.maps);

  const json = (file: GalaxyMapsFile | null): string => {
    const { exposure, colourStrength, whiteBalanceK, tint, saturation, contrast, vignette } = view;
    return serializeGalaxyDocument({
      version: 7,
      galaxy: { ...galaxy!, maps: { ...galaxy!.maps, file } },
      look,
      view: { exposure, colourStrength, whiteBalanceK, tint, saturation, contrast, vignette },
    });
  };

  const say = (feedback: string): void => {
    dispatch(copyFeedbackSet(feedback));
    setTimeout(() => dispatch(copyFeedbackSet('')), FEEDBACK_CLEAR_MS);
  };

  const save = (data: BlobPart, type: string, name: string): void => {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownload = async (): Promise<void> => {
    const name = `galaxy-${galaxy!.hubbleType}-${Date.now()}`;
    let { file } = galaxy!.maps;
    if (unsavedMaps()) {
      file = { name: `${name}.maps.bin`, wideBits: GALAXY_MAP_WIDE_BITS };
      const packed = await packGalaxyMaps({ ...galaxy!.maps, file });
      save(packed as BlobPart, 'application/octet-stream', file.name);
    }
    save(json(file), 'application/json', `${name}.json`);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const picked = [...(e.target.files ?? [])];
    e.target.value = ''; // allow re-selecting the same filename later
    // A galaxy may be picked with its maps file; the other one is what is opened.
    const file = picked.find(({ name }) => !name.endsWith('.bin')) ?? picked[0];
    if (!file) return;
    // Ahead of any invention or preset still loading, and behind any pick made while this is read.
    const current = claimOpen();

    const reader = new FileReader();
    reader.onload = async () => {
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
      let error = '';
      try {
        const opening = await parseGalaxyDocument(text, await openedMapsOf(text, picked));
        if (!current()) return;
        openGalaxyDocument(opening, dispatch);
      } catch (thrown) {
        if (!current()) return;
        error = thrown instanceof Error ? thrown.message : String(thrown);
      }
      // A missing maps file is no fault of the file chosen.
      setRefused(
        error.startsWith('needs ')
          ? `This galaxy ${error}.`
          : error &&
              `This isn't a galaxy file (${error}). Choose a .json you downloaded here, or a trace.json.`,
      );
      say(error ? 'invalid file' : 'loaded ✓');
    };
    reader.readAsText(file);
  };

  const handleCopy = async (): Promise<void> => {
    if (unsavedMaps()) {
      setRefused("This galaxy's maps need a file beside the JSON: download it instead.");
      say('failed');
      return;
    }
    try {
      await navigator.clipboard.writeText(json(galaxy!.maps.file));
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
        onClick={() => void handleDownload()}
      />
      <ToolButton
        label="Open a file"
        tip="Open a galaxy .json (with its .maps.bin if it has a new one), or a trace.json’s arms"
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
        accept="application/json,.json,.bin"
        multiple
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
