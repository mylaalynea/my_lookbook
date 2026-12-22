import { jest } from '@jest/globals';

// Gesture Handler asks Worklets for its native runtime, which tests don't have: use the stand-in
// Worklets ships.
jest.mock('react-native-worklets', () => jest.requireActual('react-native-worklets/src/mock'));

// The app keeps its records in `localStorage`, which on iOS is a SQLite file that tests don't have:
// use memory. Each test file starts empty; `localStorage.clear()` empties it between tests, and
// `jest.resetModules()` (a relaunch) keeps it.
jest.mock('expo-sqlite/localStorage/install', () => {
  // Kept under its own name: newer Node versions have a `localStorage` of their own.
  const shared = globalThis as { testRecords?: Map<string, string> };
  const values = (shared.testRecords ??= new Map<string, string>());
  const memory: Storage = {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: memory, configurable: true });
  return {};
});
