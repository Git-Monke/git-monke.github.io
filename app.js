/* Jacob Velasquez — full-window themed deck controller.
   Vanilla JS, zero dependencies. Intro runs in intro.js (from Churn, MIT). */
(function () {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceQuery = matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = reduceQuery.matches;
  reduceQuery.addEventListener("change", (e) => { reduce = e.matches; });

  const screens = Array.from(document.querySelectorAll(".screen"));
  const N = screens.length;
  const sideLinks = Array.from(document.querySelectorAll(".side-link"));
  const navPrev = document.getElementById("nav-prev");
  const navPrevLabel = navPrev.querySelector("[data-prev-label]");
  const navNext = document.getElementById("nav-next");
  const navNextLabel = navNext.querySelector("[data-next-label]");
  const navNextIcon = navNext.querySelector(".icon use");
  const metaTheme = document.getElementById("meta-theme-color");

  const THEME_BG = {
    personal: "#14110f", churn: "#14110f", goyt: "#080a0c",
    task: "#faf8f5", ray: "#181e22", gold: "#0f0d09",
  };

  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  async function waitWhilePaused(token, state) {
    while (state.paused && token === state.token) await sleep(90);
  }

  /* =====================================================================
     Screen state & navigation
     ===================================================================== */
  let current = 0;
  let navLockUntil = 0;
  let heroToken = 0;

  function screenIndexFromHash() {
    const h = location.hash.replace(/^#/, "");
    if (!h) return 0;
    const i = screens.findIndex((s) => s.dataset.hash === h || s.id === h);
    return i >= 0 ? i : 0;
  }

  function setNavContent(btn, labelEl, newText, iconUse, newHref, animate) {
    const inner = btn.querySelector(".nav-arrow-swap");
    const curHref = iconUse ? iconUse.getAttribute("href") : null;
    if (labelEl.textContent === newText && curHref === newHref) return;
    const applyText = () => {
      labelEl.textContent = newText;
      if (iconUse && newHref) iconUse.setAttribute("href", newHref);
    };
    if (!animate || reduce || !inner || typeof inner.animate !== "function") {
      applyText();
      return;
    }
    const tok = (btn._swapTok = (btn._swapTok || 0) + 1);
    if (btn._swapAnim) btn._swapAnim.cancel();
    btn.classList.remove("is-pressed");
    void btn.offsetWidth;
    btn.classList.add("is-pressed");
    const out = inner.animate(
      [{ opacity: 1, transform: "translateY(0px)" }, { opacity: 0, transform: "translateY(-11px)" }],
      { duration: 200, easing: "cubic-bezier(.3, 0, .7, 1)", fill: "forwards" }
    );
    btn._swapAnim = out;
    out.onfinish = () => {
      if (btn._swapTok !== tok) return;
      out.cancel();
      applyText();
      btn._swapAnim = inner.animate(
        [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0px)" }],
        { duration: 300, easing: "cubic-bezier(.2, .8, .2, 1)" }
      );
    };
  }

  function updateChrome(animate = true) {
    const s = screens[current];
    body.dataset.theme = s.dataset.theme;
    if (metaTheme) metaTheme.setAttribute("content", THEME_BG[s.dataset.theme] || "#14110f");

    sideLinks.forEach((btn, i) => {
      const active = i === current;
      btn.classList.toggle("is-active", active);
      if (active) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
    scheduleProximity();

    const titleName = s.dataset.label;
    document.title = current === 0 ? "Jacob Velasquez — Software Engineer" : `${titleName} · Jacob Velasquez`;

    if (current === 0) {
      navPrev.hidden = true;
      setNavContent(navPrev, navPrevLabel, "go back", navPrev.querySelector(".icon use"), "#i-chevron-up", false);
    } else {
      navPrev.hidden = false;
      setNavContent(navPrev, navPrevLabel, "go back to " + screens[current - 1].dataset.dest, navPrev.querySelector(".icon use"), "#i-chevron-up", animate);
    }

    if (current < N - 1) {
      setNavContent(navNext, navNextLabel, "go down to " + screens[current + 1].dataset.dest, navNextIcon, "#i-chevron-down", animate);
    } else {
      setNavContent(navNext, navNextLabel, "go back to about me", navNextIcon, "#i-chevron-up", animate);
    }

    if (location.hash !== "#" + s.dataset.hash && location.hash !== "") {
      try { history.replaceState(null, "", "#" + s.dataset.hash); } catch (_) {}
    }
  }

  function clearRing(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll(".is-ringed").forEach((el) => el.classList.remove("is-ringed"));
  }

  async function pulseRing(el, delayMs, tokenObj) {
    if (!el || reduce) return;
    if (delayMs) await sleep(delayMs);
    if (tokenObj && tokenObj.cancelled) return;
    el.classList.add("is-ringed");
    await sleep(1500);
    el.classList.remove("is-ringed");
  }

  function playAboutSequence() {
    const myToken = ++heroToken;
    const lines = Array.from(document.querySelectorAll("#screen-about [data-hero-beat]"));
    lines.forEach((el) => el.classList.remove("is-in"));
    clearRing(navNext);
    if (reduce || root.classList.contains("no-intro")) {
      lines.forEach((el) => el.classList.add("is-in"));
      return;
    }
    (async () => {
      await sleep(360);
      for (const line of lines) {
        if (myToken !== heroToken || current !== 0) return;
        line.classList.add("is-in");
        await sleep(680);
      }
      if (myToken !== heroToken || current !== 0) return;
      pulseRing(navNext, 120, { get cancelled() { return myToken !== heroToken; } });
    })();
  }

  function pitchArrivalRitual(screen) {
    const btn = screen.querySelector("[data-learn-more]");
    if (btn && !reduce && !root.classList.contains("intro-playing")) {
      const myScreen = screen;
      setTimeout(() => {
        if (current !== Number(myScreen.dataset.screen)) return;
        if (!myScreen.querySelector("[data-pitch]").hidden) pulseRing(btn, 650);
      }, 60);
    }
  }

  function goTo(index, opts = {}) {
    index = Math.max(0, Math.min(N - 1, index));
    const dir = opts.dir || (index >= current ? 1 : -1);
    if (index === current && !opts.force) {
      stopWalkOnScreen(screens[index]);
      closeDrawer();
      return;
    }

    // Stop any running walkthrough cleanly on the screen we are leaving (or jumping to).
    screens.forEach((s) => stopWalkOnScreen(s));
    heroToken++;

    const prevScreen = screens[current];
    const nextScreen = screens[index];

    prevScreen.classList.remove("is-active");
    prevScreen.classList.toggle("dir-prev", dir < 0);
    prevScreen.setAttribute("inert", "");
    prevScreen.setAttribute("aria-hidden", "true");

    nextScreen.classList.toggle("dir-prev", dir < 0);
    nextScreen.classList.add("is-active");
    nextScreen.removeAttribute("inert");
    nextScreen.setAttribute("aria-hidden", "false");

    const scroller = nextScreen.querySelector(".screen-scroll");
    if (scroller) scroller.scrollTop = 0;

    current = index;
    updateChrome();
    if (opts.pushHash !== false) {
      try { history.replaceState(null, "", "#" + nextScreen.dataset.hash); } catch (_) {}
    }
    closeDrawer();

    if (index === 0) {
      // Re-play About me lines only if intro isn't playing and user arrived by navigating (not initial page load).
      if (opts.animateHero) playAboutSequence();
      else document.querySelectorAll("#screen-about [data-hero-beat]").forEach((el) => el.classList.add("is-in"));
    } else if (!root.classList.contains("intro-playing")) {
      pitchArrivalRitual(nextScreen);
    }
  }

  // Wire sidebar, brand, and inline data-go buttons.
  document.querySelectorAll("[data-go]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      goTo(parseInt(el.dataset.go, 10), { animateHero: true });
      // Pointer clicks must not leave sticky focus on rail buttons (keeps labels pinned / steals Space).
      if (e.detail > 0 && el.classList.contains("side-link")) el.blur();
    });
  });

  navPrev.addEventListener("click", () => {
    if (current > 0) goTo(current - 1, { dir: -1, animateHero: true });
  });

  navNext.addEventListener("click", () => {
    const target = current < N - 1 ? current + 1 : 0;
    goTo(target, { dir: target === 0 ? -1 : 1, animateHero: target === 0 });
  });

  /* =====================================================================
     Mobile drawer
     ===================================================================== */
  const sidebar = document.getElementById("sidebar");
  const menuBtn = document.getElementById("menu-btn");
  const sidebarClose = document.getElementById("sidebar-close");
  const backdrop = document.getElementById("sidebar-backdrop");

  function openDrawer(keyboard) {
    sidebar.classList.add("open");
    backdrop.hidden = false;
    menuBtn.setAttribute("aria-expanded", "true");
    menuBtn.setAttribute("aria-label", "Close section menu");
    if (keyboard && sidebarClose) sidebarClose.focus({ preventScroll: true });
  }
  function closeDrawer() {
    if (!sidebar.classList.contains("open")) return;
    sidebar.classList.remove("open");
    backdrop.hidden = true;
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open section menu");
  }
  menuBtn.addEventListener("click", (e) => {
    if (sidebar.classList.contains("open")) closeDrawer();
    else openDrawer(e.detail === 0);
  });
  if (sidebarClose) sidebarClose.addEventListener("click", closeDrawer);
  backdrop.addEventListener("click", closeDrawer);

  /* =====================================================================
     Pointer proximity: rail reveals + named arrows respond near cursor
     ===================================================================== */
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const railLinks = sideLinks.map((btn) => ({
    btn,
    name: btn.querySelector(".side-name"),
    dot: btn.querySelector(".side-dot"),
    active: btn.classList.contains("is-active"),
  }));
  let px = -9999, py = -9999, proxRaf = 0;

  function smooth01(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }

  function applyProximity() {
    proxRaf = 0;
    if (px < -100) {
      railLinks.forEach((item) => {
        const isActive = item.btn.classList.contains("is-active");
        item.btn.style.setProperty("--label-o", "0");
        item.btn.style.setProperty("--label-x", "4px");
        item.btn.style.setProperty("--dot-x", (isActive ? 6 : -10) + "px");
        item.btn.style.setProperty("--dot-o", isActive ? "0.9" : "0.22");
        item.btn.style.setProperty("--dot-s", isActive ? "1.3" : "1");
      });
      [navPrev, navNext].forEach((b) => {
        b.style.setProperty("--nav-o", "");
        b.style.setProperty("--nav-s", "");
      });
      sidebar.classList.remove("rail-awake");
      return;
    }

    const inLeftZone = px <= 150 && py > 40 && py < innerHeight - 40;
    const overRail = sidebar.matches(":hover") && px < 250;
    const awake = inLeftZone || overRail;
    sidebar.classList.toggle("rail-awake", awake);

    railLinks.forEach((item) => {
      const r = item.btn.getBoundingClientRect();
      const cx = r.left + 18, cy = r.top + r.height / 2;
      const d = Math.hypot((px - cx) * 0.85, py - cy);
      const hovered = item.btn.matches(":hover") ? 1 : 0;
      const p = Math.max(hovered, smooth01(1 - d / 170));
      const isActive = item.btn.classList.contains("is-active");
      item.btn.style.setProperty("--dot-x", (isActive ? 6 : -10) + "px");
      item.btn.style.setProperty("--dot-s", isActive ? (1.15 + 0.2 * p).toFixed(3) : (1 + 0.32 * p).toFixed(3));
      item.btn.style.setProperty("--dot-o", isActive ? "0.95" : (0.22 + 0.65 * p).toFixed(3));
      if (awake || p > 0.2) {
        item.btn.style.setProperty("--label-o", (awake ? 0.42 + 0.58 * p : Math.min(1, p * 1.35)).toFixed(3));
        item.btn.style.setProperty("--label-x", (4 + 22 * p).toFixed(2) + "px");
      } else {
        item.btn.style.setProperty("--label-o", "0");
        item.btn.style.setProperty("--label-x", "4px");
      }
    });

    [navPrev, navNext].forEach((b) => {
      if (b.hidden) return;
      const r = b.getBoundingClientRect();
      const d = Math.hypot(px - (r.left + r.width / 2), py - (r.top + r.height / 2));
      const p = b.matches(":hover") ? 1 : smooth01(1 - d / 185);
      b.style.setProperty("--nav-o", (0.64 + 0.36 * p).toFixed(3));
      b.style.setProperty("--nav-s", (1 + 0.12 * p).toFixed(4));
    });
  }

  function scheduleProximity() {
    if (!proxRaf) proxRaf = requestAnimationFrame(applyProximity);
  }

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    px = e.clientX; py = e.clientY;
    scheduleProximity();
  }, { passive: true });
  document.addEventListener("mouseleave", () => { px = -9999; py = -9999; scheduleProximity(); });
  window.addEventListener("blur", () => { px = -9999; py = -9999; scheduleProximity(); });
  finePointer.addEventListener("change", scheduleProximity);

  /* =====================================================================
     Walkthrough engine — serial beats, token-cancelled, manual override
     ===================================================================== */
  const CHAPTERS = ["Inspiration", "Design philosophy", "Result"];

  function initWalkthrough(screen) {
    const walkEl = screen.querySelector("[data-walk]");
    if (!walkEl) return null;

    const pitchEl = screen.querySelector("[data-pitch]");
    const panels = Array.from(walkEl.querySelectorAll("[data-wpanel]"));
    const stepBtns = Array.from(walkEl.querySelectorAll("[data-wstep-btn]"));
    const prevBtn = walkEl.querySelector("[data-walk-prev]");
    const nextBtn = walkEl.querySelector("[data-walk-next]");
    const nextText = walkEl.querySelector("[data-next-text]");
    const toggleBtn = walkEl.querySelector("[data-walk-toggle]");
    const stateLabel = walkEl.querySelector("[data-walk-state]");

    const state = {
      active: false,
      step: 0,
      paused: false,
      auto: true,     // auto-advance between stages until user drives manually or reaches Result
      token: 0,
      playingBeats: false,
    };

    function syncControls() {
      prevBtn.disabled = state.step === 0;
      nextText.textContent = state.step < 2 ? "Next: " + CHAPTERS[state.step + 1] : "Back to pitch";
      stepBtns.forEach((b, i) => {
        b.setAttribute("aria-selected", i === state.step ? "true" : "false");
      });
      toggleBtn.innerHTML = state.paused
        ? '<svg class="icon" aria-hidden="true"><use href="#i-play"/></svg><span>Play</span>'
        : '<svg class="icon" aria-hidden="true"><use href="#i-pause"/></svg><span>Pause</span>';
      if (state.paused || !state.auto) stateLabel.textContent = state.paused ? "Paused · manual" : "Manual control";
      else stateLabel.textContent = "Guided tour";
    }

    function groupBeats(panel) {
      const all = Array.from(panel.querySelectorAll("[data-wbeat]"));
      const groups = [];
      const byKey = new Map();
      for (const el of all) {
        const key = el.dataset.beatKey;
        if (!key) { groups.push([el]); continue; }
        if (byKey.has(key)) byKey.get(key).push(el);
        else {
          const g = [el];
          byKey.set(key, g);
          groups.push(g);
        }
      }
      return groups;
    }

    function estimateHoldMs(panel) {
      let words = 0;
      panel.querySelectorAll("[data-wbeat]").forEach((el) => {
        // Don't double count companion boxes (aria-hidden region highlights).
        if (el.getAttribute("aria-hidden") === "true") return;
        words += (el.textContent || "").trim().split(/\s+/).filter(Boolean).length;
      });
      return Math.min(6800, Math.max(3200, words * 230));
    }

    async function sleepChecked(ms, token) {
      const start = performance.now();
      while (performance.now() - start < ms) {
        if (token !== state.token || !state.active) return false;
        await sleep(50);
      }
      return token === state.token && state.active;
    }

    async function runStage(step) {
      const token = ++state.token;
      state.step = step;
      state.playingBeats = true;

      panels.forEach((p, i) => {
        p.hidden = i !== step;
        p.querySelectorAll(".w-in").forEach((el) => el.classList.remove("w-in"));
      });
      syncControls();

      const panel = panels[step];
      const groups = groupBeats(panel);

      for (const group of groups) {
        // If paused, wait before starting the next beat (current beat finishes smoothly).
        await waitWhilePaused(token, state);
        if (token !== state.token || !state.active) return;

        if (reduce) {
          group.forEach((el) => el.classList.add("w-in"));
          continue;
        }
        group.forEach((el) => el.classList.add("w-in"));
        // Let beat's entrance finish before starting the next one.
        if (!(await sleepChecked(740, token))) return;
      }

      state.playingBeats = false;
      if (token !== state.token || !state.active) return;
      syncControls();

      if (step < 2 && state.auto && !state.paused && !reduce) {
        const hold = estimateHoldMs(panel);
        if (!(await sleepChecked(hold, token))) return;
        await waitWhilePaused(token, state);
        if (token !== state.token || !state.active || !state.auto || state.paused) return;
        runStage(step + 1);
      }
    }

    function openWalk() {
      stopWalkOnScreen(screen); // bump token & reset any prior run
      state.active = true;
      state.paused = reduce ? true : false;
      state.auto = !reduce;
      pitchEl.hidden = true;
      pitchEl.setAttribute("inert", "");
      walkEl.hidden = false;
      walkEl.removeAttribute("inert");
      const scroller = screen.querySelector(".screen-scroll");
      if (scroller) scroller.scrollTop = 0;
      runStage(0);
    }

    function exitWalk() {
      if (!state.active) return;
      state.active = false;
      state.token++;
      pitchEl.hidden = false;
      pitchEl.removeAttribute("inert");
      walkEl.hidden = true;
      walkEl.setAttribute("inert", "");
      panels.forEach((p) => p.querySelectorAll(".w-in").forEach((el) => el.classList.remove("w-in")));
      const lm = screen.querySelector("[data-learn-more]");
      if (lm && document.activeElement && walkEl.contains(document.activeElement)) {
        lm.focus({ preventScroll: true });
      }
    }

    screen._walkExit = exitWalk;
    screen._stopWalk = () => {
      state.token++;
      if (state.active || !walkEl.hidden) exitWalk();
    };

    stepBtns.forEach((b) => {
      b.addEventListener("click", () => {
        if (!state.active) return;
        state.auto = false; // visitor chose a chapter — don't yank them away
        state.paused = reduce ? true : false;
        runStage(parseInt(b.dataset.wstepBtn, 10));
      });
    });

    prevBtn.addEventListener("click", () => {
      if (!state.active || state.step === 0) return;
      state.auto = false;
      state.paused = reduce ? true : false;
      runStage(state.step - 1);
    });

    nextBtn.addEventListener("click", () => {
      if (!state.active) return;
      if (state.step >= 2) { exitWalk(); return; }
      state.auto = false;
      state.paused = reduce ? true : false;
      runStage(state.step + 1);
    });

    toggleBtn.addEventListener("click", () => {
      if (!state.active) return;
      if (reduce) {
        // Reduced motion never auto-plays; button advances chapters manually.
        if (state.step < 2) runStage(state.step + 1);
        else exitWalk();
        return;
      }
      if (state.paused) {
        state.paused = false;
        state.auto = true;
        syncControls();
        // If beats finished while paused and auto was off, resume auto-advance from current stage.
        if (!state.playingBeats && state.step < 2) {
          const token = state.token;
          sleepChecked(estimateHoldMs(panels[state.step]) * 0.6, token).then((ok) => {
            if (ok && !state.paused && state.auto && state.step < 2) runStage(state.step + 1);
          });
        } else if (!state.playingBeats && state.step === 2) {
          // Stay on Result; user can click Next / Replay.
        }
      } else {
        state.paused = true;
        state.auto = false;
        syncControls();
      }
    });

    walkEl.querySelectorAll("[data-walk-exit]").forEach((b) => b.addEventListener("click", exitWalk));
    screen.querySelectorAll("[data-learn-more]").forEach((b) => b.addEventListener("click", openWalk));

    screen._walkNext = () => { if (state.active) nextBtn.click(); return state.active; };
    screen._walkPrev = () => { if (state.active) prevBtn.click(); return state.active; };
    screen._walkToggle = () => { if (state.active) toggleBtn.click(); return state.active; };
    screen._walkActive = () => state.active;
    screen._walkState = state;
  }


  function initChurnStory(screen) {
    const storyEl = screen.querySelector("[data-story]");
    if (!storyEl) return;

    const pitchEl = screen.querySelector("[data-pitch]");
    const lmBtn = screen.querySelector("[data-learn-more]");
    const problemEl = storyEl.querySelector("[data-story-scene='0']");
    const buildEl = storyEl.querySelector("[data-story-build]");
    const copyWrap = storyEl.querySelector(".story-copy");
    const copyEl = storyEl.querySelector("[data-story-copy]");
    const bulbRow = storyEl.querySelector("[data-bulb-row]");
    const bulbBox = storyEl.querySelector("[data-bulb-box]");
    const bulbText = storyEl.querySelector("[data-bulb-text]");
    const pullZone = storyEl.querySelector("[data-pull-zone]");
    const whaleEl = storyEl.querySelector("[data-docker-whale]");
    const stackStage = storyEl.querySelector("[data-stack-stage]");
    const stackOuter = storyEl.querySelector("[data-stack-outer]");
    const churnBox = storyEl.querySelector("[data-churn-box]");
    const services = storyEl.querySelector("[data-churn-services]");
    const vpnBox = storyEl.querySelector("[data-vpn-box]");
    const vpnSet = storyEl.querySelector("[data-vpn-set]");
    const otherSet = storyEl.querySelector("[data-other-set]");
    const backendSlot = storyEl.querySelector("[data-backend-slot]");
    const backendBox = storyEl.querySelector("[data-backend-box]");
    const frontendsCol = storyEl.querySelector("[data-frontends-col]");
    const targetCards = Array.from(storyEl.querySelectorAll("[data-target]"));
    const churnInner = churnBox.querySelector(".churn-inner");
    const wiresSvg = storyEl.querySelector("[data-story-wires]");
    const soEl = storyEl.querySelector("[data-stack-outer]");
    if (wiresSvg.parentElement !== soEl) soEl.appendChild(wiresSvg);
    const finaleStage = storyEl.querySelector("[data-finale-stage]");
    const ytSlot = storyEl.querySelector("[data-yt-embed]");
    const backBtn = storyEl.querySelector("[data-story-back]");
    const toggleBtn = storyEl.querySelector("[data-story-toggle]");
    const toggleLabelEl = storyEl.querySelector("[data-toggle-label]");
    const toggleIconEl = storyEl.querySelector("[data-toggle-icon]");
    const nextBtn = storyEl.querySelector("[data-story-next]");
    const nextLabelEl = storyEl.querySelector("[data-next-label]");
    const replayBtn = storyEl.querySelector("[data-story-replay]");
    const progressEl = storyEl.querySelector("[data-story-progress]");
    const modeNoteEl = storyEl.querySelector("[data-story-mode]");

    const svcEls = {};
    storyEl.querySelectorAll("[data-svc]").forEach((el) => { svcEls[el.dataset.svc] = el; });
    const ALL_KEYS = ["prowlarr", "qbit", "gluetun", "sonarr", "radarr", "jellyfin"];
    const PULL_ORDER = ["prowlarr", "sonarr", "qbit", "radarr", "gluetun", "jellyfin"];
    ALL_KEYS.slice(0, 3).forEach((k) => vpnSet.appendChild(svcEls[k]));
    ALL_KEYS.slice(3).forEach((k) => otherSet.appendChild(svcEls[k]));

    const EASE = "cubic-bezier(.2, .8, .2, 1)";
    const st = { active: false, scene: 0, done: false, token: 0, steps: [], anims: [], timers: [], auto: false, paused: false, autoTick: 0, wheelAcc: 0, wheelReset: 0, wheelCool: 0, touchY: null, suppressClick: false };

    function sleepChecked(ms, token) {
      if (ms <= 0) return Promise.resolve(token === st.token && st.active);
      if (reduce) return Promise.resolve(token === st.token && st.active);
      return new Promise((resolve) => {
        const t0 = performance.now();
        const tick = () => {
          if (token !== st.token || !st.active) { resolve(false); return; }
          const left = ms - (performance.now() - t0);
          if (left <= 0) { resolve(true); return; }
          setTimeout(tick, Math.min(36, left));
        };
        tick();
      });
    }

    function later(ms, fn) {
      const id = setTimeout(() => {
        st.timers = st.timers.filter((x) => x !== id);
        fn();
      }, ms);
      st.timers.push(id);
    }

    function cancelAsync() {
      st.anims.forEach((a) => { try { a.cancel(); } catch (_) {} });
      st.anims = [];
      st.timers.forEach((id) => clearTimeout(id));
      st.timers = [];
    }

    function runAnim(el, frames, opts) {
      const a = el.animate(frames, opts);
      st.anims.push(a);
      return a;
    }

    const SVG_NS = "http://www.w3.org/2000/svg";
    function svgEl(tag, attrs) {
      const el = document.createElementNS(SVG_NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      return el;
    }

    const frameSvg = svgEl("svg", { class: "churn-draw-frame", "aria-hidden": "true" });
    const frameRect = svgEl("rect", { pathLength: "1000", fill: "none" });
    frameSvg.appendChild(frameRect);
    churnBox.appendChild(frameSvg);

    function roundedPath(pts, r = 10) {
      if (pts.length < 2) return "";
      let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 1; i < pts.length - 1; i++) {
        const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
        const d1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
        const d2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1;
        const rr = Math.min(r, d1 * 0.42, d2 * 0.42);
        const ax = p1[0] - ((p1[0] - p0[0]) / d1) * rr, ay = p1[1] - ((p1[1] - p0[1]) / d1) * rr;
        const bx = p1[0] + ((p2[0] - p1[0]) / d2) * rr, by = p1[1] + ((p2[1] - p1[1]) / d2) * rr;
        d += ` L ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
      }
      const last = pts[pts.length - 1];
      d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
      return d;
    }

    function ensureWireBox() {
      const o = wiresSvg.getBoundingClientRect();
      wiresSvg.setAttribute("viewBox", `0 0 ${Math.round(o.width)} ${Math.round(o.height)}`);
      return o;
    }

    function isMob() {
      return window.innerWidth <= 760;
    }

    // Animate a path's stroke-dashoffset from 1 to 0 with WAAPI; commit inline final on finish.
    // Builds one squared-with-rounded-corners polyline + arrowhead tucked into the tip; returns Promise when drawn.
    // Local coordinate rect relative to wiresSvg (immune to any shared translateX on stackOuter).
    function localRect(el, o) {
      const prevT = el.style.transform;
      el.style.transform = "none";
      const r = el.getBoundingClientRect();
      el.style.transform = prevT;
      return { left: r.left - o.left, right: r.right - o.left, top: r.top - o.top, bottom: r.bottom - o.top, width: r.width, height: r.height, cx: r.left + r.width / 2 - o.left, cy: r.top + r.height / 2 - o.top };
    }

    // ---- Standardized story motion tokens (mirror CSS --s-snap / --s-enter) ----
    function makeEase(x1, y1, x2, y2) {
      const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
      const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
      const sx = (t) => ((ax * t + bx) * t + cx) * t;
      const sy = (t) => ((ay * t + by) * t + cy) * t;
      return (x) => {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        let t = x;
        for (let i = 0; i < 7; i++) {
          const err = sx(t) - x;
          if (Math.abs(err) < 1e-4) return sy(t);
          const d = (3 * ax * t + 2 * bx) * t + cx;
          t -= err / (Math.abs(d) > 1e-4 ? d : 1e-4);
        }
        return sy(Math.max(0, Math.min(1, t)));
      };
    }
    const EASE_SNAP = makeEase(0.2, 0.9, 0.25, 1);
    const EASE_ENTER = makeEase(0.2, 0.8, 0.2, 1);

    function animSleep(ms, tok) {
      return new Promise((resolve) => {
        const t0 = performance.now();
        const tick = () => {
          if (tok !== st.token || !st.active) return resolve(false);
          if (performance.now() - t0 >= ms) return resolve(true);
          setTimeout(tick, 14);
        };
        tick();
      });
    }

    function setDartD(dEl, tipX, tipY, angle) {
      const len = 9, half = 4.3;
      const c = Math.cos(angle), s = Math.sin(angle);
      const bx = tipX - c * len, by = tipY - s * len;
      const wx = s * half, wy = -c * half;
      dEl.setAttribute("d", `M ${tipX.toFixed(2)} ${tipY.toFixed(2)} L ${(bx + wx).toFixed(2)} ${(by + wy).toFixed(2)} L ${(bx - wx).toFixed(2)} ${(by - wy).toFixed(2)} Z`);
    }

    // Token-cancellable, wall-clock wire batch. Live pts() keep every endpoint glued to moving cards.
    // Writes happen only after the token guard passes, so fast-forward / restart can never race stale frames.
    function polyLen(pts) {
      let L = 0;
      for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      return Math.max(0.01, L);
    }

    // Linear-speed wire drawing: every path moves at constant linear speed (linear dashoffset, zero ease-in/out),
    // driven by one wall-clock loop, live pts() so endpoints track layout, token-guarded before every write.
    // Spec fields: cls, dartCls, r, pts, dart (default true), butt, offsetMs (default 0), durMs OR speedPx (px/ms constant).
    function runWireBatch(key, specs, animate, tok, onProgress, master = null) {
      const old = wiresSvg.querySelector(`[data-tree="${key}"]`);
      if (old) old.remove();
      ensureWireBox();
      const g = svgEl("g", { class: "tree-group", "data-tree": key });
      wiresSvg.appendChild(g);
      const items = specs.map((sp) => {
        const path = svgEl("path", {
          class: sp.cls + (sp.butt ? " butt" : "") + (sp.extraCls ? " " + sp.extraCls : ""),
          pathLength: "1000",
        });
        path.style.strokeDasharray = "1000";
        path.style.strokeDashoffset = "1000";
        g.appendChild(path);
        let dart = null;
        if (sp.dart !== false) {
          dart = svgEl("path", { class: sp.dartCls });
          dart.style.opacity = "0";
          g.appendChild(dart);
        }
        return { sp, path, dart };
      });

      const render = (it, elapsedMs) => {
        const dur = it.sp.speedPx
          ? Math.max(40, polyLen(it.sp.pts()) / it.sp.speedPx)
          : (it.sp.durMs || 600);
        let p;
        if (master) {
          const g = master.ease(Math.max(0, Math.min(1, elapsedMs / master.durMs)));
          const w0 = it.sp.w0 ?? 0, w1 = it.sp.w1 ?? 1;
          p = Math.max(0, Math.min(1, (g - w0) / Math.max(0.001, w1 - w0)));
        } else {
          p = Math.max(0, Math.min(1, (elapsedMs - (it.sp.offsetMs || 0)) / dur));
        }
        const pts = it.sp.pts();
        it.path.setAttribute("d", roundedPath(pts, it.sp.r || 0));
        it.path.style.strokeDashoffset = (1000 * (1 - p)).toFixed(2);
        updateDartAtTip(it.path, it.dart, p);
      };
      const finishAll = () => {
        items.forEach((it) => {
          const pts = it.sp.pts();
          it.path.setAttribute("d", roundedPath(pts, it.sp.r || 0));
          it.path.style.strokeDashoffset = "0";
          if (it.dart) {
            const a = pts[pts.length - 2], b = pts[pts.length - 1];
            setDartD(it.dart, b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
            it.dart.style.opacity = "1";
          }
        });
        if (onProgress) onProgress(1);
      };

      if (!animate || reduce) {
        finishAll();
        return Promise.resolve(true);
      }

      const step = async () => {
        const t0 = master ? master.t0 : performance.now();
        while (true) {
          if (tok !== st.token || !st.active) return false;
          const elapsed = performance.now() - t0;
          let allDone = true;
          if (master) {
            allDone = elapsed >= master.durMs - 1;
          } else {
            items.forEach((it) => {
              const dur = it.sp.speedPx ? Math.max(40, polyLen(it.sp.pts()) / it.sp.speedPx) : (it.sp.durMs || 600);
              if (elapsed < (it.sp.offsetMs || 0) + dur - 0.5) allDone = false;
            });
          }
          if (allDone || elapsed > 12000) break;
          items.forEach((it) => render(it, elapsed));
          const ok = await animSleep(15, tok);
          if (!ok) return false;
        }
        if (tok !== st.token || !st.active) return false;
        finishAll();
        return true;
      };
      return step();
    }

    const TOP_KEYS = ["prowlarr", "qbit", "gluetun"];
    const BOT_KEYS = ["sonarr", "radarr", "jellyfin"];
    const svcBox = (k, o) => localRect(svcEls[k], o);

    // Top & bottom buses sit at the exact same measured offset from card edges -> identical arrow shaft lengths.
    function cmdBusYs(o) {
      const topBusY = isMob() ? localRect(churnBox, o).top + 12 : Math.max(localRect(churnBox, o).top + 13, localRect(vpnBox, o).top - 13);
      const topOffset = svcBox(TOP_KEYS[0], o).top - topBusY;
      let botBusY;
      if (!isMob()) {
        botBusY = svcBox(BOT_KEYS[0], o).bottom + topOffset;
      } else {
        botBusY = svcBox(BOT_KEYS[0], o).bottom + topOffset;
      }
      return { topBusY, botBusY, topOffset };
    }

    function drawTopCommands(animate, tok = st.token, master = null) {
      const mw = (w0, w1) => (master ? { w0, w1 } : {});
      const common = { cls: "tree-line", dartCls: "tree-dart" };
      const specs = [];
      if (!isMob()) {
        specs.push({
          ...common, ...mw(0.00, 0.40), r: 10, durMs: 880, offsetMs: 0, extraCls: "cmd-outer-top",
          pts: () => {
            const o = ensureWireBox(); const b = localRect(backendBox, o); const y = cmdBusYs(o).topBusY;
            return [[b.cx, b.top], [b.cx, y], [svcBox(TOP_KEYS[0], o).cx, y], [svcBox(TOP_KEYS[0], o).cx, svcBox(TOP_KEYS[0], o).top - 1]];
          },
        });
        for (let i = 1; i < 3; i++) {
          specs.push({
            ...common, ...mw(0.10 + (i - 1) * 0.03, 0.37 + (i - 1) * 0.03), r: 0, butt: true, durMs: 640, offsetMs: 190 + (i - 1) * 60, extraCls: "cmd-stem",
            pts: () => { const o = ensureWireBox(); const y = cmdBusYs(o).topBusY; return [[svcBox(TOP_KEYS[i], o).cx, y], [svcBox(TOP_KEYS[i], o).cx, svcBox(TOP_KEYS[i], o).top - 1]]; },
          });
        }
      } else {
        const laneCmd = (o) => Math.min(localRect(backendBox, o).right + 9, localRect(churnBox, o).right - 18);
        specs.push({
          ...common, ...mw(0.00, 0.40), r: 9, durMs: 900, offsetMs: 0, extraCls: "cmd-outer-top",
          pts: () => {
            const o = ensureWireBox(); const b = localRect(backendBox, o); const lc = laneCmd(o), y = cmdBusYs(o).topBusY;
            return [[b.right, b.cy], [lc, b.cy], [lc, y], [svcBox(TOP_KEYS[0], o).cx, y], [svcBox(TOP_KEYS[0], o).cx, svcBox(TOP_KEYS[0], o).top - 1]];
          },
        });
        for (let i = 1; i < 3; i++) {
          specs.push({
            ...common, ...mw(0.10 + (i - 1) * 0.03, 0.37 + (i - 1) * 0.03), r: 0, butt: true, durMs: 640, offsetMs: 190 + (i - 1) * 60, extraCls: "cmd-stem",
            pts: () => { const o = ensureWireBox(); const y = cmdBusYs(o).topBusY; return [[svcBox(TOP_KEYS[i], o).cx, y], [svcBox(TOP_KEYS[i], o).cx, svcBox(TOP_KEYS[i], o).top - 1]]; },
          });
        }
      }
      return runWireBatch("cmd-top", specs, animate, tok);
    }

    function drawBottomCommands(animate, tok = st.token, master = null) {
      const mw = (w0, w1) => (master ? { w0, w1 } : {});
      const common = { cls: "tree-line", dartCls: "tree-dart" };
      const specs = [];
      if (!isMob()) {
        specs.push({
          ...common, ...mw(0.20, 0.60), r: 10, durMs: 880, offsetMs: 0, extraCls: "cmd-outer-bot",
          pts: () => {
            const o = ensureWireBox(); const b = localRect(backendBox, o); const y = cmdBusYs(o).botBusY;
            return [[b.cx, b.bottom], [b.cx, y], [svcBox(BOT_KEYS[0], o).cx, y], [svcBox(BOT_KEYS[0], o).cx, svcBox(BOT_KEYS[0], o).bottom + 1]];
          },
        });
        for (let i = 1; i < 3; i++) {
          specs.push({
            ...common, ...mw(0.28 + (i - 1) * 0.03, 0.53 + (i - 1) * 0.03), r: 0, butt: true, durMs: 640, offsetMs: 190 + (i - 1) * 60, extraCls: "cmd-stem",
            pts: () => { const o = ensureWireBox(); const y = cmdBusYs(o).botBusY; return [[svcBox(BOT_KEYS[i], o).cx, y], [svcBox(BOT_KEYS[i], o).cx, svcBox(BOT_KEYS[i], o).bottom + 1]]; },
          });
        }
      } else {
        // Mobile: trunk exits Backend top-right, turns into one bus spanning all 3 bottom stems, rises into their bottoms.
        specs.push({
          ...common, ...mw(0.20, 0.60), r: 9, durMs: 900, offsetMs: 0, extraCls: "cmd-outer-bot",
          pts: () => {
            const o = ensureWireBox(); const b = localRect(backendBox, o); const cb = localRect(churnBox, o); const y = cmdBusYs(o).botBusY;
            const lc = Math.min(b.right + 9, cb.right - 18);
            return [[b.right, b.cy], [lc, b.cy], [lc, y], [svcBox(BOT_KEYS[0], o).cx, y], [svcBox(BOT_KEYS[0], o).cx, svcBox(BOT_KEYS[0], o).bottom + 1]];
          },
        });
        for (let i = 1; i < 3; i++) {
          specs.push({
            ...common, ...mw(0.28 + (i - 1) * 0.03, 0.53 + (i - 1) * 0.03), r: 0, butt: true, durMs: 640, offsetMs: 190 + (i - 1) * 60, extraCls: "cmd-stem",
            pts: () => { const o = ensureWireBox(); const y = cmdBusYs(o).botBusY; return [[svcBox(BOT_KEYS[i], o).cx, y], [svcBox(BOT_KEYS[i], o).cx, svcBox(BOT_KEYS[i], o).bottom + 1]]; },
          });
        }
      }
      return runWireBatch("cmd-bot", specs, animate, tok);
    }

    function drawCommandTrees(animate, tok = st.token) {
      return Promise.all([drawTopCommands(animate, tok), drawBottomCommands(animate, tok)]).then((r) => r.every(Boolean));
    }

    function drawReturnTrees(animate, tok = st.token, master = null) {
      const mw = (w0, w1) => (master ? { w0, w1 } : {});
      const isMobile = isMob();
      const specs = [];
      const common = { cls: "fb-line", dartCls: "fb-dart" };
      const busMidY = (o) => (localRect(vpnBox, o).bottom + localRect(otherSet, o).top) / 2;

      // 6 plain stems merging into one middle line at linear speed — no arrowheads on stems
      TOP_KEYS.forEach((k, i) => {
        specs.push({
          ...common, ...mw(0.44 + i * 0.008, 0.58 + i * 0.008), r: 0, dart: false, butt: true, offsetMs: i * 22, durMs: 260,
          pts: () => { const o = ensureWireBox(); const r = svcBox(k, o); return [[r.cx, r.bottom + 1], [r.cx, busMidY(o)]]; },
        });
      });
      BOT_KEYS.forEach((k, i) => {
        specs.push({
          ...common, ...mw(0.44 + i * 0.008, 0.58 + i * 0.008), r: 0, dart: false, butt: true, offsetMs: i * 22, durMs: 260,
          pts: () => { const o = ensureWireBox(); const r = svcBox(k, o); return [[r.cx, r.top - 1], [r.cx, busMidY(o)]]; },
        });
      });

      if (!isMobile) {
        const leftX = (o) => svcBox(TOP_KEYS[0], o).cx;
        specs.push({
          ...common, ...mw(0.54, 1.00), r: 0, dart: true, offsetMs: 180, durMs: 660, extraCls: "fb-trunk",
          pts: () => { const o = ensureWireBox(); const b = localRect(backendBox, o); const y = busMidY(o); return [[leftX(o), y], [b.left - 1, y]]; },
        });
      } else {
        const laneRet = (o) => localRect(churnBox, o).left + 7;
        const retY = (o) => Math.min(localRect(churnBox, o).bottom - 9, localRect(backendBox, o).bottom + 15);
        specs.push({
          ...common, ...mw(0.54, 1.00), r: 8, dart: true, offsetMs: 180, durMs: 720, extraCls: "fb-trunk",
          pts: () => {
            const o = ensureWireBox(); const b = localRect(backendBox, o); const y = busMidY(o);
            const rightStemX = Math.max(svcBox(TOP_KEYS[2], o).cx, svcBox(BOT_KEYS[2], o).cx);
            return [[rightStemX, y], [laneRet(o), y], [laneRet(o), retY(o)], [b.cx, retY(o)], [b.cx, b.bottom - 1]];
          },
        });
      }
      return runWireBatch("fb", specs, animate, tok);
    }

    const BACKEND_W = 160, BACKEND_GAP_X = 38, BACKEND_H_M = 52, BACKEND_MB_M = 28;
    const ROW_GAP_2 = 76, ROW_GAP_2_M = 64;
    const BREATH_MS = 260;
    const EASE_MASTER = makeEase(0.42, 0, 0.2, 1);
    const EASE_GROW = makeEase(0.45, 0, 0.15, 1);

    function backendInlineFinal() {
      const mob = isMob();
      const o = ensureWireBox();
      const topOffset = cmdBusYs(o).topOffset;
      backendSlot.style.width = mob ? "100%" : BACKEND_W + "px";
      backendSlot.style.height = mob ? BACKEND_H_M + "px" : "136px";
      backendSlot.style.marginLeft = mob ? "0px" : BACKEND_GAP_X + "px"; // constant 38px desktop gap (never snaps)
      backendSlot.style.marginBottom = mob ? BACKEND_MB_M + "px" : "0px";
      services.style.rowGap = (mob ? ROW_GAP_2_M : ROW_GAP_2) + "px";
      if (mob) {
        // Leaves topOffset below bottom row for mirrored bottom arrow shafts + 14px trunk clearance to Backend top.
        const slotTop = localRect(backendSlot, o).top;
        const b = localRect(backendBox, o);
        const innerSlack = b.top - slotTop;
        backendSlot.style.marginTop = Math.max(34, Math.round(topOffset + 14 - innerSlack)) + "px";
      } else {
        backendSlot.style.marginTop = "0px";
        churnBox.style.paddingBottom = Math.round(topOffset + 14) + "px";
      }
    }

    function applyBackendSettledInstant() {
      churnBox.classList.add("framed");
      vpnBox.classList.add("framed");
      churnInner.classList.add("has-backend");
      backendSlot.hidden = false;
      backendSlot.classList.add("s-in");
      backendInlineFinal();
    }

    // Phase 1: Churn lengthens horizontally (~420ms) while Backend starts fading in and rising at ~90ms (before lengthen finishes).
    // One unified rAF wire renderer: ONE vsync-aligned loop per sequence, pure per-frame rect snapshot
    // (reads batched once per frame with zero style mutations -> no layout thrash, no multi-timer tearing).
    function nextRaf(tok) {
      return new Promise((resolve) => requestAnimationFrame(() => resolve(tok === st.token && st.active)));
    }

    function plainRect(el, o) {
      const r = el.getBoundingClientRect();
      return { left: r.left - o.left, right: r.right - o.left, top: r.top - o.top, bottom: r.bottom - o.top, width: r.width, height: r.height, cx: r.left + r.width / 2 - o.left, cy: r.top + r.height / 2 - o.top };
    }

    function wireBatchNodes(groupNames, items) {
      const groups = {};
      groupNames.forEach((name) => {
        const old = wiresSvg.querySelector(`[data-tree="${name}"]`);
        if (old) old.remove();
        const g = svgEl("g", { class: "tree-group", "data-tree": name });
        wiresSvg.appendChild(g);
        groups[name] = g;
      });
      return items.map((sp) => {
        const g = groups[sp.group];
        const path = svgEl("path", { class: sp.cls + (sp.butt ? " butt" : "") + (sp.extraCls ? " " + sp.extraCls : ""), pathLength: "1000" });
        path.style.strokeDasharray = "1000";
        path.style.strokeDashoffset = "1000";
        g.appendChild(path);
        let dart = null;
        if (sp.dart !== false) {
          dart = svgEl("path", { class: sp.dartCls });
          dart.style.opacity = "0";
          g.appendChild(dart);
        }
        return { sp, path, dart };
      });
    }

    // Place arrowhead tip at the exact current leading end of the drawn stroke (never ahead of the line).
    function updateDartAtTip(path, dart, p) {
      if (!dart) return;
      if (p <= 0.004) { dart.style.opacity = "0"; return; }
      const L = path.getTotalLength();
      if (!L) { dart.style.opacity = "0"; return; }
      const s = L * Math.min(1, p);
      const tip = path.getPointAtLength(s);
      const back = path.getPointAtLength(Math.max(0, s - 6));
      const ang = Math.atan2(tip.y - back.y, tip.x - back.x);
      setDartD(dart, tip.x, tip.y, ang);
      dart.style.opacity = Math.min(1, p / 0.05).toFixed(3);
    }

    function writeWireItem(it, p) {
      const pts = it.sp.pts(it.R);
      it.path.setAttribute("d", roundedPath(pts, it.sp.r || 0));
      it.path.style.strokeDashoffset = (1000 * (1 - p)).toFixed(2);
      updateDartAtTip(it.path, it.dart, p);
    }

    // Pure spec factories over snapshot R = { b, cb, vb, t: [topRects], bt: [botRects] }.
    function backendLoopSpecs(mob, topBusY, topOffset) {
      const out = [];
      const topY = topBusY;
      const botY = (R) => R.bt[0].bottom + topOffset;
      const laneCmd = (R) => Math.min(R.b.right + 9, R.cb.right - 18);
      const topOuter = (R) => mob
        ? [[R.b.right, R.b.cy], [laneCmd(R), R.b.cy], [laneCmd(R), topY], [R.t[0].cx, topY], [R.t[0].cx, R.t[0].top - 1]]
        : [[R.b.cx, R.b.top], [R.b.cx, topY], [R.t[0].cx, topY], [R.t[0].cx, R.t[0].top - 1]];
      const botOuter = (R) => mob
        ? [[R.b.right, R.b.cy], [laneCmd(R), R.b.cy], [laneCmd(R), botY(R)], [R.bt[0].cx, botY(R)], [R.bt[0].cx, R.bt[0].bottom + 1]]
        : [[R.b.cx, R.b.bottom], [R.b.cx, botY(R)], [R.bt[0].cx, botY(R)], [R.bt[0].cx, R.bt[0].bottom + 1]];

      out.push({ group: "cmd-top", cls: "tree-line", dartCls: "tree-dart", extraCls: "cmd-outer-top", r: mob ? 9 : 10, w0: 0.00, w1: 0.46, pts: topOuter });
      for (let i = 1; i < 3; i++) {
        out.push({ group: "cmd-top", cls: "tree-line", dartCls: "tree-dart", extraCls: "cmd-stem", butt: true, r: 0, w0: 0.11 + (i - 1) * 0.025, w1: 0.41 + (i - 1) * 0.025,
          pts: (R) => [[R.t[i].cx, topY], [R.t[i].cx, R.t[i].top - 1]] });
      }
      out.push({ group: "cmd-bot", cls: "tree-line", dartCls: "tree-dart", extraCls: "cmd-outer-bot", r: mob ? 9 : 10, w0: 0.18, w1: 0.64, pts: botOuter });
      for (let i = 1; i < 3; i++) {
        out.push({ group: "cmd-bot", cls: "tree-line", dartCls: "tree-dart", extraCls: "cmd-stem", butt: true, r: 0, w0: 0.27 + (i - 1) * 0.025, w1: 0.58 + (i - 1) * 0.025,
          pts: (R) => [[R.bt[i].cx, botY(R)], [R.bt[i].cx, R.bt[i].bottom + 1]] });
      }
      const midY = (R) => (R.vb.bottom + R.bt[0].top) / 2;
      TOP_KEYS.forEach((k, i) => out.push({ group: "fb", cls: "fb-line", dartCls: "fb-dart", dart: false, butt: true, r: 0, w0: 0.44 + i * 0.008, w1: 0.58 + i * 0.008,
        pts: (R) => [[R.t[i].cx, R.t[i].bottom + 1], [R.t[i].cx, midY(R)]] }));
      BOT_KEYS.forEach((k, i) => out.push({ group: "fb", cls: "fb-line", dartCls: "fb-dart", dart: false, butt: true, r: 0, w0: 0.46 + i * 0.008, w1: 0.60 + i * 0.008,
        pts: (R) => [[R.bt[i].cx, R.bt[i].top - 1], [R.bt[i].cx, midY(R)]] }));
      out.push({
        group: "fb", cls: "fb-line fb-trunk", dartCls: "fb-dart", extraCls: "fb-trunk", r: mob ? 8 : 0, w0: 0.58, w1: 1.00,
        pts: (R) => {
          if (!mob) return [[R.t[0].cx, midY(R)], [R.b.left - 1, midY(R)]];
          const laneRet = R.cb.left + 7, retY = Math.min(R.cb.bottom - 9, R.b.bottom + 15);
          const rightStemX = Math.max(R.t[2].cx, R.bt[2].cx);
          return [[rightStemX, midY(R)], [laneRet, midY(R)], [laneRet, retY], [R.b.cx, retY], [R.b.cx, R.b.bottom - 1]];
        },
      });
      return out;
    }

    // Scene 5 ONE-UNIT build: Churn widens AND heightens while Backend fades/rises in and the whole arrow
    // loop draws simultaneously on a single ease-out master curve (starts fast, ends slow).
    const EASE_UNIT = makeEase(0.2, 0.85, 0.24, 1);
    const EASE_LOOP_OUT = makeEase(0.16, 0.85, 0.24, 1);

    function runUnifiedBackendBuild(inst, tok) {
      const mob = isMob();
      copyEl.textContent = TEXT[5];
      copyEl.classList.add("s-in");
      churnBox.classList.add("framed");
      vpnBox.classList.add("framed");
      churnInner.classList.add("has-backend");
      backendSlot.hidden = false;
      backendSlot.classList.remove("s-in");

      const applyBox = (e) => {
        if (mob) {
          backendSlot.style.width = "100%";
          backendSlot.style.marginLeft = "0px";
          backendSlot.style.height = (BACKEND_H_M * e).toFixed(2) + "px";
          backendSlot.style.marginTop = (30 * e).toFixed(2) + "px";
          backendSlot.style.marginBottom = (BACKEND_MB_M * e).toFixed(2) + "px";
        } else {
          backendSlot.style.width = (BACKEND_W * e).toFixed(2) + "px";
          backendSlot.style.marginLeft = (BACKEND_GAP_X * e).toFixed(2) + "px";
          backendSlot.style.height = "136px";
          backendSlot.style.marginTop = "0px";
          backendSlot.style.marginBottom = "0px";
        }
      };
      applyBox(1);
      const oSnap = ensureWireBox();
      const startRowGap = parseFloat(getComputedStyle(services).rowGap) || (mob ? 22 : 20);
      const startPadBottom = parseFloat(getComputedStyle(churnBox).paddingBottom) || 24;
      const topOffsetSnap = cmdBusYs(oSnap).topOffset;
      const topBusYSnap = cmdBusYs(oSnap).topBusY;
      const bSnap = plainRect(backendBox, oSnap), slotSnap = plainRect(backendSlot, oSnap);
      const innerSlack = Math.max(0, bSnap.top - slotSnap.top);
      const endPadBottom = Math.round(topOffsetSnap + 14);
      const endMarginTop = Math.max(34, Math.round(topOffsetSnap + 14 - innerSlack));

      const applyAll = (boxE) => {
        applyBox(boxE);
        services.style.rowGap = (startRowGap + ((mob ? ROW_GAP_2_M : ROW_GAP_2) - startRowGap) * boxE).toFixed(2) + "px";
        if (mob) {
          const mt0 = 30, mt1 = Math.max(mt0, endMarginTop);
          backendSlot.style.marginTop = (mt0 + (mt1 - mt0) * boxE).toFixed(2) + "px";
        } else {
          churnBox.style.paddingBottom = (startPadBottom + (endPadBottom - startPadBottom) * boxE).toFixed(2) + "px";
        }
      };

      const specs = backendLoopSpecs(mob, topBusYSnap, topOffsetSnap);
      const nodes = wireBatchNodes(["cmd-top", "cmd-bot", "fb"], specs);
      const readR = () => {
        const o = ensureWireBox();
        return { b: plainRect(backendBox, o), cb: plainRect(churnBox, o), vb: plainRect(vpnBox, o),
          t: TOP_KEYS.map((k) => plainRect(svcEls[k], o)), bt: BOT_KEYS.map((k) => plainRect(svcEls[k], o)) };
      };

      if (inst || reduce) {
        applyAll(1);
        backendInlineFinal();
        backendSlot.classList.add("s-in");
        const R = readR();
        nodes.forEach((n) => { n.R = R; writeWireItem(n, 1); });
        return Promise.resolve(true);
      }

      applyAll(0);
      void backendSlot.offsetWidth;
      const TOTAL = 1560, BOX_DUR = 600, BB_START = 80;
      let bbStarted = false;
      const t0 = performance.now();

      const loop = async () => {
        while (true) {
          if (tok !== st.token || !st.active) return false;
          const el = performance.now() - t0;
          const boxE = el >= BOX_DUR ? 1 : EASE_UNIT(el / BOX_DUR);
          applyAll(boxE);
          if (!bbStarted && el >= BB_START) { backendSlot.classList.add("s-in"); bbStarted = true; }
          const R = readR();
          const g = EASE_LOOP_OUT(Math.min(1, el / TOTAL));
          nodes.forEach((n) => {
            n.R = R;
            const p = Math.max(0, Math.min(1, (g - n.sp.w0) / Math.max(0.001, n.sp.w1 - n.sp.w0)));
            writeWireItem(n, p);
          });
          if (el >= TOTAL) break;
          if (!(await nextRaf(tok))) return false;
        }
        if (tok !== st.token || !st.active) return false;
        applyAll(1);
        backendInlineFinal();
        backendSlot.classList.add("s-in");
        const R = readR();
        nodes.forEach((n) => { n.R = R; writeWireItem(n, 1); });
        return true;
      };
      return loop();
    }

    // Align Phone / distributor midpoint / Backend center onto one exact line (desktop Y, mobile X).
    function alignFrontendsToBackend() {
      const mob = isMob();
      frontendsCol.style.position = "relative";
      frontendsCol.style.top = "0px";
      frontendsCol.style.left = "0px";
      targetCards.forEach((c) => {
        c.style.transition = "none";
        c.style.transform = "none";
        c.style.position = "relative";
        c.style.top = "0px";
        c.style.left = "0px";
      });
      void frontendsCol.offsetWidth;
      if (!mob) {
        // Fresh viewport rects (no cache): place Browser, Phone, TV centers on bcx + { -S, 0, +S }.
        const bcy = backendBox.getBoundingClientRect().top + backendBox.getBoundingClientRect().height / 2;
        const cy = targetCards.map((c) => { const r = c.querySelector(".device-svg").getBoundingClientRect(); return r.top + r.height / 2; });
        const S = Math.max(cy[1] - cy[0], cy[2] - cy[1], 70);
        for (let i = 0; i < 3; i++) targetCards[i].style.top = ((bcy + (i - 1) * S) - cy[i]).toFixed(2) + "px";
      } else {
        // Symmetric row around Backend's centerline: Phone dead-center, Browser & TV equidistant with equal stems.
        const bcx = (() => { const r = backendBox.getBoundingClientRect(); return r.left + r.width / 2; })();
        const ci = churnInner.getBoundingClientRect();
        const rs = targetCards.map((c) => c.querySelector(".device-svg").getBoundingClientRect());
        const cx = rs.map((r) => r.left + r.width / 2);
        const wP = rs[1].width / 2;
        const minS = Math.max(wP + rs[0].width / 2 + 12, wP + rs[2].width / 2 + 12, 50);
        const maxS = Math.max(minS, Math.min(bcx - ci.left - 8 - rs[0].width / 2, ci.right - bcx - 8 - rs[2].width / 2));
        const S = Math.min(maxS, Math.max(minS, minS + 6));
        targetCards[0].style.left = ((bcx - S) - cx[0]).toFixed(2) + "px";
        targetCards[1].style.left = (bcx - cx[1]).toFixed(2) + "px";
        targetCards[2].style.left = ((bcx + S) - cx[2]).toFixed(2) + "px";
      }
      void frontendsCol.offsetWidth;
      targetCards.forEach((c) => {
        c.style.transition = "";
        c.style.transform = "";
      });
      void frontendsCol.offsetWidth;
    }

    function drawFrontendWires(animate, tok = st.token, opts = null) {
      const isMobile = isMob();
      const devBoxAt = (i, o) => localRect(targetCards[i].querySelector(".device-svg") || targetCards[i], o);
      const specs = [];
      const common = { cls: "tree-line", dartCls: "tree-dart", offsetMs: 0, ...(opts && opts.durMs ? { durMs: opts.durMs } : { speedPx: 0.26 }) };
      const busX = (o) => {
        const cb = localRect(churnBox, o);
        const minL = Math.min(devBoxAt(0, o).left, devBoxAt(1, o).left, devBoxAt(2, o).left);
        return cb.right + (minL - cb.right) * 0.38;
      };
      if (!isMobile) {
        for (let i = 0; i < 3; i++) {
          const iCopy = i;
          specs.push({
            ...common, r: 11, extraCls: iCopy === 1 ? "ui-branch ui-mid" : "ui-branch ui-turn",
            pts: () => {
              const o = ensureWireBox(); const b = localRect(backendBox, o); const d = devBoxAt(iCopy, o); const y = b.cy;
              if (iCopy === 1) return [[b.right, y], [d.left - 1, d.cy]];
              const x = busX(o);
              return [[b.right, y], [x, y], [x, d.cy], [d.left - 1, d.cy]];
            },
          });
        }
      } else {
        const busY = (o) => {
          const cb = localRect(churnBox, o);
          return cb.bottom + (devBoxAt(0, o).top - cb.bottom) * 0.4;
        };
        for (let i = 0; i < 3; i++) {
          const iCopy = i;
          specs.push({
            ...common, r: 10, extraCls: iCopy === 1 ? "ui-branch ui-mid" : "ui-branch ui-turn",
            pts: () => {
              const o = ensureWireBox(); const b = localRect(backendBox, o); const d = devBoxAt(iCopy, o);
              if (iCopy === 1) return [[b.cx, b.bottom], [d.cx, b.bottom], [d.cx, d.top - 1]].filter((p, idx, arr) => idx === 0 || Math.hypot(p[0] - arr[idx - 1][0], p[1] - arr[idx - 1][1]) > 0.5);
              const y = busY(o);
              return [[b.cx, b.bottom], [b.cx, y], [d.cx, y], [d.cx, d.top - 1]];
            },
          });
        }
      }
      return runWireBatch("ui", specs, animate, tok);
    }

    // Flicker-free stack slide: pure inline transform interpolation ending with transform cleared on the exact final frame
    // (never uses WAAPI fill:none + delayed reset, which caused the 1-frame snap-back flicker when wires finished).
    function slideStackOuter(dx0, dy0, durMs, tok) {
      if (reduce) {
        stackOuter.style.transform = "";
        return Promise.resolve(true);
      }
      const t0 = performance.now();
      const step = async () => {
        while (true) {
          if (tok !== st.token || !st.active) return false;
          const u = Math.min(1, (performance.now() - t0) / durMs);
          const e = EASE_ENTER(u);
          const x = dx0 * (1 - e), y = dy0 * (1 - e);
          stackOuter.style.transform = u >= 1 ? "" : `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
          if (u >= 1) break;
          const ok = await nextRaf(tok);
          if (!ok) return false;
        }
        if (tok !== st.token || !st.active) return false;
        stackOuter.style.transform = "";
        return true;
      };
      return step();
    }

    function resetCopy() {
      copyEl.style.marginTop = "";
      copyEl.style.left = "";
      copyEl.style.position = "";
      copyWrap.style.gap = "";
      copyWrap.style.marginBottom = "";
      copyWrap.classList.remove("has-bulb");
      copyEl.classList.remove("s-in");
      copyEl.textContent = "";
      bulbRow.hidden = true;
      bulbRow.classList.remove("s-in");
      bulbText.classList.remove("s-in");
      bulbBox.classList.remove("lit");
    }

    function baseStack() {
      cancelAsync();
      stackOuter.style.transform = "";
      services.style.rowGap = "";
      churnInner.classList.remove("has-backend");
      services.classList.remove("line-mode", "settled", "stepped", "dancing", "grayed", "install-wave", "install-done");
      ALL_KEYS.forEach((k) => svcEls[k].classList.remove("pulled", "packet-landed", "is-installed"));
      churnBox.classList.remove("framed", "drawing-frame");
      churnBox.style.removeProperty("--frame-bg-a");
      frameSvg.style.opacity = "0";
      frameRect.style.strokeDashoffset = "";
      vpnBox.classList.remove("framed");
      pullZone.dataset.show = "0";
      backendSlot.hidden = true;
      backendSlot.classList.remove("s-in");
      backendSlot.style.width = "";
      backendSlot.style.height = "";
      backendSlot.style.marginLeft = "";
      backendSlot.style.marginTop = "";
      backendSlot.style.marginBottom = "";
      churnBox.style.paddingBottom = "";
      frontendsCol.hidden = true;
      frontendsCol.style.top = "";
      frontendsCol.style.position = "";
      targetCards.forEach((c) => { c.classList.remove("s-in"); c.style.top = ""; c.style.position = ""; c.style.left = ""; });
      wiresSvg.innerHTML = "";
      wiresSvg.classList.remove("wires-in", "fading-out");
      wiresSvg.style.opacity = "";
      stackStage.hidden = false;
      finaleStage.hidden = true;
      copyWrap.style.display = "";
    }

    function extractYoutubeId(raw) {
      const v = (raw || "").trim();
      if (!v) return "";
      let id = v;
      try {
        if (/^https?:\/\//i.test(v) || v.includes("youtu.be/") || v.includes("youtube.com/")) {
          const u = new URL(/^https?:\/\//i.test(v) ? v : "https://" + v);
          if (u.hostname.endsWith("youtu.be")) id = u.pathname.slice(1).split("/")[0];
          else if (u.searchParams.get("v")) id = u.searchParams.get("v");
          else {
            const m = u.pathname.match(/\/(?:embed|shorts|live|v)\/([^/?]+)/);
            if (m) id = m[1];
          }
        }
      } catch { return ""; }
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
    }

    function mountYoutubeEmbed() {
      if (!ytSlot) return;
      const id = extractYoutubeId(ytSlot.dataset.youtubeId);
      if (!id) return;
      if (ytSlot.dataset.mountedId === id && ytSlot.querySelector("iframe")) return;
      ytSlot.innerHTML = "";
      const iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?rel=0";
      iframe.title = "Churn video demo";
      iframe.loading = "lazy";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;
      ytSlot.appendChild(iframe);
      ytSlot.dataset.mountedId = id;
    }

    const TEXT = {
      1: "Every part of this process has been solved with software that has a Docker image!",
      2: "So why not just combine them all into one stack?",
      3: "1. Installation would be trivial, since all the installer would have to do is pull docker images.",
      4: "2. The torrenting stack could be jailed behind a gluetun namespace which would guarantee secure torrenting.",
      5: "A backend image would manage and secure all the services.",
      6: "Frontends for multiple targets could then be built with compatibility for one API.",
    };

    function runPullSequence(tok) {
      wiresSvg.innerHTML = "";
      wiresSvg.classList.remove("fading-out", "wires-in");
      wiresSvg.style.opacity = "";
      const o = ensureWireBox();
      const wR = whaleEl.getBoundingClientRect();
      const wx = wR.left + wR.width / 2 - o.left;
      const wy = wR.bottom - o.top + 1;
      const LAYER = svgEl("g", { class: "laser-layer" });
      wiresSvg.appendChild(LAYER);

      const specs = PULL_ORDER.map((k) => {
        const b = svcEls[k].getBoundingClientRect();
        const tx = b.left + b.width / 2 - o.left;
        const ty = b.top - o.top + 15; // enters card top rim and vanishes there (never streaks across labels)
        const startX = wx + Math.max(-44, Math.min(44, (tx - wx) * 0.32));
        const my = wy + (ty - wy) * 0.42;
        const d = `M ${startX.toFixed(1)} ${wy.toFixed(1)} C ${startX.toFixed(1)} ${my.toFixed(1)}, ${tx.toFixed(1)} ${my.toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;
        const g = svgEl("g", { class: "laser-pkt" });
        const halo = svgEl("path", { class: "laser-halo", d });
        const core = svgEl("path", { class: "laser-core", d });
        g.appendChild(halo);
        g.appendChild(core);
        LAYER.appendChild(g);
        const L = core.getTotalLength() || 200;
        const S = Math.max(38, Math.min(84, L * 0.24)); // short rounded comet droplet
        halo.setAttribute("stroke-dasharray", `${S.toFixed(1)} ${(L * 4).toFixed(1)}`);
        core.setAttribute("stroke-dasharray", `${S.toFixed(1)} ${(L * 4).toFixed(1)}`);
        halo.style.strokeDashoffset = S.toFixed(1);
        core.style.strokeDashoffset = S.toFixed(1);
        const flyMs = 520;
        // Front tip reaches path end at fraction L/(L+S) of travel
        const hitMs = Math.round((L / (L + S)) * flyMs);
        return { k, g, halo, core, L, S, flyMs, hitMs };
      });

      const staggerMs = 185;
      return Promise.all(specs.map((p, i) => (async () => {
        if (!(await sleepChecked(i * staggerMs, tok))) return false;
        const animOpts = { duration: p.flyMs, easing: "linear", fill: "forwards" };
        const frames = [{ strokeDashoffset: `${p.S.toFixed(1)}px` }, { strokeDashoffset: `${(-p.L).toFixed(1)}px` }];
        const a1 = runAnim(p.core, frames, animOpts);
        const a2 = runAnim(p.halo, frames, animOpts);
        if (!(await sleepChecked(Math.max(40, p.hitMs - 18), tok))) return false;
        const el = svcEls[p.k];
        el.classList.remove("grayed");
        el.classList.add("is-installed", "packet-landed");
        // Wait for the laser tail to slide fully inside the card, then remove its SVG group cleanly
        if (!(await sleepChecked(p.flyMs - (p.hitMs - 18) + 40, tok))) return false;
        try { a1.cancel(); a2.cancel(); } catch (_) {}
        if (p.g.isConnected) p.g.remove();
        return await sleepChecked(220, tok);
      })())).then((ok) => ok.every(Boolean) && tok === st.token);
    }

    function sceneSetup(index, prevLineTop, prevCb) {
      st.scene = index;
      storyEl.dataset.scene = String(index);
      problemEl.hidden = index !== 0;
      buildEl.hidden = index === 0;
      storyEl.querySelectorAll("[data-sbeat]").forEach((el) => el.classList.remove("s-in"));

      resetCopy();

      if (index === 0) {
        baseStack();
        const sb = (sel) => problemEl.querySelector(sel);
        return [
          { run: () => { const pv = problemEl.querySelector("[data-pirate]"); if (pv) pv.classList.remove("pv-in", "pv-settled"); sb(".problem-title").classList.add("s-in"); }, reveal: 360, hold: 460 },
          { run: (inst) => { sb(".problem-lead").classList.add("s-in"); const pv = problemEl.querySelector("[data-pirate]"); if (pv) { pv.classList.add("pv-in"); if (inst || reduce) pv.classList.add("pv-settled"); } }, reveal: 360, hold: 3800 },
          { run: () => sb(".problem-turn").classList.add("s-in"), reveal: 340, hold: 480 },
          { run: () => problemEl.querySelectorAll(".issue-line")[0].classList.add("s-in"), reveal: 340, hold: 520 },
          { run: () => problemEl.querySelectorAll(".issue-line")[1].classList.add("s-in"), reveal: 360, hold: 880 },
          { run: () => problemEl.querySelectorAll(".issue-line")[2].classList.add("s-in"), reveal: 360, hold: 640 },
        ];
      }

      baseStack();
      copyWrap.style.display = "";
      buildEl.dataset.phase = String(index);

      if (index === 1) {
        services.classList.add("line-mode", "stepped");
        ALL_KEYS.forEach((k) => svcEls[k].classList.remove("s-in"));
        const tokB = st.token;
        const positionCopy = () => {
          const targetGap = isMob() ? 28 : 40;
          const padTop = parseFloat(getComputedStyle(churnBox).paddingTop) || 0;
          copyWrap.classList.add("has-bulb");
          bulbRow.hidden = false;
          copyEl.textContent = TEXT[1];
          void padTop;
          copyEl.style.marginTop = targetGap + "px";
          copyWrap.style.marginBottom = targetGap + "px";
          // Closed-loop correction using layout offsets (transform-free, unaffected by pre-reveal translateY)
          const layoutTop = (el) => { let y = 0, n = el; while (n && n !== storyEl) { y += n.offsetTop; n = n.offsetParent; } return y; };
          for (let pass = 0; pass < 2; pass++) {
            void services.offsetWidth;
            const bBottom = layoutTop(bulbRow) + bulbRow.offsetHeight;
            const tTop = layoutTop(copyEl), tBot = tTop + copyEl.offsetHeight;
            const cTop = layoutTop(svcEls[ALL_KEYS[0]]);
            const ga = tTop - bBottom, gb = cTop - tBot;
            const mt = (parseFloat(copyEl.style.marginTop) || targetGap) + (targetGap - ga);
            const mb = (parseFloat(copyWrap.style.marginBottom) || targetGap) + (targetGap - gb);
            copyEl.style.marginTop = Math.max(0, mt).toFixed(2) + "px";
            copyWrap.style.marginBottom = Math.max(0, mb).toFixed(2) + "px";
          }
          // Align text center X with card row center X (and bulb center X shares page axis)
          copyEl.style.position = "relative";
          copyEl.style.left = "0px";
          const rowLeft = svcEls[ALL_KEYS[0]].getBoundingClientRect().left;
          const rowRight = svcEls[ALL_KEYS[ALL_KEYS.length - 1]].getBoundingClientRect().right;
          const cardsCX = (rowLeft + rowRight) / 2;
          const r = copyEl.getBoundingClientRect();
          copyEl.style.left = (cardsCX - (r.left + r.width / 2)).toFixed(2) + "px";
        };
        return [
          {
            run: (inst) => {
              positionCopy();
              bulbRow.classList.add("s-in");
              bulbText.classList.add("s-in");
              if (inst || reduce) bulbBox.classList.add("lit");
              else later(150, () => { if (tokB === st.token && st.active) bulbBox.classList.add("lit"); });
            },
            reveal: 460, hold: 820,
          },
          {
            run: () => {
              copyEl.classList.add("s-in");
              svcEls[ALL_KEYS[0]].classList.add("s-in");
            },
            reveal: 68, hold: 10,
          },
          ...ALL_KEYS.slice(1).map((k) => ({
            run: () => svcEls[k].classList.add("s-in"),
            reveal: 64, hold: 10,
          })),
          { run: () => {}, reveal: 220, hold: 380 },
        ];
      }

      if (index === 2) {
        // Start from exact visible Scene 1 line position, then dance into 2 layers via rounded upward arcs.
        services.classList.add("line-mode", "stepped", "settled");
        ALL_KEYS.forEach((k) => svcEls[k].classList.add("s-in"));
        void services.offsetWidth;
        if (prevLineTop != null) {
          const nowTop = svcEls.prowlarr.getBoundingClientRect().top;
          const alignY = prevLineTop - nowTop;
          if (Math.abs(alignY) > 0.5) stackOuter.style.transform = `translateY(${alignY.toFixed(2)}px)`;
        }
        void stackOuter.offsetWidth;
        const first = ALL_KEYS.map((k) => svcEls[k].getBoundingClientRect());
        services.classList.remove("line-mode", "stepped");
        stackOuter.style.transform = "";
        void services.offsetWidth;
        const last = ALL_KEYS.map((k) => svcEls[k].getBoundingClientRect());
        services.classList.add("dancing");

        // Verified collision-free dance (min pairwise clearance ~9px at every frame on desktop):
        // 3 leads to top-right (gluetun), then 2 and 1 follow right behind staggered on rising arcs (~36px above final spot).
        // 4 drops into bottom lane immediately and leads bottom-left, followed by 5 and 6. Bottom row lands monotonically from above (never bounces).
        // Single-parameter quadratic Bezier arcs: x and y share ONE smooth ease curve so each card
        // follows one continuous arc from start to end (no vertical-first then horizontal kink).
        const mob2 = isMob();
        const liftPx = mob2 ? 18 : 28;
        const choreo = [
          { k: "prowlarr", delay: 230, dur: 860 },
          { k: "qbit", delay: 140, dur: 860 },
          { k: "gluetun", delay: 40, dur: 860 },
          { k: "sonarr", delay: 30, dur: 890 },
          { k: "radarr", delay: 140, dur: 890 },
          { k: "jellyfin", delay: 225, dur: 890 },
        ].map((c) => {
          const idx = ALL_KEYS.indexOf(c.k);
          const dx = first[idx].left - last[idx].left;
          const dy = first[idx].top - last[idx].top;
          const ctrlX = 0.5 * dx;
          const ctrlY = 0.5 * dy - liftPx;
          const uEase = makeEase(0.42, 0, 0.22, 1);
          const frames = [];
          const N = 40;
          for (let i = 0; i <= N; i++) {
            const t = i / N;
            const u = uEase(t), v = 1 - u;
            const x = v * v * dx + 2 * v * u * ctrlX;
            const y = v * v * dy + 2 * v * u * ctrlY;
            frames.push({ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`, offset: t });
          }
          frames[0] = { transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`, offset: 0 };
          frames[frames.length - 1] = { transform: "translate(0px, 0px)", offset: 1 };
          return { el: svcEls[c.k], delay: c.delay, dur: c.dur, frames };
        });

        const tok2 = st.token;
        const easeBorder = makeEase(0.22, 0.72, 0.2, 1);
        const easeBg = makeEase(0.3, 0, 0.2, 1);
        // Shared end time: border and background land on the exact frame the last card settles.
        const T_END = Math.max(...choreo.map((c) => c.delay + c.dur));
        const BORDER_DELAY = 80; // label starts at t=0 as boxes begin moving; border stroke starts 80ms later
        const DRAW_MS = T_END - BORDER_DELAY;
        const commitFramedClean = () => {
          // Flush final CSS frame state with transitions disabled BEFORE hiding the SVG stroke,
          // so border color/width never animate from transparent on handoff (no black flash).
          churnBox.classList.add("no-blink", "framed");
          churnBox.classList.remove("drawing-frame");
          churnBox.style.removeProperty("--frame-bg-a");
          void churnBox.offsetWidth;
          frameSvg.style.opacity = "0";
          frameRect.style.strokeDashoffset = "";
          churnBox.classList.remove("no-blink");
        };
        const runFrameSequence = async () => {
          const csBefore = getComputedStyle(churnBox, "::before");
          const bw = parseFloat(csBefore.borderTopWidth) || 1.5;
          const rad = parseFloat(csBefore.borderTopLeftRadius) || 24;
          const w = churnBox.clientWidth, h = churnBox.clientHeight;
          frameRect.setAttribute("x", (bw / 2).toFixed(3));
          frameRect.setAttribute("y", (bw / 2).toFixed(3));
          frameRect.setAttribute("width", Math.max(1, w - bw).toFixed(2));
          frameRect.setAttribute("height", Math.max(1, h - bw).toFixed(2));
          frameRect.setAttribute("rx", Math.max(0, rad - bw / 2).toFixed(2));
          frameRect.setAttribute("stroke", "rgba(255, 224, 194, 0.36)");
          frameRect.setAttribute("stroke-width", bw.toFixed(3));
          frameRect.style.strokeDasharray = "1000";
          frameRect.style.strokeDashoffset = "1000";
          churnBox.style.setProperty("--frame-bg-a", "0");
          churnBox.classList.add("framed", "drawing-frame");
          frameSvg.style.opacity = "1";
          void frameRect.getBoundingClientRect();

          const t0 = performance.now();
          const bgStartMs = BORDER_DELAY + DRAW_MS * 0.65;
          while (true) {
            if (!(await nextRaf(tok2))) return false;
            const ms = performance.now() - t0;
            const bu = Math.max(0, Math.min(1, (ms - BORDER_DELAY) / DRAW_MS));
            const bgU = Math.max(0, Math.min(1, (ms - bgStartMs) / (T_END - bgStartMs)));
            frameRect.style.strokeDashoffset = (1000 * (1 - easeBorder(bu))).toFixed(2);
            churnBox.style.setProperty("--frame-bg-a", (0.55 * easeBg(bgU)).toFixed(4));
            if (ms >= T_END) break;
          }
          if (tok2 !== st.token || !st.active) return false;
          frameRect.style.strokeDashoffset = "0";
          commitFramedClean();
          return true;
        };

        return [
          {
            run: (inst) => {
              copyEl.textContent = TEXT[2];
              copyEl.classList.add("s-in");
              if (inst || reduce) {
                services.classList.remove("dancing");
                commitFramedClean();
                return Promise.resolve(true);
              }
              choreo.forEach((c) => {
                runAnim(c.el, c.frames, { duration: c.dur, delay: c.delay, easing: "linear", fill: "both" });
              });
              return runFrameSequence();
            },
            reveal: 0, hold: 680,
          },
        ];
      }

      // Scenes 3-5 start from the settled 2-layer stack inside framed Churn
      services.classList.add("settled");
      ALL_KEYS.forEach((k) => svcEls[k].classList.add("s-in"));
      churnBox.classList.add("framed");

      if (index === 3) {
        return [
          {
            // Text fades in at the same time boxes turn gray and whale + Churn descend together
            run: (inst) => {
              copyEl.textContent = TEXT[3];
              copyEl.classList.add("s-in");
              services.classList.add("grayed");
              pullZone.dataset.show = "1";
              if (!inst && !reduce) {
                stackOuter.style.transform = "translateY(28px)";
                runAnim(stackOuter, [{ transform: "translateY(0px)" }, { transform: "translateY(28px)" }], { duration: 360, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" });
              } else {
                stackOuter.style.transform = "translateY(28px)";
              }
            },
            reveal: 380, hold: 320,
          },
          {
            // Short glowing data streaks fly from the whale into each card -> green -> peach on impact
            run: (inst) => {
              if (inst || reduce) {
                wiresSvg.innerHTML = "";
                ALL_KEYS.forEach((k) => { svcEls[k].classList.remove("grayed", "packet-landed"); svcEls[k].classList.add("is-installed"); });
                return;
              }
              return runPullSequence(st.token);
            },
            reveal: 0, hold: 500,
          },
          {
            // Whale disappears and Churn glides back to its original position
            run: (inst) => {
              pullZone.dataset.show = "0";
              wiresSvg.classList.add("fading-out");
              stackOuter.style.transform = "";
              if (!inst && !reduce) {
                runAnim(stackOuter, [{ transform: "translateY(28px)" }, { transform: "translateY(0px)" }], { duration: 420, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" });
              }
            },
            reveal: 440, hold: 460,
          },
        ];
      }

      if (index === 4) {
        return [
          {
            // Text fade-in and sage VPN border draw simultaneously
            run: () => {
              copyEl.textContent = TEXT[4];
              copyEl.classList.add("s-in");
              vpnBox.classList.add("framed");
              services.classList.remove("grayed", "install-wave", "install-done");
              ALL_KEYS.forEach((k) => svcEls[k].classList.remove("pulled", "packet-landed", "is-installed"));
            },
            reveal: 380, hold: 980,
          },
        ];
      }

      if (index === 5) {
        churnBox.classList.add("framed");
        vpnBox.classList.add("framed");
        return [
          {
            run: (inst) => runUnifiedBackendBuild(inst, st.token),
            reveal: 0, hold: 360,
          },
        ];
      }

      if (index === 6) {
        // Lay out final Scene 6 geometry FIRST; align Phone, split midpoint, and Backend center onto one line.
        applyBackendSettledInstant();
        frontendsCol.hidden = false;
        targetCards.forEach((c) => c.classList.remove("s-in"));
        alignFrontendsToBackend();
        stackOuter.style.transform = "";
        void stackOuter.offsetWidth;

        const cbNew = churnBox.getBoundingClientRect();
        const dx0 = prevCb ? Math.round(prevCb.left - cbNew.left) : 0;
        const dy0 = prevCb ? Math.round(prevCb.top - cbNew.top) : 0;
        stackOuter.style.transform = (dx0 || dy0) ? `translate(${dx0}px, ${dy0}px)` : "";

        // Existing command and return trees are drawn fully and never touched again.
        drawCommandTrees(false);
        drawReturnTrees(false);

        return [
          {
            run: async (inst) => {
              const tok6 = st.token;
              copyEl.textContent = TEXT[6];
              copyEl.classList.add("s-in");
              if (inst || reduce) {
                stackOuter.style.transform = "";
                targetCards.forEach((c) => c.classList.add("s-in"));
                drawFrontendWires(false, tok6);
                return true;
              }
              // One rAF loop: stack slides, devices transition in, and ease-out pipes draw together to one finish beat.
              const slideP = slideStackOuter(dx0, dy0, 700, tok6);
              const devBoxAt = (i, o) => plainRect(targetCards[i].querySelector(".device-svg") || targetCards[i], o);
              const pipeSpecs = [];
              if (!isMob()) {
                for (let i = 0; i < 3; i++) {
                  pipeSpecs.push({ group: "ui", cls: "tree-line", dartCls: "tree-dart", extraCls: i === 1 ? "ui-branch ui-mid" : "ui-branch ui-turn", r: 11,
                    pts: (R) => {
                      const b = R.b, d = R.d[i];
                      if (i === 1) return [[b.right, b.cy], [d.left - 1, d.cy]];
                      const minL = Math.min(R.d[0].left, R.d[1].left, R.d[2].left);
                      const x = R.cb.right + (minL - R.cb.right) * 0.38;
                      return [[b.right, b.cy], [x, b.cy], [x, d.cy], [d.left - 1, d.cy]];
                    } });
                }
              } else {
                for (let i = 0; i < 3; i++) {
                  pipeSpecs.push({ group: "ui", cls: "tree-line", dartCls: "tree-dart", extraCls: i === 1 ? "ui-branch ui-mid" : "ui-branch ui-turn", r: 10,
                    pts: (R) => {
                      const b = R.b, d = R.d[i], y = R.cb.bottom + (R.d[0].top - R.cb.bottom) * 0.4;
                      if (i === 1) return Math.hypot(d.cx - b.cx, 0) < 0.5 ? [[b.cx, b.bottom], [d.cx, d.top - 1]] : [[b.cx, b.bottom], [d.cx, b.bottom], [d.cx, d.top - 1]];
                      return [[b.cx, b.bottom], [b.cx, y], [d.cx, y], [d.cx, d.top - 1]];
                    } });
                }
              }
              const nodes = wireBatchNodes(["ui"], pipeSpecs);
              const readR = () => {
                const o = ensureWireBox();
                return { b: plainRect(backendBox, o), cb: plainRect(churnBox, o), d: [0, 1, 2].map((i) => devBoxAt(i, o)) };
              };
              const TOTAL = 1040, WIRE_START = 150, WIRE_DUR = 890, marks = [120, 220, 320], fired = [false, false, false];
              let t0 = null;
              while (true) {
                if (tok6 !== st.token || !st.active) return false;
                const now = performance.now();
                if (t0 === null) t0 = now;
                const el = now - t0;
                for (let i = 0; i < 3; i++) if (!fired[i] && el >= marks[i]) { fired[i] = true; targetCards[i].classList.add("s-in"); }
                const R = readR();
                nodes.forEach((n) => {
                  n.R = R;
                  const u = Math.max(0, Math.min(1, (el - WIRE_START) / WIRE_DUR));
                  writeWireItem(n, u >= 1 ? 1 : (u <= 0 ? 0 : EASE_LOOP_OUT(u)));
                });
                if (el >= TOTAL) break;
                if (!(await nextRaf(tok6))) return false;
              }
              if (tok6 !== st.token || !st.active) return false;
              const okSlide = await slideP;
              if (!okSlide || tok6 !== st.token) return false;
              targetCards.forEach((c) => c.classList.add("s-in"));
              const R = readR();
              nodes.forEach((n) => { n.R = R; writeWireItem(n, 1); });
              return true;
            },
            reveal: 0, hold: 320,
          },
        ];
      }

      // Scene 7: finale — title, video demo embed, official site link
      stackStage.hidden = true;
      finaleStage.hidden = false;
      copyWrap.style.display = "none";
      mountYoutubeEmbed();
      const finBeats = Array.from(finaleStage.querySelectorAll("[data-fin-beat]"));
      finBeats.forEach((el) => el.classList.remove("s-in"));
      void finaleStage.offsetWidth;
      return finBeats.map((el, i) => ({
        run: () => el.classList.add("s-in"),
        reveal: 320, hold: i === finBeats.length - 1 ? 80 : 200,
      }));
    }

    const NEXT_LABELS = {
      1: "Next: what I realized",
      2: "Next: combine them",
      3: "Next: easier install",
      4: "Next: VPN security",
      5: "Next: add a backend",
      6: "Next: other devices",
      7: "Next: what I built",
    };

    function sceneIdleMs() {
      const parts = [];
      if (copyEl) parts.push(copyEl.textContent || "");
      const bulbTxt = storyEl.querySelector(".bulb-text");
      if (st.scene === 1 && bulbTxt) parts.push(bulbTxt.textContent || "");
      const words = parts.join(" ").trim().split(/\s+/).filter(Boolean).length;
      return Math.min(3600, Math.max(2400, 2000 + words * 40));
    }

    function syncStoryControls() {
      const n = st.scene;
      const isLast = n === 7;
      backBtn.disabled = n === 0;
      progressEl.textContent = `Scene ${n + 1} of 8`;
      toggleBtn.hidden = isLast;
      nextBtn.hidden = isLast;
      replayBtn.hidden = !isLast;
      const isAuto = st.auto && !st.paused;
      toggleLabelEl.textContent = isAuto ? "Pause" : "Play";
      toggleIconEl.setAttribute("href", isAuto ? "#i-pause" : "#i-play");
      toggleBtn.setAttribute("aria-label", isAuto ? "Pause automatic playback" : "Resume automatic playback");
      nextLabelEl.textContent = !st.done ? "Skip to result" : (NEXT_LABELS[n + 1] || "Continue");
      modeNoteEl.textContent = isLast
        ? "End of story — replay or pick a section"
        : isAuto
          ? "Auto-playing — click, scroll, or press a key to take over"
          : "Manual control — you set the pace";
      if (st.done && !isLast) {
        nextBtn.classList.remove("pop-in");
        void nextBtn.offsetWidth;
        nextBtn.classList.add("pop-in");
      }
    }

    async function scheduleAutoNext() {
      const at = ++st.autoTick;
      if (!st.auto || st.paused || reduce || st.scene === 7 || !st.done) return;
      const tok = st.token;
      const ok = await sleepChecked(sceneIdleMs(), tok);
      if (!ok || at !== st.autoTick || tok !== st.token || !st.active) return;
      if (st.auto && !st.paused && st.done && st.scene < 7) playScene(st.scene + 1);
    }

    function finishScene(tok) {
      if (tok !== st.token || !st.active) return;
      st.done = true;
      syncStoryControls();
      scheduleAutoNext();
    }

    async function runSteps(steps, tok) {
      if (reduce) {
        storyEl.classList.add("instant");
        steps.forEach((s) => s.run(true));
        void storyEl.offsetWidth;
        storyEl.classList.remove("instant");
        finishScene(tok);
        return;
      }
      for (let i = 0; i < steps.length; i++) {
        if (tok !== st.token || !st.active) return;
        const r = steps[i].run(false);
        if (r && typeof r.then === "function") {
          const ok = await r;
          if (!ok || tok !== st.token || !st.active) return;
        }
        if (!(await sleepChecked(steps[i].reveal || 0, tok))) return;
        if (!(await sleepChecked(steps[i].hold || 0, tok))) return;
      }
      finishScene(tok);
    }

    function playScene(index) {
      const tok = ++st.token;
      cancelAsync();
      st.done = false;
      st.autoTick++;

      const prevLineTop = (index === 2 && st.scene === 1) ? svcEls.prowlarr.getBoundingClientRect().top : null;
      const prevCb = (index === 6) ? churnBox.getBoundingClientRect() : null;
      storyEl.classList.add("instant");
      const steps = sceneSetup(index, prevLineTop, prevCb);
      void storyEl.offsetWidth;
      storyEl.classList.remove("instant");
      st.steps = steps;
      syncStoryControls();
      runSteps(steps, tok);
    }

    function fastForwardScene() {
      if (st.done || !st.active) return;
      const tok = ++st.token;
      cancelAsync();
      storyEl.classList.add("instant");
      st.steps.forEach((s) => s.run(true));
      // Clean terminal states for Scene 3 (resting position, whale hidden, all boxes peach)
      if (st.scene === 2) {
        services.classList.remove("dancing");
        churnBox.classList.add("framed");
        copyEl.textContent = TEXT[2];
        copyEl.classList.add("s-in");
      }
      if (st.scene === 3) {
        cancelAsync();
        stackOuter.style.transform = "";
        pullZone.dataset.show = "0";
        wiresSvg.innerHTML = "";
        wiresSvg.classList.remove("fading-out");
        services.classList.remove("grayed", "install-wave", "install-done");
        ALL_KEYS.forEach((k) => { svcEls[k].classList.remove("pulled", "packet-landed"); svcEls[k].classList.add("is-installed"); });
      }
      if (st.scene >= 5) stackOuter.style.transform = "";
      void storyEl.offsetWidth;
      storyEl.classList.remove("instant");
      finishScene(tok);
    }

    function yieldToManual() {
      st.auto = false;
      st.paused = false;
      st.autoTick++;
    }

    function userAdvance() {
      if (!st.active || st.scene === 7) return;
      yieldToManual();
      advance();
      syncStoryControls();
    }

    function userPrev() {
      if (!st.active) return;
      yieldToManual();
      if (st.scene > 0) backOne();
      syncStoryControls();
    }

    function toggleAutoPlay() {
      if (!st.active || st.scene === 7) return;
      const isAuto = st.auto && !st.paused;
      if (isAuto) {
        yieldToManual();
        st.paused = true;
      } else {
        st.paused = false;
        st.auto = !reduce;
      }
      syncStoryControls();
      if (st.auto && !st.paused && st.done) scheduleAutoNext();
    }

    function advance() {
      if (!st.active) return;
      if (!st.done) { fastForwardScene(); return; }
      if (st.scene < 7) playScene(st.scene + 1);
    }

    function backOne() {
      if (!st.active) return;
      if (st.scene > 0) playScene(st.scene - 1);
      else exitStory();
    }

    function openStory() {
      if (st.active) return;
      clearRing(lmBtn);
      st.active = true;
      st.auto = !reduce;
      st.paused = false;
      st.autoTick++;
      st.wheelAcc = 0;
      st.wheelCool = 0;
      pitchEl.hidden = true;
      pitchEl.setAttribute("inert", "");
      storyEl.hidden = false;
      storyEl.removeAttribute("inert");
      screen.classList.add("story-mode");
      body.classList.add("story-active");
      const scroller = screen.querySelector(".screen-scroll");
      if (scroller) scroller.scrollTop = 0;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      storyEl.focus({ preventScroll: true });
      playScene(0);
    }

    function exitStory() {
      if (!st.active) return;
      st.active = false;
      st.auto = false;
      st.autoTick++;
      clearTimeout(st.wheelReset);
      st.token++;
      cancelAsync();
      stackOuter.style.transform = "";
      copyWrap.style.display = "";
      pitchEl.hidden = false;
      pitchEl.removeAttribute("inert");
      storyEl.hidden = true;
      storyEl.setAttribute("inert", "");
      screen.classList.remove("story-mode");
      body.classList.remove("story-active");
      if (lmBtn) clearRing(lmBtn);
      if (document.activeElement && storyEl.contains(document.activeElement) && lmBtn) {
        lmBtn.focus({ preventScroll: true });
      }
    }

    if (lmBtn) lmBtn.addEventListener("click", openStory);

    storyEl.addEventListener("click", (e) => {
      if (e.target.closest("a, button, .fin-video-frame, .story-bar")) return;
      if (st.suppressClick) { st.suppressClick = false; return; }
      if (st.scene === 7) return;
      userAdvance();
    });

    backBtn.addEventListener("click", (e) => { e.stopPropagation(); userPrev(); });
    nextBtn.addEventListener("click", (e) => { e.stopPropagation(); userAdvance(); });
    toggleBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleAutoPlay(); });
    storyEl.querySelector("[data-story-exit]").addEventListener("click", (e) => { e.stopPropagation(); exitStory(); });
    replayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      st.auto = !reduce;
      st.paused = false;
      st.autoTick++;
      playScene(0);
    });

    // Wheel / trackpad scroll inside story steps through scenes — never scrolls or exits Churn.
    storyEl.addEventListener("wheel", (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      e.stopPropagation();
      const now = performance.now();
      st.wheelAcc += e.deltaY;
      clearTimeout(st.wheelReset);
      st.wheelReset = setTimeout(() => { st.wheelAcc = 0; }, 240);
      if (Math.abs(st.wheelAcc) < 60) return;
      const dir = st.wheelAcc > 0 ? 1 : -1;
      st.wheelAcc = 0;
      if (now < st.wheelCool) return;
      st.wheelCool = now + 1000;
      if (dir > 0) userAdvance(); else userPrev();
    }, { passive: false });

    // Touch swipe inside story steps scenes without page movement or synthetic double-click.
    storyEl.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) { st.touchY = null; return; }
      st.touchY = e.touches[0].clientY;
    }, { passive: true });
    storyEl.addEventListener("touchmove", (e) => {
      if (st.touchY !== null) e.preventDefault();
    }, { passive: false });
    storyEl.addEventListener("touchend", (e) => {
      if (st.touchY === null) return;
      const dy = st.touchY - e.changedTouches[0].clientY;
      st.touchY = null;
      if (Math.abs(dy) < 48) return;
      st.suppressClick = true;
      setTimeout(() => { st.suppressClick = false; }, 350);
      const now = performance.now();
      if (now < st.wheelCool) return;
      st.wheelCool = now + 950;
      if (dy > 0) userAdvance(); else userPrev();
    }, { passive: true });

    document.addEventListener("keydown", (e) => {
      if (!st.active || current !== Number(screen.dataset.screen)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape") return; // global handler exits story
      const onControl = !!e.target.closest("button, a, input, textarea");
      if ((e.key === " " || e.key === "Enter") && !onControl) {
        e.preventDefault();
        e.stopPropagation();
        userAdvance();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "PageDown") {
        if (e.target.closest('[role="tablist"]')) return;
        e.preventDefault();
        userAdvance();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "PageUp") {
        if (e.target.closest('[role="tablist"]')) return;
        e.preventDefault();
        userPrev();
      } else if (e.key === "p" || e.key === "P") {
        e.preventDefault();
        toggleAutoPlay();
      }
    });

    let resizeRaf = 0;
    addEventListener("resize", () => {
      if (!st.active || (st.scene !== 6 && st.scene !== 5)) return;
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (!st.active || (st.scene !== 6 && st.scene !== 5)) return;
        const keep = st.scene;
        playScene(keep);
        fastForwardScene();
      });
    });

    screen._walkExit = exitStory;
    screen._stopWalk = () => { if (st.active) exitStory(); else { st.token++; cancelAsync(); } };
    screen._walkActive = () => st.active;
    screen._walkNext = () => { userAdvance(); return st.active; };
    screen._walkPrev = () => { userPrev(); return st.active; };
  }

  function stopWalkOnScreen(s) {
    if (s && typeof s._stopWalk === "function") s._stopWalk();
  }
  screens.forEach((s) => { initWalkthrough(s); initChurnStory(s); });

  /* =====================================================================
     Keyboard, wheel, and touch navigation
     ===================================================================== */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (sidebar.classList.contains("open")) { closeDrawer(); menuBtn.focus(); return; }
      const activeScreen = screens[current];
      if (activeScreen._walkExit) activeScreen._walkExit();
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable) return;

    const activeScreen = screens[current];
    const inWalk = activeScreen._walkActive && activeScreen._walkActive();

    if (e.key === "ArrowDown" || e.key === "PageDown") {
      if (inWalk) return;
      e.preventDefault();
      if (current < N - 1) goTo(current + 1, { animateHero: true });
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      if (inWalk) return;
      e.preventDefault();
      if (current > 0) goTo(current - 1, { dir: -1, animateHero: true });
    } else if (e.key === "ArrowRight" && inWalk && !e.target.closest('[role="tablist"]')) {
      e.preventDefault(); activeScreen._walkNext();
    } else if (e.key === "ArrowLeft" && inWalk && !e.target.closest('[role="tablist"]')) {
      e.preventDefault(); activeScreen._walkPrev();
    } else if (e.key === "Home" && !inWalk) {
      e.preventDefault(); goTo(0, { animateHero: true });
    } else if (e.key === "End" && !inWalk) {
      e.preventDefault(); goTo(N - 1);
    }
  });

  // Wheel: switch sections only when deliberate vertical intent and inner screen can't scroll further.
  let wheelAcc = 0;
  let wheelResetTimer = 0;
  let wheelCoolUntil = 0;

  document.querySelector(".stage").addEventListener("wheel", (e) => {
    if (document.body.classList.contains("story-active")) { e.preventDefault(); return; }
    if (e.ctrlKey) return;
    const scroller = screens[current].querySelector(".screen-scroll");
    const dy = e.deltaY;
    if (scroller && scroller.scrollHeight > scroller.clientHeight + 6) {
      const atTop = scroller.scrollTop <= 2;
      const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      if ((dy < 0 && !atTop) || (dy > 0 && !atBottom)) return; // let inner content scroll natively
    }
    if (performance.now() < wheelCoolUntil) { e.preventDefault(); return; }
    e.preventDefault();
    wheelAcc += dy;
    clearTimeout(wheelResetTimer);
    wheelResetTimer = setTimeout(() => { wheelAcc = 0; }, 260);
    if (Math.abs(wheelAcc) > 110) {
      const dir = wheelAcc > 0 ? 1 : -1;
      wheelAcc = 0;
      wheelCoolUntil = performance.now() + 1150;
      if (dir > 0 && current < N - 1) goTo(current + 1, { dir: 1, animateHero: true });
      else if (dir < 0 && current > 0) goTo(current - 1, { dir: -1, animateHero: true });
    }
  }, { passive: false });

  // Touch swipe when inner screen doesn't scroll.
  let touchStartY = null;
  let touchScrollable = false;
  document.querySelector(".stage").addEventListener("touchstart", (e) => {
    if (document.body.classList.contains("story-active")) { touchStartY = null; touchScrollable = true; return; }
    if (e.touches.length !== 1) return;
    touchStartY = e.touches[0].clientY;
    const scroller = screens[current].querySelector(".screen-scroll");
    touchScrollable = !!(scroller && scroller.scrollHeight > scroller.clientHeight + 6);
  }, { passive: true });
  document.querySelector(".stage").addEventListener("touchend", (e) => {
    if (document.body.classList.contains("story-active")) { touchStartY = null; return; }
    if (touchStartY == null || touchScrollable || performance.now() < wheelCoolUntil) { touchStartY = null; return; }
    const endY = e.changedTouches[0].clientY;
    const dy = touchStartY - endY;
    touchStartY = null;
    if (Math.abs(dy) < 90) return;
    if (dy > 0 && current < N - 1) { wheelCoolUntil = performance.now() + 1100; goTo(current + 1, { animateHero: true }); }
    else if (dy < 0 && current > 0) { wheelCoolUntil = performance.now() + 1100; goTo(current - 1, { dir: -1, animateHero: true }); }
  }, { passive: true });

  addEventListener("hashchange", () => {
    const target = screenIndexFromHash();
    if (target !== current) goTo(target, { animateHero: true });
  });

  /* =====================================================================
     Churn interactive browser (strictly user-controlled)
     ===================================================================== */
  const browser = document.querySelector("[data-churn-browser]");
  if (browser) {
    const tabs = Array.from(browser.querySelectorAll('[role="tab"][data-tab]'));
    const panels = Array.from(browser.querySelectorAll("[data-panel]"));
    const countEl = browser.querySelector(".tab-count");
    const libSummary = browser.querySelector("[data-lib-summary]");
    const bannerText = browser.querySelector("[data-banner-text]");
    const bannerAction = browser.querySelector("[data-banner-action]");
    const dlList = browser.querySelector("[data-dl-list]");
    let libraryCount = parseInt(countEl ? countEl.textContent : "2", 10) || 2;
    const addedTitles = new Set();

    function setTab(name, focusTab) {
      for (const t of tabs) {
        const on = t.dataset.tab === name;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        if (on && focusTab) t.focus({ preventScroll: true });
      }
      for (const p of panels) p.hidden = p.dataset.panel !== name;
    }

    function syncBanner(name) {
      if (!bannerText) return;
      if (name === "search") {
        const last = addedTitles.size > 0 ? Array.from(addedTitles).pop() : "";
        bannerText.textContent = last ? `Sent ${last} to qBittorrent.` : "Pick a release to send it straight to qBittorrent.";
        if (bannerAction) bannerAction.hidden = addedTitles.size === 0;
      } else if (name === "library") {
        bannerText.textContent = "Downloads run through qBittorrent inside a fail-closed VPN.";
        if (bannerAction) bannerAction.hidden = true;
      } else {
        bannerText.textContent = "Direct Play to your client when it supports the codec.";
        if (bannerAction) bannerAction.hidden = true;
      }
    }

    for (const t of tabs) {
      t.addEventListener("click", () => { setTab(t.dataset.tab); syncBanner(t.dataset.tab); });
      t.addEventListener("keydown", (e) => {
        const i = tabs.indexOf(t);
        let next = null;
        if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          setTab(next.dataset.tab, true);
          syncBanner(next.dataset.tab);
        }
      });
    }

    if (bannerAction) bannerAction.addEventListener("click", () => { setTab("library"); syncBanner("library"); });

    const chips = Array.from(browser.querySelectorAll(".chip[data-quality]"));
    const rows = Array.from(browser.querySelectorAll(".release[data-res]"));
    for (const chip of chips) {
      chip.addEventListener("click", () => {
        const q = chip.dataset.quality;
        for (const c of chips) {
          const on = c === chip;
          c.classList.toggle("is-active", on);
          c.setAttribute("aria-pressed", on ? "true" : "false");
        }
        for (const row of rows) row.hidden = q !== "all" && row.dataset.res !== q;
      });
    }

    for (const btn of browser.querySelectorAll(".dl-btn")) {
      btn.addEventListener("click", () => {
        if (btn.classList.contains("is-done")) return;
        btn.classList.add("is-done");
        btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-check"/></svg><span class="dl-label">In Library</span>';
        libraryCount += 1;
        if (countEl) countEl.textContent = String(libraryCount);
        if (libSummary) libSummary.textContent = `${libraryCount} items`;
        const title = btn.dataset.title || "Release";
        const detail = btn.dataset.detail || "";
        addedTitles.add(title);
        if (dlList) {
          const li = document.createElement("li");
          li.className = "dl-item";
          li.innerHTML =
            `<div class="dl-item-top"><span></span><span class="dl-pct ready">Queued</span></div>` +
            `<div class="progress-track"><div class="progress-bar" style="width:8%"></div></div>` +
            `<div class="dl-item-sub"><span></span><span>Sent to qBittorrent</span></div>`;
          li.querySelector(".dl-item-top span").textContent = title;
          li.querySelector(".dl-item-sub span").textContent = detail;
          dlList.prepend(li);
        }
        syncBanner("search");
      });
    }

    const playBtn = browser.querySelector("[data-play-toggle]");
    const playerState = browser.querySelector("[data-player-state]");
    if (playBtn) {
      let playing = true;
      playBtn.addEventListener("click", () => {
        playing = !playing;
        playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
        playBtn.setAttribute("aria-label", playing ? "Pause preview" : "Play preview");
        playBtn.innerHTML = `<svg class="icon" aria-hidden="true"><use href="${playing ? "#i-pause" : "#i-play"}"/></svg>`;
        if (playerState) playerState.textContent = playing ? "1080p · Direct Play" : "Paused · 1080p";
      });
    }
  }

  /* ---------- Copy buttons ---------- */
  for (const btn of document.querySelectorAll("[data-copy-cmd]")) {
    btn.addEventListener("click", async () => {
      const cmd = btn.dataset.copyCmd;
      try {
        if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(cmd);
        else {
          const ta = document.createElement("textarea");
          ta.value = cmd; ta.style.position = "fixed"; ta.style.opacity = "0";
          document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
        }
        btn.classList.add("is-copied");
        const label = btn.querySelector("span");
        if (label) label.textContent = "Copied";
        setTimeout(() => { btn.classList.remove("is-copied"); if (label) label.textContent = "Copy"; }, 2000);
      } catch (_) {
        const label = btn.querySelector("span");
        if (label) label.textContent = "Select & copy";
      }
    });
  }

  /* =====================================================================
     Boot (synchronous, before first paint)
     ===================================================================== */
  const initial = screenIndexFromHash();
  current = initial;
  screens.forEach((s, i) => {
    const active = i === initial;
    s.classList.toggle("is-active", active);
    if (active) { s.removeAttribute("inert"); s.setAttribute("aria-hidden", "false"); }
    else { s.setAttribute("inert", ""); s.setAttribute("aria-hidden", "true"); }
  });
  updateChrome(false);
  if (location.hash && location.hash !== "#" + screens[initial].dataset.hash) {
    try { history.replaceState(null, "", "#" + screens[initial].dataset.hash); } catch (_) {}
  }

  if (root.classList.contains("intro-playing")) {
    let landedHandled = false;
    document.addEventListener("intro:landed", () => {
      if (landedHandled) return;
      landedHandled = true;
      if (current === 0) playAboutSequence();
      else pitchArrivalRitual(screens[current]);
    }, { once: true });
    // Safety: never leave hero text hidden if intro is removed unexpectedly.
    setTimeout(() => {
      if (!landedHandled) {
        landedHandled = true;
        root.classList.remove("intro-playing");
        root.classList.add("intro-landed");
        document.querySelector(".intro")?.remove();
        document.querySelectorAll("#screen-about [data-hero-beat]").forEach((el) => el.classList.add("is-in"));
      }
    }, 7500);
  } else {
    document.querySelectorAll("#screen-about [data-hero-beat]").forEach((el) => el.classList.add("is-in"));
  }
})();
