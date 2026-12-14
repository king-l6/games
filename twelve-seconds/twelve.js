"use strict";

const Music = (() => {
  let ctx, master, hall, noiseBuffer;
  let userMuted = false;
  let dimmed = false;
  let nextBeat = 0;
  let beat = 0;
  let whooshAt = 0;
  const degrees = [0, 3, 7, 10, 12, 15, 19, 22];
  const pattern = [0, 2, 4, 3, 2, 4, 7, 4];
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);

  function audible() {
    return ctx && !userMuted && !document.hidden;
  }
  function volume() {
    if (!ctx) return;
    const target = audible() ? (dimmed ? 0.15 : 0.7) : 0;
    master.gain.setTargetAtTime(target, ctx.currentTime, 0.04);
  }
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || userMuted) return;
    if (!ctx) {
      try { ctx = new Audio(); } catch { return; }
      master = ctx.createGain();
      master.gain.value = 0;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.2;
      compressor.attack.value = 0.008;
      compressor.release.value = 0.24;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      hall = ctx.createDelay(0.5);
      hall.delayTime.value = 0.23;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 2200;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.28;
      const wet = ctx.createGain();
      wet.gain.value = 0.22;
      hall.connect(filter);
      filter.connect(feedback);
      feedback.connect(hall);
      filter.connect(wet);
      wet.connect(master);
      const length = ctx.sampleRate * 2;
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let brown = 0;
      for (let i = 0; i < length; i++) {
        brown = brown * 0.98 + (Math.random() * 2 - 1) * 0.02;
        data[i] = brown * 8;
      }
      const wind = ctx.createBufferSource();
      wind.buffer = noiseBuffer;
      wind.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 260;
      band.Q.value = 0.55;
      const windGain = ctx.createGain();
      windGain.gain.value = 0.012;
      wind.connect(band);
      band.connect(windGain);
      windGain.connect(master);
      wind.start();
      nextBeat = ctx.currentTime + 0.05;
    }
    if (ctx.state === "suspended") ctx.resume();
    volume();
  }
  function tone(freq, when, dur, peak, type) {
    if (!ctx) return;
    const voice = ctx.createOscillator();
    const gain = ctx.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), when + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    voice.connect(gain);
    gain.connect(master);
    gain.connect(hall);
    voice.start(when);
    voice.stop(when + dur + 0.03);
  }
  function schedule(layers) {
    if (!audible()) return;
    const now = ctx.currentTime;
    if (nextBeat < now) nextBeat = now + 0.02;
    let guard = 6;
    while (nextBeat < now + 0.55 && guard--) {
      if (beat % 2 === 0) tone(hz(38), nextBeat, 1.15, 0.035, "sine");
      const degree = degrees[pattern[beat % pattern.length]];
      tone(hz(62 + degree), nextBeat, 0.42, 0.046, "triangle");
      for (let i = 0; i < layers; i++) {
        const shift = [4, 3, 7, 5][i] ?? 7;
        const high = degrees[(pattern[beat % pattern.length] + shift) % degrees.length];
        tone(hz(74 + high), nextBeat, 0.58, 0.026, "sine");
      }
      beat += 1;
      nextBeat += 0.5;
    }
  }
  function bell(soft = false) {
    if (!audible()) return;
    const now = ctx.currentTime;
    [1, 2.01, 2.97, 4.18, 5.43].forEach((partial, i) => {
      tone((soft ? 174 : 392) * partial, now, 1.7 - i * 0.18, (soft ? 0.018 : 0.04) / (i + 1), "sine");
    });
  }
  function tock(urgent) {
    if (!audible()) return;
    tone(urgent ? 1480 : 880, ctx.currentTime, 0.045, urgent ? 0.03 : 0.018, "square");
  }
  function step() {
    if (!audible()) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 380;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.028, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now, Math.random());
    source.stop(now + 0.06);
  }
  function whoosh() {
    if (!audible()) return;
    const now = ctx.currentTime;
    if (now - whooshAt < 0.14) return;
    whooshAt = now;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1700, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.24);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    source.stop(now + 0.28);
  }
  function chord() {
    if (!audible()) return;
    const now = ctx.currentTime;
    [62, 65, 69, 74, 81].forEach((note, i) => tone(hz(note), now + i * 0.035, 1.5, 0.05, "sine"));
  }
  return {
    unlock, schedule, bell, tock, step, whoosh, chord, volume,
    mute(value) { userMuted = value; volume(); },
    dim(value) { dimmed = value; volume(); }
  };
})();

