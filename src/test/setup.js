import '@testing-library/jest-dom';

// Mock URL.createObjectURL for tests
if (typeof URL.createObjectURL === 'undefined') {
  URL.createObjectURL = () => 'blob:test';
}
if (typeof URL.revokeObjectURL === 'undefined') {
  URL.revokeObjectURL = () => {};
}
