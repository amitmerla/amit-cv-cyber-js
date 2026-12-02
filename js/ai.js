/* =====================================================================
   AI in the browser — probes the visitor's browser for on-device AI,
   then answers questions about the CV with Gemini Nano (Prompt API)
   when present, or a local retrieval engine when not. No server.
   Also exposes the CV to browser agents through WebMCP when available.
   ===================================================================== */
(function () {
  const $ = id => document.getElementById(id);
  const CV = window.CV;

  /* ---------- knowledge base built from CV data ---------- */
  function buildFacts() {
    const f = [];
    f.push({ t: `${CV.name} — ${CV.headline}, based in ${CV.location}. ${CV.summary}`, k: "who amit about summary intro headline role leader years" });
    (CV.education || []).forEach(e => f.push({ t: `Education: ${e.degree}, ${e.school} (${e.period}).`, k: "education degree university study school computer science mba" }));
    if (CV.languages) f.push({ t: `Languages: ${CV.languages.join(", ")}.`, k: "languages english hebrew speak" });
    f.push({ t: `Backend: hands-on Node.js — wrote the Gemma 4 Gateway POC (agent server with RAG, tools, MCP and an OpenAI-compatible API), the Nano Agent Lab service, and a capacity harness that load-tests Gemini Nano in the browser against Gemma 4 on the server. Earlier: MEAN stack at PLYmedia and iStructure, .NET and BizTalk at SuperDerivatives.`, k: "backend server node nodejs gemma api scale load capacity" });
    CV.experience.forEach(e => f.push({ t: `${e.role} at ${e.company} (${e.period}). ` + e.points.join(" "), k: `experience job work ${e.company} career years role` }));
    f.push({ t: CV.aiBrowser.lede, k: "ai browser on-device local privacy server" });
    CV.aiBrowser.pillars.forEach(p => f.push({ t: `${p.k}: ${p.d}`, k: `ai ${p.k} stack technology` }));
    CV.aiBrowser.projects.forEach(p => f.push({ t: `${p.name} (${p.tag}) — ${p.d}`, k: `project ai ${p.name} ${p.tag} ${p.stack.join(" ")}` }));
    CV.featured.forEach(p => f.push({ t: `${p.name} — ${p.sub} ${p.d}`, k: `project security cyber featured ${p.name} ${p.title} ` + p.layers.map(l => l[0]).join(" ") }));
    Object.entries(CV.skills).forEach(([g, s]) => f.push({ t: `${g}: ${s.join(", ")}.`, k: `skills stack tools ${g}` }));
    f.push({ t: `To contact Amit, use the Contact section at the bottom of this page — LinkedIn, email and blog links are there.`, k: "contact reach email phone linkedin hire talk connect" });
    f.push({ t: `Why hire him: he ships security code that runs inside real customers' browsers at enterprise scale, and he was early to on-device AI — agent detection, behavioral biometrics, code protection, all running locally.`, k: "why hire fit value strength cyber security team" });
    return f;
  }
  const FACTS = buildFacts();
  window.ChatGuard.setCorpus(FACTS.map(f => f.t + " " + f.k).join(" ") + " " + JSON.stringify(CV));
  const tok = s => s.toLowerCase().match(/[a-z0-9+#.-]{2,}/g) || [];
  const STOP = new Set("the a an and or of to in on for is are was what who how does do did his he him with about tell me can you your it this that".split(" "));

  function retrieve(q, n = 2) {
    const qt = tok(q).filter(w => !STOP.has(w));
    const scored = FACTS.map(f => {
      const words = tok(f.t + " " + f.k);
      let s = 0;
      qt.forEach(w => { words.forEach(x => { if (x === w) s += 2; else if (x.startsWith(w) || w.startsWith(x)) s += 0.6; }); });
      return { f, s: s / Math.sqrt(words.length) };
    }).sort((a, b) => b.s - a.s);
    return scored[0].s < 0.15 ? [] : scored.slice(0, n).map(x => x.f);
  }

  /* ---------- capability scan ---------- */
  const caps = [
    ["Prompt API · Gemini Nano", async () => {
      const LM = self.LanguageModel || self.ai?.languageModel;
      if (!LM) return ["no", "absent"];
      try { const a = await (LM.availability ? LM.availability() : LM.capabilities().then(c => c.available)); return a === "available" || a === "readily" ? ["ok", "ready"] : a === "unavailable" || a === "no" ? ["no", a] : ["mid", a]; }
      catch { return ["mid", "gated"]; }
    }],
    ["Summarizer / Writer API", async () => (self.Summarizer || self.Writer) ? ["ok", "present"] : ["no", "absent"]],
    ["WebGPU", async () => {
      if (!navigator.gpu) return ["no", "absent"];
      try { const a = await navigator.gpu.requestAdapter(); return a ? ["ok", (a.info?.vendor || "adapter").slice(0, 14)] : ["mid", "no adapter"]; } catch { return ["mid", "blocked"]; }
    }],
    ["WebNN", async () => navigator.ml ? ["ok", "present"] : ["no", "absent"]],
    ["WebMCP · modelContext", async () => navigator.modelContext ? ["ok", "present"] : ["no", "absent"]],
    ["WebAssembly SIMD", async () => {
      try { return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11])) ? ["ok", "yes"] : ["no", "no"]; } catch { return ["no", "no"]; }
    }],
    ["Web Crypto (subtle)", async () => crypto?.subtle ? ["ok", "yes"] : ["no", "no"]],
    ["CPU threads", async () => [navigator.hardwareConcurrency >= 8 ? "ok" : "mid", `${navigator.hardwareConcurrency || "?"} cores`]],
    ["Device memory", async () => navigator.deviceMemory ? [navigator.deviceMemory >= 8 ? "ok" : "mid", `≥${navigator.deviceMemory} GB`] : ["mid", "hidden"]],
  ];

  async function scan() {
    const ul = $("capList");
    ul.innerHTML = caps.map(([n]) => `<li><span>${n}</span><span class="dim">…</span></li>`).join("");
    let ok = 0;
    for (let i = 0; i < caps.length; i++) {
      const [cls, label] = await caps[i][1]();
      await new Promise(r => setTimeout(r, 160));
      const li = ul.children[i];
      li.lastElementChild.className = cls; li.lastElementChild.textContent = (cls === "ok" ? "● " : cls === "mid" ? "◐ " : "○ ") + label;
      li.classList.add("done");
      if (cls === "ok") ok++;
    }
    $("capSum").textContent = `${ok}/${caps.length} on-device AI capabilities live in this browser.`;
  }

  /* ---------- engines ---------- */
  let engine = { name: "local-rag" };   // upgraded to Gemini Nano in initEngine() when available
  const SYSTEM = `You are the interactive CV of ${CV.name}, embedded in his personal site and running fully on the visitor's device. Answer recruiters' questions about him in 2–4 short, confident sentences, in third person. Use ONLY these facts; if something isn't covered, say so and suggest contacting him.\n\nFACTS:\n` + FACTS.map(f => "- " + f.t).join("\n") + "\n" + window.ChatGuard.SYSTEM_RULES;

  async function initEngine() {
    const LM = self.LanguageModel || self.ai?.languageModel;
    const badge = $("engineBadge");
    if (LM) {
      try {
        const avail = await (LM.availability ? LM.availability() : LM.capabilities().then(c => c.available));
        if (avail === "available" || avail === "readily") {
          const session = await LM.create(LM.availability ? { initialPrompts: [{ role: "system", content: SYSTEM }] } : { systemPrompt: SYSTEM });
          engine = { name: "gemini-nano", session };
          badge.textContent = "Gemini Nano · on-device";
          $("oracleNote").textContent = "// answered by Gemini Nano running inside your browser. Zero network calls.";
          return;
        }
      } catch (e) { /* fall through */ }
    }
    engine = { name: "local-rag" };
    badge.textContent = "local retrieval · on-device";
    badge.classList.add("warn");
    $("oracleNote").textContent = "// Prompt API not enabled here, so answers come from an in-page retrieval engine. Open in Chrome with Gemini Nano for the full LLM.";
  }

  async function* answer(q) {
    if (engine.name === "gemini-nano") {
      try {
        const stream = engine.session.promptStreaming(q);
        let prev = "";
        for await (const chunk of stream) {
          const next = chunk.startsWith(prev) ? chunk : prev + chunk; // old builds stream cumulative text
          yield next.slice(prev.length); prev = next;
        }
        return;
      } catch (e) { /* fallback below */ }
    }
    const hits = retrieve(q);
    const text = hits.length ? hits.map(h => h.t).join("\n\n")
      : "I don't have any information about that in Amit's CV, and I won't make it up. Try asking about his experience, projects, skills or education.";
    for (const w of text.split(/(\s+)/)) { yield w; await new Promise(r => setTimeout(r, 14)); }
  }

  /* ---------- chat UI ---------- */
  const log = $("oracleLog");
  function add(cls, text) {
    const d = document.createElement("div"); d.className = "msg " + cls; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  let busy = false, busySince = 0;
  const G = window.ChatGuard;
  function stamp(bot, label, t0) {
    const meta = document.createElement("span"); meta.className = "meta";
    meta.textContent = `${label} · ${((performance.now() - t0) / 1000).toFixed(1)}s · 0 bytes sent`;
    bot.appendChild(meta);
  }
  async function ask(raw) {
    raw = String(raw || "").trim(); if (!raw) return;
    const t0 = performance.now();
    add("user", raw.slice(0, 500));
    if (busy && performance.now() - busySince > 30000) busy = false;   // never lock the chat on a hung stream
    if (busy) { const b = add("bot", G.BUSY_REPLY); stamp(b, "guard", t0); return; }
    const v = G.check(raw);
    if (v.block) {                                   // policy answer — no model involved
      const b = add("bot", v.reply); stamp(b, `guard · ${v.owasp || "LLM10"}`, t0); return;
    }
    busy = true; busySince = performance.now();
    const bot = add("bot typing", "");
    let acc = "";
    try {
      for await (const part of answer(v.q)) { acc += part; bot.textContent = G.filter(acc); log.scrollTop = log.scrollHeight; }
    } catch { bot.textContent = "Something went wrong on my side — please try again."; }
    if (!acc.trim()) bot.textContent = "I don't have an answer for that. Try asking about Amit's experience, projects or skills.";
    bot.classList.remove("typing");
    stamp(bot, engine.name, t0);
    busy = false;
    window.Rain?.burst(2);
  }

  $("oracleForm").addEventListener("submit", e => { e.preventDefault(); const i = $("oracleInput"); ask(i.value); i.value = ""; });
  ["What does Amit do?", "Tell me about AI agent detection", "What backend experience does he have?", "Why hire him for a cyber role?"].forEach(c => {
    const b = document.createElement("button"); b.className = "chip"; b.type = "button"; b.textContent = c; b.onclick = () => ask(c); $("oracleChips").appendChild(b);
  });

  /* ---------- WebMCP: let browser agents read the CV via declared tools ---------- */
  function webmcp() {
    const surfaces = [document.modelContext, navigator.modelContext].filter(Boolean);
    if (!surfaces.length) return;
    const text = t => ({ content: [{ type: "text", text: t }], structuredContent: { text: t } });
    const out = { type: "object", properties: { text: { type: "string" } } };
    const ro = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
    const tools = [
      { name: "get_cv_summary", title: "Get CV summary",
        description: `Returns a short professional summary of ${CV.name}: role, focus areas and education.`,
        inputSchema: { type: "object", properties: {}, additionalProperties: false }, outputSchema: out, annotations: ro,
        execute: async () => text(FACTS.slice(0, 3).map(f => f.t).join("\n")) },
      { name: "search_cv", title: "Search the CV",
        description: `Searches ${CV.name}'s CV (experience, projects, skills, education) and returns the most relevant entries.`,
        inputSchema: { type: "object", properties: { query: { type: "string", description: "Topic to search for, e.g. 'AI agent detection' or 'Node.js'", maxLength: 200 } }, required: ["query"], additionalProperties: false },
        outputSchema: out, annotations: ro,
        execute: async ({ query } = {}) => {
          const v = window.ChatGuard.check(query);
          if (v.block) return text(v.reply);
          const hits = retrieve(v.q, 3);
          return text(hits.length ? window.ChatGuard.filter(hits.map(f => f.t).join("\n")) : "No matching entries in the CV.");
        } },
    ];
    let ok = 0;
    for (const mc of surfaces) {
      try {
        if (mc.registerTool) { tools.forEach(t => mc.registerTool(t)); ok++; }
        else if (mc.provideContext) { mc.provideContext({ tools }); ok++; }
      } catch { /* ignore */ }
    }
    if (ok) $("webmcpNote").textContent = `WebMCP: ${tools.length} read-only tools exposed to browser agents`;
  }

  window.AIBrowser = {
    async start() {
      add("bot", `Hi — I'm ${CV.first}'s CV, running on your device. Ask me anything.`);
      await initEngine();
      scan();
      webmcp();
    },
    ask
  };
})();
