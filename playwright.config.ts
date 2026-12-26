import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/setup.ts",
  workers: 2,
  use: { baseURL: "http://localhost:3100", locale: "pt-BR", actionTimeout: 8_000 },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "computador", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    // Compila com o Supabase local, ignorando o .env.local.
    command: "npx tsx tests/e2e/server.ts",
    url: "http://localhost:3100/entrar",
    timeout: 120_000,
  },
});
