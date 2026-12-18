(() => {
  "use strict";

  const SITE = window.SITE;
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* =================================================================
     Dates
     ================================================================= */
  function parseDate(s) {
    const [y, m, d] = String(s).split("-").map(Number);
    const month = m ? m - 1 : 0;
    const day = d ? d - 1 : 0;
    // fractional year; undated months/days sit in the middle-ish of their span
    const frac = m ? (month + (d ? day / 31 : 0.5)) / 12 : 0.5;
    return { year: y, t: y + frac };
  }
  function dateText(e) { return e.dateLabel || formatDate(e.date); }
  function formatDate(s) {
    const [y, m, d] = String(s).split("-").map(Number);
    if (d) return `${d} ${MONTHS[m - 1]} ${y}`;
    if (m) return `${MONTHS[m - 1]} ${y}`;
    return String(y);
  }

  /* =================================================================
     Ambient: blurry waving vegetation
     ================================================================= */
  const veg = (() => {
    const canvas = $("#veg");
    const ctx = canvas.getContext("2d");
    const SCALE = 0.35; // low-res render; the blur hides it and it's cheap
    let w = 0, h = 0, fronds = [], orbs = [];

    function build() {
      w = canvas.width = Math.ceil(innerWidth * SCALE) + 30;
      h = canvas.height = Math.ceil(innerHeight * SCALE) + 30;
      fronds = [];
      const layers = [
        { n: 40, hue: [95, 140], light: [14, 22], hMin: 0.55, hMax: 1.0, width: 0.018, amp: 0.05 },
        { n: 55, hue: [80, 130], light: [22, 34], hMin: 0.35, hMax: 0.8, width: 0.014, amp: 0.08 },
        { n: 45, hue: [60, 110], light: [32, 48], hMin: 0.2, hMax: 0.55, width: 0.012, amp: 0.12 },
      ];
      layers.forEach((L, depth) => {
        for (let i = 0; i < L.n; i++) {
          fronds.push({
            depth,
            x: Math.random() * (w + 40) - 20,
            hgt: h * (L.hMin + Math.random() * (L.hMax - L.hMin)),
            lean: (Math.random() - 0.5) * 0.5,
            wid: w * L.width * (0.6 + Math.random()),
            amp: L.amp * (0.6 + Math.random() * 0.8),
            phase: Math.random() * Math.PI * 2,
            speed: 0.5 + Math.random() * 0.5,
            color: `hsl(${L.hue[0] + Math.random() * (L.hue[1] - L.hue[0])} ${35 + Math.random() * 25}% ${L.light[0] + Math.random() * (L.light[1] - L.light[0])}%)`,
          });
        }
      });
      orbs = Array.from({ length: 14 }, () => ({
        x: Math.random() * w, y: Math.random() * h * 0.7,
        r: h * (0.04 + Math.random() * 0.1),
        a: 0.08 + Math.random() * 0.18,
        dx: (Math.random() - 0.5) * 0.08, ph: Math.random() * 6,
      }));
    }

    function draw(time) {
      const t = time / 1000 * (reducedMotion ? 0.25 : 1);
      // sky / light
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#c9cf9c");
      g.addColorStop(0.45, "#6f8a5a");
      g.addColorStop(1, "#1a2a1c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // drifting light (bokeh)
      for (const o of orbs) {
        o.x = (o.x + o.dx + w) % w;
        const rg = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        const a = o.a * (0.7 + 0.3 * Math.sin(t * 0.6 + o.ph));
        rg.addColorStop(0, `rgba(255,240,190,${a})`);
        rg.addColorStop(1, "rgba(255,240,190,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
      }

      // wind: slow swell plus gusts that travel across the field
      const swell = Math.sin(t * 0.35) * 0.6 + Math.sin(t * 0.13) * 0.4;
      for (const f of fronds) {
        const gust = Math.sin(t * 0.9 - f.x / w * 4) * 0.5 + 0.5;
        const sway = (Math.sin(t * f.speed + f.phase) * 0.6 + swell * 0.8 + gust * 0.7) * f.amp;
        const bx = f.x, by = h + 4;
        const tipX = bx + (f.lean + sway) * f.hgt;
        const tipY = by - f.hgt * (1 - Math.abs(sway) * 0.25);
        const cx = bx + (f.lean * 0.3 + sway * 0.45) * f.hgt;
        const cy = by - f.hgt * 0.55;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.moveTo(bx - f.wid, by);
        ctx.quadraticCurveTo(cx - f.wid * 0.6, cy, tipX, tipY);
        ctx.quadraticCurveTo(cx + f.wid * 0.6, cy, bx + f.wid, by);
        ctx.closePath();
        ctx.fill();
      }
      // low mist
      const mist = ctx.createLinearGradient(0, h * 0.6, 0, h);
      mist.addColorStop(0, "rgba(12,18,15,0)");
      mist.addColorStop(1, "rgba(12,18,15,.55)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, w, h);
    }

    let running = false;
    function loop(time) {
      if (!running) return;
      draw(time);
      requestAnimationFrame(loop);
    }
    addEventListener("resize", build);
    build();
    return {
      start() { if (!running) { running = true; requestAnimationFrame(loop); } },
      stop() { running = false; },
    };
  })();

  /* =================================================================
     Intro
     ================================================================= */
  function setupIntro() {
    const intro = SITE.intro || {};
    document.title = SITE.title;
    $("#siteTitle").textContent = SITE.title;
    $("#siteSubtitle").textContent = SITE.subtitle || "";
    $("#enterBtn").textContent = intro.invite || "Enter";
    $("#introHint").textContent = intro.hint || "Best viewed in landscape on a tablet or larger";

    if (intro.video) {
      const v = $("#introVideo");
      v.src = intro.video;
      v.hidden = false;
      v.style.filter = `blur(${intro.blur ?? 18}px)`;
      $("#veg").hidden = true;
      v.play().catch(() => {});
    } else {
      veg.start();
    }

    $("#enterBtn").addEventListener("click", enter, { once: true });
    music.want("intro");
    music.begin();
  }

  // Where the journey begins when the visitor steps inside: SITE.startAt, e.g. "1961"
  // or "1961-03". Anything earlier stays on the timeline, a step back from the start.
  function startIndex() {
    const want = String(SITE.startAt ?? "").trim();
    if (!want) return 0;
    const i = entries.findIndex((e) => String(e.date) === want || e.year === Number(want));
    return i < 0 ? 0 : i;
  }

  function enter() {
    music.want("timeline");
    const from = startIndex();
    if (from > 0) pos = entries[from].x - 260;   // glide in from just before it
    $("#intro").classList.add("leaving");
    $("#app").hidden = false;
    void $("#app").offsetWidth; // let the fade-in transition start from 0
    document.body.classList.add("in-app");
    setTimeout(() => ($("#intro").hidden = true), 1600);
    checkOrientation();
    layout();
    // go to the opening entry by name, rather than whichever one happens to be next
    setTimeout(() => { setPlaying(true); goTo(from, { keepPlaying: true, glide: true }); }, 1400);
  }

  /* =================================================================
     Timeline data & layout
     ================================================================= */
  const PX_PER_YEAR = 120;
  const MIN_GAP = 22;
  // entries written in content.js + those generated from the media/ folder
  const allEntries = [...(SITE.entries || []), ...(window.MEDIA_ENTRIES || [])];
  if (!allEntries.length) allEntries.push({ date: String(new Date().getFullYear()), lane: "life", type: "note",
    title: "Nothing here yet", text: "Add photos, videos and notes to the media folder." });
  const entries = allEntries
    .map((e, i) => ({ ...e, ...parseDate(e.date), i }))
    .sort((a, b) => a.t - b.t);
  entries.forEach((e, i) => (e.i = i));

  const laneKeys = Object.keys(SITE.lanes);
  const firstRealYear = (entries.find((e) => !/^before/i.test(e.dateLabel || "")) || entries[0]).year;
  const firstYear = Math.floor(entries[0].t) - 1;
  const lastYear = Math.ceil(entries[entries.length - 1].t) + 1;
  const xOf = (t) => (t - firstYear) * PX_PER_YEAR;
  const trackWidth = xOf(lastYear);

  // nudge markers apart if they'd overlap (anywhere on the line, since autoplay visits them in order)
  let prevX = -Infinity;
  for (const e of entries) {
    e.x = Math.max(xOf(e.t), prevX + MIN_GAP);
    prevX = e.x;
  }

  const track = $("#track");
  const viewport = $("#viewport");
  const markers = [];

  function buildTrack() {
    track.style.width = `${trackWidth}px`;
    laneKeys.forEach((k, li) => {
      const line = el("div", "lane-line");
      line.style.top = laneY(li);
      track.append(line);
    });
    for (let y = firstYear; y <= lastYear; y++) {
      const tk = el("div", "tick" + (y % 10 === 0 ? " decade" : ""));
      tk.style.left = `${xOf(y)}px`;
      if ((y % 10 === 0 || y % 5 === 0) && y >= firstRealYear) tk.append(el("span", null, y));
      track.append(tk);
    }
    for (const e of entries) {
      const lane = SITE.lanes[e.lane] || { color: "#fff", label: e.lane };
      const li = Math.max(0, laneKeys.indexOf(e.lane));
      const m = el("button", `marker lane-${li}`);
      // focusing an off-screen marker must not scroll the clipped track
      m.addEventListener("focus", () => { viewport.scrollLeft = 0; });
      m.dataset.type = e.type;
      m.style.left = `${e.x}px`;
      m.style.top = laneY(li);
      m.style.setProperty("--c", lane.color);
      m.setAttribute("aria-label", `${dateText(e)}: ${e.title || e.type}`);
      m.append(el("i"), el("span", "label", `${dateText(e)} · ${e.title || ""}`));
      m.addEventListener("click", (ev) => {
        if (dragMoved) return;
        ev.stopPropagation();
        goTo(e.i, { keepPlaying: playing });
      });
      track.append(m);
      markers.push(m);
    }
    const legend = $("#legend");
    for (const k of laneKeys) {
      const s = el("span");
      const dot = el("i");
      dot.style.background = SITE.lanes[k].color;
      s.append(dot, SITE.lanes[k].label);
      legend.append(s);
    }
  }
  function laneY(i) {
    // lanes spread through the upper ~70% of the viewport, year labels below
    return `${18 + i * (52 / Math.max(1, laneKeys.length - 1))}%`;
  }

  /* =================================================================
     Playback state
     ================================================================= */
  let pos = entries[0].x - 260;  // track x under the playhead
  let vw = 0;
  let playing = false;
  let current = -1;              // index of entry on stage
  let tween = null;              // {from, to, start, dur, done}
  let dwell = null;              // {start, dur, remaining, video, finished}
  let velocity = 0;              // inertia after drag / wheel
  let settleTimer = null;

  function layout() { vw = viewport.clientWidth; }
  addEventListener("resize", () => { layout(); checkOrientation(); });

  function setPlaying(p) {
    playing = p;
    document.body.classList.toggle("playing", p);
    $("#playBtn").setAttribute("aria-label", p ? "Pause" : "Play");
    if (p && dwell && dwell.paused) {
      dwell.start = performance.now() - dwell.elapsed;
      dwell.paused = false;
    }
    if (!p && dwell && !dwell.paused) {
      dwell.elapsed = performance.now() - dwell.start;
      dwell.paused = true;
    }
  }

  function play() {
    setPlaying(true);
    velocity = 0;
    // resume a half-finished stop if we're still parked on it
    if (dwell && !dwell.finished && current >= 0 && Math.abs(pos - entries[current].x) < 2) {
      if (dwell.video && dwell.video.paused) dwell.video.play().catch(() => {});
      return;
    }
    advance();
  }
  function pause() { setPlaying(false); }
  function togglePlay() { playing ? pause() : play(); }

  function advance() {
    let next = entries.findIndex((e) => e.x > pos + 1);
    if (next === -1) {
      // reached the end: sweep back to the beginning and carry on
      if (playing) next = 0;
      else return;
    }
    goTo(next, { keepPlaying: true, glide: true });
  }

  function goTo(i, { keepPlaying = false, glide = false } = {}) {
    if (!keepPlaying) setPlaying(false);
    i = clamp(i, 0, entries.length - 1);
    velocity = 0;
    clearTimeout(settleTimer);
    const to = entries[i].x;
    const dist = Math.abs(to - pos);
    // autoplay glides; a jump the visitor asked for is quicker
    const base = glide ? (SITE.travelSeconds ?? 2.2) * 1000 : 800;
    const dur = dist < 1 ? 0 : clamp(base * Math.sqrt(dist / 300), 500, base * 1.6);
    endDwell();
    tween = { from: pos, to, start: performance.now(), dur, done: () => show(i, true) };
  }

  function step(dir) {
    const ref = current >= 0 && Math.abs(entries[current].x - pos) < 2 ? current : null;
    let i;
    if (ref != null) i = ref + dir;
    else if (dir > 0) i = entries.findIndex((e) => e.x > pos + 1);
    else i = entries.map((e) => e.x < pos - 1).lastIndexOf(true);
    if (i < 0 || i >= entries.length) return;
    goTo(i, { keepPlaying: playing });
  }

  /* =================================================================
     Stage
     ================================================================= */
  const stage = $("#stageInner");

  function show(i, startDwell) {
    const e = entries[i];
    if (current !== i) {
      current = i;
      markers.forEach((m, k) => m.classList.toggle("active", k === i));
      renderCard(e);
    }
    if (startDwell) beginDwell(e);
  }

  function renderCard(e) {
    const old = stage.querySelector(".card:not(.out)");
    if (old) {
      old.classList.add("out");
      old.querySelectorAll("video").forEach((v) => v.pause());
      setTimeout(() => old.remove(), 500);
    }
    const lane = SITE.lanes[e.lane] || { color: "#fff", label: e.lane };
    const card = el("article", "card");
    card.style.gridArea = "1 / 1";

    const meta = el("div", "meta");
    const dot = el("i", "dot");
    dot.style.background = lane.color;
    meta.append(dot, el("span", null, dateText(e)), el("span", null, "·"), el("span", null, lane.label));

    $("#ambientPhoto").classList.remove("on");
    activeGallery = null;

    if (e.type === "note") {
      const note = el("div", "note");
      note.append(heading(e));
      note.append(...paragraphs(e.text));
      // an animation may sit behind the text box, e.g. the clouds behind 1961
      const backdrop = (SITE.backdrops || {})[e.date];
      if (backdrop) {
        const bg = el("div", "backdrop");
        // no drifting words here: the text is in the box in front
        bg.append(builtinAnimation(backdrop, { ...e, text: "" }));
        card.classList.add("has-backdrop");
        card.append(meta, bg, note);
      } else {
        card.append(meta, note);
      }
    } else {
      const media = el("div", "media");
      const node = mediaNode(e);
      if (node) media.append(node);
      card.append(meta);
      card.append(heading(e));
      card.append(media);
      const fill = e.type === "animation" && e.animation === "clouds";
      if (fill) card.classList.add("fill");
      if (e.text && !fill) {
        const caption = el("div", "caption");
        caption.append(...paragraphs(e.text));
        card.append(caption);
      }
      if (e.type === "gallery" && activeGallery) card.append(activeGallery.nav);
      if (e.type === "photo" && e.src) setAmbient(e.src);
    }
    stage.append(card);
  }

  // Split text into paragraphs on blank lines, turning links into links.
  function paragraphs(txt) {
    return String(txt || "").split(/\n\s*\n/).filter(Boolean).map((p) => {
      const para = el("p");
      para.append(...linkify(p.trim()));
      return para;
    });
  }

  /* ---- contact form: sent by a form service, so no email address is shown on the page ---- */
  function buildContactForm(cf) {
    const form = el("form", "contact");
    const field = (label, name, o = {}) => {
      const wrap = el("label", "field");
      wrap.append(el("span", "lbl", label));
      const input = el(o.area ? "textarea" : "input");
      if (o.area) input.rows = 6; else input.type = o.type || "text";
      input.name = name;
      if (o.required) input.required = true;
      if (o.auto) input.autocomplete = o.auto;
      input.maxLength = o.area ? 5000 : 200;
      wrap.append(input);
      if (o.hint) wrap.append(el("span", "hint", o.hint));
      form.append(wrap);
      return input;
    };
    const name = field("Your name", "name", { auto: "name" });
    const email = field("Your email", "email", { type: "email", required: true, auto: "email" });
    const subject = field("Subject", "subject", { required: true });
    const message = field("Message", "message", { area: true, required: true });
    const other = field("Phone or other contact details (optional)", "other_contact", {
      hint: "A phone number or another way to reach you will get you a faster response. If it is on WhatsApp, please say so.",
    });
    // hidden trap for spam robots: people never see or tick it
    const trap = el("input"); trap.type = "checkbox"; trap.name = "botcheck";
    trap.className = "trap"; trap.tabIndex = -1; trap.setAttribute("aria-hidden", "true"); trap.autocomplete = "off";
    form.append(trap);
    const send = el("button", "send", "Submit"); send.type = "submit";
    const status = el("p", "status"); status.setAttribute("role", "status");
    form.append(send, status);

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (trap.checked) return;
      send.disabled = true;
      status.className = "status";
      status.textContent = "Sending…";
      const prefix = cf.subjectPrefix != null ? cf.subjectPrefix : "A Life Unfolding Website Query: ";
      try {
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            access_key: cf.accessKey,
            subject: prefix + subject.value.trim(),
            from_name: name.value.trim() || "Website visitor",
            email: email.value.trim(),
            message: message.value.trim(),
            other_contact: other.value.trim() || "(none given)",
          }),
        });
        const out = await res.json();
        if (!out.success) throw new Error(out.message || "failed");
        form.textContent = "";
        form.append(el("p", "thanks", "Thank you. Your message has been sent, and I will reply as soon as I can."));
      } catch (err) {
        send.disabled = false;
        status.className = "status err";
        status.textContent = "Sorry, that did not send. Please try again in a little while.";
      }
    });
    return form;
  }

  // Turn "[label](https://...)" and bare https:// addresses into web links,
  // "[label](#1990 Book of Changes)" into a jump to that entry on the timeline,
  // and an email address (bare, or as "[label](mailto:...)") into a mail link.
  function linkify(text) {
    const out = [];
    const re = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+|#[^)]+)\)|(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])|([^\s<>"@]+@[a-z0-9.-]+\.[a-z]{2,})/gi;
    let last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) out.push(document.createTextNode(text.slice(last, m.index)));
      const mail = m[4];
      const href = mail ? `mailto:${mail}` : m[2] || m[3];
      const a = el("a", null, m[1] || m[3] || mail);
      if (href.startsWith("#")) {
        const i = findEntry(href.slice(1));
        if (i < 0) { out.push(document.createTextNode(m[1])); last = re.lastIndex; continue; }
        a.href = "#";
        a.className = "jump";
        a.title = `Go to ${dateText(entries[i])} on the timeline`;
        a.addEventListener("click", (ev) => { ev.preventDefault(); goTo(i); });
      } else if (href.startsWith("mailto:")) {
        a.href = href;
      } else {
        a.href = href;
        a.target = "_blank";
        a.rel = "noopener";
        a.addEventListener("click", () => { if (playing) pause(); });
      }
      out.push(a);
      last = re.lastIndex;
    }
    if (last < text.length) out.push(document.createTextNode(text.slice(last)));
    return out;
  }

  // "1990 Book of Changes" or just "Book of Changes" -> index of that entry
  function findEntry(target) {
    const m = target.trim().match(/^(\d{4})\s+(.*)$/);
    const year = m ? Number(m[1]) : null;
    const name = (m ? m[2] : target).trim().toLowerCase();
    return entries.findIndex((e) => (e.title || "").toLowerCase() === name && (year == null || e.year === year));
  }

  // Title shown as "1989 – Paramata Hills" (or "2010–2012 ...", "1990s ...")
  function heading(e) {
    const h = el("h2");
    h.append(el("span", "year", e.dateLabel || String(e.year)));
    if (e.title) h.append(" – " + e.title);
    return h;
  }

  function setAmbient(src) {
    const ambient = $("#ambientPhoto");
    ambient.style.backgroundImage = `url("${src}")`;
    ambient.classList.add("on");
  }

  /* ---- gallery: a dated folder plays as a slideshow ---- */
  let activeGallery = null;
  function makeGallery(e) {
    const items = e.items || [];
    const n = items.length;
    const per = (SITE.galleryPhotoSeconds ?? 4) * 1000;
    const box = el("div", "gallery");
    const nav = el("div", "gnav");
    const prev = el("button", null, "‹"), next = el("button", null, "›"), count = el("span");
    prev.setAttribute("aria-label", "Previous picture");
    next.setAttribute("aria-label", "Next picture");
    if (n > 1) nav.append(prev, count, next);
    let idx = -1, cur = null, slideStart = 0, finishing = false;

    function showSlide(k) {
      idx = (k + n) % n;
      const it = items[idx];
      const node = el(it.type === "video" ? "video" : "img", "slide");
      node.src = it.src;
      if (it.type === "video") {
        Object.assign(node, { playsInline: true, controls: true, autoplay: true });
        node.play?.().catch(() => { node.muted = true; node.play().catch(() => {}); });
        node.addEventListener("ended", () => { if (cur === node) advanceSlide(); });
        node.addEventListener("error", () => { if (cur === node) advanceSlide(); });
      } else {
        node.alt = e.title || "";
        setAmbient(it.src);
      }
      const old = cur;
      cur = node;
      box.append(node);
      requestAnimationFrame(() => node.classList.add("on"));
      if (old) {
        old.classList.remove("on");
        if (old.pause) old.pause();
        setTimeout(() => old.remove(), 1100);
      }
      // warm up the next picture
      const nx = items[(idx + 1) % n];
      if (nx && nx.type !== "video") new Image().src = nx.src;
      count.textContent = `${idx + 1} / ${n}`;
      slideStart = performance.now();
    }
    function advanceSlide() {
      // during auto-play the last picture hands back to the timeline; otherwise loop
      if (idx === n - 1 && playing && dwell && dwell.gallery === api) { finishing = true; finishDwell(); return; }
      if (n > 1) showSlide(idx + 1);
      else slideStart = performance.now();
    }
    prev.addEventListener("click", () => showSlide(idx - 1));
    next.addEventListener("click", () => showSlide(idx + 1));

    const api = {
      box, nav,
      restart() {
        finishing = false;
        if (idx !== 0) showSlide(0);
        else slideStart = performance.now();
      },
      tick(now) {
        if (finishing || !cur || cur.tagName === "VIDEO") return;
        if (now - slideStart >= per) advanceSlide();
      },
      progress() {
        let f = 0;
        if (cur && cur.tagName === "VIDEO") f = cur.duration ? cur.currentTime / cur.duration : 0;
        else f = clamp((performance.now() - slideStart) / per, 0, 1);
        return (idx + f) / n;
      },
    };
    activeGallery = api;
    showSlide(0);
    return box;
  }

  function isVideoFile(src) { return /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(src || ""); }

  function mediaNode(e) {
    if (e.type === "gallery") return makeGallery(e);
    if (e.type === "photo") {
      const img = el("img");
      img.src = e.src;
      img.alt = e.title || "";
      return img;
    }
    if (e.type === "video" || (e.type === "animation" && isVideoFile(e.src))) {
      const v = el("video");
      v.src = e.src;
      if (e.poster) v.poster = e.poster;
      v.playsInline = true;
      v.controls = e.type === "video";
      v.muted = e.type === "animation";
      v.autoplay = true;
      v.preload = "auto";
      // browsers may refuse sound without a recent tap: fall back to muted
      v.play?.().catch(() => { v.muted = true; v.play().catch(() => {}); });
      return v;
    }
    if (e.type === "animation" && e.src) {
      const img = el("img"); // gif / animated svg / webp
      img.src = e.src;
      img.alt = e.title || "";
      return img;
    }
    if (e.type === "animation") return builtinAnimation(e.animation, e);
    return null;
  }

  /* ---- dwell: how long autoplay lingers on an entry ---- */
  function beginDwell(e) {
    const video = stage.querySelector(".card:not(.out) video");
    let dur;
    if (e.duration) dur = e.duration * 1000;
    else if (e.type === "note") {
      const words = `${e.title || ""} ${e.text || ""}`.split(/\s+/).length;
      dur = clamp(words * 280, 4000, 14000);
    } else if (e.type === "photo") dur = 5500;
    else dur = 6000;

    dwell = { start: performance.now(), dur, video: null, finished: false, paused: !playing, elapsed: 0 };
    if (e.type === "gallery" && activeGallery) {
      dwell.gallery = activeGallery;
      activeGallery.restart();
      return;
    }
    if (video && !e.duration) {
      dwell.video = video;
      video.currentTime = 0;
      video.play().catch(() => {});
      video.addEventListener("ended", () => {
        if (dwell && dwell.video === video) finishDwell();
      }, { once: true });
      // if the file is missing, don't get stuck
      video.addEventListener("error", () => { if (dwell && dwell.video === video) dwell.video = null; }, { once: true });
    }
  }
  function endDwell() { dwell = null; $("#dwellBar").style.width = "0"; }
  function finishDwell() {
    if (!dwell) return;
    dwell.finished = true;
    $("#dwellBar").style.width = "0";
    if (playing) advance();
  }

  /* ---- built-in placeholder animations ---- */
  function builtinAnimation(name, e = {}) {
    const c = el("canvas");
    c.width = 960; c.height = 540;
    const ctx = c.getContext("2d");
    const t0 = performance.now();
    const draws = {
      ripples(t) {
        ctx.fillStyle = "rgba(14,24,30,.25)";
        ctx.fillRect(0, 0, 960, 540);
        for (let k = 0; k < 6; k++) {
          const r = ((t * 70 + k * 90) % 540);
          ctx.strokeStyle = `hsla(${190 + k * 12},60%,70%,${1 - r / 540})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(480, 270, r * 1.4, r * 0.6, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      },
      drift(t) {
        ctx.fillStyle = "rgba(30,16,24,.18)";
        ctx.fillRect(0, 0, 960, 540);
        for (let k = 0; k < 40; k++) {
          const x = (k * 97 + t * (20 + (k % 7) * 9)) % 1000 - 20;
          const y = 270 + Math.sin(t * 0.8 + k) * (80 + (k % 5) * 30);
          ctx.fillStyle = `hsla(${10 + k * 4},70%,${55 + (k % 3) * 10}%,.8)`;
          ctx.beginPath();
          ctx.arc(x, y, 4 + (k % 4) * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    };
    // Clouds filling the whole upper panel, with the entry's words drifting among them
    if (name === "clouds") {
      c.className = "fill-canvas";
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", e.text || e.title || "");
      const rnd = (k) => { const x = Math.sin(k * 127.1) * 43758.5453; return x - Math.floor(x); };
      const clusters = Array.from({ length: 16 }, (_, k) => ({
        x: rnd(k + 1) * 1.4 - 0.2, y: 0.08 + rnd(k + 50) * 0.86, speed: 0.006 + rnd(k + 90) * 0.01,
        scale: 0.6 + rnd(k + 130) * 0.8, ph: rnd(k + 170) * 6, front: k % 3 === 0,
        bits: Array.from({ length: 8 }, (_, j) => ({
          dx: (j - 3.5) * 0.045 + (rnd(k * 9 + j) - 0.5) * 0.03, dy: (rnd(k * 7 + j + 3) - 0.6) * 0.07,
          r: 0.07 + rnd(k * 5 + j + 11) * 0.06, ph: rnd(k * 3 + j) * 6,
        })),
      }));
      // split into sentences without a lookbehind, which older Safari (before 16.4) cannot parse
      const phrases = (String(e.text || "").replace(/\s+/g, " ").match(/[^?.!]+[?.!]*/g) || []).map((p) => p.trim()).filter(Boolean);
      const words = phrases.map((txt, k) => ({
        txt, x: 0.3 + rnd(k + 300) * 0.4, y: 0.4 + (k / Math.max(1, phrases.length - 1)) * 0.38,
        dir: rnd(k + 400) * Math.PI * 2, ph: rnd(k + 500) * 6,
      }));
      let W = 0, H = 0, last = 0;
      const wrap = (txt, maxW) => {
        const out = []; let line = "";
        for (const w of txt.split(" ")) {
          const tryL = line ? line + " " + w : w;
          if (ctx.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL;
        }
        if (line) out.push(line);
        return out;
      };
      const drawClouds = (t, front) => {
        for (const cl of clusters) {
          if (cl.front !== front) continue;
          const cx = ((((cl.x + t * cl.speed) % 1.5) + 1.5) % 1.5 - 0.25) * W;
          const cy = (cl.y + Math.sin(t * 0.2 + cl.ph) * 0.02) * H;
          for (const b2 of cl.bits) {
            const r = b2.r * H * cl.scale * (1 + 0.15 * Math.sin(t * 0.35 + b2.ph));
            const x = cx + b2.dx * W * cl.scale + Math.sin(t * 0.3 + b2.ph) * 0.006 * W;
            const y = cy + b2.dy * H * cl.scale + Math.cos(t * 0.33 + b2.ph) * 0.006 * H;
            const a = front ? 0.28 : 0.55;
            const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
            rg.addColorStop(0, `rgba(255,250,246,${a})`);
            rg.addColorStop(0.6, `rgba(240,245,232,${a * 0.45})`);
            rg.addColorStop(1, "rgba(234,241,228,0)");
            ctx.fillStyle = rg;
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          }
        }
      };
      draws.clouds = (t) => {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
        if (w && h && (w !== c.width || h !== c.height)) { c.width = w; c.height = h; }
        W = c.width; H = c.height;
        const dt = Math.min(0.1, t - last); last = t;
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, "#c9cf9c"); g.addColorStop(0.45, "#6f8a5a"); g.addColorStop(1, "#1a2a1c");
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        drawClouds(t, false);
        // words wander slowly in random directions, gently fading in and out
        const size = Math.max(16, Math.min(W / 26, H / 11));
        ctx.font = `italic ${size}px "Cormorant Garamond", Georgia, serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const top = 0.32, bottom = 0.88;      // keep clear of the title
        for (const wd of words) {
          wd.lines = wrap(wd.txt, W * 0.42);
          wd.bw = Math.max(...wd.lines.map((l) => ctx.measureText(l).width)) / W;
          wd.bh = (wd.lines.length * size * 1.15) / H;
          wd.dir += (Math.sin(t * 0.37 + wd.ph) + Math.sin(t * 0.13 + wd.ph * 2)) * 0.6 * dt;
          wd.x += Math.cos(wd.dir) * 0.018 * dt; wd.y += Math.sin(wd.dir) * 0.022 * dt;
        }
        // phrases gently push each other apart so they never sit on top of one another
        for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
          const p1 = words[i], p2 = words[j];
          const ox = (p1.bw + p2.bw) / 2 + 0.02 - Math.abs(p1.x - p2.x);
          const oy = (p1.bh + p2.bh) / 2 + 0.03 - Math.abs(p1.y - p2.y);
          if (ox > 0 && oy > 0) {
            const k = Math.min(1, dt * 2);
            if (oy * H < ox * W) { const sy = p1.y < p2.y ? -1 : 1; p1.y += sy * oy * k / 2; p2.y -= sy * oy * k / 2; }
            else { const sx = p1.x < p2.x ? -1 : 1; p1.x += sx * ox * k / 2; p2.x -= sx * ox * k / 2; }
          }
        }
        for (const wd of words) {
          const minX = 0.04 + wd.bw / 2, maxX = 0.96 - wd.bw / 2, minY = top + wd.bh / 2, maxY = bottom - wd.bh / 2;
          if (wd.x < minX || wd.x > maxX) { wd.dir = Math.PI - wd.dir; wd.x = Math.min(maxX, Math.max(minX, wd.x)); }
          if (wd.y < minY || wd.y > maxY) { wd.dir = -wd.dir; wd.y = Math.min(maxY, Math.max(minY, wd.y)); }
          const alpha = 0.55 + 0.4 * Math.sin(t * 0.35 + wd.ph);
          const lines = wd.lines;
          ctx.shadowColor = "rgba(18,34,20,.55)"; ctx.shadowBlur = size * 0.6;
          // a dark outline so the pale words still read against the light top of the sky
          ctx.lineJoin = "round"; ctx.lineWidth = Math.max(1, size * 0.04);
          ctx.strokeStyle = `rgba(22,38,24,${alpha * 0.55})`;
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          lines.forEach((ln, i) => {
            const y = wd.y * H + (i - (lines.length - 1) / 2) * size * 1.15;
            ctx.strokeText(ln, wd.x * W, y);
            ctx.fillText(ln, wd.x * W, y);
          });
          ctx.shadowBlur = 0;
        }
        drawClouds(t, true);   // a thin veil of cloud passes in front of the words
      };
    }
    const fn = draws[name] || draws.ripples;
    (function frame(now) {
      if (!c.isConnected && now - t0 > 1000) return; // card removed
      fn((now - t0) / 1000);
      requestAnimationFrame(frame);
    })(t0);
    return c;
  }

  /* =================================================================
     Manual control: drag, wheel, keys
     ================================================================= */
  let dragging = false, dragMoved = false, lastX = 0, lastT = 0;

  function manualTouch() {
    if (playing) pause();
    tween = null;
    clearTimeout(settleTimer);
  }

  viewport.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    dragging = true; dragMoved = false;
    lastX = ev.clientX; lastT = performance.now();
    velocity = 0;
    viewport.classList.add("dragging");
  });
  addEventListener("pointermove", (ev) => {
    if (!dragging) return;
    const dx = ev.clientX - lastX;
    if (!dragMoved && Math.abs(dx) < 4) return;
    if (!dragMoved) { dragMoved = true; manualTouch(); viewport.setPointerCapture?.(ev.pointerId); }
    const now = performance.now();
    pos -= dx;
    velocity = -dx / Math.max(1, now - lastT) * 16;
    lastX = ev.clientX; lastT = now;
  });
  addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove("dragging");
    if (dragMoved) scheduleSettle();
    setTimeout(() => (dragMoved = false), 0);
  });

  viewport.addEventListener("wheel", (ev) => {
    ev.preventDefault();
    manualTouch();
    const d = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
    pos += d * (ev.deltaMode === 1 ? 30 : 1);
    velocity = 0;
    scheduleSettle();
  }, { passive: false });

  // clicking empty track jumps there
  viewport.addEventListener("click", (ev) => {
    if (dragMoved || ev.target.closest(".marker")) return;
    const r = viewport.getBoundingClientRect();
    manualTouch();
    const target = pos + (ev.clientX - r.left - vw / 2);
    tween = { from: pos, to: target, start: performance.now(), dur: 600, done: scheduleSettle };
  });

  addEventListener("keydown", (ev) => {
    if (!document.body.classList.contains("in-app")) return;
    if (ev.code === "Space") { ev.preventDefault(); togglePlay(); }
    else if (ev.key === "ArrowRight") { ev.preventDefault(); step(1); }
    else if (ev.key === "ArrowLeft") { ev.preventDefault(); step(-1); }
  });
  $("#playBtn").addEventListener("click", togglePlay);
  $("#nextBtn").addEventListener("click", () => step(1));
  $("#prevBtn").addEventListener("click", () => step(-1));

  // When the user stops scrubbing, ease onto the nearest entry if one is close.
  function scheduleSettle() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      if (Math.abs(velocity) > 0.5 || dragging) return scheduleSettle();
      let best = -1, bestD = 90;
      entries.forEach((e, k) => { const d = Math.abs(e.x - pos); if (d < bestD) { bestD = d; best = k; } });
      if (best >= 0) {
        tween = { from: pos, to: entries[best].x, start: performance.now(), dur: 450, done: () => show(best, false) };
      }
    }, 220);
  }

  /* =================================================================
     Main loop
     ================================================================= */
  function frame(now) {
    if (tween) {
      const p = tween.dur ? clamp((now - tween.start) / tween.dur, 0, 1) : 1;
      pos = tween.from + (tween.to - tween.from) * ease(p);
      if (p >= 1) { const done = tween.done; tween = null; done && done(); }
    } else if (!dragging && Math.abs(velocity) > 0.05) {
      pos += velocity;
      velocity *= 0.93;
    }
    pos = clamp(pos, -vw / 2 + 40, trackWidth + vw / 2 - 40);

    track.style.transform = `translate3d(${vw / 2 - pos}px,0,0)`;
    // parked on an entry: show its own year (markers can be nudged apart past a year line)
    const parked = current >= 0 && Math.abs(pos - entries[current].x) < 2;
    // before the first dated entry (e.g. the "Before 1961" stretch) no year is shown while moving
    const yearHere = Math.floor(firstYear + pos / PX_PER_YEAR);
    $("#playheadYear").textContent = parked ? (entries[current].dateLabel || entries[current].year)
      : yearHere < firstRealYear ? "" : yearHere;

    if (activeGallery) activeGallery.tick(now);
    if (dwell && !dwell.finished) {
      let p;
      if (dwell.gallery) {
        p = dwell.gallery.progress();
      } else if (dwell.video && dwell.video.duration) {
        p = dwell.video.currentTime / dwell.video.duration;
      } else if (!dwell.video) {
        const elapsed = dwell.paused ? dwell.elapsed : now - dwell.start;
        p = elapsed / dwell.dur;
        if (p >= 1 && playing) finishDwell();
      }
      if (dwell && p != null) $("#dwellBar").style.width = `${clamp(p, 0, 1) * 100}%`;
    }
    requestAnimationFrame(frame);
  }

  /* =================================================================
     Orientation hint
     ================================================================= */
  function checkOrientation() {
    const small = Math.min(innerWidth, innerHeight) < 700;
    const portrait = innerHeight > innerWidth;
    $("#rotateNote").hidden = !(document.body.classList.contains("in-app") && portrait && small);
  }
  setTimeout(checkOrientation, 2000);

  /* =================================================================
     Background music
     ---------------------------------------------------------------
     One track on the opening screen, another once the visitor steps
     inside, crossfading between them. While a film with sound plays the
     music drops out of the way and comes back when it finishes.
     ================================================================= */
  const music = (() => {
    const cfg = SITE.music || {};
    const SRC = { intro: cfg.intro || "", timeline: cfg.timeline || "" };
    const FULL = clamp(cfg.volume ?? 0.45, 0, 1);
    const UNDER = FULL * clamp(cfg.duckTo ?? 0.15, 0, 1);
    const FADE = (cfg.fadeSeconds ?? 2.5) * 1000;
    const any = Boolean(SRC.intro || SRC.timeline);

    const tracks = {};     // key -> audio element, made on first use
    let wanted = null;     // which track this part of the site asks for
    let on = false;        // is the music actually sounding
    let ducked = false;
    const fades = new Map();

    function track(key) {
      if (!SRC[key]) return null;
      if (!tracks[key]) {
        const a = new Audio(SRC[key]);
        a.loop = true;
        a.preload = "auto";
        a.volume = 0;
        a.hidden = true;
        a.dataset.track = key;
        document.body.append(a);   // in the page, so Safari keeps it alive
        tracks[key] = a;
      }
      return tracks[key];
    }

    // volume can't be animated in CSS, so ease it by hand
    function fade(a, to, ms, done) {
      const from = a.volume;
      if (from === to) { if (done) done(); return; }
      cancelAnimationFrame(fades.get(a));
      const start = performance.now();
      (function tick(now) {
        const p = ms ? clamp((now - start) / ms, 0, 1) : 1;
        a.volume = clamp(from + (to - from) * ease(p), 0, 1);
        if (p < 1) fades.set(a, requestAnimationFrame(tick));
        else { fades.delete(a); if (done) done(); }
      })(start);
    }

    const target = () => (ducked ? UNDER : FULL);

    // Browsers refuse sound until the visitor has interacted with the page, so
    // the first play() may be rejected. That is not an error: we just wait for
    // a click and try again, with the speaker button showing the real state.
    function start() {
      const a = track(wanted);
      if (!a || !on) return;
      const p = a.play();
      // A refusal to start without a click turns the speaker off, so one click
      // puts it right. A missing or broken file just means this track is silent
      // - the other one still plays.
      if (p && p.catch) p.catch((err) => {
        if (!err || err.name === "NotAllowedError") { on = false; paint(); }
      });
      fade(a, target(), FADE);
    }

    function stopOthers() {
      Object.entries(tracks).forEach(([k, a]) => {
        if (k === wanted) return;
        fade(a, 0, FADE, () => a.pause());
      });
    }

    function paint() {
      // the same switch shows under the hint on the opening screen and
      // at the top right once inside
      document.querySelectorAll(".sound-btn").forEach((btn) => {
        btn.hidden = !any;
        btn.setAttribute("aria-pressed", String(on));
        btn.classList.toggle("off", !on);
        btn.title = on ? "Turn the music off" : "Turn the music on";
      });
    }

    return {
      // which track belongs to this part of the site
      want(key) {
        if (!any || wanted === key) return;
        wanted = key;
        stopOthers();
        start();
      },
      toggle() {
        on = !on;
        if (on) start();
        else Object.values(tracks).forEach((a) => fade(a, 0, 600, () => a.pause()));
        paint();
      },
      // a film with sound is playing: get out of its way
      duck(yes) {
        if (ducked === yes) return;
        ducked = yes;
        const a = track(wanted);
        if (a && on) fade(a, target(), 500);
      },
      begin() {
        if (!any) { paint(); return; }
        on = true;
        paint();
        start();
        // if the browser turned us down, the first click is our opening
        // (a click on the speaker itself is left to the speaker, or it would
        // switch the music on and straight off again)
        const retry = (ev) => {
          if (ev.target && ev.target.closest && ev.target.closest(".sound-btn")) { drop(); return; }
          drop();
          if (!on) { on = true; paint(); start(); }
        };
        const drop = () => { removeEventListener("pointerdown", retry); removeEventListener("keydown", retry); };
        addEventListener("pointerdown", retry);
        addEventListener("keydown", retry);
      },
    };
  })();

  // A film with a soundtrack pushes the music down; a silent animation doesn't,
  // so the music can carry it. Browsers only say whether a file has sound once
  // they start decoding it, hence the re-check as it plays.
  function hasSound(v) {
    if (v.muted || v.volume === 0) return false;
    if (typeof v.mozHasAudio === "boolean") return v.mozHasAudio;
    if (v.audioTracks && typeof v.audioTracks.length === "number") return v.audioTracks.length > 0;
    if (typeof v.webkitAudioDecodedByteCount === "number") return v.webkitAudioDecodedByteCount > 0;
    return true;  // can't tell: assume it has sound and stay out of the way
  }
  function considerDucking() {
    music.duck([...document.querySelectorAll("video")]
      .some((v) => !v.paused && !v.ended && hasSound(v)));
  }
  // media events don't bubble, so these listen on the way down
  ["play", "pause", "ended", "emptied", "volumechange", "timeupdate"].forEach((type) =>
    document.addEventListener(type, (ev) => {
      if (ev.target.tagName === "VIDEO") considerDucking();
    }, true));

  /* =================================================================
     Top-right menu ("Other Options") and the pages it opens
     ================================================================= */
  function setupOptions() {
    const nav = $("#options");
    const btn = $("#optionsBtn");
    const menu = $("#optionsMenu");
    const page = $("#page");
    const pages = (SITE.pages || []).filter((p) => p && p.title);

    document.querySelectorAll(".sound-btn").forEach((b) => b.addEventListener("click", music.toggle));

    if (!pages.length) { btn.hidden = true; menu.hidden = true; return; }
    btn.textContent = SITE.menu || "Other Options";

    pages.forEach((p, i) => {
      const item = el("button", "pill", p.title);
      item.type = "button";
      item.style.animationDelay = `${i * 0.06}s`;   // they arrive one after another
      item.addEventListener("click", () => { closeMenu(); openPage(i); });
      menu.append(item);
    });

    function openMenu() {
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    }
    function closeMenu() {
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    }
    btn.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));

    function openPage(i) {
      const p = pages[i];
      $("#pageTitle").textContent = p.title;
      const body = $("#pageBody");
      body.textContent = "";
      const cf = SITE.contactForm || {};
      if (p.form && cf.accessKey) {
        body.append(...paragraphs(p.formText || ""));
        body.append(buildContactForm(cf));
      } else {
        body.append(...paragraphs(p.text));
      }
      page.hidden = false;
      if (playing) pause();          // don't let the timeline move on behind the panel
      // nor a film play on behind it, which would hold the music down too
      stage.querySelectorAll("video").forEach((v) => v.pause());
      $("#pageClose").focus();
    }
    function closePage() {
      page.hidden = true;
      btn.focus();
    }
    $("#pageClose").addEventListener("click", closePage);
    // click the dim surround, but not the panel itself
    page.addEventListener("click", (ev) => { if (ev.target === page) closePage(); });

    addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape") return;
      if (!page.hidden) closePage();
      else if (!menu.hidden) closeMenu();
    });
    // clicking anywhere else closes the menu
    addEventListener("pointerdown", (ev) => {
      if (!menu.hidden && !nav.contains(ev.target)) closeMenu();
    });
  }

  /* ================================================================= */
  buildTrack();
  setupIntro();
  setupOptions();
  layout();
  stage.append(Object.assign(el("div", "card welcome"), {
    innerHTML: "Press <em>play</em>, or drag the timeline to wander.",
  }));
  requestAnimationFrame(frame);
})();
