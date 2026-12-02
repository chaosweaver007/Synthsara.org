import {useEffect, useSyncExternalStore} from 'react';
import NavigationShell from '../components/layout/NavigationShell';
import {
  draftSnapshot, editDraft, initDraft, retryDraftLoad, retryDraftSave,
  serverDraftSnapshot, subscribeDraft,
} from '../lib/storage/chamber-draft';

const status = {
  loading: 'Loading local draft',
  'load-error': 'Local storage unavailable',
  ready: 'Ready',
  restored: 'Restored local draft',
  saving: 'Saving locally…',
  saved: 'Saved locally',
  'save-error': 'Not saved locally',
};

export default function Chamber() {
  const {body, phase, writeFailed} = useSyncExternalStore(subscribeDraft, draftSnapshot, serverDraftSnapshot);
  const ready = phase !== 'loading' && phase !== 'load-error';
  useEffect(() => { void initDraft(); }, []);

  function exportFile(json: boolean) {
    const blob = new Blob([json ? JSON.stringify({body}, null, 2) : body],
      {type: json ? 'application/json' : 'text/markdown'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = json ? 'synthsara-draft.json' : 'synthsara-draft.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <NavigationShell title="Manifestation Chamber" boundary="LOCAL SANCTUM">
    <p>Private drafting. Draft content stays in this browser. Wait for “Saved locally” before reloading or closing. Browser storage can be cleared; export important work.</p>
    <textarea aria-label="Private draft" disabled={!ready} value={body} onChange={e => editDraft(e.target.value)}/>
    <p role="status">{status[phase]}</p>
    {phase === 'load-error' && <>
      <p role="alert">The local draft could not be opened. Retrying will not overwrite it.</p>
      <button onClick={retryDraftLoad}>Retry opening draft</button>
    </>}
    {writeFailed && <p role="alert">A local save failed. Keep this tab open and export your draft if needed.</p>}
    {phase === 'save-error' && <button onClick={retryDraftSave}>Retry local save</button>}
    <button disabled={!ready} onClick={() => exportFile(false)}>Export Markdown</button>
    <button disabled={!ready} onClick={() => exportFile(true)}>Export JSON</button>
  </NavigationShell>;
}
