module.exports = {
  roots: ['<rootDir>/src'],
  collectCoverageFrom: [
    '<rootDir>/src/**/*.{ts,js,tsx,jsx}',
    '!<rootDir>/src/Model/**/*.{ts,js}',
    '!<rootDir>/src/e2e-tests/**/*.{ts,js}'
  ],
  setupFilesAfterEnv: [
    '<rootDir>/test/setup.js'
  ],
  testMatch: [
    '<rootDir>/src/**/?(*.)(spec).(j|t)s?(x)'
  ],
  testEnvironmentOptions: {
    url: 'http://localhost',
  },
  transform: {
    '^.+\\.jsx?$': 'babel-jest',
    '^.+\\.tsx?$': 'ts-jest'
  },
  moduleNameMapper: {
    '^@geoblocks/ol-maplibre-layer$': '<rootDir>/node_modules/@geoblocks/ol-maplibre-layer/lib/index.js',
    '^maplibre-gl$': '<rootDir>/test/__mocks__/maplibre-gl.js',
    '^ol-mapbox-style$': '<rootDir>/node_modules/ol-mapbox-style/src/index.js',
    '^maplibre-gl/dist/maplibre-gl-worker\\.mjs$': '<rootDir>/test/__mocks__/fileMock.js',
    '\\.(jpg|jpeg|png|gif|eot|otf|webp|svg|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga)$': '<rootDir>/test/__mocks__/fileMock.js',
    '\\.(css|less|scss)$': '<rootDir>/test/__mocks__/styleMock.js',
    '^monaco-editor$': '<rootDir>/test/__mocks__/monacoEditorMock.js',
    'shogunApplicationConfig': '<rootDir>/assets/fallbackConfig.js'
  },
  modulePathIgnorePatterns: [
    '<rootDir>/src/e2e-tests/'
  ],
  transformIgnorePatterns: [
    '<rootDir>/node_modules/(?!@ngrx|(?!deck.gl)|ng-dynamic|@monaco-editor)'
  ],
  moduleFileExtensions: [
    'ts',
    'tsx',
    'js',
    'jsx',
    'json'
  ],
  testEnvironment: 'jsdom',
  reporters: ['default', '@casualbot/jest-sonar-reporter'],
  coverageReporters: ['json-summary', 'lcov'],
  coverageDirectory: 'coverage/all'
};
