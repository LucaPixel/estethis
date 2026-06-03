import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  workers: 1,
  retries: 1,
  use: {
    baseURL: "https://127.0.0.1:5173",
    ignoreHTTPSErrors: true,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npm run dev -- --host 127.0.0.1 --port 5173",
      cwd: ".",
      url: "https://127.0.0.1:5173",
      ignoreHTTPSErrors: true,
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      command: "gradlew.bat bootRun",
      cwd: "..",
      env: {
        JAVA_HOME: "C:\\Users\\Luca\\.jdks\\openjdk-25.0.2",
        PATH: `C:\\Users\\Luca\\.jdks\\openjdk-25.0.2\\bin;${process.env.PATH ?? ""}`,
      },
      url: "https://127.0.0.1:8443/api/health",
      ignoreHTTPSErrors: true,
      reuseExistingServer: true,
      timeout: 180_000,
    },
  ],
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
