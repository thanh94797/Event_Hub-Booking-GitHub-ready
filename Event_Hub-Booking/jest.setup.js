/* global jest */
// Mock AsyncStorage chính thức cho môi trường test
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
