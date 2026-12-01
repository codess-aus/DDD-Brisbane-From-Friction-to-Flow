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
  expect(await page.evaluate(() => window.spoken.at(-1).text)).toContain("Welcome to From Friction to Flow.");
  const before = await page.evaluate(() => window.speechCancellations);
  await page.getByRole("button", { name: "Pause presentation" }).click();
  expect(await page.evaluate(() => window.speechCancellations)).toBeGreaterThan(before);
});

test("background motion can be paused independently of the presentation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const movingFrame = await page.locator("#world-canvas").evaluate((element) => element.toDataURL());
  await expect.poll(() => page.locator("#world-canvas").evaluate((element) => element.toDataURL())).not.toBe(movingFrame);
  await page.getByRole("button", { name: "Pause background motion" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  await expect(page.locator("#world-canvas")).toHaveAttribute("data-motion", "paused");
  await page.getByRole("button", { name: "Begin the journey", exact: true }).click();
  await expect(page.getByRole("button", { name: "Pause presentation" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  const pausedFrame = await page.locator("#world-canvas").evaluate((element) => element.toDataURL());
  await page.waitForTimeout(150);
  expect(await page.locator("#world-canvas").evaluate((element) => element.toDataURL())).toBe(pausedFrame);
});

test("the illustrated environment follows chapters and stays still with reduced motion", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#world-canvas")).toHaveAttribute("data-scene", "city");
  await page.getByRole("button", { name: "Chapters", exact: false }).first().click();
  await page.locator('.chapter-choice[data-go="2"]').click();
  await expect(page.locator("#world-canvas")).toHaveAttribute("data-scene", "surf");
  await page.getByRole("button", { name: "Chapters", exact: false }).first().click();
  await page.locator('.chapter-choice[data-go="4"]').click();
  await expect(page.locator("#world-canvas")).toHaveAttribute("data-scene", "depths");
  await page.getByRole("button", { name: "Chapters", exact: false }).first().click();
  await page.locator('.chapter-choice[data-go="6"]').click();
  await expect(page.locator("#world-canvas")).toHaveAttribute("data-scene", "river");
  const before = await page.locator("#world-canvas").evaluate((element) => element.toDataURL());
  await page.waitForTimeout(150);
  expect(await page.locator("#world-canvas").evaluate((element) => element.toDataURL())).toBe(before);
});

test("manual scrolling changes chapter without requiring playback", async ({ page }) => {
  await page.goto("/");
  await page.locator("#chapter-6").scrollIntoViewIfNeeded();
  await expect(page.locator("#current-number")).toHaveText("06");
  await expect(page.locator("#elapsed")).toHaveText("21:00");
  await expect(page.getByRole("button", { name: "Play 40-minute presentation" })).toBeVisible();
});

async function installTimedVoice(page, firstDuration) {
  await page.addInitScript(({ firstDuration }) => {
    window.testVoice = { spoken: [], cancelledWhileSpeaking: 0, active: null };
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; }
    };
    Object.defineProperty(window, "speechSynthesis", { value: {
      getVoices: () => [],
      addEventListener: () => {},
      cancel: () => {
        if (window.testVoice.active) {
          window.testVoice.cancelledWhileSpeaking++;
          clearTimeout(window.testVoice.active.timer);
          window.testVoice.active = null;
        }
      },
      speak: (utterance) => {
        if (typeof firstDuration === "string") {
          utterance.onerror({ error: firstDuration });
          return;
        }
        const state = window.testVoice;
        const duration = state.spoken.length === 0 && firstDuration ? firstDuration : utterance.text.split(/\s+/).length * 250;
        state.spoken.push(utterance.text);
        const active = { timer: null };
        state.active = active;
        utterance.onstart?.();
        active.timer = setTimeout(() => {
          if (state.active !== active) return;
          state.active = null;
          utterance.onend?.();
        }, duration);
      }
    } });
  }, { firstDuration });
  await page.clock.install({ time: new Date("2026-12-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-01T00:00:01Z"));
}

async function enableNarrationAt(page, position) {
  await page.goto("/");
  await page.locator("#timeline").evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, String(position));
  await page.getByRole("button", { name: "Sound and narration settings", exact: true }).click();
  await page.locator("#narration").check();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Play 40-minute presentation" }).click();
}

test("narration chooses a short complete passage for a nearly finished chapter", async ({ page }) => {
  await installTimedVoice(page);
  await enableNarrationAt(page, 165);
  const expected = await page.evaluate(() => FLOW_CHAPTERS[0].script.closing);
  expect(await page.evaluate(() => window.testVoice.spoken[0])).toBe(expected);
  await page.clock.fastForward(15000);
  await expect(page.locator("#current-number")).toHaveText("02");
  expect(await page.evaluate(() => window.testVoice.cancelledWhileSpeaking)).toBe(0);
});

test("a delayed sentence completes before transition and the next passage adapts to the voice", async ({ page }) => {
  await installTimedVoice(page, 190000);
  await enableNarrationAt(page, 0);
  await page.clock.fastForward(180000);
  await expect(page.locator("#current-number")).toHaveText("01");
  expect(await page.evaluate(() => window.testVoice.cancelledWhileSpeaking)).toBe(0);
  await page.clock.fastForward(10000);
  await expect(page.locator("#current-number")).toHaveText("02");
  await expect(page.locator("#narration-plan")).toContainText("Condensed story selected");
  expect(await page.evaluate(() => window.testVoice.cancelledWhileSpeaking)).toBe(0);
});

test("a delayed final sentence is never cut off at the planned end", async ({ page }) => {
  await installTimedVoice(page, 30000);
  await enableNarrationAt(page, 2380);
  await page.clock.fastForward(20000);
  await expect(page.locator("#elapsed")).toHaveText("40:00");
  await expect(page.locator("#play-state")).toHaveText("FINISHING THE FINAL SENTENCE");
  expect(await page.evaluate(() => window.testVoice.cancelledWhileSpeaking)).toBe(0);
  await page.clock.fastForward(10000);
  await expect(page.getByRole("button", { name: "Replay presentation" })).toBeVisible();
  expect(await page.evaluate(() => window.testVoice.cancelledWhileSpeaking)).toBe(0);
});

test("narration errors are visible and do not block the presentation", async ({ page }) => {
  await installTimedVoice(page, "network");
  await enableNarrationAt(page, 0);
  await expect(page.locator("#status")).toContainText("Narration could not play (network)");
  await expect(page.locator("#narration")).not.toBeChecked();
  await page.clock.fastForward(180000);
  await expect(page.locator("#current-number")).toHaveText("02");
});

test("the presenter can mute a delayed final sentence and complete playback", async ({ page }) => {
  await installTimedVoice(page, 30000);
  await enableNarrationAt(page, 2380);
  await page.clock.fastForward(20000);
  await page.getByRole("button", { name: "Sound and narration settings, enabled", exact: true }).click();
  await page.getByRole("button", { name: "Turn all sound off" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Replay presentation" })).toBeVisible();
});

test("the retry interaction distinguishes new events from duplicate requests", async ({ page }) => {
  await page.goto("/#chapter-4");
  await expect(page.getByRole("button", { name: "Retry same request" })).toBeDisabled();
  await page.getByRole("button", { name: "Send a new alert" }).click();
  await page.getByRole("button", { name: "Retry same request" }).click();
  await expect(page.locator("#lab-count")).toHaveText("2 delivered · 0 retries ignored");
  await page.getByLabel("Deduplicate repeated requests").check();
  await expect(page.locator("#lab-count")).toHaveText("0 delivered · 0 retries ignored");
  await page.getByRole("button", { name: "Send a new alert" }).click();
  await page.getByRole("button", { name: "Retry same request" }).click();
  await expect(page.locator("#lab-count")).toHaveText("1 delivered · 1 retries ignored");
  await page.getByRole("button", { name: "Send a new alert" }).click();
  await expect(page.locator("#lab-count")).toHaveText("2 delivered · 1 retries ignored");
  await expect(page.locator("#current-number")).toHaveText("04");
});

test("the core story remains readable without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4178/");
  await expect(page.getByRole("heading", { name: "From friction to flow", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The banks make the river", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "official GitHub Universe 2026 recap" })).toBeVisible();
  await expect(page.locator(".player")).not.toBeVisible();
  await context.close();
});

test("all visible writing is at least 18px on desktop and mobile", async ({ page }) => {
  const undersizedText = () => page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const failures = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const element = node.parentElement;
      if (!node.textContent.trim() || element.closest("script, style, svg, .sr-only") || !element.getClientRects().length) continue;
      const style = getComputedStyle(element);
      if (style.visibility === "hidden" || Number(style.opacity) === 0) continue;
      if (parseFloat(style.fontSize) < 18) failures.push({ text: node.textContent.trim().slice(0, 60), size: style.fontSize });
    }
    return failures;
  });
  await page.goto("/");
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await undersizedText()).toEqual([]);
    for (const [button, dialog] of [["#chapters-button", "#chapters-dialog"], ["#sound-button", "#sound-dialog"], ["#notes-button", "#notes-dialog"]]) {
      await page.locator(button).click();
      await expect(page.locator(dialog)).toBeVisible();
      expect(await undersizedText()).toEqual([]);
      await page.keyboard.press("Escape");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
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
