/** Generated audio is kept in IndexedDB so replays cost no credits. */
function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('sutra_fm_audio', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('audio');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const req = op(open.result.transaction('audio', mode).objectStore('audio'));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    };
  });
}

export const saveAudio = (key: string, blob: Blob) =>
  run('readwrite', (s) => s.put(blob, key)).then(() => undefined).catch(() => undefined);

export const loadAudio = (key: string) =>
  run<Blob | undefined>('readonly', (s) => s.get(key)).catch(() => undefined);
