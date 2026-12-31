// Churn's intro animation (adapted from Churn's site, MIT; theme and intro also from Churn Home website by malpern, MIT),
// tuned for "Jacob Velasquez" and a steady, one-thing-at-a-time landing sequence.
(function () {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NAME = "Jacob Velasquez";
  const TAGLINE = "Welcome to my site!";

  function announceReady() {
    root.classList.add("intro-landed");
    document.dispatchEvent(new CustomEvent("intro:landed"));
  }

  if (!root.classList.contains("intro-playing")) {
    requestAnimationFrame(announceReady);
    return;
  }

  const overlay = document.createElement("div");
  overlay.className = "intro";
  overlay.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  const mark = document.createElement("div");
  mark.className = "intro-mark";
  const word = document.createElement("div");
  word.className = "intro-word";
  const letters = [...NAME].map((ch) => {
    const span = document.createElement("span");
    span.textContent = ch === " " ? " " : ch;
    word.appendChild(span);
    return span;
  });
  const tagline = document.createElement("p");
  tagline.className = "intro-tagline";
  tagline.textContent = TAGLINE;
  mark.append(word, tagline);
  const hint = document.createElement("p");
  hint.className = "intro-skip-hint";
  hint.textContent = "Click or press any key to skip";
  overlay.append(canvas, mark, hint);
  document.body.appendChild(overlay);

  const spring = (response) => (t) => {
    const w = (2 * Math.PI) / response;
    return 1 - (1 + w * t) * Math.exp(-w * t);
  };
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  function animator(apply) {
    let value = 0, raf = 0;
    return {
      get value() { return value; },
      to(target, curve, seconds) {
        cancelAnimationFrame(raf);
        const from = value, start = performance.now();
        const frame = (now) => {
          const t = (now - start) / 1000;
          const k = t >= seconds ? 1 : curve(t);
          value = from + (target - from) * k;
          apply(value);
          if (t < seconds) raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      },
    };
  }

  const size = () => parseFloat(getComputedStyle(word).fontSize);
  let landing = false;
  // Normalized per-letter stagger so all 14 glyphs reach exact opacity 1 at g = 1.
  const spanLead = 0.36;
  const step = spanLead / Math.max(1, letters.length - 1);
  const gathered = animator((g) => {
    const s = size();
    const apart = reduce ? 0 : 1 - g;
    word.style.gap = landing ? "0px" : `${-s * 0.02 + apart * s * 0.22}px`;
    letters.forEach((span, i) => {
      const local = reduce ? g : Math.min(Math.max((g - i * step) / (1 - spanLead), 0), 1);
      const away = reduce ? 0 : 1 - local;
      span.style.opacity = local;
      span.style.filter = away > 0.001 ? `blur(${away * s * 0.16}px)` : "none";
      span.style.transform = `translateY(${away * s * 0.32}px)`;
    });
  });
  gathered.to(0, () => 1, 0);

  const ctx = canvas.getContext("2d");
  const night = [17, 17, 17], roast = [41, 33, 26], amber = [158, 92, 41], peach = [255, 224, 194];
  const mix = (a, b, t) => { t = Math.min(Math.max(t, 0), 1); return a.map((v, i) => Math.round(v + (b[i] - v) * t)); };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  let stirredAt = null, stopped = false;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2) * 0.5;
    canvas.width = Math.ceil(innerWidth * dpr);
    canvas.height = Math.ceil(innerHeight * dpr);
  }
  resize();
  addEventListener("resize", resize);

  function glow(x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function draw(now) {
    if (stopped) return;
    const W = canvas.width, H = canvas.height, D = Math.hypot(W, H);
    const seconds = reduce ? 10 : stirredAt == null ? 0 : (now - stirredAt) / 1000;
    const p = reduce ? 1 : 1 - Math.exp(-seconds / 0.9);
    const bloom = reduce ? 1 : Math.min(seconds / 1.2, 1);

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = rgba(night, 1);
    ctx.fillRect(0, 0, W, H);

    const angle = p * 2.4 * Math.PI;
    const radius = 0.14 * (1 - p) + 0.04;
    const cx = (0.5 + Math.cos(angle) * radius) * W, cy = (0.5 + Math.sin(angle) * radius) * H;
    const drag = 0.08 * Math.sin(p * Math.PI);
    const strength = bloom * (0.3 + 0.7 * (1 - p));
    const edge = (at) => { const f = Math.max(0, Math.cos(angle + Math.PI * 0.75 - at)); return mix(roast, amber, strength * f * f); };

    ctx.globalAlpha = bloom;
    glow((0.5 + drag) * W, 0, D * 0.45, edge(-Math.PI / 2), 1);
    glow(0, (0.5 - drag) * H, D * 0.45, edge(Math.PI), 1);
    glow(W, (0.5 + drag) * H, D * 0.45, edge(0), 1);
    glow((0.5 - drag) * W, H, D * 0.45, edge(Math.PI / 2), 1);
    glow(cx, cy, D * 0.38, mix(night, peach, bloom * (0.12 + 0.3 * (1 - p))), 1);
    ctx.globalAlpha = 1;

    if (!reduce && seconds < 1.8) {
      const t = Math.min(Math.max(seconds / 1.4, 0), 1);
      const opening = easeOut(t);
      const fade = seconds < 0.5 ? seconds / 0.5 : Math.max(0, 1 - (seconds - 0.5) / 1.3);
      const scale = W / innerWidth;
      ctx.globalCompositeOperation = "lighter";
      glow(W / 2, H / 2, (40 + opening * 760) * scale, peach, 0.6 * fade);
    }
    if (seconds < 6) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  const timers = [];
  const after = (seconds, fn) => { timers.push(setTimeout(fn, seconds * 1000)); };
  let finished = false, revealed = false;

  function riseTagline(duration) {
    tagline.style.transition = `opacity ${duration}s ease-out`;
    tagline.style.opacity = 1;
  }

  function finish(quick) {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    if (gathered.value < 1) gathered.to(1, easeOut, 0.3);

    if (!revealed) {
      revealed = true;
      root.classList.remove("intro-playing");
      root.classList.add("intro-reveal");
      document.dispatchEvent(new CustomEvent("intro:reveal"));
    }

    const glide = reduce ? 0.28 : quick ? 0.34 : 0.58;
    const target = document.querySelector("[data-intro-jacob]");
    const targetScreen = target && target.closest(".screen");
    if (target) void target.offsetWidth;
    const tText = target ? target.firstChild : null;
    const targetVisible = !!(target && tText && tText.nodeType === 3 && target.getBoundingClientRect().width > 0 && (!targetScreen || targetScreen.classList.contains("is-active")));

    if (targetVisible && !reduce) {
      const s = size();
      const targetLineHeight = parseFloat(getComputedStyle(target).lineHeight) / parseFloat(getComputedStyle(target).fontSize);
      const scale = parseFloat(getComputedStyle(target).fontSize) / s;
      const range = document.createRange();
      landing = true;
      word.style.transform = "none";
      word.style.transition = "none";
      letters.forEach((span, i) => {
        if (i < 5) {
          span.style.opacity = 1;
          span.style.filter = "none";
          span.style.lineHeight = String(targetLineHeight);
          const sr = span.getBoundingClientRect();
          range.setStart(tText, i);
          range.setEnd(tText, i + 1);
          const cr = range.getBoundingClientRect();
          const dx = cr.left - sr.left;
          const dy = cr.top - sr.top;
          span.style.transformOrigin = "0 0";
          span.style.transition = `transform ${glide}s cubic-bezier(.2,.8,.2,1)`;
          span.style.transform = `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${scale.toFixed(5)})`;
          return;
        }
        const fd = Math.min(0.28, glide * 0.52);
        span.style.transition = `opacity ${fd}s ease-out, filter ${fd}s ease-out, transform ${fd}s ease-out`;
        span.style.opacity = 0;
        span.style.filter = "blur(8px)";
        span.style.transform = "translateY(-8px)";
      });
    } else {
      word.style.transition = `opacity ${glide}s ease-out`;
      word.style.opacity = 0;
    }
    tagline.style.transition = "opacity .25s ease-out";
    tagline.style.opacity = 0;
    overlay.classList.add("leaving");
    setTimeout(() => {
      stopped = true;
      overlay.remove();
      removeEventListener("resize", resize);
      announceReady();
    }, (glide + 0.12) * 1000);
  }

  try { sessionStorage.setItem("jacob-intro-played", "1"); } catch (_) {}

  if (reduce) {
    after(0.25, () => gathered.to(1, (t) => t / 0.5, 0.5));
    after(0.8, () => riseTagline(0.5));
    after(2.1, () => finish(false));
  } else {
    stirredAt = performance.now();
    after(0.45, () => gathered.to(1, spring(1.0), 1.8));
    after(1.55, () => riseTagline(0.7));
    after(2.85, () => finish(false));
  }

  const skip = () => finish(true);
  overlay.addEventListener("click", skip);
  addEventListener("keydown", skip, { once: true });
})();
