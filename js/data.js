/* =====================================================================
   CV DATA — the single source of truth for every word on the page.
   Sources: LinkedIn profile export (Profile.pdf) + local project repos.
   ===================================================================== */
window.CV = {
  name: "Amit Merla",
  first: "Amit",
  headline: "Engineering Leader · AI for the Web · Browser Internals",
  tagline: "20+ years building what runs inside the browser. Now I put the AI there too — on-device, private, at scale.",
  location: "Herzliya, Israel",
  summary: "Software engineering leader with 20+ years of experience building web technologies and products, with Vanilla JavaScript and browser internals at the core — DOM, networking, performance, browser security, and how the browser works under the hood. Extensive experience with React, Angular and Node.js. Leads development teams and squads with a focus on technical excellence, ownership and developer growth. Today focused on where JavaScript, browser technology and AI meet: Chrome Prompt API, on-device AI, LLM integration and AI-assisted development with Cursor and Claude.",
  languages: ["English (native / bilingual)", "Hebrew (native / bilingual)"],
  links: {
    linkedin: "https://www.linkedin.com/in/amitmerla",
    email: "amitmerla@gmail.com",
    blog: "http://idohtml5.blogspot.co.il",
    github: ""
  },

  stats: [
    { value: 20, suffix: "+", label: "years building web technology and products" },
    { value: 6,  suffix: "+", label: "years leading Glassbox's client-side tech, live on enterprise sites" },
    { value: 2,  suffix: "",  label: "AI runtimes load-tested at scale: Gemini Nano in-browser + Gemma 4 on server" },
    { value: 0,  suffix: "",  label: "servers needed for my on-device AI agents" }
  ],

  /* ---------- the headline story: AI in the browser ---------- */
  aiBrowser: {
    title: "AI in the browser.",
    lede: "Attackers moved into the browser. So did the AI. So did I. Most projects below run the model on the visitor's own device — no API keys, no cloud, no data leaving the machine. And when the server is the right answer, I build that side too, in Node.js.",
    pillars: [
      { k: "Prompt API",      d: "Gemini Nano inside Chrome — native tool calling, streaming, structured output." },
      { k: "WebMCP",          d: "Pages declare which tools an agent may use. I build both the hosts and the agents." },
      { k: "Server AI · Node", d: "Gemma 4 behind a Node.js gateway: RAG, tools, MCP, OpenAI-compatible API." },
      { k: "Scale & perf",    d: "Capacity tests for on-device and server models: throughput, p95, time-to-first-token." }
    ],
    projects: [
      { name: "AI Agent Detection Lab", tag: "Detection · Security",
        d: "Detects and attributes AI agents operating a page — Claude in Chrome, Gemini auto-browse, Atlas, Comet, Manus, Puppeteer, Playwright. ~25 signals over the full pointer sequence fused with a noisy-OR score, honeypots, stack attribution and an on-device Prompt-API analyst that writes the forensic report.",
        stack: ["Prompt API", "WebMCP", "MV3", "Forensics"], big: true },
      { name: "AI Readiness", tag: "New · Agent-readiness + LLM red-team", big: true,
        d: "A Chrome extension that scores how ready any page is for AI agents, crawlers and assistants — 9 weighted categories from WebMCP tools, AI-crawler access and the accessibility tree to content quality for LLMs. A Gemini Nano assistant answers on-device over local RAG, and an overlay marks the key elements on the page. Its Defence tab red-teams the site's own chatbot against the OWASP Top 10 for LLMs (prompt injection, jailbreak, system-prompt extraction, PII social engineering) and fingerprints the model provider. Active probes only run after per-origin authorization.",
        stack: ["Prompt API", "WebMCP", "OWASP LLM Top 10", "MV3", "IndexedDB"] },
      { name: "AI Capacity Lab — Nano vs Gemma 4", tag: "Scale · Benchmarking",
        d: "A scale-testing harness for AI in production: the same workloads run against Gemini Nano inside the browser and Google Gemma 4 on a server. Ramps concurrency, measures responses/sec, p95 latency, time-to-first-token, CPU/RAM and answer accuracy, and finds the stable operating point for each runtime.",
        stack: ["Gemini Nano", "Gemma 4", "Node.js", "Puppeteer", "Load testing"] },
      { name: "Gemma 4 Gateway", tag: "Backend · Node.js",
        d: "My Node.js POC that turns a local Gemma 4 into an agent server: agent loop, tool registry, RAG over embeddinggemma vectors, an MCP server and MCP client, and an OpenAI-compatible endpoint — callable from curl, the OpenAI SDKs, a browser page or another agent. Demo: AI analysis of customer ↔ AI-assistant chats.",
        stack: ["Node.js", "Gemma 4", "Ollama", "RAG", "MCP"] },
      { name: "Pilot — Native Browser Agent", tag: "Agents · WebMCP",
        d: "On-device agent in vanilla JS. The page registers 13 WebMCP tools; Gemini Nano plans and drives a live dashboard while a glass-box timeline shows every model turn and tool call. Three engines with automatic fallback, zero dependencies.",
        stack: ["Prompt API", "WebMCP", "View Transitions"] },
      { name: "Nano Agent Lab", tag: "Runtime · Node.js",
        d: "A Node service that runs Gemini Nano inside headless Chrome via puppeteer-core — an on-device model exposed as an API with a bounded queue, cancellation, live model download and hot browser reloads.",
        stack: ["Node 22", "Puppeteer", "Gemini Nano"] },
      { name: "AI Chat Analysis Lab", tag: "On-device analytics",
        d: "Scores recorded AI-assistant chats with Gemini Nano entirely in the customer's browser — topic, resolution, handoff, sentiment, prompt-injection and personal-data flags — while measuring time-to-first-token, p50/p90/p99 and the impact on the user's browsing.",
        stack: ["Prompt API", "Perf", "Privacy"] },
      { name: "LLM Page Agent", tag: "WebGPU",
        d: "A Chrome extension that runs an open LLM entirely on WebGPU (WebLLM) and executes plain-English instructions on any page — scan, plan one action, act, rescan.",
        stack: ["WebLLM", "WebGPU", "MV3"] },
      { name: "Lumen — AI page guide", tag: "Accessibility",
        d: "A side panel for blind and low-vision users: reads the page as it changes and walks the flow by voice. Gemini Nano with a rule-based fallback so it never fails.",
        stack: ["Prompt API", "Speech", "a11y"] },
      { name: "Perf Drive", tag: "DevTools MCP",
        d: "A car-style performance cockpit that A/B/C-tests detector builds through chrome-devtools-mcp — isolated contexts, network mocks, trace capture — with an on-device copilot.",
        stack: ["DevTools MCP", "Tracing"] }
    ]
  },

  /* ---------- featured cyber projects (interactive demos on the page) ---------- */
  featured: [
    {
      id: "encryption",
      name: "ai-js-encryption",
      title: "Polymorphic JS obfuscation.",
      sub: "Every deploy ships a different program that does the same thing.",
      d: "A code-protection pipeline for client-side JavaScript, modeled on Jscrambler and DataDome: string concealing, control-flow flattening, runtime-seeded opaque predicates that an AI deobfuscator has to prove instead of folding, and an integrity wrapper. Edit one byte and it refuses to run.",
      layers: [
        ["String concealing", "Every literal moves into an XOR + base64 table with a per-build key."],
        ["Control-flow flattening", "Bodies become a shuffled switch dispatcher with masked state ids."],
        ["Opaque predicates", "Transitions gated by always-true identities over a runtime seed."],
        ["Integrity", "FNV-1a hash over the payload — tampered builds refuse to run."],
        ["Polymorphism", "One seed drives everything. New seed ⇒ old patches don't map."]
      ]
    },
    {
      id: "biometric",
      name: "behavioral-fingerprint",
      title: "You type like nobody else.",
      sub: "Behavioral identity from keystroke rhythm, pointer trajectory and trackpad force.",
      d: "A behavioral-identity lab: dwell and flight distributions, digraph latency maps, pointer trajectories, multi-finger trackpad gestures and Safari Force-Touch pressure — fused into a signature, gated by evidence, and explained parameter by parameter by an on-device AI analyst. A line that started at Taboola with canvas fingerprinting, touch profiles and client-side UEBA in TensorFlow.js.",
      layers: [
        ["Keystroke dynamics", "Dwell (hold) and flight (gap) time per key and per digraph."],
        ["Pointer biometrics", "Trajectory curvature, velocity profile, overshoot."],
        ["Trackpad force", "Safari Force-Touch pressure and multi-finger gestures."],
        ["Evidence gate", "No verdict until enough signal; every parameter explains itself."],
        ["On-device analyst", "Gemini Nano narrates why a session matches — locally."]
      ]
    }
  ],

  experience: [
    {
      company: "Glassbox",
      role: "Engineering Leader — Innovation with AI for the Web",
      period: "May 2020 — Present",
      points: [
        "Leads Glassbox's client-side web technology — architecture and development of complex JavaScript that runs at scale across a huge variety of customer websites, browsers and frameworks.",
        "Leads engineering teams while staying hands-on in architecture, technical decisions and the hardest problems.",
        "Deep browser internals: DOM, MutationObserver, CSS/CSSOM, events, networking APIs, iframes, storage, browser security and performance APIs.",
        "Session recording, interaction capture and behavioral analytics under strict CPU, memory and network budgets — with minimal impact on the host application.",
        "Backend with Node.js: wrote the Gemma 4 Gateway POC (agent server with RAG, tools and MCP) and the capacity harness that load-tests Gemini Nano in the browser against Gemma 4 on the server.",
        "Drives AI R&D: on-device AI with Chrome Prompt API, AI-agent detection, behavioral biometrics, client-side code protection, and AI-assisted development with Cursor and Claude."
      ]
    },
    {
      company: "Taboola",
      role: "JavaScript Expert — Video team",
      period: "Jan 2017 — May 2020",
      points: [
        "Client-side machine learning with TensorFlow.js for UEBA (user and entity behavior analytics).",
        "Identified users with canvas fingerprinting and touch profiles.",
        "Data- and research-driven development to move KPIs: mobile performance, viewability monitoring, HTML5 video to canvas, conditional code loading.",
        "Rewrote the DOM parser for VAST XML; worked with Web Workers, IntersectionObserver v1/v2, HTTP/2 and an H.264 decoder in JS."
      ]
    },
    {
      company: "PLYmedia",
      role: "JavaScript Expert",
      period: "Oct 2015 — Dec 2016",
      points: [
        "Led development of a JavaScript video-ads engine, tuned per platform and browser, using AI models to improve fill rate.",
        "Improved performance with Web Workers and caching; built a MEAN-stack (Node.js) statistics dashboard over live engine logs."
      ]
    },
    {
      company: "iStructure",
      role: "Co-Founder & CTO",
      period: "Apr 2015 — Oct 2015",
      points: [
        "Led development of a structured-products exchange portal — designed and built the investor POC on the MEAN stack (MongoDB, Express, AngularJS, Node.js)."
      ]
    },
    {
      company: "SuperDerivatives",
      role: "Technologist · .NET & Web Dev Team Leader",
      period: "Jun 2006 — Mar 2015",
      points: [
        "Led the .NET and web team; integrated company systems and built integration flows and BizTalk monitoring.",
        "Applied scalability patterns for high-performance web and .NET services."
      ]
    },
    {
      company: "S.R.L. · Netwise",
      role: ".NET & BizTalk Expert · ASP.NET Developer",
      period: "2003 — 2006",
      points: [
        "Visa CAL: integrated internal systems with the Visa website through BizTalk.",
        "Built the Israeli Government online payments portal and integrated government systems with it."
      ]
    }
  ],

  skills: {
    "Browser security": ["LLM red-teaming · OWASP LLM Top 10", "Bot & AI-agent detection", "Behavioral biometrics · UEBA", "Fingerprinting", "JS obfuscation & anti-tamper", "Browser security APIs", "Extension forensics", "Payments-portal integration"],
    "AI in the browser": ["Chrome Prompt API · Gemini Nano", "On-device AI", "WebMCP", "WebLLM · WebGPU", "TensorFlow.js", "Tool calling · agent loops", "AI load & capacity testing"],
    "Backend": ["Node.js", "Gemma 4 · Ollama", "RAG · embeddings", "MCP servers & clients", "OpenAI-compatible APIs", "Puppeteer", "MEAN stack · .NET"],
    "Platform": ["Vanilla JavaScript", "Browser internals: DOM, CSSOM, networking", "Web performance", "React · Angular · Web Components", "Chrome MV3 extensions", "Web Workers"],
    "Leadership": ["Engineering leadership", "Software architecture", "Team & squad lead", "Co-founder & CTO", "AI-assisted dev: Claude Code, Cursor"]
  },

  education: [
    { school: "Reichman University", degree: "B.A., Computer Science", period: "2001 — 2003" },
    { school: "Bar-Ilan University", degree: "M.B.A., Economics", period: "2006 — 2008" }
  ]
};
