import {loadDraft, saveDraft} from './local-vault';

type Phase = 'loading' | 'load-error' | 'ready' | 'restored' | 'saving' | 'saved' | 'save-error';
type Snapshot = Readonly<{body: string; phase: Phase; writeFailed: boolean}>;
export const initialSnapshot: Snapshot = {body: '', phase: 'loading', writeFailed: false};

// Keep one queue per browser document, so switching Next.js routes does not
// abandon pending writes or load over the newest in-memory draft.
let snapshot = initialSnapshot;
let loading = false;
let writing = false;
let latest = 0;
let committed = 0;
const listeners = new Set<() => void>();

export function subscribeDraft(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function draftSnapshot() { return snapshot; }
export function serverDraftSnapshot() { return initialSnapshot; }

function update(next: Snapshot) {
  snapshot = next;
  listeners.forEach(listener => listener());
}

export async function initDraft() {
  if (snapshot.phase !== 'loading' || loading) return;
  loading = true;
  try {
    const draft = await loadDraft();
    update({body: draft?.body ?? '', phase: draft ? 'restored' : 'ready', writeFailed: false});
  } catch {
    update({body: '', phase: 'load-error', writeFailed: false});
  } finally {
    loading = false;
  }
}

export function retryDraftLoad() {
  if (snapshot.phase !== 'load-error') return;
  update(initialSnapshot);
  void initDraft();
}

async function persistLatest() {
  if (writing) return;
  writing = true;
  try {
    while (committed !== latest) {
      const revision = latest;
      const body = snapshot.body;
      try {
        // saveDraft resolves on transaction completion, not request success.
        await saveDraft(body);
      } catch {
        const isLatest = revision === latest;
        update({...snapshot, phase: isLatest ? 'save-error' : 'saving', writeFailed: true});
        if (isLatest) return;
        continue;
      }
      committed = revision;
      // A stale completion must not change the current draft's status.
      if (committed === latest) update({...snapshot, phase: 'saved', writeFailed: false});
    }
  } finally {
    writing = false;
  }
}

export function editDraft(body: string) {
  if (snapshot.phase === 'loading' || snapshot.phase === 'load-error' || body === snapshot.body) return;
  latest++;
  update({...snapshot, body, phase: 'saving'});
  void persistLatest();
}

export function retryDraftSave() {
  if (snapshot.phase !== 'save-error') return;
  update({...snapshot, phase: 'saving'});
  void persistLatest();
}
