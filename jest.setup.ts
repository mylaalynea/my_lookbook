import { jest } from '@jest/globals';

// Gesture Handler asks Worklets for its native runtime, which tests don't have: use the stand-in
// Worklets ships.
jest.mock('react-native-worklets', () => jest.requireActual('react-native-worklets/src/mock'));
