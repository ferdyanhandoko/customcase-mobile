/**
 * Best-effort autosave storage for the current draft. IndexedDB is preferred
 * because projects can include multi-megabyte image data URLs; localStorage is
 * used as a fallback when IndexedDB is unavailable.
 */

const DB_NAME = "custom-case-studio";
const DB_VERSION = 1;
const STORE_NAME = "drafts";
const DRAFT_KEY = "current";
const FALLBACK_KEY = "ccs.draft";

export type DraftRecord = {
  savedAt: number;
  project: unknown;
};

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof window.indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  const promise = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) {
        // A blocked request can still complete later; close the unused handle.
        if (db) {
          try {
            db.close();
          } catch {
            // Ignore close failures.
          }
        }
        return;
      }
      settled = true;
      resolve(db);
    };

    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        // Errors thrown here abort the versionchange transaction and surface
        // through request.onerror.
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          try {
            db.close();
          } catch {
            // Ignore close failures.
          }
          finish(null);
          return;
        }
        // Drop the cached connection when another tab needs to upgrade it or
        // when the browser force-closes it.
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // Ignore close failures.
          }
          if (dbPromise === promise) dbPromise = null;
        };
        db.onclose = () => {
          if (dbPromise === promise) dbPromise = null;
        };
        finish(db);
      };
      request.onerror = () => finish(null);
      request.onblocked = () => finish(null);
    } catch {
      finish(null);
    }
  });

  dbPromise = promise;
  // Evict failed or blocked opens so later draft operations retry IndexedDB
  // instead of staying on the localStorage fallback forever.
  void promise.then((db) => {
    if (db === null && dbPromise === promise) dbPromise = null;
  });
  return promise;
}

function normalizeRecord(value: unknown): DraftRecord | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.savedAt !== "number" || !Number.isFinite(record.savedAt)) return null;
  if (typeof record.project !== "object" || record.project === null) return null;
  return { savedAt: record.savedAt, project: record.project };
}

async function readFromDb(): Promise<DraftRecord | null> {
  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const request = tx.objectStore(STORE_NAME).get(DRAFT_KEY);
      request.onsuccess = () => resolve(normalizeRecord(request.result as unknown));
      request.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeToDb(record: DraftRecord): Promise<boolean> {
  const db = await openDb();
  if (!db) return false;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
      tx.objectStore(STORE_NAME).put(record, DRAFT_KEY);
    } catch {
      resolve(false);
    }
  });
}

async function deleteFromDb(): Promise<void> {
  const db = await openDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
      tx.objectStore(STORE_NAME).delete(DRAFT_KEY);
    } catch {
      resolve();
    }
  });
}

export async function saveDraft(project: unknown): Promise<void> {
  if (typeof window === "undefined") return;
  const record: DraftRecord = { savedAt: Date.now(), project };

  if (await writeToDb(record)) {
    try {
      window.localStorage.removeItem(FALLBACK_KEY);
    } catch {
      // Ignore storage failures.
    }
    return;
  }

  try {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(record));
  } catch {
    // Storage blocked or quota exceeded; autosave is best-effort.
  }
}

function readFromFallback(): DraftRecord | null {
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (!raw) return null;
    return normalizeRecord(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function loadDraft(): Promise<DraftRecord | null> {
  if (typeof window === "undefined") return null;

  // A DB write can fail after an earlier DB save succeeded, leaving a newer
  // fallback record alongside a stale DB record. Always compare both sources
  // and return whichever valid record has the newer timestamp.
  const fromDb = await readFromDb();
  const fromFallback = readFromFallback();
  if (fromDb && fromFallback) {
    return fromFallback.savedAt > fromDb.savedAt ? fromFallback : fromDb;
  }
  return fromDb ?? fromFallback;
}

export async function clearDraft(): Promise<void> {
  if (typeof window === "undefined") return;
  await deleteFromDb();
  try {
    window.localStorage.removeItem(FALLBACK_KEY);
  } catch {
    // Ignore storage failures.
  }
}
