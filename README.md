# From Friction to Flow

A water-themed, cinematic presentation for DDD Brisbane: **10 chapters, exactly
40 minutes**, built with MkDocs and deployed to GitHub Pages.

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
- Narration reads the current chapter's rehearsal script. Timing includes demo
  and reflection time; narration finishing does not advance the chapter.
  Seeking or resuming restarts that chapter's narration, not its clock.
- Switching tabs pauses the presentation. Resume explicitly when ready.
- Light/dark mode, reduced-motion support, keyboard navigation, print styles,
  and responsive layouts are included. The wave button pauses decorative
  motion independently of playback; system reduced-motion preferences are
  respected automatically. Narration requires browser speech
  synthesis; voice availability varies. Some voices use an online service.

Edit chapter text, speaker notes, demo prompts, and durations in
`docs/assets/story.js`. Durations must sum to 2,400 seconds. Styling is in
`docs/assets/style.css`; the MkDocs shell is `theme/main.html`.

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