/* Digital rain — canvas, DPR-aware, reacts to the cursor, pauses when hidden. */
(function () {
  const canvas = document.getElementById("rain");
  const ctx = canvas.getContext("2d");
  const glyphs = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEFZ:・.=*+-<>¦｜";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W, H, size, cols, drops, speeds, dpr, raf, last = 0;
  let mouse = { x: -1e4, y: -1e4 };
  let boost = 0;      // temporary speed-up (burst)
  let running = true;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    size = W < 700 ? 14 : 18;
    cols = Math.ceil(W / size);
    drops = Array.from({ length: cols }, () => Math.random() * -H / size);
    speeds = Array.from({ length: cols }, () => 0.35 + Math.random() * 0.75);
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!running) return;
    if (t - last < 33) return; // ~30fps is plenty and kinder to laptops
    last = t;
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(0, 0, W, H);
    ctx.font = `${size}px "JetBrains Mono", monospace`;
    ctx.textBaseline = "top";
    const sp = 1 + boost;
    for (let i = 0; i < cols; i++) {
      const x = i * size;
      const y = drops[i] * size;
      const ch = glyphs[(Math.random() * glyphs.length) | 0];
      const dx = x - mouse.x, dy = y - mouse.y;
      const near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 180);
      // head glyph: near-white, trail: green
      ctx.fillStyle = near > 0.05 ? `rgba(200,255,220,${0.6 + near * 0.4})` : "rgba(180,255,200,0.9)";
      ctx.shadowColor = "#00ff66"; ctx.shadowBlur = near > 0.05 ? 14 : 0;
      ctx.fillText(ch, x, y);
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(0,255,102,${0.35 + near * 0.5})`;
      ctx.fillText(glyphs[(Math.random() * glyphs.length) | 0], x, y - size);
      drops[i] += speeds[i] * sp * (1 + near * 1.5);
      if (y > H && Math.random() > 0.975) drops[i] = Math.random() * -20;
    }
    boost *= 0.95;
  }

  addEventListener("resize", () => { cancelAnimationFrame(raf); resize(); raf = requestAnimationFrame(frame); });
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  document.addEventListener("visibilitychange", () => { running = !document.hidden; });

  resize();
  if (!reduce) raf = requestAnimationFrame(frame);

  window.Rain = {
    burst(n = 4) { boost = n; },
    pause(v) { running = !v; if (v) { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); } }
  };
})();
