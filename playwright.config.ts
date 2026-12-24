// Configuration Playwright préparée pour les vérifications navigateur (P1–P6).
// Le package @playwright/test et les binaires navigateur ne sont pas installés en P0
// afin de conserver un socle léger et sans téléchargement lourd non validé.

export const playwrightConfigDraft = {
  testDir: './tests/e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:3000',
    viewport: { width: 1280, height: 720 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true,
  },
} as const;
