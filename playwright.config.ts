import { defineConfig } from '@playwright/test'
const live = process.env.PLAY_URL
export default defineConfig({
  testDir: './tests',
  timeout: 120000,
  workers: 3,
  reporter: 'list',
  use: {
    baseURL: live || 'http://localhost:4819/game-pigeon-web/',
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    actionTimeout: 6000,
    trace: 'retain-on-failure',
  },
  webServer: live
    ? undefined
    : {
        command: 'npm run preview -- --port 4819 --strictPort --bypass-lock',
        url: 'http://localhost:4819/game-pigeon-web/',
        reuseExistingServer: true,
      },
  projects: ['chromium', 'webkit', 'firefox'].map((name) => ({
    name,
    testIgnore: name === 'chromium' ? [] : ['**/endings.spec.ts'],
    use: { browserName: name as 'chromium' | 'webkit' | 'firefox' },
  })),
})
