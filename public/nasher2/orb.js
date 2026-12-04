// NaSher «o'ylayapti» animatsiyasi: 3D sharda aylanayotgan nurli energiya tolalari (canvas, kutubxonasiz).
// nasherOrb(canvas) -> { stop() }. Har bir tola shar sirtida oqim bo'ylab siljiydi va perspektiva bilan chiziladi.
function nasherOrb(canvas, opts = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), size = opts.size || canvas.clientWidth || 56;
  canvas.width = canvas.height = size * dpr;
  const ctx = canvas.getContext("2d"), R = size * dpr * 0.36, C = size * dpr / 2;
  // kichik o'lchamda kamroq tola: telefonda yengil ishlashi uchun
  const N = opts.count || Math.round(size < 100 ? 40 + size : 110 + size * 1.6), TAIL = size < 100 ? 22 : 34;
  const hues = [265, 285, 225, 330]; // binafsha, siyohrang, ko'k, pushti
  const P = Array.from({ length: N }, (_, i) => ({
    th: Math.random() * Math.PI * 2, ph: Math.acos(2 * Math.random() - 1), r: 0.3 + Math.pow(Math.random(), 0.7) * 0.8,
    v: 0.6 + Math.random() * 1.2, h: hues[i % hues.length] + Math.random() * 20 - 10, tail: [],
  }));
  let t = 0, raf = 0, alive = true;
  const SPEED = opts.speed || 2.6;
  // fon shaffof: qorong'i mavzuda nur qo'shiladi, yorug' mavzuda to'q rangli tolalar chiziladi
  const isDark = () => opts.dark != null ? opts.dark : document.documentElement.dataset.theme === "dark";
  // arzon "shovqin": bir necha sinus yig'indisi oqim maydonini beradi
  const flow = (a, b, t) => Math.sin(a * 2.1 + t) * 0.6 + Math.sin(b * 3.3 - t * 1.3) * 0.5 + Math.sin((a + b) * 1.7 + t * 0.7) * 0.4;
  function step(dt) {
    dt *= SPEED; t += dt;
    const pulse = 1 + Math.sin(t * 1.6) * 0.08, ry = t * 0.35, rx = Math.sin(t * 0.23) * 0.5;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    for (const p of P) {
      p.th += flow(p.ph, p.th, t * 0.6) * 0.016 * p.v * SPEED; p.ph += flow(p.th, p.ph, t * 0.5 + 9) * 0.013 * p.v * SPEED;
      const rr = R * p.r * pulse * (1 + flow(p.th * 0.7, p.ph * 0.7, t) * 0.16);
      let x = rr * Math.sin(p.ph) * Math.cos(p.th), y = rr * Math.cos(p.ph), z = rr * Math.sin(p.ph) * Math.sin(p.th);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const k = 2.6 * R / (2.6 * R + z2); // perspektiva
      p.tail.push([C + x1 * k, C + y1 * k, k]); if (p.tail.length > TAIL) p.tail.shift();
    }
  }
  function draw() {
    const dark = isDark();
    ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
    const g = ctx.createRadialGradient(C, C, 0, C, C, R * 1.2);
    if (dark) { g.addColorStop(0, "rgba(255,240,255,.95)"); g.addColorStop(0.14, "rgba(214,160,255,.5)"); g.addColorStop(0.5, "rgba(110,90,255,.14)"); g.addColorStop(1, "rgba(60,40,160,0)"); }
    else { g.addColorStop(0, "rgba(120,70,235,.55)"); g.addColorStop(0.2, "rgba(150,110,255,.28)"); g.addColorStop(0.6, "rgba(120,140,255,.08)"); g.addColorStop(1, "rgba(120,140,255,0)"); }
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C, C, R * 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = "round";
    for (const p of P) {
      const n = p.tail.length; if (n < 2) continue;
      for (let i = 1; i < n; i++) {
        const a = p.tail[i - 1], b = p.tail[i], f = i / n;
        ctx.strokeStyle = dark ? `hsla(${p.h},95%,${62 + f * 20}%,${f * 0.75 * Math.min(1.2, b[2])})` : `hsla(${p.h},85%,${52 - f * 14}%,${f * 0.7 * Math.min(1.2, b[2])})`;
        ctx.lineWidth = Math.max(0.6, dpr * 1.1 * b[2] * (0.4 + f * 0.6));
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
    }
  }
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = 0;
  function loop(now) { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; step(dt); draw(); raf = requestAnimationFrame(loop); }
  for (let i = 0; i < 60; i++) step(0.03); draw();      // birinchi kadr darhol to'liq ko'rinadi
  if (!still) raf = requestAnimationFrame(loop);
  return { stop() { alive = false; cancelAnimationFrame(raf); }, _step: step, _draw: draw };
}
