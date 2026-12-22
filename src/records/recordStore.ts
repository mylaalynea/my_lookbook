// Gives iOS the browser's `localStorage`, kept in a SQLite file. Does nothing on web.
import 'expo-sqlite/localStorage/install';

import type { Entity } from '@data-client/endpoint';

/** The plain fields of an Entity: what is written, without the class's methods. */
export type RecordOf<E extends Entity> = Omit<E, keyof Entity>;

export type EntityClass<E extends Entity> = typeof Entity & (new () => E);

/** The records of one kind, kept on the device as JSON. */
export interface RecordStore<E extends Entity & { readonly id: string }> {
  readonly entity: EntityClass<E>;
  get(id: string): RecordOf<E> | undefined;
  all(): RecordOf<E>[];
  put(record: RecordOf<E>): void;
  /** Throws when there is no such record. */
  update(id: string, change: (record: RecordOf<E>) => RecordOf<E>): RecordOf<E>;
  /** Calls back after every write. Returns the unsubscribe function. */
  subscribe(listener: (record: RecordOf<E>) => void): () => void;
}

/**
 * One `localStorage` key per record, `<entity key>/<id>`. It reads and writes synchronously, so two
 * changes to one record can't overwrite each other.
 */
export function recordStore<E extends Entity & { readonly id: string }>(
  entity: EntityClass<E>,
): RecordStore<E> {
  const prefix = `${entity.key}/`;
  const listeners = new Set<(record: RecordOf<E>) => void>();

  function read(key: string): RecordOf<E> | undefined {
    const json = localStorage.getItem(key);
    return json === null ? undefined : (JSON.parse(json) as RecordOf<E>);
  }

  function get(id: string) {
    return read(prefix + id);
  }

  function put(record: RecordOf<E>) {
    // TypeScript can't see through `Omit` on a type parameter that every record has its id.
    const { id } = record as unknown as { readonly id: string };
    localStorage.setItem(prefix + id, JSON.stringify(record));
    listeners.forEach((listener) => listener(record));
  }

  return {
    entity,
    get,
    put,
    all() {
      const keys = Array.from({ length: localStorage.length }, (_, index) =>
        localStorage.key(index),
      );
      return keys
        .filter((key) => key !== null)
        .filter((key) => key.startsWith(prefix))
        .map((key) => read(key)!);
    },
    update(id, change) {
      const record = get(id);
      if (!record) throw new Error(`There is no ${entity.key} "${id}" to update.`);
      const changed = change(record);
      put(changed);
      return changed;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
