import { defineConfig } from '@playwright/test'

type Browser = 'chromium' | 'firefox' | 'webkit'
type Size = [width: number, height: number]

const phoneAndDesktop: Size[] = [
  [375, 812],
  [1440, 900],
]

const allSizes: Size[] = [
  [320, 568],
  [375, 812],
  [430, 932],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
]

function projectsFor(browserName: Browser, sizes: Size[]) {
  return sizes.map(([width, height]) => ({
    name: `${browserName} ${width}x${height}`,
    testIgnore: /camera.*\.spec\.ts/,
    use: { browserName, viewport: { width, height } },
  }))
}

export default defineConfig({
  testDir: 'tests/browser',
  forbidOnly: true,
  fullyParallel: true,
  reporter: 'list',

  use: { baseURL: 'http://localhost:3000' },

  projects: [
    ...projectsFor('chromium', allSizes),
    ...projectsFor('firefox', phoneAndDesktop),
    ...projectsFor('webkit', phoneAndDesktop),

    {
      name: 'camera',
      testMatch: /camera.*\.spec\.ts/,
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
