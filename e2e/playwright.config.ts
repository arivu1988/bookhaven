import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const rootDir = path.resolve(__dirname, '..');

const apiUrl = process.env.API_BASE_URL || 'http://localhost:3000';
const frontendUrl = process.env.FRONTEND_BASE_URL || 'http://localhost:4200';
const skipWebServer = process.env.PW_SKIP_WEBSERVER === '1';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 45_000,
  expect: {
    timeout: 10_000
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }]
  ],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'api',
      testMatch: /tests\/api\/.*\.spec\.ts/,
      use: {
        baseURL: apiUrl
      }
    },
    {
      name: 'chromium',
      testMatch: /tests\/e2e\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: frontendUrl,
        viewport: { width: 1366, height: 900 }
      }
    }
  ],
  webServer: skipWebServer
    ? undefined
    : [
        {
          command: `${npmCmd} run dev`,
          cwd: path.join(rootDir, 'Backend'),
          env: {
            ...process.env,
            NODE_ENV: 'test'
          },
          url: `${apiUrl}/health/ready`,
          reuseExistingServer: true,
          timeout: 60_000
        },
        {
          command: `${npmCmd} start`,
          cwd: path.join(rootDir, 'frontend'),
          url: frontendUrl,
          reuseExistingServer: true,
          timeout: 120_000
        }
      ]
});
