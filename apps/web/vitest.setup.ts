import '@testing-library/jest-dom';

// Mock import.meta.hot for HMR-aware code
if (import.meta.hot) {
  // @ts-expect-error: import.meta.hot.data is readonly in type, but we need to mock it for tests
  import.meta.hot.data = import.meta.hot.data || {};
}
