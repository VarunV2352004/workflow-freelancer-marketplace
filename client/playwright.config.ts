import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './e2e',
    timeout: 30 * 1000,
    retries: 0,
    use: {
        baseURL: process.env.E2E_BASE_URL || 'http://127.0.0.1:4173',
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
    ],
    webServer: {
        command: 'yarn preview --host',
        port: 4173,
        reuseExistingServer: !process.env.CI,
    },
});

