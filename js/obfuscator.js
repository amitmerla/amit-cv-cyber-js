/* =====================================================================
   Mini polymorphic transformer — a visual, in-page illustration of the
   ai-js-encryption pipeline. One seed drives every random choice.
   Stages: strings → rename → flatten → integrity hash.
   ===================================================================== */
(function () {
  function rng(seed) {               // mulberry32
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const hex = (r, n = 4) => Array.from({ length: n }, () => "0123456789abcdef"[(r() * 16) | 0]).join("");
  function shuffle(arr, r) { for (let i = arr.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(16).padStart(8, "0");
  }

  // split source into top-level statements (tracks strings, braces, parens)
  function splitTop(src) {
    const out = []; let cur = "", depth = 0, q = null;
    for (let i = 0; i < src.length; i++) {
      const c = src[i]; cur += c;
      if (q) { if (c === "\\") { cur += src[++i] || ""; continue; } if (c === q) q = null; continue; }
      if (c === '"' || c === "'" || c === "`") { q = c; continue; }
      if (c === "/" && src[i + 1] === "/") { const e = src.indexOf("\n", i); const end = e < 0 ? src.length : e; cur = cur.slice(0, -1); i = end - 1; continue; }
      if ("{([".includes(c)) depth++;
      else if ("})]".includes(c)) { depth--; if (depth === 0 && c === "}" && /^\s*function\b/.test(cur)) { out.push(cur.trim()); cur = ""; } }
      else if ((c === ";" || c === "\n") && depth === 0) { if (cur.trim().replace(/;$/, "")) out.push(cur.trim()); cur = ""; }
    }
    if (cur.trim()) out.push(cur.trim());
    return out.map(s => s.replace(/;+$/, "") + ";").filter(s => s !== ";");
  }

  function transform(src, seed) {
    const r = rng(seed);
    const stages = [];

    // 1. string concealing
    const key = 1 + ((r() * 250) | 0);
    const table = [];
    const sName = "_0x" + hex(r), dName = "_0x" + hex(r);
    let code = src.replace(/(["'])((?:\\.|(?!\1).)*)\1/g, (m, q, body) => {
      const val = Function(`return ${m}`)();
      let i = table.indexOf(val); if (i < 0) { table.push(val); i = table.length - 1; }
      return `${dName}(${i})`;
    });
    const order = shuffle(table.map((_, i) => i), r);
    const enc = s => btoa(unescape(encodeURIComponent(s)).split("").map(c => String.fromCharCode(c.charCodeAt(0) ^ key)).join(""));
    const encTable = order.map(i => enc(table[i]));
    code = code.replace(new RegExp(`${dName}\\((\\d+)\\)`, "g"), (m, i) => `${dName}(${order.indexOf(+i)})`);
    stages.push("strings");

    // 2. identifier renaming
    const names = new Set();
    code.replace(/\b(?:var|let|const|function)\s+([A-Za-z_$][\w$]*)/g, (m, n) => names.add(n));
    code.replace(/function\s*[\w$]*\s*\(([^)]*)\)/g, (m, ps) => ps.split(",").map(p => p.trim()).filter(Boolean).forEach(p => names.add(p)));
    const map = {};
    names.forEach(n => { if (n !== "log") map[n] = "_0x" + hex(r, 5); });
    Object.keys(map).forEach(n => {
      code = code.replace(new RegExp(`(?<![.\\w$])${n.replace(/\$/g, "\\$")}(?![\\w$]|\\s*:(?!:))`, "g"), map[n]);
    });
    code = code.replace(/\b(let|const)\b/g, "var");
    stages.push("rename");

    // 3. control-flow flattening (top level; function declarations hoisted out)
    const stmts = splitTop(code);
    const fns = stmts.filter(s => /^function\b/.test(s));
    const body = stmts.filter(s => !/^function\b/.test(s));
    const ids = body.map(() => (r() * 0xffff) | 0);
    const mask = (r() * 0xffff) | 0;
    const stV = "_0x" + hex(r), loopV = "_0x" + hex(r);
    const cases = body.map((s, i) => {
      const next = i + 1 < ids.length ? ids[i + 1] ^ mask : -1;
      return `    case ${ids[i]}: ${s} ${stV} = ${next < 0 ? -1 : `${next} ^ ${mask}`}; break;`;
    });
    shuffle(cases, r);
    const flat =
`${fns.join("\n")}
var ${stV} = ${ids[0] ?? -1}, ${loopV} = 0;
while (${stV} !== -1 && ${loopV}++ < 1e5) {
  switch (${stV}) {
${cases.join("\n")}
    default: ${stV} = -1;
  }
}`;
    stages.push("flatten");

    const decoder =
`var ${sName} = [${encTable.map(s => JSON.stringify(s)).join(", ")}];
function ${dName}(i) { return decodeURIComponent(escape(atob(${sName}[i]).split("").map(function (c) { return String.fromCharCode(c.charCodeAt(0) ^ ${key}); }).join(""))); }`;

    const payload = decoder + "\n" + flat;
    const hash = fnv1a(payload);
    stages.push("integrity");

    return { code: `/* build ${hex(r, 8)} · seed ${seed} · fnv1a ${hash} */\n${payload}`, payload, hash, stages, strings: table.length, renamed: Object.keys(map).length, blocks: body.length };
  }

  function run(code, expectedHash) {
    const lines = [];
    const log = (...a) => lines.push(a.map(x => typeof x === "object" ? JSON.stringify(x) : String(x)).join(" "));
    if (expectedHash) {
      const payload = code.replace(/^\/\*[^]*?\*\/\n/, "");
      if (fnv1a(payload) !== expectedHash) return { ok: false, out: ["integrity violation — payload hash changed, refusing to run"] };
    }
    try { Function("log", code)(log); return { ok: true, out: lines }; }
    catch (e) { return { ok: false, out: [String(e.message || e)] }; }
  }

  window.Obf = { transform, run, fnv1a };
})();
