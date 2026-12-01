const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  use: {
    baseURL: "http://127.0.0.1:4178",
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 }
  },
  webServer: {
    command: ".venv/bin/mkdocs build --strict && .venv/bin/python -m http.server 4178 --bind 127.0.0.1 --directory site",
    url: "http://127.0.0.1:4178",
    reuseExistingServer: false
  }
});
