import { defineConfig } from '@playwright/test'

import { desktop, phone } from './tests/browser/sizes'

const layoutTests = /layout.*\.spec\.ts/
const cameraTests = /camera.*\.spec\.ts/
const chromiumTests = /chromium.*\.spec\.ts/
const desktopTests = /desktop.*\.spec\.ts/
const separateTests = [layoutTests, cameraTests]
const signIn = 'people sign in'
const people = { dependencies: [signIn] }

export default defineConfig({
  testDir: 'tests/browser',
  forbidOnly: true,
  fullyParallel: true,
  reporter: 'list',
  timeout: 120_000,
  expect: { timeout: 20_000 },

  use: { baseURL: 'http://localhost:3000' },

  projects: [
    { name: signIn, testMatch: /people\.setup\.ts/ },

    {
      name: 'layout chromium',
      ...people,
      testMatch: layoutTests,
      use: { browserName: 'chromium' },
    },
    { name: 'layout firefox', ...people, testMatch: layoutTests, use: { browserName: 'firefox' } },
    { name: 'layout webkit', ...people, testMatch: layoutTests, use: { browserName: 'webkit' } },

    {
      name: 'chromium phone',
      ...people,
      testIgnore: [...separateTests, desktopTests],
      use: { browserName: 'chromium', viewport: phone },
    },
    {
      name: 'chromium desktop',
      ...people,
      testIgnore: separateTests,
      use: { browserName: 'chromium', viewport: desktop },
    },
    {
      name: 'firefox',
      ...people,
      testIgnore: [...separateTests, chromiumTests],
      use: { browserName: 'firefox', viewport: desktop },
    },
    {
      name: 'webkit',
      ...people,
      testIgnore: [...separateTests, chromiumTests, desktopTests],
      use: { browserName: 'webkit', viewport: phone },
    },

    {
      name: 'camera',
      ...people,
      testMatch: cameraTests,
      use: {
        browserName: 'chromium',
        permissions: ['camera'],
        launchOptions: {
          args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
        },
      },
    },
  ],
})
