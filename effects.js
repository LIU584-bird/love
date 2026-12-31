/* =========================================================
 * 星夜情书粒子引擎 · 星光 / 香槟金尘 / 柔焦光斑 / 丝绸花瓣 / 烟花
 * 整合优化原项目 sakura.js 与光标特效，纯 Canvas，零图片依赖
 * ========================================================= */
(function () {
  "use strict";

  const ambientCanvas = document.getElementById("ambientCanvas");
  const celebrateCanvas = document.getElementById("celebrateCanvas");
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function fitCanvas(canvas) {
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function rand(min, max) { return min + Math.random() * (max - min); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function drawHeart(ctx, x, y, size, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.38);
    ctx.bezierCurveTo(-size, -size * 0.3, -size * 0.62, -size * 1.08, 0, -size * 0.45);
    ctx.bezierCurveTo(size * 0.62, -size * 1.08, size, -size * 0.3, 0, size * 0.38);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPetal(ctx, x, y, size, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    const g = ctx.createLinearGradient(-size, -size, size, size);
    g.addColorStop(0, "#fff6fa");
    g.addColorStop(0.55, color);
    g.addColorStop(1, "#e9c2e8");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.9, -size * 0.45, size * 0.75, size * 0.65, 0, size);
    ctx.bezierCurveTo(-size * 0.75, size * 0.65, -size * 0.9, -size * 0.45, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawSparkle(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(size * 0.16, -size * 0.16, size, 0);
    ctx.quadraticCurveTo(size * 0.16, size * 0.16, 0, size);
    ctx.quadraticCurveTo(-size * 0.16, size * 0.16, -size, 0);
    ctx.quadraticCurveTo(-size * 0.16, -size * 0.16, 0, -size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawBokeh(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------------- 环境层 ---------------- */
  let ambient = null;
  let ambientRaf = 0;
  let ambientRunning = false;

  function buildAmbient(dim) {
    const area = dim.w * dim.h;
    const starCount = Math.max(30, Math.min(82, Math.round(area / 13000)));
    const dustCount = dim.w < 600 ? 20 : 34;
    const bokehCount = dim.w < 600 ? 5 : 9;
    const petalCount = dim.w < 600 ? 13 : 22;
    const heartCount = dim.w < 600 ? 4 : 7;
    const stars = [], dust = [], bokeh = [], petals = [], hearts = [], sparks = [];

    for (let i = 0; i < bokehCount; i++) {
      bokeh.push({
        x: rand(0, dim.w), y: rand(0, dim.h),
        r: rand(38, 110),
        vx: rand(-0.12, 0.12), vy: rand(-0.16, -0.04),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.07, 0.16),
        color: pick(["rgba(255,214,231,1)", "rgba(226,202,250,1)", "rgba(255,235,196,1)"])
      });
    }
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: rand(0, dim.w), y: rand(0, dim.h),
        r: rand(0.7, 2.2),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.008, 0.028),
        color: pick(["#ffffff", "#ffd6e6", "#e5d2ff", "#ffe9c9"])
      });
    }
    for (let i = 0; i < dustCount; i++) {
      dust.push({
        x: rand(0, dim.w), y: rand(0, dim.h),
        r: rand(0.8, 2.1),
        vy: rand(-0.32, -0.1), vx: rand(-0.16, 0.16),
        phase: rand(0, Math.PI * 2),
        color: pick(["#e9c58d", "#f5d9a8", "#e6b7c9", "#d7b8f0"])
      });
    }
    for (let i = 0; i < petalCount; i++) {
      petals.push({
        x: rand(0, dim.w), y: rand(-dim.h, dim.h),
        size: rand(5, 11),
        vy: rand(0.3, 0.78),
        vx: rand(-0.32, 0.18),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.014, 0.014),
        sway: rand(0.4, 1.3),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.28, 0.6),
        color: pick(["#f5b4c9", "#f8cbd9", "#e3c0f3", "#ffd9e6"])
      });
    }
    for (let i = 0; i < heartCount; i++) {
      hearts.push({
        x: rand(0, dim.w), y: rand(0, dim.h),
        size: rand(7, 14),
        vy: rand(0.18, 0.46),
        sway: rand(0.5, 1.2),
        phase: rand(0, Math.PI * 2),
        alpha: rand(0.1, 0.22),
        color: pick(["#e48fae", "#c9a3e8", "#f4a8c2"])
      });
    }
    return { ...dim, stars, dust, bokeh, petals, hearts, sparks };
  }

  function renderAmbient() {
    if (!ambientRunning || !ambient) return;
    const a = ambient;
    a.ctx.clearRect(0, 0, a.w, a.h);
    const t = Date.now() * 0.001;

    for (let i = 0; i < a.bokeh.length; i++) {
      const b = a.bokeh[i];
      b.x += b.vx; b.y += b.vy;
      if (b.y < -b.r) b.y = a.h + b.r;
      if (b.x < -b.r) b.x = a.w + b.r;
      if (b.x > a.w + b.r) b.x = -b.r;
      drawBokeh(a.ctx, b.x, b.y, b.r, b.color, b.alpha * (0.7 + 0.3 * Math.sin(t + b.phase)));
    }

    for (let i = 0; i < a.stars.length; i++) {
      const s = a.stars[i];
      const alpha = 0.24 + 0.62 * (0.5 + 0.5 * Math.sin(t * s.speed * 40 + s.phase));
      a.ctx.globalAlpha = alpha;
      a.ctx.fillStyle = s.color;
      a.ctx.beginPath();
      a.ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      a.ctx.fill();
      if (s.r > 1.6) drawSparkle(a.ctx, s.x, s.y, s.r * 3.4, s.color, alpha * 0.42);
    }
    a.ctx.globalAlpha = 1;

    for (let i = 0; i < a.dust.length; i++) {
      const d = a.dust[i];
      d.y += d.vy; d.x += d.vx + Math.sin(t * 0.7 + d.phase) * 0.2;
      if (d.y < -10) { d.y = a.h + 10; d.x = rand(0, a.w); }
      const alpha = 0.22 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.5 + d.phase));
      drawSparkle(a.ctx, d.x, d.y, d.r * 2.6, d.color, alpha);
    }

    for (let i = 0; i < a.petals.length; i++) {
      const p = a.petals[i];
      p.y += p.vy;
      p.x += p.vx + Math.sin(t * p.sway + p.phase) * 0.45;
      p.rot += p.vr;
      if (p.y > a.h + 20 || p.x < -30 || p.x > a.w + 30) {
        p.x = rand(0, a.w);
        p.y = rand(-60, -10);
      }
      drawPetal(a.ctx, p.x, p.y, p.size, p.rot, p.color, p.alpha);
    }

    for (let i = 0; i < a.hearts.length; i++) {
      const h = a.hearts[i];
      h.y -= h.vy;
      h.x += Math.sin(t * h.sway + h.phase) * 0.35;
      if (h.y < -30) { h.y = a.h + 20; h.x = rand(0, a.w); }
      drawHeart(a.ctx, h.x, h.y, h.size, Math.sin(t + h.phase) * 0.16, h.color, h.alpha);
    }

    for (let i = a.sparks.length - 1; i >= 0; i--) {
      const s = a.sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.03; s.life -= 0.02;
      if (s.life <= 0) { a.sparks.splice(i, 1); continue; }
      drawSparkle(a.ctx, s.x, s.y, s.size * s.life, s.color, s.life);
    }

    ambientRaf = requestAnimationFrame(renderAmbient);
  }

  function initAmbient() {
    if (!ambientCanvas || reduced) return;
    ambient = buildAmbient(fitCanvas(ambientCanvas));
    ambientRunning = true;
    cancelAnimationFrame(ambientRaf);
    renderAmbient();
  }

  function burstAt(x, y, count) {
    if (!ambient || reduced) return;
    const n = count || 9;
    for (let i = 0; i < n; i++) {
      const ang = (Math.PI * 2 * i) / n + rand(-0.2, 0.2);
      const spd = rand(0.8, 2.4);
      ambient.sparks.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.4,
        size: rand(3, 7), life: 1,
        color: pick(["#ffffff", "#ffd3e4", "#f5d9a8", "#e6c8ff"])
      });
    }
    if (ambient.sparks.length > 120) ambient.sparks.splice(0, ambient.sparks.length - 120);
  }

  /* ---------------- 庆祝层：爱心雨 + 烟花 + 星光爆发 ---------------- */
  let celeb = null;
  let celebRaf = 0;
  let celebRunning = false;
  let lastFirework = 0;
  let lastHeart = 0;

  function buildCeleb(dim) {
    return { ...dim, hearts: [], particles: [], bursts: 0 };
  }

  function spawnFirework(a, x, y) {
    const colors = ["#ff9ebd", "#ffd6e6", "#e0b6ff", "#f5d9a8", "#ffffff", "#f787b2"];
    const base = pick(colors);
    const count = a.w < 600 ? 40 : 60;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
      const spd = rand(1.5, 5.4) * (i % 3 === 0 ? 0.65 : 1);
      a.particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        size: rand(1.6, 3.6), life: 1, decay: rand(0.011, 0.02),
        color: Math.random() < 0.28 ? "#f7ddb0" : base,
        kind: Math.random() < 0.28 ? "star" : "dot"
      });
    }
    for (let i = 0; i < 14; i++) {
      const ang = rand(0, Math.PI * 2);
      a.particles.push({
        x, y, vx: Math.cos(ang) * rand(0.5, 2.2), vy: Math.sin(ang) * rand(0.5, 2.2),
        size: rand(7, 15), life: 1, decay: 0.024,
        color: pick(["#ffd0e3", "#f5d9a8", "#ffffff"]), kind: "star"
      });
    }
  }

  function renderCeleb(now) {
    if (!celebRunning || !celeb) return;
    const a = celeb;
    a.ctx.clearRect(0, 0, a.w, a.h);

    // 柔焦光晕
    drawBokeh(a.ctx, a.w * 0.5, a.h * 0.35, Math.min(a.w, a.h) * 0.48, "rgba(255,196,220,1)", 0.16 + 0.05 * Math.sin(now * 0.002));

    // 爱心雨
    if (now - lastHeart > 80) {
      lastHeart = now;
      a.hearts.push({
        x: rand(0, a.w), y: -24,
        size: rand(8, 20),
        vy: rand(1.1, 2.7), vx: rand(-0.4, 0.4),
        rot: rand(-0.4, 0.4), vr: rand(-0.02, 0.02),
        sway: rand(0.8, 1.8), phase: rand(0, Math.PI * 2),
        alpha: rand(0.55, 0.95),
        color: pick(["#ff85ad", "#ffb3cd", "#e5aef8", "#ffd4e2", "#f5d9a8"])
      });
    }
    for (let i = a.hearts.length - 1; i >= 0; i--) {
      const h = a.hearts[i];
      h.y += h.vy;
      h.x += h.vx + Math.sin(now * 0.001 * h.sway + h.phase) * 0.7;
      h.rot += h.vr;
      if (h.y > a.h + 30) { a.hearts.splice(i, 1); continue; }
      drawHeart(a.ctx, h.x, h.y, h.size, h.rot, h.color, h.alpha);
    }

    // 定时烟花
    if (now - lastFirework > (a.bursts < 3 ? 400 : 900)) {
      lastFirework = now;
      a.bursts++;
      spawnFirework(a, rand(a.w * 0.14, a.w * 0.86), rand(a.h * 0.12, a.h * 0.55));
    }

    // 烟花粒子
    for (let i = a.particles.length - 1; i >= 0; i--) {
      const p = a.particles[i];
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.045;
      p.life -= p.decay;
      if (p.life <= 0) { a.particles.splice(i, 1); continue; }
      if (p.kind === "star") drawSparkle(a.ctx, p.x, p.y, p.size * p.life, p.color, p.life);
      else {
        a.ctx.globalAlpha = p.life;
        a.ctx.fillStyle = p.color;
        a.ctx.beginPath();
        a.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        a.ctx.fill();
        a.ctx.globalAlpha = 1;
      }
    }

    celebRaf = requestAnimationFrame(renderCeleb);
  }

  function startCelebration() {
    if (!celebrateCanvas) return;
    celeb = buildCeleb(fitCanvas(celebrateCanvas));
    celebRunning = true;
    celeb.bursts = 0;
    lastFirework = 0;
    lastHeart = 0;
    cancelAnimationFrame(celebRaf);
    spawnFirework(celeb, celeb.w / 2, celeb.h * 0.36);
    celeb.bursts = 1;
    if (!reduced) renderCeleb(performance.now());
    else {
      drawHeart(celeb.ctx, celeb.w / 2, celeb.h * 0.2, 26, 0, "#ff9ebd", .9);
    }
  }

  function stopCelebration() {
    celebRunning = false;
    cancelAnimationFrame(celebRaf);
    if (celeb && celeb.ctx) celeb.ctx.clearRect(0, 0, celeb.w, celeb.h);
  }

  /* ---------------- 全局事件 ---------------- */
  let resizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (!reduced) initAmbient();
      if (celebRunning) startCelebration();
    }, 180);
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      ambientRunning = false;
      cancelAnimationFrame(ambientRaf);
      celebRunning = false;
      cancelAnimationFrame(celebRaf);
    } else {
      if (!reduced) { ambientRunning = true; renderAmbient(); }
      if (celebrateCanvas && !document.getElementById("celebration").hidden) startCelebration();
    }
  });

  let lastTouchSpark = 0;
  document.addEventListener("pointerdown", function (e) {
    const now = Date.now();
    if (now - lastTouchSpark > 90) {
      lastTouchSpark = now;
      burstAt(e.clientX, e.clientY, 8);
    }
  }, { passive: true });

  function fireworkAt(x, y) {
    if (!celeb || !celebRunning || reduced) return;
    spawnFirework(celeb, x, y);
  }

  window.LoveEffects = { initAmbient, startCelebration, stopCelebration, burstAt, fireworkAt };
}());
