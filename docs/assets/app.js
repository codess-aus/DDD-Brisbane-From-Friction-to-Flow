(() => {
  "use strict";
  const chapters = window.FLOW_CHAPTERS;
  const $ = (id) => document.getElementById(id);
  const total = chapters.reduce((sum, chapter) => sum + chapter.duration, 0);
  let start = 0;
  chapters.forEach((chapter) => { chapter.start = start; start += chapter.duration; });
  if (total !== 2400) throw new Error("The presentation must be exactly 40 minutes.");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let motionEnabled = !reducedMotion.matches;
  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const pad = (value) => String(value).padStart(2, "0");
  const time = (seconds) => `${pad(Math.floor(seconds / 60))}:${pad(Math.floor(seconds % 60))}`;
  const escape = (text) => text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const sourceURL = "https://github.com/events/universe/recap";
  let current = 0;
  let elapsed = 0;
  let playing = false;
  let anchor = 0;
  let frame = 0;
  let scrollLockUntil = 0;
  let scrollTimer;
  let speech;
  let voices = [];
  let audioContext;
  let masterGain;
  let ambientNodes = [];
  let audioRequest = 0;

  function waterArt(index) {
    let paths = "";
    for (let i = 0; i < 53; i++) {
      const shift = i * 4.7;
      paths += `<path class="contour" d="M-100 ${730 + shift} C160 ${880 + shift} 310 ${490 + shift} 535 ${575 + shift} C730 ${650 + shift} 765 ${790 + shift} 955 ${565 + shift} C1135 ${350 + shift * .8} 860 ${230 + shift * .65} 1050 ${115 + shift * .65} C1190 ${30 + shift * .8} 1310 ${165 + shift} 1450 ${115 + shift}"/>`;
    }
    return `<div class="water-art" aria-hidden="true"><div class="water-orb"></div><svg viewBox="0 0 1400 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="river-${index}" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#163f43" stop-opacity="0"/><stop offset=".48" stop-color="#61d6af" stop-opacity=".14"/><stop offset=".7" stop-color="#c1f3cc" stop-opacity=".27"/><stop offset="1" stop-color="#154f51" stop-opacity=".03"/></linearGradient><filter id="blur-${index}"><feGaussianBlur stdDeviation="25"/></filter></defs><path d="M300 1000C510 660 600 900 930 680S980 320 1150 180" fill="none" stroke="url(#river-${index})" stroke-width="150" filter="url(#blur-${index})"/><g class="water-ribbon">${paths}</g><g class="water-ribbon ribbon-b"><path d="M-100 980C270 640 410 920 720 810S1220 360 1090 180" fill="none" stroke="url(#river-${index})" stroke-width="85"/></g><g class="water-ribbon ribbon-c"><ellipse cx="1040" cy="480" rx="270" ry="180" transform="rotate(-35 1040 480)" fill="none" stroke="url(#river-${index})" stroke-width="1"/><circle class="water-spark" cx="1000" cy="380" r="2"/><circle class="water-spark" cx="870" cy="690" r="1.5"/><circle class="water-spark" cx="1200" cy="240" r="1.5"/></g></svg></div>`;
  }

  function render() {
    $("journey").innerHTML = chapters.map((chapter, i) => {
      const hero = i === 0;
      const detail = chapter.demo || chapter.cards;
      const heading = hero ? "h1" : "h2";
      const cards = chapter.cards ? `<div class="insight-cards">${chapter.cards.map(([title, text], n) => `<article class="insight-card"><span class="card-index">0${n + 1}</span><h3>${title}</h3><p>${text}</p></article>`).join("")}</div>` : "";
      const demo = chapter.demo ? `<div class="demo-card"><div class="demo-header"><span class="demo-tag">${chapter.demo.tag}</span><span class="feature-tag">${chapter.demo.feature}</span></div><div class="demo-body"><div class="prompt-block"><span class="prompt-label">THE INTENT, NOT JUST THE INSTRUCTION</span><p class="prompt-text">${escape(chapter.demo.prompt)}</p><button class="copy-button" data-copy="${i}">Copy demo prompt</button></div><ol class="demo-steps">${chapter.demo.steps.map((step) => `<li>${step}</li>`).join("")}</ol></div></div>` : "";
      return `<section id="chapter-${i + 1}" class="chapter mood-${chapter.mood}${detail ? " has-detail" : ""}" aria-labelledby="heading-${i}" data-chapter="${i}">${waterArt(i)}<div class="chapter-content"><p class="eyebrow"><span class="eyebrow-line"></span>${chapter.label}</p><${heading} id="heading-${i}">${chapter.heading}</${heading}><p class="chapter-description">${chapter.description}</p>${hero ? `<div class="hero-actions"><button class="primary-button" id="begin-button">Begin the journey ${icon("arrow")}</button><button class="quiet-link" id="explore-button">${icon("grid")}Or explore at your own pace</button></div><div class="hero-metadata"><span>40 MINUTES</span><span class="meta-dot"></span><span>10 CHAPTERS</span><span class="meta-dot"></span><span>ONE CLEARER CURRENT</span></div><p class="hero-quote">“${chapter.thought}”</p>` : ""}${cards}${demo}${i === 9 ? `<p class="closing-thought">“${chapter.thought}”</p><button class="sources-button" id="sources-button">Sources &amp; demo preparation ↗</button>` : ""}${!hero ? `<div class="chapter-foot"><span class="live-dot"></span>${time(chapter.start)} — ${time(chapter.start + chapter.duration)}<span>·</span>${chapter.duration / 60} MIN CHAPTER</div>` : ""}</div></section>`;
    }).join("");
    $("chapter-rail").innerHTML = chapters.map((chapter, i) => `<a class="rail-link${i === 0 ? " active" : ""}" href="#chapter-${i + 1}" data-go="${i}" aria-label="Chapter ${i + 1}: ${chapter.title}" ${i === 0 ? 'aria-current="step"' : ""}><span>${pad(i + 1)}</span></a>`).join("");
    $("chapter-grid").innerHTML = chapters.map((chapter, i) => `<button class="chapter-choice" data-go="${i}" ${i === 0 ? 'aria-current="step"' : ""}><span class="choice-number">${pad(i + 1)}</span><span><span class="choice-title">${chapter.title}</span><span class="choice-time">${time(chapter.start)} — ${time(chapter.start + chapter.duration)} · ${chapter.duration / 60} minutes</span></span></button>`).join("");
  }

  function announce(message) { $("status").textContent = message; }
  function chapterAt(position) {
    return Math.max(0, chapters.findLastIndex((chapter) => position >= chapter.start));
  }
  function renderNotes() {
    const chapter = chapters[current];
    $("notes-title").textContent = chapter.title;
    $("notes-kicker").textContent = `PRESENTER VIEW · CHAPTER ${pad(current + 1)} · ${time(chapter.start)}—${time(chapter.start + chapter.duration)}`;
    $("notes-content").innerHTML = `${chapter.notes.map((note) => `<p>${escape(note)}</p>`).join("")}<p class="presenter-cue">${escape(chapter.cue)}</p><p><a href="${sourceURL}" target="_blank" rel="noopener noreferrer">Official Universe 2026 announcements ↗</a></p>`;
  }
  function updateChapter(index, scroll = false) {
    const changed = current !== index;
    current = index;
    $("current-number").textContent = pad(index + 1);
    $("current-title").textContent = chapters[index].title;
    $("previous-button").disabled = index === 0;
    $("next-button").disabled = index === chapters.length - 1;
    document.querySelectorAll("[data-go]").forEach((item) => {
      const active = Number(item.dataset.go) === index;
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "step");
      else item.removeAttribute("aria-current");
    });
    document.querySelector(".scroll-invitation").style.opacity = index === 0 ? "1" : "0";
    if (scroll) {
      scrollLockUntil = performance.now() + 1400;
      $(`chapter-${index + 1}`).scrollIntoView({ behavior: motionEnabled ? "smooth" : "instant", block: "start" });
    }
    if (changed) {
      renderNotes();
      if (playing) narrate();
      announce(`Chapter ${index + 1}: ${chapters[index].title}`);
    }
  }
  function updateClock() {
    $("elapsed").textContent = time(elapsed);
    $("timeline").value = Math.floor(elapsed);
    $("timeline").style.setProperty("--progress", `${elapsed / total * 100}%`);
    $("timeline").setAttribute("aria-valuetext", `${time(elapsed)} of 40:00, ${chapters[current].title}`);
  }
  function seek(position, scroll = true) {
    elapsed = Math.min(total, Math.max(0, position));
    anchor = performance.now() - elapsed * 1000;
    const next = chapterAt(elapsed);
    const sameChapter = next === current;
    updateChapter(next, scroll);
    if (sameChapter && playing) narrate();
    if (elapsed === total) pause(true);
    updateClock();
  }
  function tick(now) {
    if (!playing) return;
    elapsed = Math.min(total, (now - anchor) / 1000);
    const next = chapterAt(elapsed);
    if (next !== current) updateChapter(next, true);
    updateClock();
    if (elapsed >= total) {
      pause(true);
      announce("The 40-minute journey is complete. Thank you, DDD Brisbane.");
    } else frame = requestAnimationFrame(tick);
  }
  function paintPlaying() {
    $("play-button").innerHTML = icon(playing ? "pause" : "play");
    $("play-button").setAttribute("aria-label", playing ? "Pause presentation" : elapsed === total ? "Replay presentation" : "Play 40-minute presentation");
    $("play-state").textContent = playing ? "FOLLOW THE CURRENT" : elapsed === total ? "A LITTLE LESS FRICTION. THANK YOU." : "YOUR JOURNEY, YOUR PACE";
  }
  async function play() {
    if (playing) return;
    if (elapsed >= total) seek(0);
    playing = true;
    anchor = performance.now() - elapsed * 1000;
    paintPlaying();
    frame = requestAnimationFrame(tick);
    narrate();
    await syncAmbient();
  }
  function pause(complete = false) {
    if (playing && !complete) elapsed = Math.min(total, (performance.now() - anchor) / 1000);
    playing = false;
    cancelAnimationFrame(frame);
    paintPlaying();
    stopSpeech();
    stopAmbient();
    updateClock();
  }

  function stopSpeech() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    speech = undefined;
  }
  function narrate() {
    stopSpeech();
    if (!playing || !$("narration").checked || !("speechSynthesis" in window)) return;
    speech = new SpeechSynthesisUtterance(chapters[current].notes.join("\n\n"));
    speech.lang = "en-AU";
    const selected = voices.find((voice) => voice.voiceURI === $("voice").value);
    if (selected) { speech.voice = selected; speech.lang = selected.lang; }
    speech.rate = .94;
    speech.onerror = (event) => {
      if (event.error === "canceled" || event.error === "interrupted") return;
      console.error("Narration failed:", event.error);
      $("narration").checked = false;
      paintSound();
      announce(`Narration could not play (${event.error}). Speaker notes are available with N.`);
    };
    window.speechSynthesis.speak(speech);
  }
  function loadVoices() {
    const selected = $("voice").value;
    voices = window.speechSynthesis.getVoices();
    $("voice").replaceChildren(new Option("Default browser voice", ""));
    voices.forEach((voice) => $("voice").add(new Option(`${voice.name} · ${voice.lang}${voice.localService ? " · on-device" : " · online"}`, voice.voiceURI)));
    if (voices.some((voice) => voice.voiceURI === selected)) $("voice").value = selected;
  }
  function stopAmbient() {
    audioRequest++;
    ambientNodes.forEach((node) => { if (typeof node.stop === "function") node.stop(); node.disconnect(); });
    ambientNodes = [];
    if (masterGain) masterGain.gain.value = 0;
    if (audioContext?.state === "running") audioContext.suspend().catch((error) => console.error("Could not suspend ambient audio:", error));
  }
  async function syncAmbient() {
    stopAmbient();
    const request = audioRequest;
    const mode = $("soundscape").value;
    paintSound();
    if (!playing || mode === "off") return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw new Error("Web Audio is not supported in this browser.");
      if (!audioContext) {
        audioContext = new Context();
        masterGain = audioContext.createGain();
        masterGain.connect(audioContext.destination);
      }
      await audioContext.resume();
      if (request !== audioRequest || !playing) return;
      masterGain.gain.value = Number($("volume").value) / 100 * .32;
      if (mode === "spa") {
        [130.81, 196, 261.63, 329.63].forEach((frequency, index) => {
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = frequency;
          gain.gain.value = .1 / (index + 1);
          oscillator.connect(gain); gain.connect(masterGain); oscillator.start();
          ambientNodes.push(oscillator, gain);
        });
      } else {
        const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 6, audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < data.length; i++) {
          last = (last + .025 * (Math.random() * 2 - 1)) / 1.025;
          data[i] = last * 5;
        }
        const source = audioContext.createBufferSource();
        source.buffer = buffer; source.loop = true;
        const filter = audioContext.createBiquadFilter();
        filter.type = "lowpass"; filter.frequency.value = mode === "ocean" ? 650 : 1800;
        const swell = audioContext.createGain();
        swell.gain.value = .5;
        const lfo = audioContext.createOscillator();
        lfo.frequency.value = mode === "ocean" ? .105 : .37;
        const lfoGain = audioContext.createGain();
        lfoGain.gain.value = mode === "ocean" ? .38 : .16;
        lfo.connect(lfoGain); lfoGain.connect(swell.gain);
        source.connect(filter); filter.connect(swell); swell.connect(masterGain);
        source.start(); lfo.start();
        ambientNodes.push(source, filter, swell, lfo, lfoGain);
      }
    } catch (error) {
      console.error("Ambient audio failed:", error);
      $("soundscape").value = "off";
      stopAmbient(); paintSound();
      announce(`Ambient sound could not start: ${error.message}`);
    }
  }
  function paintSound() {
    const enabled = $("soundscape").value !== "off" || $("narration").checked;
    $("sound-button").innerHTML = icon(enabled ? "volume" : "muted");
    $("sound-button").setAttribute("aria-label", `Sound and narration settings, ${enabled ? "enabled" : "all sound off"}`);
  }
  function showDialog(id) { $(id).showModal(); }

  render();
  renderNotes();
  updateChapter(0);
  updateClock();
  function setMotion(enabled) {
    motionEnabled = enabled && !reducedMotion.matches;
    document.documentElement.dataset.motion = motionEnabled ? "flowing" : "paused";
    $("motion-button").setAttribute("aria-pressed", String(!motionEnabled));
    const label = reducedMotion.matches ? "Background motion off: system reduced-motion preference" : motionEnabled ? "Pause background motion" : "Enable background motion";
    $("motion-button").setAttribute("aria-label", label);
    $("motion-button").title = label;
    $("motion-button").disabled = reducedMotion.matches;
  }
  setMotion(motionEnabled);
  $("motion-button").addEventListener("click", () => setMotion(!motionEnabled));
  reducedMotion.addEventListener("change", () => setMotion(!reducedMotion.matches));
  let storedTheme;
  try { storedTheme = localStorage.getItem("flow-theme"); }
  catch (error) { console.warn("Theme preference cannot be read:", error); }
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $("theme-button").innerHTML = icon(theme === "dark" ? "sun" : "moon");
    $("theme-button").setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} mode`);
    document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#071c22" : "#edf3ed";
  }
  setTheme(storedTheme === "light" ? "light" : "dark");
  $("theme-button").addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(theme);
    try { localStorage.setItem("flow-theme", theme); }
    catch (error) { console.warn("Theme preference cannot be saved:", error); }
  });
  $("play-button").addEventListener("click", () => playing ? pause() : play());
  $("begin-button").addEventListener("click", () => play());
  $("explore-button").addEventListener("click", () => showDialog("chapters-dialog"));
  $("chapters-button").addEventListener("click", () => showDialog("chapters-dialog"));
  $("sound-button").addEventListener("click", () => showDialog("sound-dialog"));
  $("notes-button").addEventListener("click", () => { renderNotes(); showDialog("notes-dialog"); });
  $("previous-button").addEventListener("click", () => seek(chapters[Math.max(0, current - 1)].start));
  $("next-button").addEventListener("click", () => seek(chapters[Math.min(chapters.length - 1, current + 1)].start));
  $("timeline").addEventListener("input", (event) => seek(Number(event.target.value)));
  $("soundscape").addEventListener("change", () => {
    syncAmbient();
    announce(playing ? "Ambient sound updated." : "Sound selected. Press Play to hear it.");
  });
  $("volume").addEventListener("input", (event) => {
    $("volume-value").textContent = `${event.target.value}%`;
    if (masterGain && playing) masterGain.gain.setTargetAtTime(Number(event.target.value) / 100 * .32, audioContext.currentTime, .1);
  });
  $("narration").addEventListener("change", () => { paintSound(); narrate(); });
  $("voice").addEventListener("change", narrate);
  $("all-sound-off").addEventListener("click", () => {
    $("soundscape").value = "off"; $("narration").checked = false;
    stopAmbient(); stopSpeech(); paintSound(); announce("All sound is off.");
  });
  if ("speechSynthesis" in window) {
    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
  } else {
    $("narration").disabled = true; $("voice").disabled = true;
    $("voice").replaceChildren(new Option("Narration is unavailable in this browser", ""));
  }
  if (!document.fullscreenEnabled) $("fullscreen-button").hidden = true;
  $("fullscreen-button").addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (error) { console.error("Fullscreen failed:", error); announce("Fullscreen is unavailable. Use your browser's presentation mode."); }
  });
  document.addEventListener("fullscreenchange", () => $("fullscreen-button").setAttribute("aria-label", document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen"));
  document.querySelectorAll(".close-dialog").forEach((button) => button.addEventListener("click", () => button.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach((dialog) => dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }));
  document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", (event) => {
    event.preventDefault();
    const index = Number(button.dataset.go);
    document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
    seek(chapters[index].start);
    $(`heading-${index}`).setAttribute("tabindex", "-1");
    $(`heading-${index}`).focus({ preventScroll: true });
  }));
  document.querySelectorAll("[data-copy]").forEach((button) => button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(chapters[Number(button.dataset.copy)].demo.prompt);
      button.textContent = "Copied ✓";
      setTimeout(() => { button.textContent = "Copy demo prompt"; }, 1800);
    } catch (error) { console.error("Clipboard failed:", error); announce("Could not copy. Select and copy the visible prompt instead."); }
  }));
  $("sources-button").addEventListener("click", () => {
    $("notes-title").textContent = "Grounded in real capabilities.";
    $("notes-kicker").textContent = "SOURCES & DEMO PREPARATION";
    $("notes-content").innerHTML = `<p>Feature descriptions are based on GitHub's official Universe 2026 recap, checked on 1 December 2026. Availability, plans, permissions, and organization policies may vary. Recheck before presenting.</p><ul class="source-list"><li><a href="${sourceURL}" target="_blank" rel="noopener noreferrer">GitHub Universe 2026 · official recap ↗</a></li><li><a href="https://docs.github.com/copilot/how-tos/github-copilot-app/working-with-projects" target="_blank" rel="noopener noreferrer">Copilot Projects ↗</a></li><li><a href="https://docs.github.com/copilot/concepts/models/copilot-fusion" target="_blank" rel="noopener noreferrer">Copilot Fusion ↗</a></li><li><a href="https://docs.github.com/en/copilot/how-tos/github-copilot-app/using-automations" target="_blank" rel="noopener noreferrer">Copilot Automations ↗</a></li><li><a href="https://docs.github.com/copilot/how-tos/github-copilot-app/view-and-fix-security-alerts" target="_blank" rel="noopener noreferrer">Security canvas ↗</a></li></ul><p>The river-alert service is a fictional rehearsal scenario. Demo cards are live-demo prompts and walkthroughs, not an embedded Copilot connection. Prepare a small fixture repository, sanitized logs, a known failing test, and fallback diffs before the talk. Replace the rehearsal narrative with your own verified experience.</p><p>Ambient audio is synthesized locally with Web Audio; no recordings or copyrighted music are used. Browser narration is optional. Its voice availability and processing depend on your device.</p>`;
    showDialog("notes-dialog");
  });
  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target.closest("button, a, input, select, textarea, [contenteditable], dialog")) return;
    if (document.querySelector("dialog[open]")) return;
    if (event.code === "Space") { event.preventDefault(); playing ? pause() : play(); }
    if (event.key === "ArrowRight") { event.preventDefault(); seek(chapters[Math.min(current + 1, chapters.length - 1)].start); }
    if (event.key === "ArrowLeft") { event.preventDefault(); seek(chapters[Math.max(0, current - 1)].start); }
    if (event.key.toLowerCase() === "n") { renderNotes(); showDialog("notes-dialog"); }
  });
  function synchronizeScroll() {
    const remainingLock = scrollLockUntil - performance.now();
    if (remainingLock > 0) {
      scrollTimer = setTimeout(synchronizeScroll, remainingLock + 20);
      return;
    }
    const sections = [...document.querySelectorAll(".chapter")];
    const index = sections.reduce((best, section, i) => Math.abs(section.getBoundingClientRect().top) < Math.abs(sections[best].getBoundingClientRect().top) ? i : best, 0);
    if (index !== current) seek(chapters[index].start, false);
  }
  window.addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(synchronizeScroll, 140);
  }, { passive: true });
  document.querySelector(".brand").addEventListener("click", (event) => { event.preventDefault(); seek(0); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) {
      pause();
      announce("Presentation paused while the tab is hidden.");
    }
  });
  window.addEventListener("pagehide", () => { pause(); });
  const linkedChapter = /^#chapter-(\d+)$/.exec(location.hash);
  if (linkedChapter) {
    const index = Number(linkedChapter[1]) - 1;
    if (index >= 0 && index < chapters.length) seek(chapters[index].start);
  }
})();
