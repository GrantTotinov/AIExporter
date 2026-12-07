/*
 * Just enough IndexedDB for collection.ts, which jsdom lacks: open
 * (with an upgrade the first time), key-path stores, and getAll /
 * put / delete / clear. Requests answer asynchronously and values
 * are copied in and out, as in a browser. Each install starts empty.
 */
type Listener = (() => void) | null;

interface FakeRequest<T> {
  result: T;
  error: unknown;
  onsuccess: Listener;
  onerror: Listener;
  onupgradeneeded?: Listener;
}

/* A request that answers on a later task */
function answer<T>(produce: () => T): FakeRequest<T> {
  const request: FakeRequest<T> = {
    result: undefined as T,
    error: null,
    onsuccess: null,
    onerror: null,
  };

  setTimeout(() => {
    try {
      request.result = produce();
      request.onsuccess?.();
    } catch (error) {
      request.error = error;
      request.onerror?.();
    }
  });

  return request;
}

export function installFakeIndexedDb(): void {
  const databases = new Map<string, Map<string, Map<string, unknown>>>();
  const keyPaths = new Map<string, string>();

  function objectStore(rows: Map<string, unknown>, keyPath: string) {
    return {
      getAll: () => answer(() => [...rows.values()].map((row) => structuredClone(row))),
      put: (value: Record<string, unknown>) =>
        answer(() => {
          rows.set(String(value[keyPath]), structuredClone(value));
          return value[keyPath];
        }),
      delete: (key: string) => answer(() => void rows.delete(key)),
      clear: () => answer(() => rows.clear()),
    };
  }

  const indexedDB = {
    open(name: string) {
      const isNew = !databases.has(name);
      const stores = databases.get(name) ?? new Map<string, Map<string, unknown>>();
      const database = {
        createObjectStore(store: string, options: { keyPath: string }) {
          stores.set(store, new Map());
          keyPaths.set(store, options.keyPath);
        },
        transaction(store: string) {
          const rows = stores.get(store);

          if (!rows) {
            throw new Error(`No object store ${store}`);
          }

          return { objectStore: () => objectStore(rows, keyPaths.get(store) ?? "id") };
        },
      };
      const request = answer(() => database);

      databases.set(name, stores);

      // The first time, the upgrade comes before the success
      if (isNew) {
        queueMicrotask(() => {
          request.result = database;
          request.onupgradeneeded?.();
        });
      }

      return request;
    },
  };

  globalThis.indexedDB = indexedDB as unknown as IDBFactory;
}
