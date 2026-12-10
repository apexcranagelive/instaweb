import { generateRequestId, validateUid } from './validation.ts';

export interface StoredSubmissionRecord {
  requestId: string;
  uid: string;
  status: 'Pending';
  createdAt: string;
  source: 'server' | 'static-fallback';
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const LOCAL_SUBMISSIONS_KEY = 'ff_unban_static_submissions_v1';

function persistLocalRecord(record: StoredSubmissionRecord, storage?: StorageLike | null): void {
  if (!storage) return;
  try {
    const raw = storage.getItem(LOCAL_SUBMISSIONS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    list.unshift(record);
    storage.setItem(LOCAL_SUBMISSIONS_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export async function submitUidWithFallback(
  rawUid: string,
  options?: {
    fetchImpl?: typeof fetch;
    storage?: StorageLike | null;
  },
): Promise<StoredSubmissionRecord> {
  const check = validateUid(rawUid);
  if (!check.valid) {
    throw new Error(check.error || 'Enter a valid numeric Free Fire UID.');
  }

  const fetchFn = options?.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  const storage =
    options && 'storage' in options
      ? options.storage
      : typeof window !== 'undefined'
        ? window.localStorage
        : null;

  if (fetchFn) {
    try {
      const response = await fetchFn('./api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: check.cleaned }),
      });

      const contentType = response.headers?.get?.('content-type') || '';
      const isJson = contentType.toLowerCase().includes('application/json');

      if (response.ok && isJson) {
        const data = (await response.json()) as {
          request?: { requestId?: string; uid?: string; createdAt?: string };
        };
        return {
          requestId: data.request?.requestId || generateRequestId(),
          uid: data.request?.uid || check.cleaned,
          status: 'Pending',
          createdAt: data.request?.createdAt || new Date().toISOString(),
          source: 'server',
        };
      }

      // Surface real validation/duplicate errors returned by our JSON API
      if (isJson && response.status >= 400 && response.status < 500 && response.status !== 404 && response.status !== 405) {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Enter a valid numeric Free Fire UID.');
      }

      // Otherwise (404/405/HTML static host like GitHub Pages or offline backend), fall through to static record
    } catch (err) {
      if (err instanceof Error && !/fetch|network|failed|load/i.test(err.message) && err.name !== 'TypeError') {
        throw err;
      }
    }
  }

  const fallbackRecord: StoredSubmissionRecord = {
    requestId: generateRequestId(),
    uid: check.cleaned,
    status: 'Pending',
    createdAt: new Date().toISOString(),
    source: 'static-fallback',
  };
  persistLocalRecord(fallbackRecord, storage);
  return fallbackRecord;
}
