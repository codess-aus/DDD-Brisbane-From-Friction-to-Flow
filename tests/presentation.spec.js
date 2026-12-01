const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

test("plays every chapter on schedule and stops at exactly forty minutes", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-01T00:00:01Z"));
  await page.goto("/");
  const durations = await page.evaluate(() => FLOW_CHAPTERS.map((chapter) => chapter.duration));
  await page.getByRole("button", { name: "Begin the journey", exact: true }).click();
  for (let i = 0; i < durations.length; i++) {
    await expect(page.locator("#current-number")).toHaveText(String(i + 1).padStart(2, "0"));
    await page.clock.fastForward(durations[i] * 1000);
  }
  await expect(page.locator("#elapsed")).toHaveText("40:00");
  await expect(page.getByRole("button", { name: "Replay presentation" })).toBeVisible();
  await page.clock.fastForward(60000);
  await expect(page.locator("#elapsed")).toHaveText("40:00");
  await page.getByRole("button", { name: "Replay presentation" }).click();
  await expect(page.locator("#current-number")).toHaveText("01");
  await expect(page.locator("#elapsed")).toHaveText("00:00");
});

test("pause preserves time and manual chapter navigation synchronizes notes", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-01T00:00:01Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "Begin the journey", exact: true }).click();
  await page.clock.fastForward(10000);
  await page.getByRole("button", { name: "Pause presentation" }).click();
  await expect(page.locator("#elapsed")).toHaveText("00:10");
  await page.clock.fastForward(60000);
  await expect(page.locator("#elapsed")).toHaveText("00:10");
  await page.getByRole("button", { name: "Chapters", exact: false }).first().click();
  await page.locator('.chapter-choice[data-go="4"]').click();
  await expect(page.locator("#elapsed")).toHaveText("16:00");
  await page.getByRole("button", { name: "Open speaker notes" }).click();
  await expect(page.getByRole("heading", { name: "Debug without the drift", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#notes-dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "Next chapter", exact: true }).click();
  await expect(page.locator("#elapsed")).toHaveText("21:00");
});

test("audio is opt-in, follows playback, and all sound can be disabled", async ({ page }) => {
  await page.addInitScript(() => {
    window.testAudioContexts = [];
    const OriginalContext = window.AudioContext;
    window.AudioContext = class extends OriginalContext {
      constructor(...args) {
        super(...args);
        window.testAudioContexts.push(this);
      }
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Sound and narration settings", exact: true }).click();
  await expect(page.locator("#soundscape")).toHaveValue("off");
  await expect(page.locator("#narration")).not.toBeChecked();
  await page.locator("#soundscape").selectOption("ocean");
  await page.getByRole("button", { name: "Close sound settings" }).click();
  await page.getByRole("button", { name: "Begin the journey", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause presentation" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.testAudioContexts[0]?.state)).toBe("running");
  await page.getByRole("button", { name: "Pause presentation" }).click();
  await expect.poll(() => page.evaluate(() => window.testAudioContexts[0]?.state)).toBe("suspended");
  await page.getByRole("button", { name: "Play 40-minute presentation" }).click();
  await expect.poll(() => page.evaluate(() => window.testAudioContexts[0]?.state)).toBe("running");
  await page.getByRole("button", { name: "Sound and narration settings, enabled", exact: true }).click();
  await page.getByRole("button", { name: "Turn all sound off" }).click();
  await expect(page.locator("#soundscape")).toHaveValue("off");
  await expect(page.locator("#narration")).not.toBeChecked();
  await expect.poll(() => page.evaluate(() => window.testAudioContexts[0]?.state)).toBe("suspended");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Sound and narration settings, all sound off", exact: true })).toBeVisible();
});

test("narration uses the selected voice and stops when the presenter pauses", async ({ page }) => {
  await page.addInitScript(() => {
    const voices = [
      { name: "River", lang: "en-AU", voiceURI: "test-river", localService: true },
      { name: "Ocean", lang: "en-GB", voiceURI: "test-ocean", localService: true }
    ];
    window.spoken = [];
    window.speechCancellations = 0;
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; }
    };
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => voices,
      addEventListener: () => {},
      cancel: () => { window.speechCancellations++; },
      speak: (utterance) => { window.spoken.push({ text: utterance.text, voice: utterance.voice?.voiceURI }); }
    } });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Sound and narration settings", exact: true }).click();
  await page.locator("#narration").check();
  await page.locator("#voice").selectOption("test-ocean");
  await expect.poll(() => page.evaluate(() => window.spoken.length)).toBe(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Begin the journey", exact: true }).click();
  expect(await page.evaluate(() => window.spoken.at(-1).voice)).toBe("test-ocean");
  expect(await page.evaluate(() => window.spoken.at(-1).text)).toContain("Welcome.");
  const before = await page.evaluate(() => window.speechCancellations);
  await page.getByRole("button", { name: "Pause presentation" }).click();
  expect(await page.evaluate(() => window.speechCancellations)).toBeGreaterThan(before);
});

test("background motion can be paused independently of the presentation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Pause background motion" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  const animationState = await page.locator(".water-ribbon").first().evaluate((element) => getComputedStyle(element).animationPlayState);
  expect(animationState).toBe("paused");
  await page.getByRole("button", { name: "Begin the journey", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause presentation" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
});

test("manual scrolling changes chapter without requiring playback", async ({ page }) => {
  await page.goto("/");
  await page.locator("#chapter-6").scrollIntoViewIfNeeded();
  await expect(page.locator("#current-number")).toHaveText("06");
  await expect(page.locator("#elapsed")).toHaveText("21:00");
  await expect(page.getByRole("button", { name: "Play 40-minute presentation" })).toBeVisible();
});

test("themes, dialogs and mobile layout remain accessible", async ({ page }) => {
  await page.goto("/");
  for (const theme of ["dark", "light"]) {
    if (theme === "light") await page.getByRole("button", { name: "Switch to light mode" }).click();
    const scan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(scan.violations).toEqual([]);
    await page.getByRole("button", { name: "Chapters", exact: false }).first().click();
    const dialogScan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(dialogScan.violations).toEqual([]);
    await page.keyboard.press("Escape");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (let i = 0; i < 10; i++) {
    await page.locator(`#chapter-${i + 1}`).scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByRole("button", { name: "Sound and narration settings", exact: true }).click();
  const soundScan = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(soundScan.violations).toEqual([]);
});
