import { defineConfig, devices } from '@playwright/test';

// QA-01 smoke tests. Starts two local servers:
//   1. a disposable backend (../karughor-backend, in-memory MongoDB, seeded
//      synthetic data, no email/Cloudinary/production access);
//   2. a production build of this frontend pointed at that backend.
// Every browser request to a non-local host is blocked in the tests
// (see e2e/fixtures.ts), so a run can never reach production.
const API_PORT = 5055;
const WEB_PORT = 3100;
export const API_URL = `http://localhost:${API_PORT}/api`;

export default defineConfig({
    testDir: './e2e',
    fullyParallel: false,
    workers: 1,
    retries: process.env.CI ? 1 : 0,
    timeout: 60_000,
    expect: { timeout: 15_000 },
    reporter: [['list']],
    use: {
        baseURL: `http://localhost:${WEB_PORT}`,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    webServer: [
        {
            command: 'npm --prefix ../karughor-backend run e2e:server',
            url: `${API_URL}/products?limit=1`,
            env: { E2E_API_PORT: String(API_PORT), E2E_FRONTEND_URL: `http://localhost:${WEB_PORT}` },
            timeout: 180_000,
            reuseExistingServer: false,
            stdout: 'pipe',
        },
        {
            // Explicit env overrides .env.local, so the build talks to the local API.
            command: `npm run build && npm run start -- -p ${WEB_PORT}`,
            url: `http://localhost:${WEB_PORT}`,
            env: {
                NEXT_PUBLIC_API_URL: API_URL,
                NEXT_PUBLIC_SITE_URL: `http://localhost:${WEB_PORT}`,
                NEXT_TELEMETRY_DISABLED: '1',
            },
            timeout: 300_000,
            reuseExistingServer: false,
        },
    ],
});
