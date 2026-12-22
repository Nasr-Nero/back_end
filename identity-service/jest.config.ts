import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots:['<rootDir>/src'],
  testMatch:['**/_tests_/**/*.test.ts','**/?(*)+(spec|test).ts'],
  moduleNameMapper: {
  '^@/(.*)$':'<rootDir>/src/$1',
},
clearMocks:true,
collectCoverage:false,
collectCoverageFrom:[
  'src/**/*.ts',
  '!src/**/*.test.ts',
  '!src/**/*.spec.ts',
  '!src/index.ts',
  '!src/**/*.d.ts',
],
coverageDirectory:'coverage',
coverageReporters:['text','lcov','html'],
testTimeout: 10000,
verbose:true,
forceExit:true,
detectOpenHandles:true,
};

export default config;