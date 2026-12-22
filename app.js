/* =========================================================
   ملاكي · كل الحركات والألعاب
   three.js للسماء · GSAP للانتقالات · canvas-confetti للاحتفال
   ========================================================= */

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isEn = () => document.documentElement.lang === "en";
  const T = (ar, en) => (isEn() ? en : ar);
  const palette = ["#c9b8ff", "#8b6ff0", "#5b8def", "#8a8d99", "#6e1f2e", "#1f4d33", "#f3d9a4"];
  const confettiColors = ["#c9b8ff", "#8b6ff0", "#5b8def", "#b9bcc8", "#9a3247", "#2f6b47", "#f3d9a4"];

  /* ---------------- رسائل قصيرة ---------------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(ar, en, ms = 3200) {
    toastEl.textContent = T(ar, en);
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
  }

  function burst(opts = {}) {
    if (typeof confetti !== "function") return;
    confetti({ particleCount: 120, spread: 90, startVelocity: 42, ticks: 220, colors: confettiColors, scalar: 0.9, origin: { y: 0.6 }, ...opts });
  }

  /* =========================================================
     1) السماء ثلاثية الأبعاد: مجرة بألوانها تتحول لقلب في النهاية
     ========================================================= */
  const canvas = $("#sky");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x0b0a1a, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0a1a, 0.012);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
  camera.position.set(0, 6, 46);

  // نقطة دائرية ناعمة
  function dotTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.35, "rgba(255,255,255,.75)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  const tex = dotTexture();

  // نجوم بعيدة
  const farGeo = new THREE.BufferGeometry();
  const FAR = 2200;
  const farPos = new Float32Array(FAR * 3);
  for (let i = 0; i < FAR; i++) {
    const r = 120 + Math.random() * 140;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    farPos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  farGeo.setAttribute("position", new THREE.BufferAttribute(farPos, 3));
  const farStars = new THREE.Points(farGeo, new THREE.PointsMaterial({ size: 0.9, map: tex, transparent: true, depthWrite: false, color: 0xdcd6ff, opacity: 0.85 }));
  scene.add(farStars);

  // المجرة الحلزونية
  const N = 7000;
  const base = new Float32Array(N * 3);
  const heart = new Float32Array(N * 3);
  const colors = new Float32Array(N * 3);
  const arms = 4;
  const col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const r = Math.pow(Math.random(), 1.6) * 30;
    const arm = (i % arms) / arms * Math.PI * 2;
    const spin = r * 0.28;
    const rand = (s) => (Math.random() - 0.5) * s * (1 + r * 0.06);
    base[i * 3] = Math.cos(arm + spin) * r + rand(3);
    base[i * 3 + 1] = rand(1.6);
    base[i * 3 + 2] = Math.sin(arm + spin) * r + rand(3);

    // شكل القلب
    const t = Math.random() * Math.PI * 2;
    const fill = Math.sqrt(Math.random());
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    heart[i * 3] = hx * fill * 1.05 + (Math.random() - 0.5) * 0.6;
    heart[i * 3 + 1] = hy * fill * 1.05 + 4 + (Math.random() - 0.5) * 0.6;
    heart[i * 3 + 2] = (Math.random() - 0.5) * 5 * (1 - fill * 0.6);

    col.set(palette[r < 3 ? 6 : Math.floor(Math.random() * 6)]);
    if (r < 3) col.multiplyScalar(0.6);
    colors.set([col.r, col.g, col.b], i * 3);
  }
  const galGeo = new THREE.BufferGeometry();
  const galPos = new Float32Array(base);
  galGeo.setAttribute("position", new THREE.BufferAttribute(galPos, 3));
  galGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const galMat = new THREE.PointsMaterial({ size: 0.42, map: tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 });
  const galaxy = new THREE.Points(galGeo, galMat);
  galaxy.rotation.x = 0.35;
  galaxy.position.y = -9; // المجرة تحت النص عشان الكلام يبان
  scene.add(galaxy);

  const morph = { t: 0, last: -1 };
  const sky = { spin: 0.05, drift: 0 };

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 600 ? 72 : 60;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  // حركة خفيفة مع الماوس أو ميلان الجوال
  const pointer = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  });

  const clock = new THREE.Clock();
  function render() {
    const dt = clock.getDelta();
    // المجرة تدور، وتهدأ لما تصير قلب
    galaxy.rotation.y += dt * sky.spin * (1 - morph.t * 0.95);
    galaxy.rotation.x = 0.35 * (1 - morph.t);
    farStars.rotation.y += dt * 0.004;

    if (Math.abs(morph.t - morph.last) > 0.0005) {
      const k = morph.t;
      for (let i = 0; i < N * 3; i++) galPos[i] = base[i] + (heart[i] - base[i]) * k;
      galGeo.attributes.position.needsUpdate = true;
      morph.last = morph.t;
    }
    if (morph.t > 0.98) {
      const beat = 1 + Math.sin(clock.elapsedTime * 3.2) * 0.035;
      galaxy.scale.setScalar(beat);
    }

    camera.position.x += (pointer.x * 4 - camera.position.x + sky.drift) * 0.03;
    // في النهاية القلب يطلع لنص الشاشة
    galaxy.position.y = -9 + morph.t * 9;
    camera.lookAt(0, morph.t * 4, 0);
    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }
  render();

  // وضع الكاميرا لكل مرحلة
  const shots = [
    { z: 46, y: 6, spin: 0.05 },
    { z: 38, y: 12, spin: 0.08 },
    { z: 22, y: 3, spin: 0.12 },
    { z: 34, y: 18, spin: 0.05 },
    { z: 30, y: 10, spin: 0.04 },
    { z: 40, y: -4, spin: 0.03 },
    { z: 36, y: 8, spin: 0.06 },
    { z: 58, y: 14, spin: 0.02 },
    { z: 42, y: 4, spin: 0 },
  ];

  // لون خفيف فوق المشهد حسب المرحلة
  const veils = {
    5: "radial-gradient(120% 80% at 50% 115%, rgba(31,77,51,.55), transparent 65%)",
    6: "radial-gradient(120% 80% at 50% 115%, rgba(110,31,46,.5), transparent 65%)",
    7: "radial-gradient(140% 90% at 50% 0%, rgba(139,111,240,.25), transparent 60%)",
    8: "radial-gradient(90% 70% at 50% 50%, rgba(110,31,46,.25), transparent 70%)",
  };

  /* =========================================================
     2) اللغة: عربي / English
     ========================================================= */
  const textEls = $$("[data-en]");
  textEls.forEach((el) => (el.dataset.ar = el.textContent));

  function applyLang(lang) {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "en" ? "ltr" : "rtl";
    textEls.forEach((el) => (el.textContent = lang === "en" ? el.dataset.en : el.dataset.ar));
    $("#langBtn").textContent = lang === "en" ? "ع" : "EN";
    $("#constName").textContent = lang === "en" ? "My Angel" : "ملاكي";
    renderLoves();
    if (garden.step === 1) $("#gardenStep").textContent = T("اسقيها ثلاث مرات 💧", "Water it three times 💧");
  }
  $("#langBtn").addEventListener("click", () => applyLang(isEn() ? "ar" : "en"));

  /* =========================================================
     3) الموسيقى
     ========================================================= */
  const song = $("#song");
  song.volume = 0;
  const muteBtn = $("#muteBtn");
  function fadeSong(to, d = 2.5) { gsap.to(song, { volume: to, duration: d, ease: "sine.inOut" }); }
  muteBtn.addEventListener("click", () => {
    song.muted = !song.muted;
    muteBtn.classList.toggle("off", song.muted);
  });

  /* =========================================================
     4) التنقل بين المراحل
     ========================================================= */
  const stages = $$(".stage");
  const dotsEl = $("#dots");
  stages.slice(1).forEach(() => dotsEl.appendChild(document.createElement("span")));
  let current = 0;
  let busy = false;

  function goTo(i) {
    if (busy || i === current || i < 0 || i >= stages.length) return;
    busy = true;
    const from = stages[current], to = stages[i];
    const tl = gsap.timeline({ onComplete: () => { busy = false; } });
    tl.to(from, { opacity: 0, y: -30, filter: "blur(8px)", duration: 0.7, ease: "power2.in" })
      .set(from, { visibility: "hidden", y: 0, filter: "blur(0px)" })
      .add(() => { from.classList.remove("active"); to.classList.add("active"); to.scrollTop = 0; })
      .fromTo(to, { visibility: "visible", opacity: 0, y: 40, filter: "blur(10px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, ease: "power3.out" });

    const s = shots[i];
    gsap.to(camera.position, { z: s.z, y: s.y, duration: 2.6, ease: "power2.inOut" });
    gsap.to(sky, { spin: s.spin, duration: 2 });
    $("#veil").style.background = veils[i] || "none";

    current = i;
    $$("span", dotsEl).forEach((d, k) => { d.classList.toggle("on", k === i - 1); d.classList.toggle("seen", k < i - 1); });
    enter[i] && enter[i](to);
  }

  $$("[data-next]").forEach((b) => b.addEventListener("click", () => goTo(current + 1)));
  const ready = (stage) => $("[data-next]", stage) && $("[data-next]", stage).classList.add("ready");

  /* =========================================================
     5) ما يصير عند دخول كل مرحلة
     ========================================================= */
  const enter = {};

  // ---- 0 → البداية ----
  $("#startBtn").addEventListener("click", () => {
    song.play().then(() => fadeSong(0.6)).catch(() => {});
    $("#hud").classList.add("show");
    dotsEl.classList.add("show");
    burst({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
    // للتجربة فقط: ?stage=5 يفتح مرحلة معينة مباشرة
    const jump = +new URLSearchParams(location.search).get("stage");
    goTo(jump > 0 && jump < stages.length ? jump : 1);
  });

  // ---- 1 · الهدية ----
  const gift = $("#gift");
  enter[1] = () => gift.classList.add("idle");
  let giftOpen = false;
  function openGift() {
    if (giftOpen) return;
    giftOpen = true;
    gift.classList.remove("idle");
    const tl = gsap.timeline();
    tl.to(gift, { scale: 1.08, duration: 0.15, yoyo: true, repeat: 3 })
      .to(".gift-lid", { y: -150, x: 40, rotation: 35, opacity: 0, duration: 0.9, ease: "power3.out" })
      .to(".gift-glow", { opacity: 1, scale: 2.4, duration: 0.6 }, "<")
      .add(() => {
        burst({ origin: { y: 0.55 } });
        setTimeout(() => burst({ particleCount: 80, angle: 60, origin: { x: 0, y: 0.7 } }), 250);
        setTimeout(() => burst({ particleCount: 80, angle: 120, origin: { x: 1, y: 0.7 } }), 400);
      }, "<0.1")
      .to(".gift-glow", { opacity: 0, duration: 1.2 })
      .to(".gift-body", { opacity: 0, y: 20, duration: 0.6 }, "<")
      .to(gift, { height: 20, duration: 0.6 }, "<")
      .to("#giftMsg", { opacity: 1, y: 0, duration: 1, ease: "power3.out" }, "<0.2")
      .add(() => ready(stages[1]));
  }
  gift.addEventListener("click", openGift);
  gift.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && openGift());

  // ---- 2 · برج اسمها في النجوم ----
  const heartPts = [[150, 72], [108, 34], [58, 64], [66, 136], [150, 222], [234, 136], [242, 64], [192, 34]];
  const linesG = $("#constLines"), starsG = $("#constStars");
  let constStep = 0, constDone = false;
  const NS = "http://www.w3.org/2000/svg";
  heartPts.forEach(([x, y], k) => {
    const s = document.createElementNS(NS, "circle");
    s.setAttribute("cx", x); s.setAttribute("cy", y); s.setAttribute("r", 5);
    s.setAttribute("class", "c-star" + (k === 0 ? " next-one" : ""));
    const hit = document.createElementNS(NS, "circle");
    hit.setAttribute("cx", x); hit.setAttribute("cy", y); hit.setAttribute("r", 22);
    hit.setAttribute("class", "c-hit");
    hit.addEventListener("click", () => tapStar(k));
    starsG.append(s, hit);
  });
  const starEls = $$(".c-star", starsG);

  function line(a, b) {
    const l = document.createElementNS(NS, "line");
    l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", b[0]); l.setAttribute("y2", b[1]);
    l.setAttribute("class", "c-line");
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    l.style.strokeDasharray = len; l.style.strokeDashoffset = len;
    linesG.appendChild(l);
    gsap.to(l.style, { strokeDashoffset: 0, duration: 0.5, ease: "power2.out" });
  }

  function tapStar(k) {
    if (constDone) return;
    if (k !== constStep % heartPts.length) {
      gsap.fromTo(starEls[constStep % heartPts.length], { attr: { r: 9 } }, { attr: { r: 5 }, duration: 0.5 });
      return;
    }
    const el = starEls[k];
    el.classList.remove("next-one"); el.classList.add("done");
    gsap.fromTo(el, { attr: { r: 10 } }, { attr: { r: 5 }, duration: 0.6, ease: "elastic.out(1,.4)" });
    if (constStep > 0) line(heartPts[constStep - 1], heartPts[k]);
    constStep++;
    if (constStep === heartPts.length) {
      line(heartPts[heartPts.length - 1], heartPts[0]);
      constDone = true;
      setTimeout(finishConst, 500);
    } else {
      starEls[constStep].classList.add("next-one");
    }
  }

  function finishConst() {
    gsap.to("#constSvg", { scale: 1.06, duration: 1.2, yoyo: true, repeat: 1, transformOrigin: "50% 50%" });
    gsap.fromTo("#constName", { opacity: 0, letterSpacing: "0.6em" }, { opacity: 1, letterSpacing: "0.05em", duration: 1.8, ease: "power3.out" });
    toast("حتى النجوم عرفت اسمك 💜", "Even the stars know your name 💜");
    gsap.to(sky, { spin: 0.4, duration: 0.6, yoyo: true, repeat: 1 });
    ready(stages[2]);
    startShooting();
  }

  let shootTween;
  function startShooting() {
    const sh = $("#shooting");
    const run = () => {
      if (current !== 2) return;
      gsap.set(sh, { left: "110%", top: 8 + Math.random() * 30 + "%", opacity: 1, rotation: -18 });
      shootTween = gsap.to(sh, { left: "-30%", top: "+=22%", duration: 2.2, ease: "none", onComplete: () => { gsap.set(sh, { opacity: 0 }); setTimeout(run, 2600); } });
    };
    run();
    sh.addEventListener("click", () => {
      shootTween && shootTween.kill();
      gsap.to(sh, { scale: 2, opacity: 0, duration: 0.5 });
      $("#wish").textContent = T("تمنيت… إنك تظلي ملاكي للأبد ✨", "I wished… that you stay my angel forever ✨");
      gsap.fromTo("#wish", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 1 });
      burst({ particleCount: 50, spread: 50, origin: { y: 0.25 } });
    }, { once: true });
  }

  // ---- 3 · عالمها ----
  const loves = [
    { e: "📚", ar: "القراءة والكتب", en: "Books", bar: "تقرأ الكتب… وأنا أقرأك أنتي، وما أشبع.", ben: "You read books… and I read you, and never get enough.", tone: "#3a2c6e" },
    { e: "♟️", ar: "الشطرنج", en: "Chess", bar: "ذكية في كل نقلة، وأنا خسرت قلبي من أول دور.", ben: "Clever in every move. I lost my heart in the very first game.", tone: "#2c2c3a" },
    { e: "🔭", ar: "النجوم والفضاء", en: "Stars and space", bar: "تطالعي النجوم، وما تدري إنك أجملها.", ben: "You gaze at the stars, not knowing you're the brightest one.", tone: "#1d2b5e" },
    { e: "🐈", ar: "القطط والحيوانات", en: "Cats and animals", bar: "قلبك حنون لدرجة إن كل كائن صغير يحس بالأمان عندك… وأنا منهم.", ben: "Your heart is so gentle that every little creature feels safe with you… me included.", tone: "#4a3a5e" },
    { e: "🌿", ar: "الزرع", en: "Plants", bar: "تسقي زرعك… وأنتي اللي سقيتي قلبي.", ben: "You water your plants… and you're the one who watered my heart.", tone: "#1f4d33" },
    { e: "🚶‍♀️", ar: "المشي في الشارع", en: "Walking the streets", bar: "أحلم بيوم نمشي فيه مع بعض، بلا وجهة… بس مع بعض.", ben: "I dream of a day we walk together, nowhere in particular… just together.", tone: "#3b4150" },
    { e: "🍜", ar: "الأكل", en: "Food", bar: "تحبي الأكل، وأنا أحب أشوف فرحتك فيه.", ben: "You love food, and I love seeing you happy with it.", tone: "#5a2a38" },
    { e: "🎸", ar: "ستايلك", en: "Your style", bar: "إيمو، روك، رسمي، كاجوال… في كل ستايل أنتي استثناء.", ben: "Emo, rock, formal, casual… in every style, you're the exception.", tone: "#26232f" },
  ];
  let flips = 0;
  const flipped = new Set();
  function renderLoves() {
    const box = $("#loves");
    box.innerHTML = "";
    loves.forEach((l, k) => {
      const b = document.createElement("button");
      b.className = "love" + (flipped.has(k) ? " flipped" : "");
      b.style.setProperty("--tone", l.tone);
      b.innerHTML = `<div class="love-face love-front"><span class="emo">${l.e}</span><span class="name"></span></div><div class="love-face love-back"></div>`;
      $(".name", b).textContent = T(l.ar, l.en);
      $(".love-back", b).textContent = T(l.bar, l.ben);
      b.addEventListener("click", () => {
        gsap.killTweensOf(b);
        gsap.set(b, { clearProps: "transform,opacity" });
        b.classList.toggle("flipped");
        if (!flipped.has(k)) {
          flipped.add(k);
          if (++flips === 2) ready(stages[3]);
          if (flipped.size === loves.length) toast("قريتي كل الكروت… وباقي في قلبي أكثر 💜", "You read every card… and there's still more in my heart 💜");
        }
      });
      box.appendChild(b);
    });
  }
  renderLoves();
  enter[3] = () => gsap.from(".love", { opacity: 0, y: 30, rotateX: -30, stagger: 0.07, duration: 0.8, ease: "power3.out", delay: 0.6, clearProps: "transform,opacity" });

  // ---- 4 · الشطرنج: كش ملك في نقلة ----
  const files = "abcdefgh";
  const startPos = { g1: "wK", a1: "wR", g8: "bK", f7: "bP", g7: "bP", h7: "bP" };
  let pos = { ...startPos }, sel = null, chessDone = false, misses = 0;
  const glyph = { K: "♚", R: "♜", P: "♟" };
  const boardEl = $("#board");

  function rookMoves(from) {
    const f = files.indexOf(from[0]), r = +from[1], out = [];
    for (const [df, dr] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      let x = f + df, y = r + dr;
      while (x >= 0 && x < 8 && y >= 1 && y <= 8) {
        const sq = files[x] + y;
        if (pos[sq]) { if (pos[sq][0] === "b") out.push(sq); break; }
        out.push(sq); x += df; y += dr;
      }
    }
    return out;
  }

  function drawBoard() {
    boardEl.innerHTML = "";
    const targets = sel ? rookMoves(sel) : [];
    for (let r = 8; r >= 1; r--) {
      for (let f = 0; f < 8; f++) {
        const sq = files[f] + r;
        const d = document.createElement("div");
        d.className = "sq " + ((f + r) % 2 ? "light" : "dark");
        d.dataset.sq = sq;
        if (sq === sel) d.classList.add("sel");
        if (targets.includes(sq)) d.classList.add("target");
        if (pos[sq]) {
          const p = document.createElement("span");
          p.className = pos[sq][0] === "w" ? "pc-w" : "pc-b";
          p.textContent = glyph[pos[sq][1]];
          d.appendChild(p);
        }
        d.addEventListener("click", () => tapSquare(sq, d));
        boardEl.appendChild(d);
      }
    }
  }

  function tapSquare(sq, el) {
    if (chessDone) return;
    if (pos[sq] === "wR") { sel = sel === sq ? null : sq; drawBoard(); return; }
    if (pos[sq] && pos[sq][0] === "w") { toast("جربي القلعة 😉", "Try the rook 😉", 2000); return; }
    if (!sel) { el.classList.add("wrong"); setTimeout(() => el.classList.remove("wrong"), 400); return; }
    if (!rookMoves(sel).includes(sq)) { sel = null; drawBoard(); return; }

    if (sq === "a8") {
      pos = { ...pos }; delete pos[sel]; pos.a8 = "wR"; sel = null; chessDone = true;
      drawBoard();
      const king = $('[data-sq="g8"]');
      gsap.to(king, { rotation: 90, opacity: 0.4, duration: 0.8, delay: 0.3, ease: "back.in(2)" });
      $("#chessMsg").textContent = T("كش ملك 👑 فزتي بالدور… وأنا من زمان خسرت قلبي لك.", "Checkmate 👑 You won the game… I lost my heart to you a long time ago.");
      gsap.fromTo("#chessMsg", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 1 });
      burst({ particleCount: 90, origin: { y: 0.45 } });
      ready(stages[4]);
    } else {
      misses++;
      $("#chessMsg").textContent = misses >= 2
        ? T("تلميح: القلعة تقدر تطلع لآخر صف 😉", "Hint: the rook can reach the last row 😉")
        : T("حلوة، بس فيه نقلة أقوى… جربي مرة ثانية", "Nice, but there's a stronger move… try again");
      sel = null; drawBoard();
    }
  }
  drawBoard();

  // ---- 5 · الحديقة ----
  const garden = { step: 0, water: 0 };
  gsap.set("#bloom", { scale: 0, transformOrigin: "50% 50%" });
  // كل ورقة تكبر من مكان اتصالها بالساق
  gsap.set("#leaf1", { scale: 0, transformOrigin: "100% 100%" });
  gsap.set("#leaf2", { scale: 0, transformOrigin: "0% 100%" });
  $("#seed").addEventListener("click", () => {
    if (garden.step) return;
    garden.step = 1;
    gsap.to("#seed", { attr: { cy: 236, r: 6 }, opacity: 0.6, duration: 0.8, ease: "bounce.out" });
    $("#gardenStep").textContent = T("اسقيها ثلاث مرات 💧", "Water it three times 💧");
    $("#can").classList.add("show");
  });

  $("#can").addEventListener("click", () => {
    if (garden.step !== 1) return;
    const g = $("#garden");
    for (let k = 0; k < 6; k++) {
      const d = document.createElement("span");
      d.className = "drop";
      d.style.left = 44 + Math.random() * 16 + "%";
      d.style.top = "30%";
      g.appendChild(d);
      gsap.to(d, { top: "84%", opacity: 0, duration: 0.7 + Math.random() * 0.3, delay: k * 0.05, ease: "power1.in", onComplete: () => d.remove() });
    }
    garden.water++;
    gsap.fromTo("#stem", { strokeDashoffset: 130 }, { strokeDashoffset: 130 - garden.water * 18, duration: 0.6 });
    if (garden.water >= 3) grow();
  });

  function grow() {
    garden.step = 2;
    $("#can").classList.remove("show");
    $("#gardenStep").textContent = T("شوفي وش طلع 🌸", "Look what grew 🌸");
    gsap.timeline()
      .to("#stem", { strokeDashoffset: 0, duration: 1.4, ease: "power2.out" })
      .to("#leaf1", { scale: 1, duration: 0.7, ease: "back.out(2)" }, "-=0.6")
      .to("#leaf2", { scale: 1, duration: 0.7, ease: "back.out(2)" }, "-=0.4")
      .fromTo("#bloom", { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 1.4, ease: "elastic.out(1, .5)" }, "-=0.2")
      .add(() => burst({ particleCount: 70, spread: 70, origin: { y: 0.4 }, shapes: ["circle"], colors: ["#7b5bc9", "#6e1f2e", "#c9b8ff", "#2f6b47"] }))
      .to("#gardenMsg", { opacity: 1, duration: 1 })
      .add(() => ready(stages[5]));
  }

  // ---- 6 · الكيكة والشموع ----
  const candlesEl = $("#candles");
  const CANDLES = 5;
  for (let k = 0; k < CANDLES; k++) {
    const c = document.createElement("button");
    c.className = "candle";
    c.setAttribute("aria-label", "شمعة");
    c.innerHTML = '<span class="flame"></span>';
    c.addEventListener("click", () => blow(c));
    candlesEl.appendChild(c);
  }
  let lit = CANDLES;
  function blow(c) {
    if (c.classList.contains("out")) return;
    c.classList.add("out");
    const s = document.createElement("span");
    s.className = "smoke";
    c.appendChild(s);
    gsap.to(s, { y: -40, x: (Math.random() - 0.5) * 20, scale: 3, opacity: 0, duration: 1.4, onComplete: () => s.remove() });
    if (--lit === 0) celebrate();
  }

  function celebrate() {
    stopMic();
    $("#micBtn").style.display = "none";
    const end = Date.now() + 1800;
    (function frame() {
      burst({ particleCount: 6, angle: 60, spread: 55, origin: { x: 0, y: 0.8 } });
      burst({ particleCount: 6, angle: 120, spread: 55, origin: { x: 1, y: 0.8 } });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
    gsap.to("#cakeMsg", { opacity: 1, duration: 1, delay: 0.6 });
    ready(stages[6]);
  }

  // داخل إطار مستضاف (مثل صفحة claude.ai) المايك ممنوع: نخفي زره ونخلي الضغط على الشموع
  if (window.self !== window.top || !navigator.mediaDevices) {
    $("#micBtn").style.display = "none";
    const sub = $('.stage[data-stage="6"] .sub');
    sub.dataset.ar = "اضغطي على كل شمعة عشان تطفيها";
    sub.dataset.en = "Tap each flame to blow it out";
    sub.textContent = sub.dataset.ar;
  }

  // النفخ في المايك
  let micStream, micRaf;
  $("#micBtn").addEventListener("click", async () => {
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      toast("ما قدرت أفتح المايك… اضغطي على الشموع بدلها 🕯️", "Couldn't open the mic… tap the candles instead 🕯️");
      return;
    }
    $("#micBtn").textContent = T("انفخي الحين… 🌬️", "Blow now… 🌬️");
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const an = ctx.createAnalyser();
    an.fftSize = 512;
    ctx.createMediaStreamSource(micStream).connect(an);
    const data = new Uint8Array(an.fftSize);
    let loud = 0;
    (function listen() {
      an.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      const rms = Math.sqrt(sum / data.length);
      loud = rms > 0.16 ? loud + 1 : Math.max(0, loud - 1);
      if (loud > 8) {
        loud = 0;
        const next = $$(".candle:not(.out)")[0];
        next && blow(next);
      }
      if (lit > 0) micRaf = requestAnimationFrame(listen);
    })();
  });
  function stopMic() {
    cancelAnimationFrame(micRaf);
    micStream && micStream.getTracks().forEach((t) => t.stop());
  }

  // ---- 7 · الرسالة ----
  enter[7] = (stage) => {
    fadeSong(0.75, 3);
    const ps = $$(isEn() ? ".letter-en p" : ".letter-ar p", stage);
    gsap.fromTo(".letter", { rotateX: 12, y: 60, opacity: 0 }, { rotateX: 0, y: 0, opacity: 1, duration: 1.4, ease: "power3.out", delay: 0.3 });
    gsap.fromTo(ps, { opacity: 0, y: 14, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1, stagger: 0.18, delay: 0.9, ease: "power2.out" });
    ready(stage);
  };

  // ---- 8 · النهاية: المجرة تصير قلب ----
  enter[8] = () => {
    gsap.to(morph, { t: 1, duration: 4, ease: "power3.inOut", delay: 0.4 });
    gsap.fromTo(".finale-title", { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 2, delay: 2.6, ease: "power3.out" });
    gsap.fromTo(".finale .sub", { opacity: 0 }, { opacity: 1, duration: 1.5, delay: 3.6 });
    gsap.to("#replay", { opacity: 1, duration: 1, delay: 5 });
    setTimeout(() => burst({ particleCount: 160, spread: 120, origin: { y: 0.5 }, colors: ["#c9b8ff", "#8b6ff0", "#9a3247", "#f3d9a4"] }), 4200);
  };

  $("#replay").addEventListener("click", () => {
    gsap.to(morph, { t: 0, duration: 2.5, ease: "power2.inOut" });
    gsap.to(galaxy.scale, { x: 1, y: 1, z: 1, duration: 1 });
    gsap.set("#replay", { opacity: 0 });
    setTimeout(() => goTo(1), 300);
  });

  /* =========================================================
     6) القطط المستخبية
     ========================================================= */
  const catLines = [
    ["لقيتي قطة! 🐈 زيك بالضبط: ناعمة وتختفي لما تبغى", "You found a cat! 🐈 Just like you: soft, and hides when she wants"],
    ["قطة ثانية 🐾 قلبك يعرف يلقى الأشياء الحلوة", "Another one 🐾 your heart always finds the sweet things"],
    ["ثالثة! 🐈‍⬛ لو كنتي قطة كنت بخليك تنامي على قلبي", "Three! 🐈‍⬛ If you were a cat, I'd let you sleep on my heart"],
    ["رابعة 🐾 باقي وحدة بس…", "Four 🐾 just one more…"],
    ["لقيتيهم كلهم! 🏆 مثل ما لقيتيني وأنا مستخبي عن الحب 💜", "You found them all! 🏆 Just like you found me while I was hiding from love 💜"],
  ];
  let cats = 0;
  $$(".hidden-cat").forEach((c) => c.addEventListener("click", () => {
    c.classList.add("found");
    gsap.to(c, { scale: 2.2, opacity: 0, rotation: 20, duration: 0.6, ease: "back.in(2)" });
    const [ar, en] = catLines[cats];
    cats++;
    $("#catNum").textContent = cats;
    gsap.fromTo("#catCount", { scale: 1.3 }, { scale: 1, duration: 0.6, ease: "elastic.out(1,.4)" });
    toast(ar, en, 3600);
    if (cats === 5) burst({ particleCount: 140, spread: 100 });
  }));

  /* ---------- البداية ---------- */
  gsap.from(".intro > *", { opacity: 0, y: 24, duration: 1.4, stagger: 0.25, ease: "power3.out", delay: 0.3 });
})();
