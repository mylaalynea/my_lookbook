import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Entity } from '@data-client/endpoint';

import { recordStore } from './recordStore';

class Note extends Entity {
  readonly id: string = '';
  readonly words: string = '';
  readonly likes: number = 0;

  static key = 'Note';
}

const store = recordStore(Note);
const note = { id: 'a', words: 'hello', likes: 0 };

beforeEach(() => localStorage.clear());

describe('recordStore', () => {
  it('keeps each record under its entity key and id', () => {
    store.put(note);
    expect(JSON.parse(localStorage.getItem('Note/a')!)).toEqual(note);
    expect(store.get('a')).toEqual(note);
    expect(store.get('b')).toBeUndefined();
  });

  it('lists only its own kind', () => {
    localStorage.setItem('Notebook/a', '{}');
    localStorage.setItem('unrelated', 'not JSON');
    store.put(note);
    store.put({ ...note, id: 'b' });
    expect(store.all().map((record) => record.id)).toEqual(['a', 'b']);
  });

  it('keeps both of two updates to one record', () => {
    store.put(note);
    store.update('a', (record) => ({ ...record, words: 'bye' }));
    store.update('a', (record) => ({ ...record, likes: record.likes + 1 }));
    expect(store.get('a')).toEqual({ id: 'a', words: 'bye', likes: 1 });
  });

  it('refuses to update a record that is not there', () => {
    expect(() => store.update('a', (record) => record)).toThrow('There is no Note "a"');
  });

  it('calls back after every write until unsubscribed', () => {
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);
    store.put(note);
    store.update('a', (record) => ({ ...record, likes: 1 }));
    unsubscribe();
    store.put(note);
    expect(listener.mock.calls).toEqual([[note], [{ ...note, likes: 1 }]]);
  });
});
