export default {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['./jest.setup.cjs'],
  moduleDirectories: ['node_modules', 'js', 'ts'],
  testMatch: [
    '**/__tests__/**/*.[jt]s?(x)',
    '**/?(*.)+(spec|test).[jt]s?(x)',
    '**/*.test.ts'
  ],
  testPathIgnorePatterns: [
    '/node_modules/',
    '/dist/',
    '/build_ts/',
    '/js/modules/__tests__/fixtures/',
    '/js/utils/__tests__/math.test.js'
  ],
  collectCoverage: true,
  collectCoverageFrom: [
    'js/modules/**/*.js',
    'ts/core/**/*.ts',
    '!js/modules/__tests__/**',
    '!ts/core/**/__tests__/**',
    '!**/*.interface.ts',
    '!**/node_modules/**'
  ],
  moduleNameMapper: {
    '^(\.{1,2}/.*)\.js$': '$1',
    '^@/(.*)$': '<rootDir>/ts/$1',
    '\\.(css|less)$': '<rootDir>/__mocks__/styleMock.js',
    '\\.(jpg|jpeg|png|gif|svg)$': '<rootDir>/__mocks__/fileMock.js',
    '^../../../constants/selectors.js$': '<rootDir>/__mocks__/selectorsMock.js'
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: 'tsconfig.json' }],
    '^.+\\.js$': 'babel-jest'
  }
};