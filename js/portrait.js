/* =====================================================================
   Neo portrait — renders the photo as Matrix code that resolves into a
   green-phosphor duotone, with a scan line, slice glitches and a cursor
   ripple that turns the face back into glyphs. Plain mode shows the
   original photo (CSS swaps the canvas for the <img>).
   ===================================================================== */
(function () {
  const canvas = document.getElementById("portraitCanvas");
  const img = document.getElementById("portraitImg");
  if (!canvas || !img) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GL = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789Z:=+<>";
  let S, CELL, cols, rows, lum = null, duo = null, drops, raf, started = false, t0 = 0;
  const mouse = { x: -1e3, y: -1e3, on: false };

  function build() {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    S = Math.round(box.width * dpr) || 520;
    canvas.width = canvas.height = S;
    CELL = Math.max(7, Math.round(S / 62));
    cols = Math.ceil(S / CELL); rows = Math.ceil(S / CELL);

    // 1) duotone pass on an offscreen canvas
    const off = document.createElement("canvas"); off.width = off.height = S;
    const o = off.getContext("2d");
    o.drawImage(img, 0, 0, S, S);
    const d = o.getImageData(0, 0, S, S), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      let l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
      l = Math.min(1, Math.max(0, (l - 0.1) * 1.3));            // contrast
      l = Math.pow(l, 1.35);                                      // deepen mids → darker, moodier
      l = l * l * (3 - 2 * l);                                    // s-curve
      // phosphor ramp: near-black green → code green → mint highlight
      const r = l < 0.75 ? 0 : (l - 0.75) * 4 * 200;
      const g = 12 + l * 243;
      const b = l < 0.6 ? l * 60 : 36 + (l - 0.6) * 450;
      p[i] = r; p[i + 1] = g; p[i + 2] = Math.min(220, b);
    }
    o.putImageData(d, 0, 0);
    // scanlines + vignette baked in
    o.fillStyle = "rgba(0,0,0,.22)";
    for (let y = 0; y < S; y += 3) o.fillRect(0, y, S, 1);
    const v = o.createRadialGradient(S / 2, S * 0.42, S * 0.25, S / 2, S / 2, S * 0.75);
    v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(.7, "rgba(0,0,0,.45)"); v.addColorStop(1, "rgba(0,0,0,.9)");
    o.fillStyle = v; o.fillRect(0, 0, S, S);
    duo = off;

    // 2) per-cell luminance for the glyph mosaic
    const sm = document.createElement("canvas"); sm.width = cols; sm.height = rows;
    const s = sm.getContext("2d"); s.drawImage(img, 0, 0, cols, rows);
    const q = s.getImageData(0, 0, cols, rows).data;
    lum = new Float32Array(cols * rows);
    for (let i = 0; i < cols * rows; i++) lum[i] = (0.3 * q[i * 4] + 0.59 * q[i * 4 + 1] + 0.11 * q[i * 4 + 2]) / 255;
    drops = Array.from({ length: cols }, () => -Math.random() * rows * 0.9);
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    const el = (t - t0) / 1000;
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, S, S);
    ctx.font = `${CELL}px "JetBrains Mono", monospace`; ctx.textBaseline = "top";

    let allDone = true;
    for (let c = 0; c < cols; c++) {
      const head = drops[c];
      if (head < rows + 6) { drops[c] += 0.55 + (c % 5) * 0.06; allDone = false; }
      // revealed photo above the drop head
      const h = Math.max(0, Math.min(rows, Math.floor(head))) * CELL;
      if (h > 0) ctx.drawImage(duo, c * CELL, 0, CELL, h, c * CELL, 0, CELL, h);
      // glyph mosaic below (and the bright head)
      for (let r = Math.max(0, Math.floor(head)); r < rows; r++) {
        const L = lum[r * cols + c];
        if (L < 0.12) continue;
        const isHead = r === Math.floor(head);
        ctx.fillStyle = isHead ? "rgba(215,255,228,.95)" : `rgba(0,255,102,${0.12 + L * 0.7})`;
        ctx.fillText(GL[(r * 7 + c * 13 + ((el * 8) | 0)) % GL.length], c * CELL, r * CELL);
      }
    }

    // cursor ripple: the face turns back into code under the pointer
    if (mouse.on && allDone) {
      const R = S * 0.16;
      const c0 = Math.max(0, ((mouse.x - R) / CELL) | 0), c1 = Math.min(cols - 1, ((mouse.x + R) / CELL) | 0);
      const r0 = Math.max(0, ((mouse.y - R) / CELL) | 0), r1 = Math.min(rows - 1, ((mouse.y + R) / CELL) | 0);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const dx = c * CELL - mouse.x, dy = r * CELL - mouse.y, k = 1 - Math.sqrt(dx * dx + dy * dy) / R;
        if (k <= 0) continue;
        const L = lum[r * cols + c];
        ctx.fillStyle = `rgba(0,0,0,${Math.min(0.9, k * 1.4)})`; ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
        ctx.fillStyle = `rgba(0,255,102,${(0.25 + L * 0.75) * Math.min(1, k * 1.6)})`;
        ctx.fillText(GL[((r * 31 + c * 17 + el * 12) | 0) % GL.length], c * CELL, r * CELL);
      }
    }

    if (allDone && !reduce) {
      // slow scan line
      const y = ((el * 0.18) % 1.25) * S - S * 0.12;
      const g = ctx.createLinearGradient(0, y - 40, 0, y + 6);
      g.addColorStop(0, "rgba(0,255,102,0)"); g.addColorStop(1, "rgba(160,255,200,.22)");
      ctx.fillStyle = g; ctx.fillRect(0, y - 40, S, 46);
      // occasional slice glitch
      if (Math.random() < 0.025) {
        const sy = Math.random() * S, sh = 4 + Math.random() * S * 0.05, dx = (Math.random() - 0.5) * S * 0.06;
        ctx.drawImage(canvas, 0, sy, S, sh, dx, sy, S, sh);
      }
    }
  }

  function startAnim() {
    if (started || !img.complete || !img.naturalWidth) return;
    started = true; build(); t0 = performance.now();
    if (reduce) drops = drops.map(() => rows + 10);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (S / r.width); mouse.y = (e.clientY - r.top) * (S / r.height); mouse.on = true;
  });
  canvas.addEventListener("pointerleave", () => { mouse.on = false; });
  addEventListener("resize", () => { if (started) { const done = drops.every(d => d >= rows + 6); build(); if (done) drops = drops.map(() => rows + 10); } });

  window.Portrait = {
    reveal() {                       // replay the code-rain reveal
      if (!started) { img.complete ? startAnim() : img.addEventListener("load", startAnim, { once: true }); return; }
      drops = Array.from({ length: cols }, () => -Math.random() * rows * 0.9);
    }
  };
})();
