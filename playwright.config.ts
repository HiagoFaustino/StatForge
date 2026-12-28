import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, chromium } from '@playwright/test';

function resolveChromiumExecutable(): string | undefined {
  try {
    const defaultPath = chromium.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return undefined;
    }
  } catch {
    // Fall back to locally cached ms-playwright Chromium when present
  }

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const cacheRoot = path.join(localAppData, 'ms-playwright');
    if (fs.existsSync(cacheRoot)) {
      const candidates = fs
        .readdirSync(cacheRoot)
        .filter((name) => name.startsWith('chromium-'))
        .sort()
        .reverse();
      for (const dir of candidates) {
        const exe = path.join(cacheRoot, dir, 'chrome-win64', 'chrome.exe');
        if (fs.existsSync(exe)) {
          return exe;
        }
      }
    }
  }

  return undefined;
}

const executablePath = resolveChromiumExecutable();

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4179',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4179 --strictPort',
    port: 4179,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
