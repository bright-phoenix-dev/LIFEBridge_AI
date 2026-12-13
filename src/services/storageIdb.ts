import { IncidentReportSchema, type IncidentReport } from '../schemas/incidentReport.js';

const DB_NAME = 'sahayak_local_db';
const DB_VERSION = 1;
const STORE_REPORTS = 'reports';
const LOCAL_CONTACTS_KEY = 'sahayak_local_contacts_v1';

let memoryReports: IncidentReport[] = [];

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        db.createObjectStore(STORE_REPORTS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IDB open failed'));
  });
}

/** Saves an incident report locally on this device only (IndexedDB + fallback). */
export async function saveLocalReport(report: IncidentReport): Promise<void> {
  const valid = IncidentReportSchema.parse(report);
  memoryReports = [valid, ...memoryReports.filter((r) => r.id !== valid.id)].slice(0, 30);

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_REPORTS, 'readwrite');
      tx.objectStore(STORE_REPORTS).put(valid);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful degradation when IndexedDB is unavailable in private mode.
  }
}

/** Lists locally stored reports newest-first. */
export async function listLocalReports(): Promise<IncidentReport[]> {
  try {
    const db = await openDb();
    const raw = await new Promise<unknown[]>((resolve, reject) => {
      const tx = db.transaction(STORE_REPORTS, 'readonly');
      const req = tx.objectStore(STORE_REPORTS).getAll();
      req.onsuccess = () => resolve(req.result as unknown[]);
      req.onerror = () => reject(req.error);
    });
    db.close();

    const parsed: IncidentReport[] = [];
    for (const item of raw) {
      const res = IncidentReportSchema.safeParse(item);
      if (res.success) parsed.push(res.data);
    }
    return parsed.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [...memoryReports];
  }
}

/** Deletes all Sahayak data stored on this device (reports + local contacts). */
export async function deleteAllDeviceData(): Promise<void> {
  memoryReports = [];
  try {
    window.localStorage.removeItem(LOCAL_CONTACTS_KEY);
  } catch {
    // Ignore storage access errors.
  }

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_REPORTS, 'readwrite');
      tx.objectStore(STORE_REPORTS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB errors when unavailable.
  }
}
