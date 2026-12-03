/* =====================================================================
   The Operator's interview — an animated opening survey that decides
   what this visitor sees first and how the CV is organized for them.
   Survey.start(onDone) → onDone({ who, focus, time, mode })
   ===================================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sleep = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  const GL = "アイウエオカキクケコサシスセソタチツテト0123456789ABCDEFΞΔ<>/{}";
  const rand = () => GL[(Math.random() * GL.length) | 0];

  const QUESTIONS = [
    { key: "who", q: "Who's on the other side of the screen?", sub: "identify yourself, operator",
      opts: [
        { v: "hr",       g: "◉", t: "HR / Recruiter",       d: "Contact details and the essentials first" },
        { v: "manager",  g: "◆", t: "Hiring manager",        d: "Impact, leadership and track record" },
        { v: "engineer", g: "⌘", t: "Engineer / Researcher", d: "Straight to the code and the live labs" },
        { v: "curious",  g: "✦", t: "Just curious",          d: "Show me the whole story" } ] },
    { key: "focus", q: "What's the mission?", sub: "choose the thread to follow",
      opts: [
        { v: "security",   g: "⛨", t: "Cyber security role", d: "Detection, biometrics, code protection, LLM red-team" },
        { v: "ai",         g: "◎", t: "AI in the browser",   d: "On-device models, agents, WebMCP" },
        { v: "leadership", g: "▲", t: "Engineering leadership", d: "Teams, architecture, 20+ years of delivery" },
        { v: "all",        g: "∞", t: "Everything",          d: "Don't filter — load the full construct" } ] },
    { key: "time", q: "How much time before the agents find you?", sub: "we'll compress accordingly",
      opts: [
        { v: "quick",  g: "30s", t: "30 seconds",   d: "Essentials only — fast scan" },
        { v: "normal", g: "5m",  t: "5 minutes",    d: "The highlights, with the demos" },
        { v: "full",   g: "∞",   t: "The full ride", d: "Every project, every animation" } ] },
    { key: "mode", q: "Last choice. Which reality?", sub: "you can switch later with ◐",
      opts: [
        { v: "red",  g: "", t: "Red pill",  d: "The full Matrix experience", pill: "red" },
        { v: "blue", g: "", t: "Blue pill", d: "Calm, light, printable",     pill: "blue" } ] },
  ];
  const LABEL = Object.fromEntries(QUESTIONS.map(q => [q.key, Object.fromEntries(q.opts.map(o => [o.v, o.t]))]));

  let answers = {}, step = 0, done = null, locked = false;

  /* text decode: glyphs resolve left → right */
  async function decode(el, text, speed = 1) {
    el.textContent = "";
    if (reduce) { el.textContent = text; return; }
    const frames = 18 + Math.min(22, text.length / 2);
    for (let f = 0; f <= frames; f++) {
      const n = Math.floor((f / frames) * text.length);
      el.textContent = text.slice(0, n) + [...text.slice(n)].map(c => (c === " " ? " " : rand())).join("");
      await sleep(28 / speed);
    }
    el.textContent = text;
  }

  function progress() {
    $("svProg").innerHTML = QUESTIONS.map((_, i) => `<i class="${i < step ? "done" : i === step ? "on" : ""}"></i>`).join("");
    $("svCount").textContent = `${String(step + 1).padStart(2, "0")} / ${String(QUESTIONS.length).padStart(2, "0")}`;
    $("svBack").hidden = step === 0;
  }

  async function show() {
    locked = true;
    const Q = QUESTIONS[step];
    progress();
    const opts = $("svOpts");
    opts.className = "sv-opts" + (Q.opts.length === 2 ? " two" : Q.opts.length === 3 ? " three" : "");
    opts.innerHTML = Q.opts.map((o, i) => `
      <button class="sv-opt ${o.pill ? "pill-opt " + o.pill : ""}" data-v="${o.v}" style="--i:${i}" type="button">
        <span class="sv-key mono">${i + 1}</span>
        ${o.pill ? `<span class="capsule"></span>` : `<span class="sv-g">${o.g}</span>`}
        <b>${o.t}</b><small>${o.d}</small>
        <span class="sv-rain" aria-hidden="true"></span>
      </button>`).join("");
    opts.querySelectorAll(".sv-rain").forEach(r => r.textContent = Array.from({ length: 60 }, rand).join(""));
    const sub = $("svSub"); sub.textContent = "// " + Q.sub;
    await decode($("svQ"), Q.q);
    opts.classList.add("in");
    window.Rain?.burst(3);
    locked = false;
  }

  async function pick(v) {
    if (locked) return; locked = true;
    const Q = QUESTIONS[step];
    answers[Q.key] = v;
    const opts = $("svOpts");
    opts.querySelectorAll(".sv-opt").forEach(b => b.classList.add(b.dataset.v === v ? "chosen" : "gone"));
    window.Rain?.burst(6);
    await sleep(650);
    opts.classList.remove("in");
    step++;
    if (step < QUESTIONS.length) { await sleep(150); show(); }
    else compile();
  }

  async function compile() {
    $("svCard").classList.add("compiling");
    $("svProg").innerHTML = QUESTIONS.map(() => `<i class="done"></i>`).join("");
    const log = $("svLog"); log.textContent = "";
    const P = window.Personalize?.describe(answers) || [];
    const lines = [
      `> audience ............ ${LABEL.who[answers.who]}`,
      `> mission ............. ${LABEL.focus[answers.focus]}`,
      `> time budget ......... ${LABEL.time[answers.time]}`,
      ...P.map(l => "> " + l),
      `> reality ............. ${answers.mode === "blue" ? "blue pill — plain view" : "red pill — full construct"}`,
      "",
      "Construct ready. Entering…",
    ];
    $("svQ").textContent = "Compiling your reality.";
    $("svSub").textContent = "// building a CV just for you";
    const bar = $("svBar");
    for (let i = 0; i < lines.length; i++) {
      for (const ch of lines[i]) { log.textContent += ch; if (!reduce) await sleep(4); }
      log.textContent += "\n";
      bar.style.width = ((i + 1) / lines.length) * 100 + "%";
      await sleep(lines[i] ? 140 : 60);
    }
    await sleep(450);
    try { localStorage.setItem("cv-profile", JSON.stringify(answers)); } catch { /* private mode */ }
    done?.({ ...answers });
  }

  function back() {
    if (locked || step === 0) return;
    step--; delete answers[QUESTIONS[step].key];
    $("svOpts").classList.remove("in");
    show();
  }

  function start(onDone, preset) {
    done = onDone; answers = {}; step = 0;
    $("svCard").classList.remove("compiling");
    $("survey").classList.add("show");
    let last = null; try { last = JSON.parse(localStorage.getItem("cv-profile") || "null"); } catch { /* ignore */ }
    $("svLast").hidden = !last;
    $("svLast").onclick = () => { answers = last; step = QUESTIONS.length; compile(); };
    if (preset) { answers = preset; step = QUESTIONS.length; compile(); return; }
    show();
  }

  document.addEventListener("click", e => {
    const b = e.target.closest?.(".sv-opt"); if (b && !b.classList.contains("gone")) pick(b.dataset.v);
  });
  document.addEventListener("keydown", e => {
    if (!$("survey")?.classList.contains("show") || document.body.classList.contains("ready")) return;
    const n = +e.key; const Q = QUESTIONS[step];
    if (Q && n >= 1 && n <= Q.opts.length) pick(Q.opts[n - 1].v);
    if (e.key === "Backspace" || e.key === "ArrowLeft") back();
  });
  document.addEventListener("pointermove", e => {
    const b = e.target.closest?.(".sv-opt"); if (!b) return;
    const r = b.getBoundingClientRect();
    b.style.setProperty("--mx", e.clientX - r.left + "px"); b.style.setProperty("--my", e.clientY - r.top + "px");
  }, { passive: true });
  $("svBack").onclick = back;

  window.Survey = { start, QUESTIONS, LABEL };
})();
