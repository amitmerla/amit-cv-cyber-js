/* =====================================================================
   Keystroke dynamics — enroll a phrase, then verify by rhythm.
   Dwell = key held; flight = gap between keys. Everything stays local.
   ===================================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const PHRASE = "follow the white rabbit";
  const input = $("bioInput"), ghost = $("bioGhost");
  if (!input) return;

  let enrolled = null;      // {dwell:[], flight:[]}
  let down = {}, events = [];

  function reset(full) {
    down = {}; events = []; input.value = ""; paintGhost();
    if (full) {
      enrolled = null;
      $("bioStep").textContent = "step 1 / 2 · enroll";
      $("bioInstr").textContent = "to enroll your rhythm.";
      $("bioVerdictLabel").textContent = "waiting for enrollment…";
      $("bioScore").textContent = "—";
      $("bioArc").style.strokeDashoffset = 327;
      $("bioArc").style.stroke = "";
      $("bioFeats").innerHTML = "";
      draw($("dwellChart"), [], []); draw($("flightChart"), [], []);
    }
  }

  function paintGhost() {
    const v = input.value;
    ghost.innerHTML = `<span class="t">${esc(v)}</span>${esc(PHRASE.slice(v.length))}`;
  }
  const esc = s => s.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

  input.addEventListener("keydown", e => {
    if (e.key.length !== 1 || e.repeat) return;
    down[e.code + e.key] = performance.now();
    events.push({ k: e.key, d: performance.now(), u: null, id: e.code + e.key });
  });
  input.addEventListener("keyup", e => {
    const ev = [...events].reverse().find(x => x.id === e.code + e.key && x.u === null);
    if (ev) ev.u = performance.now();
  });
  input.addEventListener("input", () => {
    const v = input.value;
    if (!PHRASE.startsWith(v)) {
      input.classList.add("bad"); setTimeout(() => input.classList.remove("bad"), 300);
      reset(false); return;
    }
    paintGhost();
    if (v === PHRASE) setTimeout(finish, 60);
  });

  function features() {
    const ev = events.filter(x => x.u !== null).slice(-PHRASE.length);
    const dwell = ev.map(x => Math.min(400, x.u - x.d));
    const flight = ev.slice(1).map((x, i) => Math.max(0, Math.min(600, x.d - ev[i].d)));
    return { dwell, flight };
  }
  const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };

  function finish() {
    const f = features();
    if (f.dwell.length < PHRASE.length - 3) {
      $("bioVerdictLabel").textContent = "✘ no keystroke timing — pasted or automated input rejected";
      $("bioScore").textContent = "0"; $("bioArc").style.strokeDashoffset = 327;
      $("bioFeats").innerHTML = li(`${f.dwell.length} key events for ${PHRASE.length} characters`) + li("a human types; a bot injects");
      reset(false); return;
    }
    if (!enrolled) {
      enrolled = f;
      draw($("dwellChart"), f.dwell, []); draw($("flightChart"), f.flight, []);
      $("bioStep").textContent = "step 2 / 2 · verify";
      $("bioInstr").textContent = "again — let's see if it's really you.";
      $("bioVerdictLabel").textContent = "enrolled · now type it again";
      $("bioFeats").innerHTML = li(`mean dwell ${mean(f.dwell).toFixed(0)} ms`) + li(`mean flight ${mean(f.flight).toFixed(0)} ms`) + li(`rhythm σ ${sd(f.flight).toFixed(0)} ms`);
      reset(false); input.focus();
      return;
    }
    draw($("dwellChart"), enrolled.dwell, f.dwell); draw($("flightChart"), enrolled.flight, f.flight);
    const dd = mean(f.dwell.map((x, i) => Math.abs(x - (enrolled.dwell[i] ?? x)))) / (mean(enrolled.dwell) || 1);
    const fd = mean(f.flight.map((x, i) => Math.abs(x - (enrolled.flight[i] ?? x)))) / (mean(enrolled.flight) || 1);
    const corr = pearson(enrolled.flight, f.flight);
    const score = Math.round(Math.max(0, Math.min(100, 100 - dd * 45 - fd * 45 + corr * 20)));
    $("bioScore").textContent = score;
    $("bioArc").style.strokeDashoffset = 327 - (327 * score) / 100;
    $("bioArc").style.stroke = score >= 70 ? "" : score >= 45 ? "#ffcc4d" : "var(--red)";
    $("bioVerdictLabel").textContent = score >= 70 ? "match · same rhythm, same human" : score >= 45 ? "uncertain · step-up auth recommended" : "mismatch · this isn't the enrolled typist";
    $("bioFeats").innerHTML = li(`dwell drift ${(dd * 100).toFixed(0)}%`) + li(`flight drift ${(fd * 100).toFixed(0)}%`) + li(`rhythm correlation ${corr.toFixed(2)}`);
    reset(false);
  }
  const li = s => `<li>› ${s}</li>`;

  function pearson(a, b) {
    const n = Math.min(a.length, b.length); if (n < 3) return 0;
    const A = a.slice(0, n), B = b.slice(0, n), ma = mean(A), mb = mean(B);
    let num = 0, da = 0, db = 0;
    for (let i = 0; i < n; i++) { num += (A[i] - ma) * (B[i] - mb); da += (A[i] - ma) ** 2; db += (B[i] - mb) ** 2; }
    return da && db ? num / Math.sqrt(da * db) : 0;
  }

  function draw(svg, a, b) {
    const W = 600, H = 180, n = Math.max(a.length, b.length, 1);
    const max = Math.max(50, ...a, ...b) * 1.1;
    const bw = W / n;
    let s = "";
    for (let y = 1; y < 4; y++) s += `<line class="grid" x1="0" x2="${W}" y1="${(H * y) / 4}" y2="${(H * y) / 4}"/>`;
    const bar = (v, i, cls, off, w) => {
      const h = (v / max) * (H - 24);
      return `<rect class="${cls}" x="${i * bw + off}" y="${H - h}" width="${w}" height="${h}" rx="2"><animate attributeName="height" from="0" to="${h}" dur=".6s" fill="freeze"/><animate attributeName="y" from="${H}" to="${H - h}" dur=".6s" fill="freeze"/></rect>`;
    };
    const w = b.length ? bw * 0.36 : bw * 0.6;
    a.forEach((v, i) => s += bar(v, i, "ga", bw * 0.14, w));
    b.forEach((v, i) => s += bar(v, i, "gb", bw * 0.14 + w + 2, w));
    s += `<text x="8" y="16">${Math.round(max)} ms</text>`;
    if (a.length) s += `<text x="${W - 8}" y="16" text-anchor="end">${b.length ? "■ enrolled  □ attempt" : "■ enrolled"}</text>`;
    svg.innerHTML = s;
  }

  $("bioReset").addEventListener("click", () => { reset(true); input.focus(); });
  $("bioPhrase").textContent = PHRASE;
  reset(true);
})();
