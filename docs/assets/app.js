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
  let statusTimer;
  let speech;
  let speechActive = false;
  let speechQueue = [];
  let pendingChapter;
  let finishingNarration = false;
  const voicePaces = new Map();
  let voices = [];
  let audioContext;
  let masterGain;
  let ambientNodes = [];
  let audioRequest = 0;

  function render() {
    $("journey").innerHTML = chapters.map((chapter, i) => {
      const hero = i === 0;
      const detail = chapter.demo || chapter.cards;
      const heading = hero ? "h1" : "h2";
      const cards = chapter.cards ? `<div class="insight-cards">${chapter.cards.map(([title, text], n) => `<article class="insight-card"><span class="card-index">0${n + 1}</span><h3>${title}</h3><p>${text}</p></article>`).join("")}</div>` : "";
      const demo = chapter.demo ? `<div class="demo-card"><div class="demo-header"><span class="demo-tag">${chapter.demo.tag}</span><span class="feature-tag">${chapter.demo.feature}</span></div><div class="demo-body"><div class="prompt-block"><span class="prompt-label">THE INTENT, NOT JUST THE INSTRUCTION</span><p class="prompt-text">${escape(chapter.demo.prompt)}</p><button class="copy-button" data-copy="${i}">Copy demo prompt</button></div><ol class="demo-steps">${chapter.demo.steps.map((step) => `<li>${step}</li>`).join("")}</ol></div></div>` : "";
      const lab = i === 3 ? `<aside class="retry-lab" aria-labelledby="lab-title"><div class="lab-heading"><div><p class="demo-tag">TRY THE IDEA · LOCAL SIMULATION</p><h3 id="lab-title">One event. Two attempts. How many alerts?</h3></div><output id="lab-count" aria-live="polite">0 delivered · 0 retries ignored</output></div><label class="lab-toggle" for="deduplicate"><input type="checkbox" id="deduplicate">Deduplicate repeated requests</label><div class="lab-actions"><button id="new-alert">Send a new alert</button><button id="retry-alert" disabled>Retry same request</button><button id="reset-alerts">Reset</button></div><p id="lab-status" role="status">Send an alert, then retry it. Compare the result with deduplication enabled.</p><p class="lab-disclaimer">Illustrative, in-memory behavior only. Nothing is sent. Real implementations need durable storage, concurrency handling, and an expiry policy. Changing the option resets this example.</p></aside>` : "";
      return `<section id="chapter-${i + 1}" class="chapter mood-${chapter.mood}${detail ? " has-detail" : ""}" aria-labelledby="heading-${i}" data-chapter="${i}"><div class="chapter-content"><p class="eyebrow"><span class="eyebrow-line"></span>${chapter.label}</p><${heading} id="heading-${i}">${chapter.heading}</${heading}><p class="chapter-description">${chapter.description}</p>${hero ? `<div class="hero-actions"><button class="primary-button" id="begin-button">Begin the journey ${icon("arrow")}</button><button class="quiet-link" id="explore-button">${icon("grid")}Or explore at your own pace</button></div><div class="hero-metadata"><span>40 MINUTES</span><span class="meta-dot"></span><span>10 CHAPTERS</span><span class="meta-dot"></span><span>ONE CLEARER CURRENT</span></div><p class="hero-quote">“${chapter.thought}”</p>` : ""}${cards}${demo}${lab}${i === 9 ? `<p class="closing-thought">“${chapter.thought}”</p><button class="sources-button" id="sources-button">Sources &amp; demo preparation ↗</button>` : ""}${!hero ? `<div class="chapter-foot"><span class="live-dot"></span>${time(chapter.start)} — ${time(chapter.start + chapter.duration)}<span>·</span>${chapter.duration / 60} MIN CHAPTER</div>` : ""}</div></section>`;
    }).join("");
    $("chapter-rail").innerHTML = chapters.map((chapter, i) => `<a class="rail-link${i === 0 ? " active" : ""}" href="#chapter-${i + 1}" data-go="${i}" aria-label="Chapter ${i + 1}: ${chapter.title}" ${i === 0 ? 'aria-current="step"' : ""}><span>${pad(i + 1)}</span></a>`).join("");
    $("chapter-grid").innerHTML = chapters.map((chapter, i) => `<button class="chapter-choice" data-go="${i}" ${i === 0 ? 'aria-current="step"' : ""}><span class="choice-number">${pad(i + 1)}</span><span><span class="choice-title">${chapter.title}</span><span class="choice-time">${time(chapter.start)} — ${time(chapter.start + chapter.duration)} · ${chapter.duration / 60} minutes</span></span></button>`).join("");
  }

  function announce(message) {
    $("status").textContent = message;
    $("status").classList.add("visible");
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => $("status").classList.remove("visible"), 4500);
  }
  function chapterAt(position) {
    return Math.max(0, chapters.findLastIndex((chapter) => position >= chapter.start));
  }
  function renderNotes() {
    const chapter = chapters[current];
    $("notes-title").textContent = chapter.title;
    $("notes-kicker").textContent = `PRESENTER VIEW · CHAPTER ${pad(current + 1)} · ${time(chapter.start)}—${time(chapter.start + chapter.duration)}`;
    $("notes-content").innerHTML = `<details class="spoken-script"><summary>Spoken story · full and condensed versions</summary><p>${escape(chapter.script.full)}</p><p><strong>Condensed:</strong> ${escape(chapter.script.brief)}</p><p><strong>Closing thought:</strong> ${escape(chapter.script.closing)}</p></details>${chapter.notes.map((note) => `<p>${escape(note)}</p>`).join("")}<p class="presenter-cue">${escape(chapter.cue)}</p><p><a href="${sourceURL}" target="_blank" rel="noopener noreferrer">Official Universe 2026 announcements ↗</a></p>`;
  }
  function updateChapter(index, scroll = false) {
    const changed = current !== index;
    current = index;
    window.dispatchEvent(new CustomEvent("flow:chapter", { detail: { index } }));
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
    if (next !== current) {
      if (speechActive) pendingChapter = next;
      else updateChapter(next, true);
    }
    updateClock();
    if (elapsed >= total) {
      if (speechActive) {
        finishingNarration = true;
        paintPlaying();
      } else completeJourney();
    } else frame = requestAnimationFrame(tick);
  }
  function paintPlaying() {
    $("play-button").innerHTML = icon(playing ? "pause" : "play");
    $("play-button").setAttribute("aria-label", playing ? "Pause presentation" : elapsed === total ? "Replay presentation" : "Play 40-minute presentation");
    $("play-state").textContent = finishingNarration ? "FINISHING THE FINAL SENTENCE" : playing ? "FOLLOW THE CURRENT" : elapsed === total ? "A LITTLE LESS FRICTION. THANK YOU." : "YOUR JOURNEY, YOUR PACE";
  }
  async function play() {
    if (playing) return;
    if (elapsed >= total) seek(0);
    playing = true;
    finishingNarration = false;
    anchor = performance.now() - elapsed * 1000;
    paintPlaying();
    frame = requestAnimationFrame(tick);
    narrate();
    await syncAmbient();
  }
  function pause(complete = false) {
    if (playing && !complete) elapsed = Math.min(total, (performance.now() - anchor) / 1000);
    playing = false;
    finishingNarration = false;
    cancelAnimationFrame(frame);
    paintPlaying();
    stopSpeech();
    stopAmbient();
    updateClock();
  }

  function stopSpeech() {
    speech = undefined;
    speechActive = false;
    speechQueue = [];
    pendingChapter = undefined;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }
  function completeJourney() {
    pause(true);
    updateChapter(chapters.length - 1, current !== chapters.length - 1);
    announce("The journey is complete. Thank you, DDD Brisbane.");
  }
  function narrationTimeLeft() {
    const position = playing ? Math.min(total, (performance.now() - anchor) / 1000) : elapsed;
    return Math.max(0, chapters[current].start + chapters[current].duration - position);
  }
  function wordCount(text) { return text.trim().split(/\s+/).length; }
  function speechEstimate(text) {
    return wordCount(text) / (voicePaces.get($("voice").value) || 1.65) + 1;
  }
  function finishSentence() {
    if (finishingNarration) { completeJourney(); return; }
    if (pendingChapter !== undefined) {
      const next = pendingChapter;
      pendingChapter = undefined;
      updateChapter(next, true);
      return;
    }
    speakNextSentence();
  }
  function speakNextSentence() {
    if (!playing || !$("narration").checked) return;
    if (!speechQueue.length) {
      $("play-state").textContent = "DEMO & REFLECTION TIME";
      $("narration-plan").textContent = "This passage is complete. The remaining chapter time is for the demo and reflection.";
      return;
    }
    let text = speechQueue.shift();
    const closing = chapters[current].script.closing;
    if (speechEstimate(text) + (text === closing ? 4 : 12) > narrationTimeLeft()) {
      speechQueue = [];
      if (text !== closing && speechEstimate(closing) + 4 <= narrationTimeLeft()) text = closing;
      else {
        $("narration-plan").textContent = "Leaving room for a natural ending. Narration resumes at the next chapter.";
        $("play-state").textContent = "SPACE FOR THE NEXT CHAPTER";
        return;
      }
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const voiceKey = $("voice").value;
    const selected = voices.find((voice) => voice.voiceURI === voiceKey);
    utterance.lang = selected?.lang || "en-AU";
    if (selected) utterance.voice = selected;
    utterance.rate = 1;
    let started = performance.now();
    utterance.onstart = () => { started = performance.now(); };
    utterance.onend = () => {
      if (speech !== utterance) return;
      const seconds = (performance.now() - started) / 1000;
      if (seconds > .5) {
        const observed = Math.max(.5, Math.min(3.2, wordCount(text) / seconds * .85));
        const previous = voicePaces.get(voiceKey);
        voicePaces.set(voiceKey, previous ? Math.min(previous * .5 + observed * .5, observed * 1.1) : observed);
      }
      speech = undefined;
      speechActive = false;
      finishSentence();
    };
    const failed = (reason) => {
      if (speech !== utterance) return;
      speech = undefined; speechActive = false; speechQueue = [];
      console.error("Narration failed:", reason);
      $("narration").checked = false;
      paintSound();
      $("narration-plan").textContent = `Narration unavailable: ${reason}. The spoken story remains readable in speaker notes.`;
      announce(`Narration could not play (${reason}). Speaker notes are available with N.`);
      if (finishingNarration) completeJourney();
      else if (pendingChapter !== undefined) {
        const next = pendingChapter; pendingChapter = undefined;
        updateChapter(next, true);
      }
    };
    utterance.onerror = (event) => failed(event.error);
    speech = utterance;
    speechActive = true;
    try { window.speechSynthesis.speak(utterance); }
    catch (error) { failed(error.message); }
  }
  function narrate() {
    stopSpeech();
    if (playing && elapsed >= total) { completeJourney(); return; }
    paintPlaying();
    if (!playing || !$("narration").checked || !("speechSynthesis" in window)) return;
    const script = chapters[current].script;
    const available = narrationTimeLeft();
    const version = ["full", "brief", "closing"].find((key) => speechEstimate(script[key]) + (key === "closing" ? 4 : 12) <= available);
    if (!version) {
      $("narration-plan").textContent = "Too little time for a complete passage. Narration will begin with the next chapter.";
      return;
    }
    speechQueue = version === "closing" ? [script.closing] : script[version].match(/[^.!?]+[.!?]+(?:["”])?|[^.!?]+$/g).map((sentence) => sentence.trim());
    $("narration-plan").textContent = `${version === "full" ? "Full" : version === "brief" ? "Condensed" : "Closing"} story selected for ${Math.ceil(available)} seconds remaining. Pacing estimates adapt to the selected voice.`;
    $("play-state").textContent = `${version.toUpperCase()} STORY · ADAPTIVE NARRATION`;
    speakNextSentence();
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
  let eventNumber = 0;
  let delivered = 0;
  let ignored = 0;
  const seenEvents = new Set();
  function resetLab() {
    eventNumber = 0; delivered = 0; ignored = 0;
    seenEvents.clear();
    $("retry-alert").disabled = true;
    $("lab-count").textContent = "0 delivered · 0 retries ignored";
    $("lab-status").textContent = "Example reset. Send a new alert to begin.";
  }
  function deliverAlert() {
    const duplicate = $("deduplicate").checked && seenEvents.has(eventNumber);
    if (duplicate) ignored++;
    else { delivered++; seenEvents.add(eventNumber); }
    $("lab-count").textContent = `${delivered} delivered · ${ignored} retries ignored`;
    $("lab-status").textContent = `Event ${eventNumber}: ${duplicate ? "retry ignored; this event was already delivered." : "alert delivered in the local simulation."}`;
  }
  $("new-alert").addEventListener("click", () => { eventNumber++; $("retry-alert").disabled = false; deliverAlert(); });
  $("retry-alert").addEventListener("click", deliverAlert);
  $("reset-alerts").addEventListener("click", resetLab);
  $("deduplicate").addEventListener("change", resetLab);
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
    document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#060921" : "#f2effa";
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
    stopAmbient(); stopSpeech(); paintSound();
    if (finishingNarration) completeJourney();
    else if (playing) paintPlaying();
    announce("All sound is off.");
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
    const focusLine = Math.min(innerHeight * .4, 300);
    const index = sections.findIndex((section) => {
      const bounds = section.getBoundingClientRect();
      return bounds.top <= focusLine && bounds.bottom > focusLine;
    });
    if (index >= 0 && index !== current) seek(chapters[index].start, false);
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
