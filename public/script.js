(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  var touchy = coarse || !finePointer || window.innerWidth < 760;
  if (touchy) root.classList.add("is-touch");
  var STUDIO_WHATSAPP = "919000000000"; /* placeholder: replace with the studio's WhatsApp number */

  /* ---------- smooth, inertial scrolling (desktop wheel/trackpad) ---------- */
  var lenis = null;
  if (!reduce && window.Lenis && !touchy) {
    lenis = new window.Lenis({ lerp: .09, wheelMultiplier: .95, smoothWheel: true });
    lenis.stop();
    (function lraf(t) { lenis.raf(t); requestAnimationFrame(lraf); })(performance.now());
  }
  function scrollToY(y) { if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" }); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id === "#" ) return;
    e.preventDefault();
    if (id === "#top" || id === "#main") { scrollToY(0); return; }
    var t = document.querySelector(id); if (!t) return;
    scrollToY(t.getBoundingClientRect().top + window.scrollY - 70);
  });

  /* decorative animations only run while their section is on screen */
  if ("IntersectionObserver" in window) {
    var liveIo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle("is-live", e.isIntersecting); });
    }, { rootMargin: "80px 0px" });
    document.querySelectorAll(".lensbox,.foot,.ticker,.reel,.hero,.yrs,.reviews").forEach(function (el) { liveIo.observe(el); });
  }

  /* layout is measured once (and on resize), never inside the scroll loop */
  var M = { heroH: 0, yrsTop: 0, yrsH: 0, albumsTop: 0, vh: window.innerHeight };
  var measureHooks = [];
  function measure() {
    if (!touchy || !M.vhFixed || Math.abs(window.innerWidth - (M.vw || 0)) > 2) { M.vw = window.innerWidth; M.vhFixed = window.innerHeight; }
    M.vh = touchy ? M.vhFixed : window.innerHeight;
    var h = document.querySelector(".hero"), y = document.getElementById("story"), al = document.getElementById("albums");
    if (h) M.heroH = h.offsetHeight;
    if (y) { M.yrsTop = y.getBoundingClientRect().top + window.scrollY; M.yrsH = y.offsetHeight; }
    if (al) M.albumsTop = al.getBoundingClientRect().top + window.scrollY;
    M.docH = document.documentElement.scrollHeight;
    measureHooks.forEach(function (f) { f(); });
  }
  var mT = null, lastMW = window.innerWidth;
  function remeasure() { clearTimeout(mT); mT = setTimeout(measure, 120); }
  window.addEventListener("resize", function () {
    if (touchy && Math.abs(window.innerWidth - lastMW) < 2) return;   /* phone URL bar: ignore */
    lastMW = window.innerWidth; remeasure();
  });
  window.addEventListener("load", measure);
  if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe(document.body);
  measure();

  /* nav */
  var nav = document.querySelector(".nav");
  function navState() { nav.classList.toggle("is-solid", window.scrollY > 60); }
  window.addEventListener("scroll", navState, { passive: true });
  navState();

  /* reveal */
  var reveals = document.querySelectorAll(".reveal");
  function showAll() { reveals.forEach(function (el) { el.classList.add("is-in"); }); }
  if (reduce || !("IntersectionObserver" in window)) showAll();
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
    setTimeout(showAll, 4000);
  }

  /* ---------- camera cursor; the flash fires from the camera itself ---------- */
  var cam = document.querySelector(".cam");
  var frameNo = document.getElementById("frame-no"), frames = 1;
  if (finePointer && !reduce && cam) {
    root.classList.add("has-cam");
    var mx = -100, my = -100, shown = false, camQueued = false;
    function camPaint() { camQueued = false; cam.style.transform = "translate3d(" + mx + "px," + my + "px,0)"; }
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX; my = e.clientY;
      if (!shown) { shown = true; cam.classList.add("is-on"); }
      if (!camQueued) { camQueued = true; requestAnimationFrame(camPaint); }
    }, { passive: true });
    document.addEventListener("mouseleave", function () { cam.classList.remove("is-on"); shown = false; });
    document.addEventListener("mouseover", function (e) {
      var t = e.target;
      var field = t.closest("input,textarea,select,iframe");
      var view = t.closest("img,.album3d,[data-view],.page");
      cam.classList.toggle("is-hide", !!field);
      cam.classList.toggle("is-view", !field && !!view);
    });
    document.addEventListener("mousedown", function (e) {
      if (e.button !== 0 || e.target.closest("input,textarea,select")) return;
      cam.classList.add("is-click");
      cam.classList.remove("is-flash"); void cam.offsetWidth; cam.classList.add("is-flash");
      frames = frames % 36 + 1;
      if (frameNo) frameNo.textContent = String(frames).padStart(2, "0");
    });
    document.addEventListener("mouseup", function () { cam.classList.remove("is-click"); });
  }

  /* ---------- preloader: film developing, counter, cut, open ---------- */
  var loader = document.getElementById("loader");
  var loadN = document.getElementById("load-n");
  function finishLoad() {
    loader.classList.add("is-cut");
    setTimeout(function () {
      loader.classList.add("is-open");
      document.body.classList.remove("is-loading");
      document.body.classList.add("is-ready");
      if (lenis) lenis.start();
      measure();
      setTimeout(function () { loader.classList.add("is-gone"); }, 1200);
    }, reduce ? 0 : 700);
  }
  if (loader) {
    var pageLoaded = false, shownPct = 0, startT = performance.now(), MIN = reduce ? 1 : 2200;
    window.addEventListener("load", function () { pageLoaded = true; });
    if (document.readyState === "complete") pageLoaded = true;
    setTimeout(function () { pageLoaded = true; }, 6000); /* never hold visitors for long */
    (function tick(now) {
      var timePct = Math.min(1, (now - startT) / MIN);
      var target = pageLoaded ? 100 * timePct : Math.min(90, 90 * timePct);
      shownPct += (target - shownPct) * .12;
      if (pageLoaded && timePct >= 1 && shownPct > 99.2) shownPct = 100;
      loadN.textContent = String(Math.round(shownPct)).padStart(2, "0");
      if (shownPct >= 100) finishLoad(); else requestAnimationFrame(tick);
    })(performance.now());
  } else { document.body.classList.remove("is-loading"); document.body.classList.add("is-ready"); if (lenis) lenis.start(); }

  /* ---------- hero photo moves gently while scrolling ---------- */
  var heroMov = document.querySelector(".hero__mov"), heroEl = document.querySelector(".hero"), heroCopy = document.querySelector(".hero__copy");
  if (heroMov && !reduce) {
    var hTick = false;
    window.addEventListener("scroll", function () {
      if (hTick) return; hTick = true;
      requestAnimationFrame(function () {
        hTick = false;
        var y = window.scrollY, h = M.heroH || heroEl.offsetHeight;
        if (y > h) return;
        var p = y / h;
        heroMov.style.transform = touchy
          ? "translate3d(0," + (y * .3).toFixed(1) + "px,0) scale(" + (1 + p * .12).toFixed(4) + ")"
          : "translate3d(" + (-p * 4).toFixed(2) + "%," + (y * .26).toFixed(1) + "px,0) scale(" + (1 + p * .16).toFixed(4) + ") rotate(" + (p * 1.2).toFixed(3) + "deg)";
        if (heroCopy && window.innerWidth > 1000) { heroCopy.style.transform = "translate3d(0," + (-y * .18).toFixed(1) + "px,0)"; heroCopy.style.opacity = String(Math.max(0, 1 - p * 1.3).toFixed(3)); }
      });
    }, { passive: true });
  }

  /* ---------- grid: tap to colour on touch screens ---------- */
  if (window.matchMedia("(hover: none)").matches) {
    document.querySelectorAll(".grid__ph").forEach(function (li) {
      li.addEventListener("click", function () { li.classList.toggle("is-on"); });
    });
  }

  /* ---------- album carousel: arrows move between albums ---------- */
  var acItems = Array.prototype.slice.call(document.querySelectorAll(".ac__item"));
  var acLabel = document.getElementById("ac-label");
  var shelfBooks = document.querySelectorAll(".album3d");
  var acI = 0;
  function acLayout() {
    var n = acItems.length, vw = window.innerWidth, small = vw < 600, wide = vw >= 1200;
    var step = small ? 165 : Math.min(440, Math.max(340, vw * .27));
    acItems.forEach(function (it, i) {
      var d = i - acI;
      if (d > n / 2) d -= n; if (d < -n / 2) d += n;
      var ad = Math.abs(d);
      var wrap = it._d !== undefined && Math.abs(d - it._d) > 2;
      it._d = d;
      if (wrap) { it.style.transition = "none"; it.style.opacity = "0"; }
      it.classList.toggle("is-center", d === 0);
      it.classList.toggle("is-hidden", ad > (wide ? 2 : 1));
      it.style.zIndex = String(10 - ad);
      it.style.transform = "translateX(" + (ad === 2 ? Math.sign(d) * step * 1.92 : d * step) + "px) translateZ(" + (-ad * 180) + "px) rotateY(" + (-d * 16) + "deg) scale(" + (d === 0 ? 1.08 : 1) + ")";
      it.style.filter = d === 0 ? "none" : "brightness(" + (1 - ad * .16) + ") saturate(" + (1 - ad * .2) + ")";
      it.style.opacity = (ad === 2 && wide) ? ".7" : "";
      it.querySelector(".album3d").tabIndex = d === 0 ? 0 : -1;
      if (wrap) { void it.offsetWidth; it.style.transition = ""; }
    });
    var center = acItems[acI].querySelector(".album3d");
    acLabel.textContent = center.getAttribute("aria-label").replace(/^Open the /, "").replace(/ album$/, "") + " · " + (acI + 1) + " of " + n;
  }
  function acGo(k) { acI = (k + acItems.length) % acItems.length; acLayout(); }
  var albumsInView = false, albumsSecEl = document.getElementById("albums");
  if (albumsSecEl && "IntersectionObserver" in window) new IntersectionObserver(function (es) { albumsInView = es[0].intersectionRatio > .45; }, { threshold: [0, .45, .7] }).observe(albumsSecEl);
  document.addEventListener("keydown", function (e) {
    if (!albumsInView || !document.getElementById("viewer").hidden) return;
    if (e.target.closest && e.target.closest("input,textarea,select")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); acGo(acI + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); acGo(acI - 1); }
    else if (e.key === "Enter" && !(e.target.closest && e.target.closest("a,button"))) { e.preventDefault(); acItems[acI].querySelector(".album3d").click(); }
  });
  var acHint = document.getElementById("ac-hint");
  if (acHint && coarse) acHint.textContent = "Swipe to browse \u00b7 tap the middle album to open";
  if (acItems.length) {
    document.getElementById("ac-prev").addEventListener("click", function () { acGo(acI - 1); });
    document.getElementById("ac-next").addEventListener("click", function () { acGo(acI + 1); });
    var acSx = 0, acEl = document.getElementById("ac");
    acEl.addEventListener("touchstart", function (e) { acSx = e.touches[0].clientX; }, { passive: true });
    acEl.addEventListener("touchend", function (e) { var dx = e.changedTouches[0].clientX - acSx; if (Math.abs(dx) > 50) acGo(acI + (dx < 0 ? 1 : -1)); }, { passive: true });
    window.addEventListener("resize", acLayout);
    acLayout();
  }

  /* ---------- album viewer ---------- */
  var viewer = document.getElementById("viewer");
  var stage = document.getElementById("album-stage");
  var tiltEl = document.getElementById("album-tilt");
  var prevBtn = document.getElementById("album-prev");
  var nextBtn = document.getElementById("album-next");
  var countEl = document.getElementById("album-count");
  var closeBtn = document.getElementById("viewer-close");
  var titleEl = document.getElementById("viewer-title");
  var template = "", current = "", lastFocus = null;
  var flip = null, holder = null, isSpread = true, halfW = 0, mode = "";

  function clearBook() {
    if (flip) { try { flip.destroy(); } catch (e) { /* ignore */ } flip = null; }
    tiltEl.innerHTML = "";
  }
  function newHolder(cls) {
    holder = document.createElement("div");
    holder.className = cls;
    holder.innerHTML = template;
    tiltEl.appendChild(holder);
  }
  function setCount(i, last, label) {
    prevBtn.disabled = i <= 0; nextBtn.disabled = i >= last;
    countEl.textContent = i === 0 ? "Cover" : (i >= last ? "The end" : label);
  }

  /* desktop: StPageFlip page curl, hold and drag */
  function centreBook(i) {
    if (!flip) return;
    var last = flip.getPageCount() - 1;
    holder.style.transform = "translateX(" + (i === 0 ? -halfW : (i >= last ? halfW : 0)) + "px)";
  }
  function spreadUpdate(i) {
    var last = flip.getPageCount() - 1;
    setCount(i, last, "Pages " + i + " to " + Math.min(i + 1, last - 1));
    tiltEl.classList.toggle("is-spread", i > 0 && i < last);
  }
  function buildSpread(availW, availH) {
    mode = "spread";
    newHolder("book");
    availH -= 30; availW -= 60;
    var pageH = availH, pageW = pageH / 1.3;
    if (pageW * 2 > availW) { pageW = availW / 2; pageH = pageW * 1.3; }
    pageW = Math.floor(pageW); pageH = Math.floor(pageH);
    halfW = pageW / 2;
    stage.style.setProperty("--pw", pageW + "px");
    holder.style.width = tiltEl.style.width = (pageW * 2) + "px";
    holder.style.height = tiltEl.style.height = pageH + "px";
    flip = new St.PageFlip(holder, {
      width: pageW, height: pageH, size: "fixed", showCover: true, usePortrait: false,
      drawShadow: true, maxShadowOpacity: .45, flippingTime: 900,
      useMouseEvents: true, showPageCorners: false, disableFlipByClick: true,
      mobileScrollSupport: false, startZIndex: 0
    });
    flip.loadFromHTML(holder.querySelectorAll(".page"));
    flip.on("flip", function (e) { centreBook(e.data); spreadUpdate(e.data); });
    centreBook(0); spreadUpdate(0);
  }

  /* phones, tablets and narrow screens: a real page curl you can hold and bend */
  var sPages = [], sIdx = 0, sBusy = false, sW = 0, sH = 0, sFlap = null, sShadeFlap = null, sShadeUnder = null, sCur = null;
  function buildSingle(availW, availH) {
    mode = "single";
    newHolder("book sbook");
    var pageH = availH - 10, pageW = pageH / 1.42;
    if (pageW > availW) { pageW = availW; pageH = pageW * 1.42; }
    sW = pageW = Math.floor(pageW); sH = pageH = Math.floor(pageH);
    stage.style.setProperty("--pw", pageW + "px");
    holder.style.width = tiltEl.style.width = pageW + "px";
    holder.style.height = tiltEl.style.height = pageH + "px";
    sPages = Array.prototype.slice.call(holder.querySelectorAll(":scope > .page"));
    sPages.forEach(function (pg) { pg.classList.add("cpage"); pg.insertAdjacentHTML("beforeend", '<span class="cstrip cstrip--cur" aria-hidden="true"></span>'); });
    holder.insertAdjacentHTML("beforeend",
      '<div class="cflap" aria-hidden="true"><span class="cstrip cstrip--flap"></span></div>' +
      '<div class="cunder" aria-hidden="true"><span class="cstrip cstrip--under"></span></div>');
    sFlap = holder.querySelector(".cflap"); sShadeFlap = sFlap.querySelector(".cstrip");
    sShadeUnder = holder.querySelector(".cstrip--under");
    sIdx = 0; sLayout();
  }
  function sLayout() {
    sPages.forEach(function (pg, i) {
      pg.style.visibility = i === sIdx ? "visible" : "hidden";
      pg.style.zIndex = i === sIdx ? 3 : 1;
      pg.style.clipPath = pg.style.webkitClipPath = "";
      pg.querySelector(".cstrip--cur").style.opacity = 0;
    });
    sFlap.style.display = "none"; sShadeUnder.style.opacity = 0; sCur = null;
    setCount(sIdx, sPages.length - 1, "Page " + sIdx);
  }
  function clipHalf(poly, m, n, keepNeg) {
    var out = [], side = function (p) { var d = (p.x - m.x) * n.x + (p.y - m.y) * n.y; return keepNeg ? -d : d; };
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length], sa = side(a), sb = side(b);
      if (sa >= 0) out.push(a);
      if ((sa >= 0) !== (sb >= 0)) { var t = sa / (sa - sb); out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); }
    }
    return out;
  }
  function polyCss(poly) { return poly.length < 3 ? "polygon(0 0,0 0,0 0)" : "polygon(" + poly.map(function (p) { return p.x.toFixed(1) + "px " + p.y.toFixed(1) + "px"; }).join(",") + ")"; }
  function strip(el, m, n, len) {
    var ang = Math.atan2(n.y, n.x) - Math.PI / 2;
    el.style.width = len + "px";
    el.style.transform = "translate(" + m.x.toFixed(1) + "px," + m.y.toFixed(1) + "px) rotate(" + ang.toFixed(4) + "rad) translate(-50%,-50%)";
  }
  /* fold page "cur" so its corner c sits at point p; "under" shows through */
  function sRender(cur, under, c, p) {
    var W = sW, H = sH;
    if (sCur !== cur) {
      sPages.forEach(function (pg) { pg.style.visibility = "hidden"; });
      cur.style.visibility = "visible"; cur.style.zIndex = 3;
      if (under) { under.style.visibility = "visible"; under.style.zIndex = 1; under.style.clipPath = under.style.webkitClipPath = ""; }
      sFlap.style.display = "block";
      sFlap.classList.toggle("cflap--hard", cur.classList.contains("page--cover"));
      sCur = cur;
    }
    var dx = c.x - p.x, dy = c.y - p.y, dist = Math.hypot(dx, dy);
    if (dist < .5) { cur.style.clipPath = cur.style.webkitClipPath = ""; sFlap.style.opacity = 0; return; }
    sFlap.style.opacity = 1;
    var n = { x: dx / dist, y: dy / dist }, m = { x: (c.x + p.x) / 2, y: (c.y + p.y) / 2 };
    var rect = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
    cur.style.clipPath = cur.style.webkitClipPath = polyCss(clipHalf(rect, m, n, true));
    var a = Math.atan2(n.y, n.x) + Math.PI / 2, c2 = Math.cos(2 * a), s2 = Math.sin(2 * a);
    var tx = m.x - (c2 * m.x + s2 * m.y), ty = m.y - (s2 * m.x - c2 * m.y);
    sFlap.style.transform = "matrix(" + c2 + "," + s2 + "," + s2 + "," + (-c2) + "," + tx + "," + ty + ")";
    sFlap.style.clipPath = sFlap.style.webkitClipPath = polyCss(clipHalf(rect, m, n, false));
    var prog = Math.min(1, dist / (2 * W)), k = Math.sin(Math.PI * Math.min(1, prog * 1.15)), len = Math.hypot(W, H) * 2.2;
    var sc = cur.querySelector(".cstrip--cur");
    strip(sc, m, n, len); sc.style.opacity = (.35 + k * .65).toFixed(3); sc.style.height = (30 + k * 60) + "px";
    strip(sShadeFlap, m, n, len); sShadeFlap.style.height = (60 + k * 120) + "px";
    strip(sShadeUnder, m, n, len); sShadeUnder.style.opacity = k.toFixed(3); sShadeUnder.style.height = (40 + k * 140) + "px";
  }
  /* paper can't stretch: keep the corner within reach of the spine */
  function sConstrain(p, c, hardPage) {
    var W = sW, H = sH, q = { x: p.x, y: hardPage ? c.y : p.y };
    var d1 = Math.hypot(q.x, q.y - c.y);
    if (d1 > W) { q.x = q.x * W / d1; q.y = c.y + (q.y - c.y) * W / d1; }
    var s2y = H - c.y, diag = Math.hypot(W, H), d2 = Math.hypot(q.x, q.y - s2y);
    if (d2 > diag) { q.x = q.x * diag / d2; q.y = s2y + (q.y - s2y) * diag / d2; }
    return q;
  }
  var sEase = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function sAnimate(cur, under, c, p0, p1, dur, lift, done) {
    sBusy = true;
    var st = null, hardPage = cur.classList.contains("page--cover");
    if (reduce) dur = 1;
    function step(ts) {
      if (st === null) st = ts;
      var k = Math.min(1, (ts - st) / dur), e = sEase(k);
      var p = { x: p0.x + (p1.x - p0.x) * e, y: p0.y + (p1.y - p0.y) * e + Math.sin(Math.PI * e) * lift };
      sRender(cur, under, c, sConstrain(p, c, hardPage));
      if (k < 1) requestAnimationFrame(step); else { sBusy = false; done(); }
    }
    requestAnimationFrame(step);
  }
  function sCorner(bottom) { return { x: sW, y: bottom ? sH : 0 }; }
  function sNext() {
    if (sBusy || sIdx >= sPages.length - 1) return;
    var i = sIdx, c = sCorner(true);
    sAnimate(sPages[i], sPages[i + 1], c, c, { x: -sW, y: c.y }, 950, -sH * .18, function () { sIdx = i + 1; sLayout(); });
  }
  function sPrev() {
    if (sBusy || sIdx <= 0) return;
    var i = sIdx - 1, c = sCorner(true);
    sAnimate(sPages[i], sPages[i + 1], c, { x: -sW, y: c.y }, c, 950, -sH * .18, function () { sIdx = i; sLayout(); });
  }
  var sd = null;
  function sLocal(e) { var r = holder.getBoundingClientRect(); return { x: (e.clientX - r.left) * sW / r.width, y: (e.clientY - r.top) * sH / r.height }; }
  stage.addEventListener("pointerdown", function (e) {
    if (mode !== "single" || sBusy || e.target.closest("a,button")) return;
    sd = { x: e.clientX, y: e.clientY, l: sLocal(e), moved: false, dir: 0, i: -1, c: null, p: null };
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  stage.addEventListener("pointermove", function (e) {
    if (!sd) return;
    var dx = e.clientX - sd.x, dy = e.clientY - sd.y;
    if (!sd.moved) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * .8) return;
      sd.moved = true; sd.dir = dx < 0 ? 1 : -1;
      sd.i = sd.dir > 0 ? sIdx : sIdx - 1;
      if (sd.i < 0 || sd.i >= sPages.length - 1) { sd = null; return; }
      sd.c = sCorner(sd.l.y > sH * .5);
      sd.cur = sPages[sd.i]; sd.under = sPages[sd.i + 1];
    }
    var l = sLocal(e);
    var p = sd.dir > 0
      ? { x: sd.c.x + (l.x - sd.l.x) * 1.25, y: sd.c.y + (l.y - sd.l.y) }
      : { x: -sW + (l.x - sd.l.x) * 1.9, y: sd.c.y + (l.y - sd.l.y) };
    sd.p = sConstrain(p, sd.c, sd.cur.classList.contains("page--cover"));
    sRender(sd.cur, sd.under, sd.c, sd.p);
  });
  function sEnd(e) {
    if (!sd) return; var d = sd; sd = null;
    if (!d.moved) {
      var r = holder.getBoundingClientRect();
      if (e && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        if (e.clientX > r.left + r.width * .4 || sIdx === 0) sNext(); else sPrev();
      }
      return;
    }
    if (!d.p) { sLayout(); return; }
    var over = d.p.x < sW * (d.dir > 0 ? .45 : -.35);
    var end = over ? { x: -sW, y: d.c.y } : d.c;
    var dur = 260 + 380 * Math.abs(end.x - d.p.x) / (2 * sW);
    sAnimate(d.cur, d.under, d.c, d.p, end, dur, 0, function () { sIdx = over ? d.i + 1 : d.i; sLayout(); });
  }
  stage.addEventListener("pointerup", sEnd);
  stage.addEventListener("pointercancel", function () { if (sd && sd.moved) { sd = null; sLayout(); } else sd = null; });

  function buildAlbum() {
    clearBook();
    tiltEl.classList.remove("is-spread");
    var availW = stage.clientWidth, availH = stage.clientHeight;
    var canCurl = typeof St !== "undefined" && St.PageFlip;
    if (availW >= 760 && !coarse && canCurl) buildSpread(availW, availH);
    else buildSingle(availW, availH);
  }
  function turn(dir) {
    if (mode === "single") { if (dir > 0) sNext(); else sPrev(); return; }
    if (!flip || flip.getState() !== "read") return;
    if (dir > 0) flip.flipNext(); else flip.flipPrev();
  }

  function openAlbum(id, btn) {
    var tpl = document.getElementById("tpl-" + id);
    if (!tpl) return;
    lastFocus = btn || document.activeElement;
    template = tpl.innerHTML; current = id;
    titleEl.textContent = btn.getAttribute("aria-label").replace(/^Open the /, "").replace(/ album$/, "") + " album";
    var from = btn.querySelector(".album3d__cover").getBoundingClientRect();
    viewer.hidden = false;
    document.body.classList.add("no-scroll"); if (lenis) lenis.stop();
    buildAlbum();
    /* a copy of the cover flies from the shelf to where the real album's cover sits */
    var coverEl = tiltEl.querySelector(".page--cover");
    var to = coverEl ? coverEl.getBoundingClientRect() : from;
    var ghost = document.createElement("div");
    ghost.className = "ghost";
    ghost.style.width = from.width + "px"; ghost.style.height = from.height + "px";
    ghost.style.transform = "translate(" + from.left + "px," + from.top + "px)";
    var cover = btn.querySelector(".album3d__cover").cloneNode(true);
    cover.style.setProperty("--c1", btn.style.getPropertyValue("--c1"));
    cover.style.setProperty("--c2", btn.style.getPropertyValue("--c2"));
    ghost.appendChild(cover);
    document.body.appendChild(ghost);
    requestAnimationFrame(function () {
      viewer.classList.add("is-open");
      requestAnimationFrame(function () {
        ghost.style.transform = "translate(" + to.left + "px," + to.top + "px) scale(" + (to.width / from.width) + "," + (to.height / from.height) + ")";
      });
    });
    setTimeout(function () {
      viewer.classList.add("is-ready");
      ghost.style.opacity = "0";
      setTimeout(function () { ghost.remove(); }, 450);
      closeBtn.focus();
    }, reduce ? 0 : 900);
  }
  function closeViewer() {
    viewer.classList.remove("is-ready");
    viewer.classList.remove("is-open");
    document.body.classList.remove("no-scroll"); if (lenis) lenis.start();
    setTimeout(function () { viewer.hidden = true; clearBook(); mode = ""; }, 650);
    if (lastFocus) lastFocus.focus();
  }
  shelfBooks.forEach(function (b) {
    b.addEventListener("click", function () {
      var idx = acItems.indexOf(b.closest(".ac__item"));
      if (idx !== acI) { acGo(idx); return; }      /* a side album slides to the centre first */
      openAlbum(b.dataset.album, b);
    });
  });

  var vTip = document.querySelector(".viewer__tip");
  if (vTip && coarse) vTip.textContent = "Swipe or tap the arrows to turn \u00b7 \u2715 to close";
  closeBtn.addEventListener("click", closeViewer);
  viewer.querySelector(".viewer__bg").addEventListener("click", closeViewer);
  viewer.addEventListener("click", function (e) {
    var link = e.target.closest("[data-close]");
    if (link) { closeViewer(); }
  });
  prevBtn.addEventListener("click", function () { turn(-1); });
  nextBtn.addEventListener("click", function () { turn(1); });
  document.addEventListener("keydown", function (e) {
    if (viewer.hidden) return;
    if (e.key === "Escape") closeViewer();
    else if (e.key === "ArrowRight") turn(1);
    else if (e.key === "ArrowLeft") turn(-1);
    else if (e.key === "Tab") {
      var f = [closeBtn, prevBtn, nextBtn].filter(function (b) { return !b.disabled; });
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  var lastW = window.innerWidth, rt;
  window.addEventListener("resize", function () {
    if (viewer.hidden || Math.abs(window.innerWidth - lastW) < 40) return;
    lastW = window.innerWidth;
    clearTimeout(rt); rt = setTimeout(buildAlbum, 250);
  });

  /* ---------- clear as water: focus lens ---------- */
  var lens = document.getElementById("lens"), lensBox = document.getElementById("lensbox");
  var lxEl = document.getElementById("lx"), lyEl = document.getElementById("ly"), fdEl = document.getElementById("fd"), afState = document.getElementById("af-state");
  if (lensBox && finePointer && !reduce) {
    lensBox.addEventListener("pointermove", function (e) {
      var r = lensBox.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      lensBox.style.transform = "perspective(1200px) rotateY(" + (px * 7).toFixed(2) + "deg) rotateX(" + (-py * 6).toFixed(2) + "deg)";
    });
    lensBox.addEventListener("pointerleave", function () { lensBox.style.transform = ""; });
  }
  if (lens) {
    var lx = 60, ly = 40, tx = 60, ty = 40, active = false, t0 = performance.now();
    lens.addEventListener("pointermove", function (e) {
      var r = lens.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100; active = true;
    });
    lens.addEventListener("pointerleave", function () { active = false; });
    var lensVisible = false;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { lensVisible = es[0].isIntersecting; }).observe(lens);
    var lensOdd = false;
    (function loop(now) {
      lensOdd = !lensOdd;
      if (lensVisible && (!touchy || lensOdd)) {
        if (!active && !reduce) { var s = (now - t0) / 1000; tx = 52 + Math.cos(s * .6) * 18; ty = 42 + Math.sin(s * .9) * 14; }
        lx += (tx - lx) * .12; ly += (ty - ly) * .12;
        lens.style.setProperty("--lx", lx.toFixed(2) + "%");
        lens.style.setProperty("--ly", ly.toFixed(2) + "%");
        if (lxEl) {
          lxEl.textContent = String(Math.round(lx)).padStart(2, "0"); lyEl.textContent = String(Math.round(ly)).padStart(2, "0");
          fdEl.textContent = (0.8 + (100 - ly) / 100 * 1.6 + Math.abs(lx - 50) / 200).toFixed(2);
          var settled = Math.abs(tx - lx) + Math.abs(ty - ly) < 1.2;
          lensBox.classList.toggle("is-lock", settled);
          afState.textContent = settled ? "LOCK" : "AF-C";
        }
      }
      requestAnimationFrame(loop);
    })(performance.now());
  }

  /* ---------- kind words: a bar loads, then the review and its matching photo change ---------- */
  var reviewsEl = document.getElementById("reviews");
  var qs = document.querySelectorAll(".quote"), bars = document.querySelectorAll(".rv__bar"), rvImgs = document.querySelectorAll(".rv__img");
  var rvCap = document.getElementById("rv-cap"), rvPct = document.getElementById("rv-pct"), qi = 0, rvProg = 0, rvVisible = false, RV_DUR = 5200;
  function paintBars() {
    bars.forEach(function (b, i) {
      b.querySelector("span").style.transform = "scaleX(" + (i < qi ? 1 : i === qi ? rvProg : 0).toFixed(4) + ")";
      b.classList.toggle("is-on", i === qi);
    });
    if (rvPct) rvPct.textContent = String(Math.floor(rvProg * 100)).padStart(3, "0");
  }
  function showQ(n) {
    var prev = qi;
    qi = (n + qs.length) % qs.length; rvProg = 0;
    qs.forEach(function (q, i) { q.classList.toggle("is-on", i === qi); });
    rvImgs.forEach(function (im, i) { im.classList.toggle("is-on", i === qi); im.classList.toggle("is-out", i === prev && i !== qi); });
    if (rvCap) scramble(rvCap, qs[qi].getAttribute("data-cap").replace(/&middot;/g, "\u00b7"));
    paintBars();
  }
  bars.forEach(function (b, i) { b.addEventListener("click", function () { showQ(i); }); });
  if (reviewsEl) {
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { rvVisible = es[0].isIntersecting; }, { rootMargin: "-20% 0px -20% 0px" }).observe(reviewsEl);
    else rvVisible = true;
    var rvLast = performance.now();
    (function rvLoop(now) {
      var dt = now - rvLast; rvLast = now;
      if (rvVisible && !reduce && !document.hidden) {
        rvProg += Math.min(dt, 100) / RV_DUR;
        if (rvProg >= 1) showQ(qi + 1); else paintBars();
      }
      requestAnimationFrame(rvLoop);
    })(rvLast);
    paintBars();
  }

  /* ---------- the session reel: hover a frame to stop the reel and read it ---------- */
  var reel = document.getElementById("reel");
  if (reel) {
    var frames2 = reel.querySelectorAll(".frame");
    var focusFrame = function (f) { reel.classList.add("is-paused"); frames2.forEach(function (x) { x.classList.toggle("is-focus", x === f); }); };
    var releaseFrames = function () { reel.classList.remove("is-paused"); frames2.forEach(function (x) { x.classList.remove("is-focus"); }); };
    frames2.forEach(function (f) {
      f.addEventListener("mouseenter", function () { focusFrame(f); });
      f.addEventListener("focus", function () { focusFrame(f); });
      f.addEventListener("click", function () { if (f.classList.contains("is-focus")) releaseFrames(); else focusFrame(f); });
    });
    reel.addEventListener("mouseleave", releaseFrames);
    reel.addEventListener("focusout", function (e) { if (!reel.contains(e.relatedTarget)) releaseFrames(); });
  }

  /* ---------- text decode effect ---------- */
  var GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+/<>";
  function scramble(el, text) {
    text = text || el.getAttribute("data-text") || el.textContent;
    if (reduce) { el.textContent = text; return; }
    var start = performance.now(), dur = 650 + text.length * 14;
    if (el._scr) cancelAnimationFrame(el._scr);
    (function f(now) {
      var k = Math.min(1, (now - start) / dur), out = "";
      for (var i = 0; i < text.length; i++) {
        var c = text.charAt(i);
        out += (c === " " || i / text.length < k * 1.15 - .15) ? c : GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
      }
      el.textContent = out;
      if (k < 1) el._scr = requestAnimationFrame(f); else el.textContent = text;
    })(start);
  }
  var kickers = document.querySelectorAll(".kicker");
  if ("IntersectionObserver" in window && !reduce) {
    var kio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { scramble(e.target); kio.unobserve(e.target); } });
    }, { threshold: 1 });
    kickers.forEach(function (k) { kio.observe(k); });
  }

  /* ---------- live timecode in the viewfinders ---------- */
  var tcEl = document.getElementById("tc"), tStart = performance.now();
  function pad2(n) { return String(n).padStart(2, "0"); }
  if (tcEl) setInterval(function () {
    var t = Math.floor((performance.now() - tStart) / 1000);
    tcEl.textContent = pad2(Math.floor(t / 3600)) + ":" + pad2(Math.floor(t / 60) % 60) + ":" + pad2(t % 60);
  }, 1000);

  /* ---------- grid: each frame shows its exposure data on hover ---------- */
  var EXIF = ["1/250 · f2.8 · ISO 200", "1/320 · f2.2 · ISO 100", "1/200 · f4.0 · ISO 160", "1/500 · f1.8 · ISO 100", "1/160 · f3.2 · ISO 250"];
  document.querySelectorAll(".grid__ph").forEach(function (li, i) {
    li.setAttribute("data-exif", "IMG_" + String(2005 + i * 37).padStart(4, "0") + "  " + EXIF[i % EXIF.length]);
  });

  /* ---------- counters ---------- */
  function countUp(el, dur) {
    var to = parseFloat(el.getAttribute("data-count")), dec = +(el.getAttribute("data-dec") || 0), suf = el.getAttribute("data-suffix") || "";
    if (el._done) return; el._done = true;
    var st = performance.now();
    (function f(now) {
      var k = Math.min(1, (now - st) / dur), e = 1 - Math.pow(1 - k, 3), v = to * e;
      el.textContent = (dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-IN")) + suf;
      if (k < 1) requestAnimationFrame(f);
    })(st);
  }
  if ("IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target, 1600); cio.unobserve(e.target); } });
    }, { threshold: .6 });
    document.querySelectorAll(".press [data-count]").forEach(function (el) { el.textContent = "0"; cio.observe(el); });
  }

  /* ---------- twenty years: fly through the archive as you scroll ---------- */
  var yrs = document.getElementById("story");
  if (yrs) {
    var yPh = Array.prototype.slice.call(yrs.querySelectorAll(".yrs__ph"));
    if (touchy) yPh = yPh.filter(function (f, i) { if (i % 3 === 2) { f.remove(); return false; } return true; });
    var yYear = document.getElementById("yrs-year"), yTc = document.getElementById("yrs-tc"), yBar = document.getElementById("yrs-bar"), yPct = document.getElementById("yrs-pct");
    var yStats = document.getElementById("yrs-stats"), yTunnel = document.getElementById("yrs-tunnel");
    var chars = [];
    yrs.querySelectorAll("[data-split]").forEach(function (el) {
      var t = el.textContent; el.textContent = ""; el.setAttribute("aria-label", t);
      t.split(" ").forEach(function (word, wi, arr) {
        var wd = document.createElement("span"); wd.className = "wd"; wd.setAttribute("aria-hidden", "true");
        word.split("").forEach(function (c) {
          var sp = document.createElement("span"); sp.className = "ch"; sp.textContent = c; wd.appendChild(sp); chars.push(sp);
        });
        el.appendChild(wd);
        if (wi < arr.length - 1) el.appendChild(document.createTextNode(" "));
      });
    });
    var line1 = yrs.querySelector(".yrs__l1");
    var chars2 = chars.filter(function (c) { return !line1.contains(c); });
    chars.forEach(function (c) { if (line1.contains(c)) c.classList.add("is-on"); });
    var txt = document.getElementById("yrs-txt"), words = [];
    var HOT = { "2005.": 1, "calm": 1, "unhurried,": 1, "real": 1, "expression": 1 };
    if (txt) {
      var raw = txt.textContent.trim().split(/\s+/); txt.textContent = "";
      raw.forEach(function (w, i) {
        var sp = document.createElement("span"); sp.className = "w" + (HOT[w] ? " is-hot-w" : ""); sp.textContent = w;
        txt.appendChild(sp); if (i < raw.length - 1) txt.appendChild(document.createTextNode(" ")); words.push(sp);
      });
    }
    var N = yPh.length, mxT = 0, myT = 0, mxC = 0, myC = 0;
    yPh.forEach(function (f, i) {
      f._z0 = -3400 + (i / N) * 3000;
      f._x = parseFloat(f.style.getPropertyValue("--x")); f._y = parseFloat(f.style.getPropertyValue("--y")); f._r = parseFloat(f.style.getPropertyValue("--r"));
    });
    if (finePointer) window.addEventListener("mousemove", function (e) { mxT = e.clientX / window.innerWidth - .5; myT = e.clientY / window.innerHeight - .5; }, { passive: true });
    var yP = -1;
    var lastSY = -1, lastMx = 0;
    function yrsFrame() {
      var sy = window.scrollY;
      if (!M.yrsH) return;
      var top = M.yrsTop - sy, span = M.yrsH - M.vh;
      var visible = top < M.vh && top + M.yrsH > 0;
      if (!visible) { lastSY = sy; return; }
      var mouseMoving = Math.abs(mxT - mxC) + Math.abs(myT - myC) > .001;
      if (sy === lastSY && !mouseMoving) return;
      lastSY = sy;
      var p = Math.max(0, Math.min(1, -top / span));
      if (visible && !reduce) {
        mxC += (mxT - mxC) * .06; myC += (myT - myC) * .06;
        yTunnel.style.perspectiveOrigin = (50 + mxC * 18).toFixed(2) + "% " + (50 + myC * 18).toFixed(2) + "%";
        var small = M.vh && window.innerWidth < 600;
        yPh.forEach(function (f, i) {
          var z = f._z0 + p * 3600;
          var fadeIn = Math.max(0, Math.min(1, (z + 3400) / 700)), fadeOut = Math.max(0, Math.min(1, (700 - z) / 500));
          var x = f._x * (small ? 1.25 : 1), y = f._y, rot = f._r;
          f.style.opacity = (fadeIn * fadeOut).toFixed(3);
          f.style.transform = "translate(-50%,-50%) translate3d(" + x + "vw," + y + "vh," + z.toFixed(1) + "px) rotate(" + (rot + p * rot * 2).toFixed(2) + "deg)";
        });
      }
      if (p !== yP) {
        yP = p;
        var yr = Math.min(2026, 2005 + Math.floor(p / .45 * 21));
        yYear.textContent = String(yr);
        var frames = Math.floor(p * 24 * 60 * 2);
        yTc.textContent = "00:" + pad2(Math.floor(frames / 1440) % 60) + ":" + pad2(Math.floor(frames / 24) % 60) + ":" + pad2(frames % 24);
        yBar.style.transform = "scaleX(" + p.toFixed(4) + ")";
        yPct.textContent = String(Math.round(p * 100)).padStart(3, "0");
        var cOn = Math.floor(Math.min(1, p / .22) * chars2.length);
        chars2.forEach(function (c, i) { c.classList.toggle("is-on", i < cOn || reduce); });
        var wOn = Math.floor(Math.max(0, Math.min(1, (p - .18) / .4)) * words.length);
        words.forEach(function (w, i) { w.classList.toggle("is-on", i < wOn || reduce); w.classList.toggle("is-hot", i < wOn && w.classList.contains("is-hot-w")); });
        var statsOn = p > .56 || reduce;
        yStats.classList.toggle("is-on", statsOn);
        if (statsOn) yStats.querySelectorAll("[data-count]").forEach(function (b) { countUp(b, 1400); });
      }
    }
    (function yLoop() { yrsFrame(); requestAnimationFrame(yLoop); })();
  }

  /* ---------- albums headline slides together as it scrolls in ---------- */
  var ahA = document.getElementById("ah-a"), ahB = document.getElementById("ah-b"), albumsSec = document.getElementById("albums");
  /* ---------- scroll HUD ---------- */
  var shFill = document.getElementById("shud-fill"), shPct = document.getElementById("shud-pct");
  var sTick = false;
  function onScrollTech() {
    sTick = false;
    var max = M.docH - M.vh, p = max > 0 ? window.scrollY / max : 0;
    if (shFill) { shFill.style.transform = "scaleY(" + p.toFixed(4) + ")"; shPct.textContent = String(Math.round(p * 100)).padStart(3, "0"); }
    if (ahA && !reduce) {
      var rTop = M.albumsTop - window.scrollY, k = Math.max(0, Math.min(1, 1 - (rTop - M.vh * .05) / (M.vh * .8)));
      var e = 1 - Math.pow(1 - k, 3);
      ahA.style.transform = "translate3d(" + ((1 - e) * -16).toFixed(2) + "vw,0,0)";
      ahB.style.transform = "translate3d(" + ((1 - e) * 16).toFixed(2) + "vw,0,0) skewX(" + ((1 - e) * -12).toFixed(2) + "deg)";
      ahA.style.opacity = ahB.style.opacity = (0.15 + e * .85).toFixed(3);
    }
  }
  window.addEventListener("scroll", function () { if (!sTick) { sTick = true; requestAnimationFrame(onScrollTech); } }, { passive: true });
  onScrollTech();

  /* ---------- magnetic buttons ---------- */
  if (finePointer && !reduce) {
    document.querySelectorAll(".nav__cta,.btn,.ac__arrow,.reserve").forEach(function (b) {
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
        b.style.translate = (dx * .18).toFixed(1) + "px " + (dy * .25).toFixed(1) + "px";
      });
      b.addEventListener("mouseleave", function () { b.style.translate = ""; });
    });
  }

  /* ---------- enquiry form ---------- */
  var form = document.getElementById("enquiry-form");
  var statusEl = document.getElementById("form-status");
  var dateInput = document.getElementById("f-date");
  var now = new Date();
  var isoToday = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateInput.min = isoToday;
  function normalisePhone(raw) {
    var d = raw.replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d;
  }
  function validatePhone(raw) { return /^[6-9]\d{9}$/.test(normalisePhone(raw)); }
  function setFieldError(id, msg) {
    var input = document.getElementById(id), err = document.getElementById(id + "-err");
    input.closest(".field").classList.toggle("has-err", !!msg);
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (msg) input.setAttribute("aria-describedby", id + "-err"); else input.removeAttribute("aria-describedby");
    err.textContent = msg || "";
  }
  function validateEnquiry() {
    var checks = [
      ["f-name", form.name.value.trim().length < 2 ? "Please enter your name." : ""],
      ["f-phone", !validatePhone(form.phone.value) ? "Please enter a 10 digit Indian mobile number." : ""],
      ["f-date", !form.date.value ? "Please pick a date." : (form.date.value < isoToday ? "Please pick a date from today onwards." : "")]
    ];
    var first = null;
    checks.forEach(function (c) { setFieldError(c[0], c[1]); if (c[1] && !first) first = c[0]; });
    if (first) document.getElementById(first).focus();
    return !first;
  }
  function buildEnquiryMessage() {
    var d = new Date(form.date.value + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
    var lines = ["Hi Wonderkids, I'd like to plan a photo session.", "", "Name: " + form.name.value.trim(), "Mobile: " + normalisePhone(form.phone.value), "Session: " + form.type.value];
    if (form.age.value.trim()) lines.push("Child's age: " + form.age.value.trim());
    lines.push("Preferred date: " + d);
    if (form.note.value.trim()) lines.push("Note: " + form.note.value.trim());
    return lines.join("\n");
  }
  function setStatus(text, kind) { statusEl.textContent = text; statusEl.className = "form__status" + (kind ? " is-" + kind : ""); }
  function submitEnquiry(e) {
    e.preventDefault(); setStatus("");
    if (!validateEnquiry()) { setStatus("Please fix the highlighted fields.", "err"); return; }
    form.classList.add("is-busy");
    var url = "https://wa.me/" + STUDIO_WHATSAPP + "?text=" + encodeURIComponent(buildEnquiryMessage());
    var win = null;
    try { win = window.open(url, "_blank"); } catch (err) { win = null; }
    if (win) { try { win.opener = null; } catch (err) { /* ignore */ } }
    setTimeout(function () {
      form.classList.remove("is-busy");
      if (!win) window.location.href = url;
      setStatus("WhatsApp is opening with your message. Press send there and we will reply soon.", "ok");
    }, 600);
  }
  form.addEventListener("submit", submitEnquiry);
  ["f-name", "f-phone", "f-date"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () { if (this.closest(".field").classList.contains("has-err")) setFieldError(id, ""); });
  });



  /* ---------- footer wordmark: a light runs from letter to letter ---------- */
  var fbTxt = document.querySelector(".fb__txt");
  if (fbTxt) {
    var word = fbTxt.textContent; fbTxt.textContent = "";
    word.split("").forEach(function (c, i) {
      var sp = document.createElement("span"); sp.className = "fl"; sp.textContent = c; sp.style.setProperty("--i", i); fbTxt.appendChild(sp);
    });
    fbTxt.style.setProperty("--n", word.length);
  }

  var y = document.getElementById("year"); if (y) y.textContent = String(new Date().getFullYear());
})();