const Game = (() => {
  const { Clock, levels, END, RATE, clamp, nearBell } = Clockwork;
  const romans = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  const quiet = matchMedia("(prefers-reduced-motion: reduce)");
  const byId = id => document.getElementById(id);
  const body = document.body;
  const folio = byId("folio");
  const seek = byId("seek");
  const score = byId("score");
  const pen = score.getContext("2d");
  const SAVE = "twelve-seconds-v1";
  const controlKeys = {
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
    ArrowUp: "jump", w: "jump", W: "jump", " ": "jump",
    f: "strike", F: "strike",
    r: "back", R: "back",
    e: "finish", E: "finish"
  };

  const held = new Set();
  const queue = { jump: false, strike: false, finish: false };
  let mode = "title";
  let game = null;
  let progress = 0;
  let cleared = romans.map(() => false);
  let muted = false;
  let draft = [];
  let page = "break";
  let seeking = false;
  let fading = false;
  let acc = 0;
  let last = 0;
  let clock = 0;
  let chimeMark = 0;
  let victory = 0;
  let noticeUntil = 0;
  let effect = { reverse: false, trail: [], pulse: 0, victory: 0 };

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE) || "{}");
      progress = clamp(data.progress || 0, 0, levels.length - 1);
      cleared = levels.map((_, i) => !!(data.cleared && data.cleared[i]));
      const pending = cleared.findIndex(done => !done);
      if (pending > progress) progress = pending;
      muted = !!data.muted;
    } catch { /* A blocked store still leaves the game playable. */ }
  }
  function save() {
    try { localStorage.setItem(SAVE, JSON.stringify({ progress, cleared, muted })); } catch { /* ignore */ }
  }
  function say(text) {
    byId("notice").textContent = text;
    noticeUntil = clock + 2.6;
  }
  function buttonLabel() {
    if (mode === "end") return "回到标题";
    return cleared.some(Boolean) ? "继续游戏" : "开始游戏";
  }
  function setMode(next) {
    mode = next;
    body.dataset.screen = next;
    byId("enterLabel").textContent = buttonLabel();
  }
  function fade(run) {
    if (fading) return;
    fading = true;
    body.classList.add("changing");
    setTimeout(() => {
      try { run(); }
      finally {
        requestAnimationFrame(() => {
          body.classList.remove("changing");
          fading = false;
        });
      }
    }, quiet.matches ? 0 : 280);
  }
  function showTitle() {
    game = null;
    victory = 0;
    setMode("title");
    Theatre.compose("title");
    Music.dim(false);
  }
  function showEnding() {
    game = null;
    victory = 0;
    setMode("end");
    Theatre.compose("end");
    Music.dim(false);
  }
  function startLevel(index) {
    game = new Clock(clamp(index, 0, levels.length - 1));
    victory = 0;
    acc = 0;
    effect = { reverse: false, trail: [], pulse: 1, victory: 0 };
    if (folio.open) folio.close();
    setMode("play");
    Theatre.compose("play", game);
    Music.dim(false);
    renderHud();
  }
  function begin() {
    Music.unlock();
    if (folio.open || fading) return;
    if (mode === "end") return fade(showTitle);
    const pending = cleared.findIndex(done => !done);
    fade(() => startLevel(pending === -1 ? 0 : pending));
  }
  function finishRound() {
    if (!game || victory) return;
    const before = game.tapes.length;
    const round = game.round;
    game.finish();
    effect.pulse = 1;
    effect.reverse = false;
    if (game.tapes.length > before) {
      say("你留下了一道回声");
      Music.bell(true);
    } else if (game.round === round) say("这一轮没有留下足迹");
  }
  function rewindBy(ticks) {
    if (!game || victory || ticks <= 0 || game.tick <= 0) return;
    const from = Math.max(0, game.tick - ticks);
    const frames = game.frames.slice(from, game.tick + 1);
    const stride = Math.max(1, Math.ceil(frames.length / 8));
    effect.trail = frames.filter((_, i) => i % stride === 0).map(frame => frame.me);
    effect.reverse = true;
    game.rewind(game.tick - from);
    queue.jump = queue.strike = queue.finish = false;
    Music.whoosh();
  }
  function readInput() {
    let move = 0;
    if (held.has("left")) move -= 1;
    if (held.has("right")) move += 1;
    const jump = queue.jump;
    const strike = queue.strike;
    queue.jump = queue.strike = false;
    return { move, jump, strike };
  }
  function onTick() {
    const heard = game.now.strikes.some(when => when === game.tick);
    if (heard) Music.bell();
    if (game.tick > 0 && game.tick % RATE === 0) Music.tock(game.tick >= END - 3 * RATE);
    const me = game.now.me;
    const previous = game.frames[game.tick - 1].me;
    if (me.ground && Math.abs(me.vx) > 1 && Math.floor(me.gait / 1.7) !== Math.floor(previous.gait / 1.7)) {
      Music.step();
    }
  }
  function update(dt) {
    clock += dt;
    if (clock > noticeUntil && byId("notice").textContent) byId("notice").textContent = "";
    if (mode === "play" && game && !folio.open && !victory && !seeking) {
      if (queue.finish) {
        queue.finish = false;
        finishRound();
      } else if (held.has("back")) {
        rewindBy(Math.max(1, Math.round(dt * 220)));
      } else {
        effect.reverse = false;
        acc += dt;
        let guard = 5;
        while (acc >= 1 / 60 && guard-- > 0) {
          acc -= 1 / 60;
          const before = game.tick;
          game.step(readInput());
          if (game.tick !== before) onTick();
          if (game.now.won) {
            victory = 0.001;
            Music.chord();
            break;
          }
          if (game.tick >= END) {
            finishRound();
            break;
          }
        }
      }
    } else if (victory) {
      victory = Math.min(1.15, victory + dt * (quiet.matches ? 1.7 : 0.42));
      if (victory >= 1 && !fading) {
        const index = game.index;
        cleared[index] = true;
        progress = Math.max(progress, Math.min(levels.length - 1, index + 1));
        save();
        if (index === levels.length - 1) fade(showEnding);
        else fade(() => startLevel(index + 1));
      }
    } else if (mode !== "play") {
      const mark = Math.floor(clock / 12);
      if (mark !== chimeMark) {
        if (chimeMark >= 0) Music.bell(true);
        chimeMark = mark;
      }
    }
    if (effect.pulse > 0) effect.pulse = Math.max(0, effect.pulse - dt * 0.65);
    effect.victory = victory;
    Theatre.paint(mode === "play" ? game : null, clock, effect);
    if (mode === "play" && game) {
      renderHud();
      drawScore();
    }
    Music.schedule(mode === "end" ? 3 : mode === "play" && game ? game.tapes.length : 0);
  }

  function renderHud() {
    const left = Math.max(0, 12 - Math.floor(game.tick / RATE));
    byId("seconds").textContent = String(left);
    byId("arc").style.strokeDashoffset = String(game.tick);
    const dial = byId("dial");
    dial.classList.toggle("late", left <= 3 && !effect.reverse);
    dial.classList.toggle("back", effect.reverse);
    byId("roman").textContent = romans[game.index];
    byId("chapterName").textContent = game.level.name;
    byId("goal").textContent = game.level.goal || (game.index === 0 ? "" : "打开门，走过去");
    byId("round").textContent = `第 ${game.round} 轮`;
    const count = game.tapes.length;
    byId("echoCount").lastElementChild.textContent = count ? `回声 ${count}` : "回声";
    byId("ring").classList.toggle("ready", game.level.bells.some(bell => nearBell(game.now.me, bell)));
    if (!seeking) {
      seek.max = String(Math.max(game.tick, 1));
      seek.value = String(game.tick);
    }
    document.querySelectorAll("[data-key]").forEach(button => {
      button.classList.toggle("held", held.has(button.dataset.key));
    });
  }
  function drawScore() {
    const rect = score.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (score.width !== width || score.height !== height) {
      score.width = width;
      score.height = height;
    }
    const context = pen;
    context.clearRect(0, 0, width, height);
    context.strokeStyle = "#e7d7b15c";
    context.lineWidth = dpr;
    context.beginPath();
    context.moveTo(0, height * 0.72);
    context.lineTo(width, height * 0.72);
    context.stroke();
    for (let second = 0; second <= 12; second++) {
      const x = second / 12 * width;
      context.fillStyle = second % 3 === 0 ? "#f0d7a2" : "#f0d7a266";
      context.fillRect(x, height * 0.58, Math.max(1, dpr), second % 3 === 0 ? height * 0.28 : height * 0.16);
    }
    const plot = (poses, offset, color) => {
      context.beginPath();
      context.strokeStyle = color;
      context.lineWidth = 1.6 * dpr;
      let drawing = false;
      poses.forEach((pose, i) => {
        const tick = i + offset;
        if (tick < 0 || tick > END) {
          drawing = false;
          return;
        }
        const x = tick / END * width;
        const y = height * 0.78 - (pose.x / 1440) * height * 0.56;
        if (!drawing) context.moveTo(x, y);
        else context.lineTo(x, y);
        drawing = true;
      });
      context.stroke();
    };
    game.tapes.forEach((tape, i) => plot(tape.poses, tape.offset, Theatre.voices[i]));
    plot(game.frames.map(frame => frame.me), 0, "#fff6df");
    const head = game.tick / END * width;
    context.fillStyle = "#fff1c8";
    context.beginPath();
    context.moveTo(head, 1);
    context.lineTo(head - 4 * dpr, height);
    context.lineTo(head + 4 * dpr, height);
    context.fill();
  }

  function icon(name) {
    return `<svg class="icon"><use href="#i-${name}"/></svg>`;
  }
  function buildChapters() {
    const root = byId("chapters");
    root.replaceChildren();
    levels.forEach((level, i) => {
      const button = document.createElement("button");
      button.className = "row";
      button.type = "button";
      button.disabled = i > progress;
      button.innerHTML = `<span class="numeral">${romans[i]}</span><span>${level.name}</span>${
        cleared[i] ? icon("done") : i > progress ? icon("lock") : ""
      }`;
      button.addEventListener("click", () => {
        folio.close();
        fade(() => startLevel(i));
      });
      root.append(button);
    });
  }
  function offsetLabel(offset) {
    if (offset === null) return "不播放";
    if (!offset) return "原时";
    const seconds = (Math.abs(offset) / RATE).toFixed(2);
    return offset < 0 ? `提前 ${seconds}` : `延后 ${seconds}`;
  }
  function drawMini(canvas, tape, offset, color, hidden) {
    const width = 360;
    const height = 24;
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, width, height);
    context.globalAlpha = hidden ? 0.28 : 0.95;
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.beginPath();
    let drawing = false;
    tape.poses.forEach((pose, i) => {
      const tick = i + (offset || 0);
      if (tick < 0 || tick > END) {
        drawing = false;
        return;
      }
      const x = tick / END * width;
      const y = height * 0.78 - (pose.x / 1440) * 14;
      if (!drawing) context.moveTo(x, y);
      else context.lineTo(x, y);
      drawing = true;
    });
    context.stroke();
  }
  function buildEditor() {
    draft = game ? game.tapes.map(tape => tape.offset) : [];
    renderVoices();
  }
  function renderVoices() {
    const root = byId("voices");
    root.replaceChildren();
    byId("apply").disabled = !game || !game.tapes.length;
    if (!game || !game.tapes.length) {
      const empty = document.createElement("p");
      empty.className = "prose";
      empty.textContent = "还没有回声。先走完一轮，钟声会把它留下来。";
      root.append(empty);
      return;
    }
    game.tapes.forEach((tape, i) => root.append(voiceRow(tape, i)));
  }
  function voiceRow(tape, i) {
    const row = document.createElement("div");
    row.className = "voice";
    if (draft[i] === null) row.classList.add("off");
    const name = document.createElement("strong");
    name.textContent = `回声 ${i + 1}`;
    name.style.color = Theatre.voices[i];
    const output = document.createElement("output");
    output.textContent = offsetLabel(draft[i]);
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.disabled = draft[i] === null;
    minus.addEventListener("click", () => shift(i, -15));
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.disabled = draft[i] === null;
    plus.addEventListener("click", () => shift(i, 15));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.textContent = draft[i] === null ? "恢复" : "不播放";
    remove.addEventListener("click", () => {
      draft[i] = draft[i] === null ? 0 : null;
      renderVoices();
    });
    const mini = document.createElement("canvas");
    row.append(name, minus, output, plus, remove, mini);
    drawMini(mini, tape, draft[i], Theatre.voices[i], draft[i] === null);
    return row;
  }
  function shift(i, delta) {
    if (draft[i] === null) return;
    draft[i] = clamp(draft[i] + delta, -END, END);
    renderVoices();
  }
  function openFolio(next) {
    page = next;
    held.clear();
    acc = 0;
    for (const id of ["chapters", "break", "manual", "editor"]) byId(id).hidden = id !== next;
    byId("heading").textContent = { chapters: "章节", break: "暂停", manual: "操作说明", editor: "编排回声" }[next];
    if (next === "chapters") buildChapters();
    if (next === "editor") buildEditor();
    if (next === "break" && game) {
      byId("hint").querySelector("p").textContent = game.level.hint;
      byId("arrange").disabled = game.tapes.length === 0;
    }
    if (!folio.open) folio.showModal();
    Music.dim(true);
  }
  function paintSound() {
    byId("sound").querySelector("use").setAttribute("href", muted ? "#i-mute" : "#i-sound");
    byId("sound").setAttribute("aria-label", muted ? "打开声音" : "关闭声音");
    byId("sound").title = muted ? "打开声音" : "关闭声音";
  }
  function toggleMute() {
    muted = !muted;
    save();
    if (!muted) Music.unlock();
    Music.mute(muted);
    paintSound();
  }
  function press(name) {
    held.add(name);
    if (name === "jump" || name === "strike" || name === "finish") queue[name] = true;
  }

  byId("enter").addEventListener("click", begin);
  byId("select").addEventListener("click", () => openFolio("chapters"));
  byId("guide").addEventListener("click", () => openFolio("manual"));
  byId("pause").addEventListener("click", () => openFolio("break"));
  byId("sound").addEventListener("click", toggleMute);
  byId("expand").addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { /* Fullscreen can be refused by the browser. */ }
  });
  document.addEventListener("fullscreenchange", () => {
    const on = !!document.fullscreenElement;
    byId("expand").querySelector("use").setAttribute("href", on ? "#i-small" : "#i-full");
    byId("expand").setAttribute("aria-label", on ? "退出全屏" : "全屏");
    byId("expand").title = on ? "退出全屏" : "全屏";
  });
  byId("close").addEventListener("click", () => {
    if ((page === "editor" || page === "manual") && mode === "play") openFolio("break");
    else folio.close();
  });
  byId("resume").addEventListener("click", () => folio.close());
  byId("arrange").addEventListener("click", () => openFolio("editor"));
  byId("echoCount").addEventListener("click", () => { if (mode === "play") openFolio("editor"); });
  byId("retry").addEventListener("click", () => {
    game.restart();
    victory = 0;
    effect.pulse = 1;
    folio.close();
    say("这一轮重新开始");
  });
  byId("reset").addEventListener("click", () => {
    const index = game.index;
    folio.close();
    startLevel(index);
    say("本章已重置");
  });
  byId("explain").addEventListener("click", () => openFolio("manual"));
  byId("gotIt").addEventListener("click", () => {
    if (mode === "play") openFolio("break");
    else folio.close();
  });
  byId("home").addEventListener("click", () => {
    folio.close();
    fade(showTitle);
  });
  byId("apply").addEventListener("click", () => {
    if (!game) return;
    game.arrange(draft);
    effect.pulse = 1;
    folio.close();
    say("回声已重新排好");
  });
  folio.addEventListener("cancel", event => {
    event.preventDefault();
    if ((page === "editor" || page === "manual") && mode === "play") openFolio("break");
    else folio.close();
  });
  folio.addEventListener("close", () => { if (mode === "play") Music.dim(false); });
  seek.addEventListener("pointerdown", () => { seeking = true; });
  seek.addEventListener("input", () => {
    if (!game || mode !== "play") return;
    const target = Number(seek.value);
    if (target < game.tick) rewindBy(game.tick - target);
  });
  addEventListener("pointerup", () => { seeking = false; });
  seek.addEventListener("keydown", event => {
    if (event.key.startsWith("Arrow")) event.preventDefault();
  });
  document.querySelectorAll("[data-key]").forEach(button => {
    button.addEventListener("pointerdown", event => {
      if (mode !== "play" || folio.open) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      press(button.dataset.key);
    });
    const release = () => held.delete(button.dataset.key);
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
  });
  addEventListener("keydown", event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    if (event.key === "Escape") {
      if (!folio.open && mode === "play") openFolio("break");
      return;
    }
    if ((event.key === "m" || event.key === "M") && !folio.open) {
      toggleMute();
      return;
    }
    if (mode !== "play" || folio.open) {
      if (event.key === "Enter" && !folio.open) begin();
      return;
    }
    const name = controlKeys[event.key];
    if (!name) return;
    if (event.repeat && name !== "left" && name !== "right" && name !== "back") return;
    event.preventDefault();
    press(name);
  });
  addEventListener("keyup", event => {
    const name = controlKeys[event.key];
    if (name) held.delete(name);
  });
  addEventListener("blur", () => held.clear());
  addEventListener("pointerdown", () => Music.unlock());
  document.addEventListener("visibilitychange", () => {
    Music.volume();
    if (document.hidden && mode === "play" && !folio.open) openFolio("break");
  });
  let resizeTimer = 0;
  addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (mode === "play" && game) Theatre.compose("play", game);
      else Theatre.compose(mode === "end" ? "end" : "title");
    }, 140);
  });

  addEventListener("error", event => {
    document.documentElement.dataset.boot = event.message || "脚本错误";
  });
  load();
  Music.mute(muted);
  paintSound();
  setMode("title");
  Theatre.compose("title");
  Theatre.paint(null, 0);
  document.documentElement.dataset.ready = "1";
  requestAnimationFrame(function frame(now) {
    if (!last) last = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    requestAnimationFrame(frame);
  });

  return { startLevel, begin };
})();
