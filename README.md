# From Friction to Flow

A water-themed, cinematic presentation for DDD Brisbane: **10 chapters with a
40-minute programme**, built with MkDocs and deployed to GitHub Pages.

## Run locally

```sh
python -m pip install -r requirements.txt
mkdocs serve
```

Open the address printed by MkDocs. Build the static site with `mkdocs build --strict`.

## Present

- **Begin the journey** starts the 40-minute clock. Sound is off by default.
- Use **Space** to play/pause, **Left/Right** to change chapters, or **N** for notes.
  Keyboard shortcuts do not override focused buttons, inputs, or dialogs.
- Scroll manually, drag the timeline, or choose a chapter. Manual chapter changes
  move the presentation clock to that chapter's start.
- Open sound settings for synthesized waves, river sounds, or ambient spa tones,
  narration, volume, and available system voices. All audio follows play/pause.
- Narration selects a full, condensed, or closing passage for the remaining
  chapter time. It learns the voice's pace and checks its budget between complete
  sentences, leaving a safety margin and time for demos and reflection.
  Seeking or resuming restarts an adapted passage, not the chapter clock.
  Automatic transitions never cancel a spoken sentence. If a browser voice
  unexpectedly runs late, the next chapter waits for that sentence and uses
  its remaining budget. A final delayed sentence is allowed to finish; browser
  speech timing cannot be guaranteed to end at exactly 40 minutes.
- Switching tabs pauses the presentation. Resume explicitly when ready.
- Light/dark mode, reduced-motion support, keyboard navigation, print styles,
  and responsive layouts are included. The wave button pauses decorative
  motion independently of playback; system reduced-motion preferences are
  respected automatically. Narration requires browser speech
  synthesis; voice availability varies. Some voices use an online service.
- All visible writing, including metadata, timers, settings, and notes, is at
  least 18px. Dark-mode supporting text is bright rather than faded grey.
  Mobile navigation and player controls reflow instead of shrinking the type.

Edit chapter text, full/condensed/closing spoken scripts, speaker notes,
scene assignments, demo prompts, and durations in
`docs/assets/story.js`. Durations must sum to 2,400 seconds. Styling is in
`docs/assets/style.css` and `docs/assets/cinematic.css`; the MkDocs shell is
`theme/main.html`.

## Cinematic environments

The presentation moves through four original, locally rendered illustrated
environments: a neon Brisbane-inspired skyline and reflected river, a curling
ocean wave, a deep-water scene with divers and drifting bubbles, and a luminous
forest river. Chapter changes crossfade between environments. Water reflections,
foam, light rays, celestial trails, and particles move independently.

`docs/assets/scenery.js` renders the artwork with Canvas 2D and procedural
textures, without image/video downloads or API keys. Static scenery is cached,
animation is capped at 30 frames per second, and only the active environment
animates. Pausing motion or requesting reduced motion preserves a still
illustration. Hidden tabs stop the animation.

The coding chapter includes a local, labelled retry simulation: compare repeated
requests with and without deduplication. No notifications are sent, and it is not
a production idempotency implementation. A readable core story remains available
when JavaScript is disabled or fails before the interactive view is built.

## Story and demos

The river-alert service is a **fictional rehearsal scenario**, not a claim about
the speaker's production experience. Adapt the notes to your real examples.
The demo cards contain copyable prompts and walkthroughs; they do not connect
this website to Copilot or provision automations.

Before presenting, prepare a small fixture repository with retry handling,
focused tests, sanitized failure logs, and fallback diffs. The four live demos
cover context/planning, implementation, debugging, and documentation/handoff.
Security and Automations have additional prepared walkthroughs.

Universe 2026 capabilities are sourced from the
[official GitHub recap](https://github.com/events/universe/recap), checked
1 December 2026. Recheck product availability, permissions, costs, and your
organization's policies before rehearsal. Sources are also available on the
final chapter.

Ambient audio is generated locally using Web Audio, with no external recordings.
Google Fonts enhances the typography when available; local fallbacks work
without it. The built presentation otherwise needs no server or API keys.

## GitHub Pages

The included `.github/workflows/pages.yml` builds MkDocs and deploys the `site/`
artifact using GitHub Pages on pushes to `main` or manual workflow dispatch.
In **Settings → Pages → Build and deployment**, choose **GitHub Actions**.
If your default branch is different, update the workflow's branch filter.

URL after the first successful deployment:
<https://codess-aus.github.io/DDD-Brisbane-From-Friction-to-Flow/>

Do not commit `site/`; GitHub Actions creates and publishes the artifact.

## Browser checks

After setting up the Python environment above:

```sh
npm ci
npx playwright install chromium
npm test
```

The browser suite checks the complete timed journey with a virtual clock,
pause/resume, manual navigation, audio controls, responsive overflow, and
automated WCAG accessibility checks in both themes.