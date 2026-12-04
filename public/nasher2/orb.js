// NaSher «o'ylayapti» animatsiyasi: yumshoq, tutunsimon energiya tolalari 3D sharda (canvas, kutubxonasiz).
// nasherOrb(canvas, {size, dark, speed}) -> { stop() }. Fon shaffof; qorong'i mavzuda nur qo'shiladi, yorug'da to'q rang.
function nasherOrb(canvas, opts = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), size = opts.size || canvas.clientWidth || 56;
  canvas.width = canvas.height = size * dpr;
  const ctx = canvas.getContext("2d"), R = size * dpr * 0.26, C = size * dpr / 2;
  const small = size < 100;
  // kichik o'lchamda kamroq tola: telefonda yengil ishlashi uchun
  const N = opts.count || (small ? 46 : 150), TAIL = small ? 26 : 46, SPEED = opts.speed || 1.9;
  const hues = [268, 282, 232, 318, 250]; // binafsha, siyohrang, ko'k, pushti
  const P = Array.from({ length: N }, (_, i) => ({
    th0: Math.random() * Math.PI * 2, ph0: Math.acos(2 * Math.random() - 1), r: 0.25 + Math.pow(Math.random(), 0.8) * 0.85,
    v: 0.5 + Math.random() * 0.9, w1: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.75), f1: 0.5 + Math.random() * 0.9, f2: 0.4 + Math.random() * 0.8, f3: 0.9 + Math.random() * 1.2, a1: Math.random() * 6.28, a2: Math.random() * 6.28, h: hues[i % hues.length] + Math.random() * 16 - 8, w: 0.5 + Math.random() * 0.9, tail: [],
  }));
  const isDark = () => opts.dark != null ? opts.dark : document.documentElement.dataset.theme === "dark";
  let t = 0, raf = 0, alive = true;
  // past chastotali oqim maydoni: tolalar keskin emas, to'lqinsimon egiladi
  const flow = (a, b, t) => Math.sin(a * 1.3 + t) * 0.6 + Math.sin(b * 1.9 - t * 0.8) * 0.5 + Math.sin((a + b) * 0.9 + t * 0.5) * 0.45;
  function step(dt) {
    dt *= SPEED; t += dt;
    const pulse = 1 + Math.sin(t * 1.1) * 0.1, ry = t * 0.3, rx = Math.sin(t * 0.21) * 0.55;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
    for (const p of P) {
      // har bir tola o'z orbitasida tebranib aylanadi: bir joyga to'planib qolmaydi
      p.th = p.th0 + t * p.w1 + 0.7 * Math.sin(t * p.f1 + p.a1);
      p.ph = p.ph0 + 0.55 * Math.sin(t * p.f2 + p.a2) + 0.22 * Math.sin(t * p.f3 + p.a1);
      const rr = R * p.r * pulse * (1 + 0.24 * Math.sin(t * p.f3 * 0.8 + p.a2) + flow(p.th * 0.6, p.ph * 0.6, t * 0.7) * 0.1);
      const x = rr * Math.sin(p.ph) * Math.cos(p.th), y = rr * Math.cos(p.ph), z = rr * Math.sin(p.ph) * Math.sin(p.th);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const k = 2.6 * R / (2.6 * R + z2); // perspektiva
      p.tail.push([C + x1 * k, C + y1 * k, k]); if (p.tail.length > TAIL) p.tail.shift();
    }
  }
  // bitta tolani silliq egri chiziq qilib chizadi (o'rta nuqtalar orqali)
  function strand(tail, from, to) {
    ctx.beginPath(); ctx.moveTo(tail[from][0], tail[from][1]);
    for (let i = from + 1; i < to - 1; i++) { const a = tail[i], b = tail[i + 1]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    ctx.stroke();
  }
  function draw() {
    const dark = isDark();
    ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = dark ? "lighter" : "source-over";
    // yumshoq tuman: markaziy nur va sekin suzuvchi ikki bulut
    const haze = (x, y, r, c0, c1) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, c0); g.addColorStop(1, c1); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
    const ox = Math.cos(t * 0.5) * R * 0.35, oy = Math.sin(t * 0.37) * R * 0.3;
    if (dark) {
      haze(C + ox, C + oy, R * 1.25, "rgba(150,110,255,.22)", "rgba(90,60,220,0)");
      haze(C - ox, C - oy, R * 1.1, "rgba(255,120,200,.14)", "rgba(255,120,200,0)");
      haze(C, C, R * 0.75, "rgba(255,245,255,.85)", "rgba(190,150,255,0)");
    } else {
      // yorug' mavzu: rangli jonli plazma buluti (aurora) — ustidagi tolalar unda nur bo'lib yonadi
      const blob = (ph, sp, rad, c) => haze(C + Math.cos(t * sp + ph) * R * 0.42, C + Math.sin(t * sp * 1.3 + ph) * R * 0.42, R * rad, `rgba(${c},.9)`, `rgba(${c},0)`);
      blob(0, 0.9, 1.05, "112,70,255"); blob(2.1, 1.2, 0.95, "255,70,190");
      blob(4.2, 0.7, 0.95, "50,120,255"); blob(1, 1.5, 0.7, "40,205,255");
      haze(C, C, R * (0.5 + 0.12 * Math.sin(t * 2.4)), "rgba(255,255,255,.95)", "rgba(255,255,255,0)");
    }
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (const p of P) {
      const n = p.tail.length; if (n < 4) continue;
      const k = p.tail[n - 1][2], mid = Math.floor(n / 2);
      if (!dark) {
        // rangli iz (bulutdan tashqarida ham ko'rinadi) + ustidan oq nurli o'zak
        const w = dpr * p.w * k;
        ctx.strokeStyle = `hsla(${p.h},95%,58%,${0.3 * k})`; ctx.lineWidth = w * 1.4; strand(p.tail, 0, n);
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `hsla(${p.h},100%,85%,${0.55 * k})`; ctx.lineWidth = Math.max(0.5, w * 0.8); strand(p.tail, mid, n);
        const [hx, hy] = p.tail[n - 2];
        ctx.fillStyle = "rgba(255,255,255,.95)"; ctx.beginPath(); ctx.arc(hx, hy, Math.max(0.7, w * (small ? 0.7 : 1.1)), 0, 6.3); ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        continue;
      }
      // keng, deyarli shaffof qatlam = yumshoq nur; ustidan ingichka o'zak
      ctx.strokeStyle = `hsla(${p.h},95%,70%,${0.05 * k})`;
      ctx.lineWidth = dpr * 5 * p.w * k; strand(p.tail, 0, n);
      ctx.strokeStyle = `hsla(${p.h},95%,74%,${0.16 * k})`;
      ctx.lineWidth = dpr * 1.6 * p.w * k; strand(p.tail, 0, n);
      ctx.strokeStyle = `hsla(${p.h},100%,88%,${0.42 * k})`;
      ctx.lineWidth = Math.max(0.5, dpr * 0.7 * p.w * k); strand(p.tail, mid, n);
    }
  }
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = 0;
  function loop(now) { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; step(dt); draw(); raf = requestAnimationFrame(loop); }
  for (let i = 0; i < 60; i++) step(0.02); draw();      // birinchi kadr darhol to'liq ko'rinadi
  if (!still) raf = requestAnimationFrame(loop);
  return { stop() { alive = false; cancelAnimationFrame(raf); }, _step: step, _draw: draw };
}
