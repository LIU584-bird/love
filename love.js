/* =========================================================
 * 表白页面逻辑：内容填充 / 逐字浮现 / 滚动动画 / 音乐 / 互动
 * 所有文案均来自 love-config.js
 * ========================================================= */
(function () {
  "use strict";

  const cfg = window.LOVE_CONFIG;
  if (!cfg) return;

  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  /* ---------- 工具：逐字浮现 ---------- */
  function typewrite(el, text, speed) {
    if (!el || !text) return;
    if (el.dataset.typed === "1") return;
    el.dataset.typed = "1";

    if (reduced) { el.textContent = text; return; }
    const chars = Array.from(String(text));
    const frag = document.createDocumentFragment();
    const step = speed || 30;
    chars.forEach(function (ch, i) {
      const span = document.createElement("span");
      span.className = "char";
      span.textContent = ch === " " ? "\u00A0" : ch;
      span.style.animationDelay = (i * step) + "ms";
      frag.appendChild(span);
    });
    el.textContent = "";
    el.appendChild(frag);
  }

  function typewriteLater(el, text, speed, delay) {
    setTimeout(function () { typewrite(el, text, speed); }, delay);
  }

  /* ---------- 首屏逐字浮现（由开场拆信动画结束后触发） ---------- */
  let heroStarted = false;
  function startHeroReveal(delay) {
    if (heroStarted) return;
    heroStarted = true;
    const wait = Math.max(0, delay || 0);
    setTimeout(function () {
      typewrite($("#mainTitle"), cfg.mainTitle, 60);
      typewriteLater($("#heroSubtitle"), cfg.heroSubtitle, 38, 760);
      setTimeout(function () { $("#mainTitle").nextElementSibling.classList.add("done"); }, 760 + Array.from(String(cfg.mainTitle || "")).length * 60);

      const quotes = Array.isArray(cfg.heartQuotes) ? cfg.heartQuotes : [];
      const quoteBox = $("#heartQuotes");
      quotes.forEach(function (line, i) {
        const row = document.createElement("p");
        row.className = "heart-quote";
        quoteBox.appendChild(row);
        typewriteLater(row, line, 44, 1250 + i * 780);
      });
    }, wait);
  }

  /* ---------- 内容填充 ---------- */
  function fillContent() {
    document.title = "表白小链接 ♥ 送给" + cfg.recipient + "的一封信";
    $$("[data-recipient]").forEach(function (n) { n.textContent = cfg.recipient; });
    $$("[data-sender]").forEach(function (n) { n.textContent = cfg.sender; });

    const today = new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric" }).format(new Date());
    $("#today").textContent = today;

    // 信件抬头：避免默认称呼与「亲爱的」重复
    $("#dearLine").textContent = /^亲爱的/.test(String(cfg.recipient || ""))
      ? String(cfg.recipient || "") + "："
      : "亲爱的 " + String(cfg.recipient || "") + "：";

    // 四个章节
    ["meet", "flutter", "together", "confess"].forEach(function (key) {
      const ch = cfg.chapters && cfg.chapters[key];
      if (!ch) return;
      const label = $('[data-label="' + key + '"]');
      const title = $('[data-title="' + key + '"]');
      const text = $('[data-text="' + key + '"]');
      const quote = $('[data-quote="' + key + '"]');
      if (label) label.textContent = ch.label || "";
      if (title) title.dataset.fullText = ch.title || "";
      if (text) text.dataset.fullText = ch.text || "";
      if (quote && ch.quote) quote.dataset.fullText = ch.quote;
    });

    // 表白正文
    const bodyBox = $("#confessionBody");
    (cfg.confessionBody || []).forEach(function (paragraph, index) {
      const p = document.createElement("p");
      p.className = "paragraph-entrance";
      p.dataset.fullText = paragraph;
      p.style.transitionDelay = (index * 0.15) + "s";
      bodyBox.appendChild(p);
    });

    $("#endingText").dataset.fullText = cfg.endingText || "";
    $("#finalConfession").textContent = cfg.finalConfession || cfg.endingText || "";

    // 陪伴章节小心愿标签
    const wishesBox = $("#wishes");
    (cfg.wishes || []).forEach(function (wish, i) {
      const chip = document.createElement("span");
      chip.className = "wish-chip";
      chip.textContent = wish;
      chip.style.transitionDelay = (i * 0.12) + "s";
      wishesBox.appendChild(chip);
    });

    renderPhotos();
  }

  function makePlaceholder(caption, index) {
    const card = document.createElement("figure");
    card.className = "photo-card reveal";
    const frame = document.createElement("div");
    frame.className = "photo-frame";
    frame.innerHTML = '<div class="photo-placeholder">' +
      '<span class="placeholder-heart" aria-hidden="true">♥</span>' +
      '<span class="placeholder-stars" aria-hidden="true">✦ ✧ ✦</span>' +
      '</div>';
    const figcaption = document.createElement("figcaption");
    figcaption.textContent = caption || ("回忆 " + (index + 1));
    card.append(frame, figcaption);
    return card;
  }

  function renderPhotos() {
    const photos = Array.isArray(cfg.photos) ? cfg.photos : [];
    $$(".memory-slot").forEach(function (slot, index) {
      const photo = photos[index];
      const caption = photo && photo.caption;
      const src = photo && String(photo.src || "").trim();
      if (!src) {
        slot.appendChild(makePlaceholder(caption, index));
        return;
      }
      const card = document.createElement("figure");
      card.className = "photo-card reveal tappable";
      const frame = document.createElement("div");
      frame.className = "photo-frame";
      const img = document.createElement("img");
      img.src = src;
      img.alt = caption || (cfg.recipient + "的回忆照片 " + (index + 1));
      img.loading = index === 0 ? "eager" : "lazy";
      img.decoding = "async";
      img.addEventListener("error", function () {
        const fallback = makePlaceholder(caption, index);
        slot.replaceChild(fallback, card);
        observeOne(fallback);
      }, { once: true });
      frame.appendChild(img);
      const figcaption = document.createElement("figcaption");
      figcaption.textContent = caption || "";
      card.append(frame, figcaption);
      frame.addEventListener("click", function () { openLightbox(img.src, img.alt); });
      slot.appendChild(card);
    });
  }

  /* ---------- 滚动触发：入场 + 打字机 ---------- */
  const revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add("shown");
      if (el.dataset.fullText) {
        const speed = el.classList.contains("chapter-title") ? 42 : 20;
        typewrite(el, el.dataset.fullText, speed);
      }
      // 章节标题浮现时，在标题处绽放一次星光
      if (el.classList.contains("chapter-title") && window.LoveEffects) {
        const r = el.getBoundingClientRect();
        window.LoveEffects.burstAt(r.left + r.width / 2, r.top + r.height / 2, 12);
      }
      revealObserver.unobserve(el);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -4% 0px" });

  function observeOne(el) { if (el) revealObserver.observe(el); }

  const wishObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      $$("#wishes .wish-chip").forEach(function (chip) { chip.classList.add("shown"); });
      wishObserver.disconnect();
    });
  }, { threshold: 0.25 });

  function observeScrollEffects() {
    $$(".reveal, [data-full-text]").forEach(observeOne);
    if ($("#wishes .wish-chip")) wishObserver.observe($("#wishes"));
  }

  function updateProgress() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const pct = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    $("#progressBar").style.width = Math.min(100, Math.max(0, pct)) + "%";
  }

  /* ---------- 背景音乐 ---------- */
  const music = $("#backgroundMusic");
  const musicButton = $("#musicButton");
  const musicHint = $("#musicHint");
  let musicAvailable = false;

  function updateMusicUI() {
    if (!musicAvailable) return;
    const playing = !music.paused;
    musicButton.textContent = playing ? "Ⅱ" : "♫";
    musicButton.classList.toggle("playing", playing);
    musicButton.classList.toggle("muted", !playing);
    if (playing) musicHint.classList.add("hidden");
  }

  function tryPlayMusic() {
    if (!musicAvailable) return;
    const p = music.play();
    if (p && typeof p.then === "function") {
      p.then(function () { musicHint.classList.add("hidden"); updateMusicUI(); })
       .catch(function () { updateMusicUI(); });
    }
  }

  function initMusic() {
    const src = String(cfg.music || "").trim();
    if (!src) {
      musicButton.hidden = true;
      musicHint.hidden = true;
      return;
    }
    musicAvailable = true;
    music.src = src;
    music.addEventListener("play", updateMusicUI);
    music.addEventListener("pause", updateMusicUI);
    music.addEventListener("error", function () {
      musicAvailable = false;
      musicButton.hidden = true;
      musicHint.hidden = true;
    });
    updateMusicUI();
    // 先尝试自动播放；被浏览器拦截时等待首次触摸/点击
    tryPlayMusic();
    document.addEventListener("pointerdown", function onFirstTouch() {
      tryPlayMusic();
      document.removeEventListener("pointerdown", onFirstTouch);
    }, { passive: true });
    musicButton.addEventListener("click", function () {
      if (music.paused) tryPlayMusic();
      else music.pause();
    });
    document.addEventListener("WeixinJSBridgeReady", tryPlayMusic, false);
  }

  /* ---------- 照片灯箱 ---------- */
  const lightbox = $("#lightbox");
  const lightboxImg = $("#lightboxImg");
  const celebration = $("#celebration");

  function openLightbox(src, alt) {
    if (!lightbox) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    lightboxImg.src = "";
    if (celebration.hidden) document.body.style.overflow = "";
  }

  if (lightbox) {
    lightbox.addEventListener("click", closeLightbox);
    $("#lightboxClose").addEventListener("click", closeLightbox);
  }

  /* ---------- 首屏滚动视差 ---------- */
  const hero = $("#hero");
  const heroContent = $(".hero-content");
  const heroMoon = $(".hero-moon");
  let parallaxRaf = 0;

  function applyParallax() {
    parallaxRaf = 0;
    const y = window.scrollY;
    const h = hero ? hero.offsetHeight || window.innerHeight : window.innerHeight;
    if (y > h * 1.3) return;
    const p = Math.min(1, y / (h * 0.9));
    if (heroContent) {
      heroContent.style.transform = "translateY(" + (y * 0.24).toFixed(1) + "px)";
      heroContent.style.opacity = String(Math.max(0, 1 - p).toFixed(3));
    }
    if (heroMoon) {
      heroMoon.style.transform = "translate(-50%, calc(-50% + " + (y * 0.38).toFixed(1) + "px))";
    }
  }
  /* ---------- 互动：「再想想」轻轻躲开 + 「我愿意」庆祝 ---------- */
  const yesButton = $("#yesButton");
  const maybeButton = $("#maybeButton");
  const playfulTip = $("#playfulTip");
  let dodgeCount = 0;
  let baseMaybeRect = null;
  // 12 次俏皮躲闪：左右上下交替 + 轻微倾斜，位移会被限制在视口安全范围内
  const dodgeOffsets = [
    [46, -12, -2.5], [-50, 12, 2], [56, -24, -3], [-54, 16, 2.5],
    [48, -28, 3], [-46, -18, -2], [52, 16, -3.5], [-56, -26, 2],
    [40, 18, 3], [-50, -14, -2], [54, -22, 2.5], [-44, 14, -3]
  ];
  const lines = Array.isArray(cfg.playfulLines) && cfg.playfulLines.length
    ? cfg.playfulLines : ["再想想呀～没关系，我慢慢等 ♥"];

  function showTip(text) {
    playfulTip.textContent = text;
    playfulTip.classList.add("show");
  }

  maybeButton.addEventListener("click", function () {
    const message = lines[Math.min(dodgeCount, lines.length - 1)];
    showTip(message);
    if (dodgeCount < dodgeOffsets.length) {
      const yesRect = yesButton.getBoundingClientRect();
      if (!baseMaybeRect) baseMaybeRect = maybeButton.getBoundingClientRect();
      const offset = dodgeOffsets[dodgeCount];
      let dx = offset[0], dy = offset[1];
      // 判断两个按钮是竖排还是横排，只朝远离「我愿意」的方向躲，避免遮挡它
      const vertical = Math.abs(baseMaybeRect.top - yesRect.top) > Math.abs(baseMaybeRect.left - yesRect.left);
      if (vertical) {
        dy = baseMaybeRect.top > yesRect.top ? Math.max(0, dy) : Math.min(0, dy);
      } else {
        dx = baseMaybeRect.left > yesRect.left ? Math.max(0, dx) : Math.min(0, dx);
      }
      // 按屏幕剩余空间限制位移，保证按钮始终完整留在视口内、始终可点击
      const roomRight = Math.max(0, window.innerWidth - baseMaybeRect.right - 12);
      const roomLeft = Math.max(0, baseMaybeRect.left - 12);
      const roomTop = Math.max(0, baseMaybeRect.top - 12);
      const roomBottom = Math.max(0, window.innerHeight - baseMaybeRect.bottom - 12);
      dx = Math.max(-roomLeft, Math.min(roomRight, dx));
      dy = Math.max(-roomTop, Math.min(roomBottom, dy));
      maybeButton.style.transform = "translate(" + dx + "px, " + dy + "px) rotate(" + offset[2] + "deg)";
      // 「我愿意」随每次躲闪微微放大，温柔地提醒它一直在等
      yesButton.style.transform = "scale(" + (1 + Math.min(dodgeCount + 1, 10) * 0.008) + ")";
      dodgeCount++;
    } else {
      // 躲够次数后不再移动，绝不造成无法继续操作
      maybeButton.style.transform = "none";
    }
    if (window.LoveEffects) {
      const r = maybeButton.getBoundingClientRect();
      window.LoveEffects.burstAt(r.left + maybeButton.offsetWidth / 2,
                                 r.top + maybeButton.offsetHeight / 2, 6);
    }
  });

  function openCelebration() {
    celebration.hidden = false;
    document.body.style.overflow = "hidden";
    if (window.LoveEffects) window.LoveEffects.startCelebration();
  }

  function closeCelebration() {
    celebration.hidden = true;
    document.body.style.overflow = "";
    if (window.LoveEffects) window.LoveEffects.stopCelebration();
  }

  yesButton.addEventListener("click", openCelebration);
  $("#celebrationClose").addEventListener("click", closeCelebration);
  $("#celebrationReplay").addEventListener("click", function () {
    if (window.LoveEffects) window.LoveEffects.startCelebration();
  });
  // 轻触庆祝层的夜空空白处，就地放一朵烟花
  celebration.addEventListener("click", function (e) {
    if (e.target === celebration || e.target.id === "celebrateCanvas") {
      if (window.LoveEffects) window.LoveEffects.fireworkAt(e.clientX, e.clientY);
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !celebration.hidden) closeCelebration();
    if (e.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
  });
  $("#replayButton").addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  /* ---------- 在一起天数（可选配置 daysSince） ---------- */
  function initDaysChip() {
    const chip = $("#daysChip");
    if (!chip) return;
    const raw = String(cfg.daysSince || "").trim();
    if (!raw) return;
    const start = new Date(raw + "T00:00:00");
    if (isNaN(start.getTime())) return;
    const days = Math.floor((Date.now() - start.getTime()) / 86400000);
    if (days < 0) return;
    const label = String(cfg.daysLabel || "从相遇那天起");
    chip.appendChild(document.createTextNode(label + "，已经"));
    const b = document.createElement("b");
    b.textContent = " " + (days + 1) + " ";
    chip.appendChild(b);
    chip.appendChild(document.createTextNode("天 ♥"));
    chip.hidden = false;
  }

  /* ---------- 开场拆信封动画 ---------- */
  const introOverlay = $("#introOverlay");

  function initIntro() {
    if (!introOverlay) { startHeroReveal(0); return; }
    if (reduced) {
      try { sessionStorage.setItem("loveIntroSeen", "1"); } catch (e) {}
      introOverlay.hidden = true;
      startHeroReveal(0);
      return;
    }
    // 同一标签页刷新/回看时不重复播放
    let seen = false;
    try { seen = sessionStorage.getItem("loveIntroSeen") === "1"; } catch (e) {}
    if (seen) { introOverlay.hidden = true; startHeroReveal(0); return; }

    introOverlay.hidden = false;
    document.body.style.overflow = "hidden";
    let opened = false;
    let finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      introOverlay.classList.add("leave");
      document.body.style.overflow = "";
      startHeroReveal(260);
      setTimeout(function () { introOverlay.hidden = true; }, 760);
    }

    function open() {
      if (opened) return;
      opened = true;
      try { sessionStorage.setItem("loveIntroSeen", "1"); } catch (e) {}
      introOverlay.classList.add("open");
      setTimeout(finish, 1550);
    }

    introOverlay.addEventListener("click", open);
    setTimeout(open, 1500); // 即使不点，也会自动拆开
  }

  /* ---------- 启动 ---------- */
  fillContent();
  observeScrollEffects();
  initMusic();
  initDaysChip();
  initIntro();
  if (window.LoveEffects) window.LoveEffects.initAmbient();
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("scroll", function () {
    if (!parallaxRaf && !reduced) parallaxRaf = requestAnimationFrame(applyParallax);
  }, { passive: true });
  window.addEventListener("resize", function () {
    baseMaybeRect = null;
    maybeButton.style.transform = "none";
    applyParallax();
  });
  updateProgress();
}());
