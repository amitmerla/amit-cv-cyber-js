/* =====================================================================
   App glue — boot sequence, pills, hero, scroll choreography, renders,
   labs wiring, terminal, visitor HUD.
   ===================================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const CV = window.CV;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ================= BOOT ================= */
  const BOOT = [
    "> establishing secure channel ........ ok",
    "> handshake: TLS 1.3 · x25519 ......... ok",
    "> visitor classified: recruiter (p=0.97)",
    "",
    "Hello. You were looking for a security engineer.",
    "The signal led you here.",
  ];
  async function boot() {
    const pre = $("bootText");
    if (reduce) { pre.textContent = BOOT.join("\n"); $("pills").classList.add("show"); return; }
    for (const line of BOOT) {
      if (entered) return;
      for (const ch of line) { pre.textContent += ch; await sleep(line.startsWith(">") ? 9 : 38); }
      pre.textContent += "\n"; await sleep(line ? 260 : 120);
    }
    $("pills").classList.add("show");
  }
  let entered = false;
  function enter(plain) {
    if (entered) return; entered = true;
    document.body.classList.toggle("plain", !!plain);
    $("boot").classList.add("gone");
    document.body.classList.remove("booting");
    document.body.classList.add("ready");
    if (!plain) window.Rain?.burst(8);
    hero();
  }
  $("redPill").onclick = () => enter(false);
  $("bluePill").onclick = () => enter(true);
  $("skipBoot").onclick = () => enter(false);
  addEventListener("keydown", e => { if (!entered && e.key === "Escape") enter(false); });
  $("modeToggle").onclick = () => { document.body.classList.toggle("plain"); window.Rain?.burst(6); };

  /* ================= HERO ================= */
  const GL = "アカサタナハマヤラワ0123456789ABCDEF<>/{}";
  async function hero() {
    const el = $("heroName"), text = el.dataset.text;
    el.innerHTML = [...text].map(c => `<span class="ch">${c === " " ? "&nbsp;" : c}</span>`).join("");
    const chs = [...el.children];
    if (!reduce) {
      for (let f = 0; f < 26; f++) {
        chs.forEach((c, i) => {
          if (text[i] === " ") return;
          const settled = f > 8 + i * 1.6;
          c.textContent = settled ? text[i] : GL[(Math.random() * GL.length) | 0];
          c.classList.toggle("scr", !settled);
        });
        await sleep(45);
      }
      chs.forEach((c, i) => { c.textContent = text[i] === " " ? " " : text[i]; c.classList.remove("scr"); });
      setInterval(() => { el.classList.add("glitch"); setTimeout(() => el.classList.remove("glitch"), 180); }, 5200);
    }
    $("heroTitle").classList.add("typing");
    $("heroTag").classList.add("in");
  }

  /* ================= RENDER ================= */
  // static text is in the DOM from the start (animated with CSS, never re-typed),
  // so DOM-diffing tools such as chat testers don't mistake it for new content
  $("heroTitle").textContent = CV.headline;
  $("heroTag").textContent = CV.tagline;
  $("stats").innerHTML = CV.stats.map(s => `<div class="stat"><div class="stat-num" data-to="${s.value}">0<em>${esc(s.suffix)}</em></div><p>${esc(s.label)}</p></div>`).join("");
  $("stats").classList.add("stagger");

  $("aiLede").textContent = CV.aiBrowser.lede;
  $("pillars").innerHTML = CV.aiBrowser.pillars.map(p => `<div class="pillar"><h3>${esc(p.k)}</h3><p>${esc(p.d)}</p></div>`).join("");
  $("aiProjects").innerHTML = CV.aiBrowser.projects.map((p, i) => `
    <article class="proj ${p.big ? "big" : ""} reveal">
      <span class="proj-tag">${esc(p.tag)}</span>
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.d)}</p>
      <div class="stack">${p.stack.map(s => `<span>${esc(s)}</span>`).join("")}</div>
    </article>`).join("");

  const feat = Object.fromEntries(CV.featured.map(f => [f.id, f]));
  $("encLede").textContent = feat.encryption.d;
  $("bioLede").textContent = feat.biometric.d;
  const layers = (f) => f.layers.map((l, i) => `<div class="layer"><span class="n">0${i + 1}</span><h4>${esc(l[0])}</h4><p>${esc(l[1])}</p></div>`).join("");
  $("encLayers").innerHTML = layers(feat.encryption); $("encLayers").classList.add("stagger");
  $("bioLayers").innerHTML = layers(feat.biometric); $("bioLayers").classList.add("stagger");

  $("timeline").innerHTML = CV.experience.map(e => `
    <article class="tl-item reveal">
      <div class="tl-top"><h3>${esc(e.company)}</h3><span class="tl-period">${esc(e.period)}</span></div>
      <p class="tl-role">${esc(e.role)}</p>
      <ul>${e.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul>
    </article>`).join("") + (CV.education || []).map(e => `
    <article class="tl-item reveal">
      <div class="tl-top"><h3>${esc(e.school)}</h3><span class="tl-period">${esc(e.period)}</span></div>
      <p class="tl-role">${esc(e.degree)}</p>
    </article>`).join("");

  $("skills").innerHTML = Object.entries(CV.skills).map(([g, s]) => `<div class="skill-group reveal"><h3>${esc(g)}</h3><div>${s.map(x => `<span>${esc(x)}</span>`).join("")}</div></div>`).join("");

  const links = [];
  if (CV.links.linkedin) links.push(["LinkedIn", CV.links.linkedin]);
  if (CV.links.github) links.push(["GitHub", CV.links.github]);
  if (CV.links.email) links.push(["Email", "mailto:" + CV.links.email]);
  if (CV.links.blog) links.push(["Blog", CV.links.blog]);
  $("contactLinks").innerHTML = links.map(([n, u]) => `<a class="btn ghost magnetic" href="${esc(u)}" target="_blank" rel="noopener">${n} ↗</a>`).join("") +
    `<button class="btn ghost magnetic" onclick="window.print()">Print / PDF</button>`;
  $("year").textContent = new Date().getFullYear();

  /* ================= MANIFESTO (scroll-scrubbed) ================= */
  const KEY = new Set(["browser.", "AI", "watches,", "defends,", "thinks,", "device,", "server."]);
  const mt = $("manifestoText");
  mt.innerHTML = mt.textContent.split(" ").map(w => `<span class="w${KEY.has(w) ? " k" : ""}">${w}</span>`).join(" ");
  const words = [...mt.children];
  function scrub() {
    const sec = $("manifesto"), r = sec.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    const n = Math.round(p * 1.15 * words.length);
    words.forEach((w, i) => w.classList.toggle("on", i < n));
    document.body.classList.toggle("deep", r.top < innerHeight * 0.3);
  }

  /* ================= REVEAL + COUNTERS ================= */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target; t.classList.add("in"); io.unobserve(t);
    if (t.id === "stats") t.querySelectorAll(".stat-num").forEach(countUp);
    if (t.querySelectorAll) [...t.children].forEach((c, i) => { if (t.classList.contains("stagger")) c.style.transitionDelay = i * 90 + "ms"; });
  }), { threshold: 0.15 });
  document.querySelectorAll(".reveal, .stagger").forEach(el => io.observe(el));
  function countUp(el) {
    const to = +el.dataset.to, em = el.querySelector("em").outerHTML, t0 = performance.now();
    if (to === 0) { el.innerHTML = "0" + em; return; }
    (function f(t) {
      const p = Math.min(1, (t - t0) / 1600), v = Math.round(to * (1 - Math.pow(1 - p, 4)));
      el.innerHTML = v + em; if (p < 1) requestAnimationFrame(f);
    })(t0);
  }

  /* ================= NAV ACTIVE ================= */
  const navLinks = [...document.querySelectorAll(".nav-links a")];
  const secIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  ["ai", "encryption", "biometric", "experience", "contact"].forEach(id => secIO.observe($(id)));

  /* ================= POINTER FX ================= */
  const glow = document.querySelector(".cursor-glow");
  addEventListener("pointermove", e => {
    glow.style.transform = `translate(${e.clientX - 260}px, ${e.clientY - 260}px)`;
    hud.moves++;
  }, { passive: true });
  document.addEventListener("pointermove", e => {
    const p = e.target.closest?.(".proj");
    if (p) { const r = p.getBoundingClientRect(); p.style.setProperty("--mx", e.clientX - r.left + "px"); p.style.setProperty("--my", e.clientY - r.top + "px");
      if (!reduce) p.style.transform = `perspective(900px) rotateX(${((e.clientY - r.top) / r.height - .5) * -4}deg) rotateY(${((e.clientX - r.left) / r.width - .5) * 4}deg)`; }
    const m = e.target.closest?.(".magnetic");
    if (m && !reduce) { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`; }
  }, { passive: true });
  document.addEventListener("pointerout", e => {
    const p = e.target.closest?.(".proj"); if (p && !p.contains(e.relatedTarget)) p.style.transform = "";
    const m = e.target.closest?.(".magnetic"); if (m && !m.contains(e.relatedTarget)) m.style.transform = "";
  });

  addEventListener("scroll", () => requestAnimationFrame(scrub), { passive: true });
  scrub();

  /* ================= ENCRYPTION LAB ================= */
  const SAMPLE = `// toy session-risk scorer
var threshold = 60;
var signals = { webdriver: false, headless: true, mouseMoves: 3 };

function score(s) {
  var total = 0;
  if (s.webdriver) total += 50;
  if (s.headless) total += 40;
  if (s.mouseMoves < 5) total += 25;
  return total;
}

var risk = score(signals);
var verdict = risk >= threshold ? "block" : "allow";
log("risk:", risk, "→", verdict);
log("reason:", "headless signal + low pointer entropy");`;
  const src = $("srcCode"), out = $("outCode"), seedEl = $("seed");
  src.textContent = SAMPLE;
  let build = null;
  const STG = ["strings", "rename", "flatten", "integrity"];
  $("stages").innerHTML = STG.map(s => `<span data-s="${s}">${s}</span>`).join("");

  async function rebuild(animate) {
    try { build = Obf.transform(src.textContent, +seedEl.value); }
    catch (e) { out.textContent = "// could not transform: " + e.message; build = null; return; }
    $("buildId").textContent = build.hash.slice(0, 4);
    $("diffInfo").textContent = `${build.strings} strings · ${build.renamed} ids · ${build.blocks} blocks`;
    const stg = [...$("stages").children], lay = [...$("encLayers").children];
    if (animate && !reduce) {
      stg.forEach(s => s.classList.remove("on"));
      for (let i = 0; i < STG.length; i++) { stg[i].classList.add("on"); lay.forEach((l, j) => l.classList.toggle("lit", j === i || (i === 3 && j === 4))); await sleep(180); }
      setTimeout(() => lay.forEach(l => l.classList.remove("lit")), 900);
      scramble(out, build.code);
    } else { stg.forEach(s => s.classList.add("on")); out.textContent = build.code; }
  }
  async function scramble(el, text) {
    const steps = 14;
    for (let i = 1; i <= steps; i++) {
      const cut = Math.floor((text.length * i) / steps);
      el.textContent = text.slice(0, cut) + [...text.slice(cut, cut + 80)].map(c => c === "\n" ? c : GL[(Math.random() * GL.length) | 0]).join("");
      await sleep(28);
    }
    el.textContent = text;
  }
  seedEl.oninput = () => { $("seedVal").textContent = seedEl.value; rebuild(true); };
  let srcT; src.addEventListener("input", () => { clearTimeout(srcT); srcT = setTimeout(() => rebuild(false), 400); });
  const con = $("encConsole");
  $("encRun").onclick = () => {
    if (!build) return;
    const a = Obf.run(src.textContent), b = Obf.run(out.textContent, build.hash);
    const same = a.ok && b.ok && a.out.join("\n") === b.out.join("\n");
    con.innerHTML = `<span class="dim">// original</span>\n${esc(a.out.join("\n"))}\n<span class="dim">// build.${build.hash.slice(0, 4)}.js</span>\n<span class="${b.ok ? "" : "err"}">${esc(b.out.join("\n"))}</span>\n` +
      (same ? `<span class="ok">✔ identical behavior · ${diffPct()}% of source text changed</span>` : `<span class="err">✘ outputs differ</span>`);
  };
  $("encTamper").onclick = () => {
    if (!build) return;
    const t = out.textContent, m = [...t.matchAll(/\b\d{2,}\b/g)].pop();
    if (!m) return;
    out.textContent = t.slice(0, m.index) + (+m[0] + 1) + t.slice(m.index + m[0].length);
    const b = Obf.run(out.textContent, build.hash);
    con.innerHTML = `<span class="dim">// flipped ${m[0]} → ${+m[0] + 1} in the build</span>\n<span class="err">✘ ${esc(b.out.join(" "))}</span>\n<span class="dim">// move the seed slider to rebuild</span>`;
    out.classList.add("hl"); setTimeout(() => out.classList.remove("hl"), 600);
  };
  function diffPct() {
    const a = new Set(src.textContent.split(/\W+/)), b = out.textContent.split(/\W+/);
    return Math.round(100 * b.filter(w => w && !a.has(w)).length / b.length);
  }
  rebuild(false);

  /* ================= CHAT LAUNCHER ================= */
  if ($("chatLauncher")) $("chatLauncher").onclick = () => {
    $("chat").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    setTimeout(() => $("oracleInput").focus({ preventScroll: true }), reduce ? 0 : 600);
  };

  /* ================= TERMINAL ================= */
  const tOut = $("termOut"), tIn = $("termInput");
  const print = (h) => { tOut.innerHTML += h + "\n"; tOut.scrollTop = tOut.scrollHeight; };
  const CMDS = {
    help: () => "commands: <span class='g'>whoami</span> · <span class='g'>skills</span> · <span class='g'>projects</span> · <span class='g'>contact</span> · <span class='g'>ask &lt;question&gt;</span> · <span class='g'>sudo hire amit</span> · <span class='g'>clear</span>",
    whoami: () => `${esc(CV.name)} — ${esc(CV.headline)}\n${esc(CV.location)}`,
    skills: () => Object.entries(CV.skills).map(([g, s]) => `<span class='g'>${esc(g)}</span>: ${esc(s.join(", "))}`).join("\n"),
    projects: () => [...CV.featured.map(f => f.name), ...CV.aiBrowser.projects.map(p => p.name)].map(n => "› " + esc(n)).join("\n"),
    contact: () => links.length ? links.map(([n, u]) => `${n}: <a class='g' href='${esc(u)}' target='_blank' rel='noopener'>${esc(u.replace("mailto:", ""))}</a>`).join("\n") : "contact links coming soon",
    clear: () => { tOut.innerHTML = ""; return null; },
  };
  $("termForm").onsubmit = e => {
    e.preventDefault();
    const raw = tIn.value.trim(); tIn.value = ""; if (!raw) return;
    print(`<span class='g'>amit@zion</span>:~$ ${esc(raw)}`);
    const cmd = raw.toLowerCase();
    if (/^sudo\s+hire/.test(cmd)) { print("<span class='g'>[sudo] access granted.</span> Offer letter compiling…"); hired(); return; }
    if (cmd.startsWith("ask ")) { print("→ routed to the on-device model above ↑"); $("ai").scrollIntoView({ behavior: "smooth" }); setTimeout(() => AIBrowser.ask(raw.slice(4)), 700); return; }
    const f = CMDS[cmd]; const r = f ? f() : `command not found: ${esc(cmd)} — try <span class='g'>help</span>`;
    if (r) print(r);
  };
  print("Last login: from an unknown recruiter. Type <span class='g'>help</span>.");
  function hired() {
    const d = document.createElement("div"); d.className = "flash"; d.innerHTML = "<b>WELCOME<br>TO THE TEAM.</b>";
    document.body.appendChild(d); window.Rain?.burst(12); setTimeout(() => d.remove(), 3500);
  }

  /* ================= VISITOR HUD (mini agent detector) ================= */
  const hud = { moves: 0, keys: 0 };
  addEventListener("keydown", () => hud.keys++, { passive: true });
  function hudTick() {
    const sig = [];
    if (navigator.webdriver) sig.push(0.6);
    if (/Headless/i.test(navigator.userAgent)) sig.push(0.6);
    if (!navigator.languages?.length) sig.push(0.2);
    if (outerWidth === 0 || outerHeight === 0) sig.push(0.3);
    if (performance.now() > 15000 && hud.moves < 3) sig.push(0.35);
    const p = 1 - sig.reduce((a, s) => a * (1 - s), 1); // noisy-OR
    const el = $("hud");
    el.classList.toggle("agent", p >= 0.5);
    $("hudLabel").textContent = p >= 0.5 ? "visitor: likely automated" : "visitor: human";
    $("hudScore").textContent = `p(agent)=${p.toFixed(2)}`;
  }
  setInterval(hudTick, 2000); hudTick();

  /* ================= GO ================= */
  AIBrowser.start();
  boot();
})();
