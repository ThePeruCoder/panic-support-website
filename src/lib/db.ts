/**
 * Small typed helpers around Firestore so components stay readable.
 * All data lives under `users/{uid}/<collection>` (per-user tree).
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db } from './firestore';
import {
  CHAT_WRITE_RULE,
  GLOBAL_WRITE_RULE,
  WRITE_RULE,
  checkRateLimit,
} from './rateLimit';

/**
 * Every collection used by the app (for export + delete-all).
 * Keep this list in sync when a component starts writing to a new
 * `users/{uid}/<collection>` path, so exports and wipes include it.
 */
export const USER_COLLECTIONS = [
  'thoughtRecords',
  'episodes',
  'reflections',
  'practiceSessions',
  'favorites',
  'faithNotes',
  'chatMessages',
  'plans',
  'copingCards',
  'moodLogs',
  'sleepLogs',
  'dailyCheckins',
  'exposureSteps',
  // Account-synced AI settings (opt-in). Included so "delete all my data"
  // also removes a synced OpenRouter key from Firestore.
  'settings',
] as const;

const userCol = (uid: string, name: string) =>
  collection(db, 'users', uid, name);

/**
 * Add a document (createdAt is stamped automatically).
 *
 * Rate limited (see lib/rateLimit): per collection 1 save / 1.5s and
 * 20/min, 60/min across all collections, chat saves 40/min. Throws
 * RateLimitError with a calm message callers already surface as a
 * save error, keeping the user's entry on screen.
 */
export async function addItem(
  uid: string,
  col: string,
  data: object,
) {
  checkRateLimit(
    `write_${col}`,
    col === 'chatMessages' ? CHAT_WRITE_RULE : WRITE_RULE,
  );
  checkRateLimit('write_global', GLOBAL_WRITE_RULE);
  return addDoc(userCol(uid, col), { ...data, createdAt: Date.now() });
}

/** Update fields of an existing document. */
export async function updateItem(
  uid: string,
  col: string,
  id: string,
  data: object,
) {
  return updateDoc(
    doc(db, 'users', uid, col, id),
    data as DocumentData,
  );
}

/** Delete one document. */
export async function deleteItem(uid: string, col: string, id: string) {
  return deleteDoc(doc(db, 'users', uid, col, id));
}

/** Write (or merge into) a document with a FIXED id, e.g. the safety plan. */
export async function setUserDoc(
  uid: string,
  col: string,
  id: string,
  data: object,
) {
  return setDoc(
    doc(db, 'users', uid, col, id),
    data as DocumentData,
    { merge: true },
  );
}

/** Read a single document with a fixed id (null when it does not exist). */
export async function getUserDoc<T>(
  uid: string,
  col: string,
  id: string,
): Promise<T | null> {
  const snap = await getDoc(doc(db, 'users', uid, col, id));
  return snap.exists() ? (snap.data() as T) : null;
}

/** Download everything the user has stored, as a plain JSON object. */
export async function exportUserData(
  uid: string,
): Promise<Record<string, unknown[]>> {
  const out: Record<string, unknown[]> = {};
  for (const col of USER_COLLECTIONS) {
    const snap = await getDocs(query(userCol(uid, col)));
    out[col] = snap.docs.map((d) => {
      const data = { id: d.id, ...d.data() } as Record<string, unknown>;
      // Never put a synced API key into an export file the user may share.
      if (col === 'settings' && 'key' in data) data.key = '[redacted]';
      return data;
    });
  }
  return out;
}

/** Delete every document in a single per-user collection in batches. */
export async function clearUserCollection(uid: string, col: string) {
  const snap = await getDocs(query(userCol(uid, col)));
  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += 500) {
    const batch = writeBatch(db);
    docs.slice(i, i + 500).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

/** Permanently delete EVERYTHING the user has stored. Cannot be undone. */
export async function wipeUserData(uid: string) {
  for (const col of USER_COLLECTIONS) {
    await clearUserCollection(uid, col);
  }
  try {
    await deleteDoc(doc(db, 'adminUsers', uid));
  } catch {
    /* ignore if directory summary document does not exist */
  }
}

/**
 * Restore a previously exported JSON backup. Validates the whole shape
 * before writing anything; unknown collections and malformed rows are
 * rejected with no partial writes. Existing document ids are preserved
 * (merge), so restoring twice does not duplicate entries.
 */
export function validateImportData(data: unknown): Record<string, Record<string, unknown>[]> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('That file is not a panic-support JSON backup.');
  }
  const out: Record<string, Record<string, unknown>[]> = {};
  let totalRows = 0;
  for (const [col, rows] of Object.entries(data as Record<string, unknown>)) {
    if (!(USER_COLLECTIONS as readonly string[]).includes(col)) {
      throw new Error(`Unknown collection "${col}" in backup file. Nothing was imported.`);
    }
    if (!Array.isArray(rows)) {
      throw new Error(`Collection "${col}" is not a list. Nothing was imported.`);
    }
    for (const row of rows) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        throw new Error(`A row in "${col}" is malformed. Nothing was imported.`);
      }
    }
    totalRows += rows.length;
    // Anti-flood cap: a real personal backup is far below this.
    if (totalRows > 5000) {
      throw new Error('That backup file is too large to import safely. Nothing was imported.');
    }
    out[col] = rows as Record<string, unknown>[];
  }
  if (Object.keys(out).length === 0) {
    throw new Error('That backup file is empty. Nothing was imported.');
  }
  return out;
}

export async function importUserData(
  uid: string,
  data: Record<string, Record<string, unknown>[]>,
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const [col, rows] of Object.entries(data)) {
    let written = 0;
    for (let i = 0; i < rows.length; i += 400) {
      const batch = writeBatch(db);
      for (const row of rows.slice(i, i + 400)) {
        const { id, ...fields } = row;
        if (col === 'settings' && fields.key === '[redacted]') delete fields.key;
        const ref = typeof id === 'string' && id
          ? doc(db, 'users', uid, col, id)
          : doc(userCol(uid, col));
        batch.set(ref, fields as DocumentData, { merge: true });
        written += 1;
      }
      await batch.commit();
    }
    counts[col] = written;
  }
  return counts;
}
