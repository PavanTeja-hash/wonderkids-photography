(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  var STUDIO_WHATSAPP = "919000000000"; /* placeholder: replace with the studio's WhatsApp number */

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
    var mx = -100, my = -100, cx = -100, cy = -100, shown = false;
    document.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      if (!shown) { shown = true; cx = mx; cy = my; cam.classList.add("is-on"); }
    }, { passive: true });
    document.addEventListener("mouseleave", function () { cam.classList.remove("is-on"); shown = false; });
    (function loop() {
      cx += (mx - cx) * .28; cy += (my - cy) * .28;
      cam.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
      requestAnimationFrame(loop);
    })();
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
  } else { document.body.classList.remove("is-loading"); document.body.classList.add("is-ready"); }

  /* ---------- hero photo moves gently while scrolling ---------- */
  var heroMov = document.querySelector(".hero__mov"), heroEl = document.querySelector(".hero");
  if (heroMov && !reduce) {
    var hTick = false;
    window.addEventListener("scroll", function () {
      if (hTick) return; hTick = true;
      requestAnimationFrame(function () {
        hTick = false;
        var y = window.scrollY, h = heroEl.offsetHeight;
        if (y > h) return;
        var p = y / h;
        heroMov.style.transform = "translate3d(0," + (y * .14).toFixed(1) + "px,0) scale(" + (1 + p * .07).toFixed(4) + ")";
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
    var step = small ? 150 : Math.min(380, Math.max(300, vw * .24));
    acItems.forEach(function (it, i) {
      var d = i - acI;
      if (d > n / 2) d -= n; if (d < -n / 2) d += n;
      var ad = Math.abs(d);
      it.classList.toggle("is-center", d === 0);
      it.classList.toggle("is-hidden", ad > (wide ? 2 : 1));
      it.style.zIndex = String(10 - ad);
      it.style.transform = "translateX(" + (ad === 2 ? Math.sign(d) * step * 1.92 : d * step) + "px) translateZ(" + (-ad * 180) + "px) rotateY(" + (-d * 16) + "deg) scale(" + (d === 0 ? 1.08 : 1) + ")";
      it.style.filter = d === 0 ? "none" : "brightness(" + (1 - ad * .16) + ") saturate(" + (1 - ad * .2) + ")";
      it.style.opacity = (ad === 2 && wide) ? ".7" : "";
      it.querySelector(".album3d").tabIndex = d === 0 ? 0 : -1;
    });
    var center = acItems[acI].querySelector(".album3d");
    acLabel.textContent = center.getAttribute("aria-label").replace(/^Open the /, "").replace(/ album$/, "") + " · " + (acI + 1) + " of " + n;
  }
  function acGo(k) { acI = (k + acItems.length) % acItems.length; acLayout(); }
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

  /* phones, tablets and narrow screens: clean single-page turner */
  var sPages = [], sIdx = 0, sBusy = false, sW = 0;
  function buildSingle(availW, availH) {
    mode = "single";
    newHolder("book sbook");
    var pageH = availH - 10, pageW = pageH / 1.42;
    if (pageW > availW) { pageW = availW; pageH = pageW * 1.42; }
    sW = pageW = Math.floor(pageW); pageH = Math.floor(pageH);
    stage.style.setProperty("--pw", pageW + "px");
    holder.style.width = tiltEl.style.width = pageW + "px";
    holder.style.height = tiltEl.style.height = pageH + "px";
    sPages = Array.prototype.slice.call(holder.querySelectorAll(":scope > .page")).map(function (pg) {
      var leaf = document.createElement("div");
      leaf.className = "sleaf";
      holder.insertBefore(leaf, pg);
      leaf.appendChild(pg);
      pg.insertAdjacentHTML("beforeend", '<span class="fb__shade" aria-hidden="true"></span>');
      leaf.insertAdjacentHTML("beforeend", '<div class="sleaf__back" aria-hidden="true"><span class="fb__shade"></span></div>');
      return leaf;
    });
    sIdx = 0; sLayout();
  }
  function sSet(pg, a) {
    pg.style.transform = "rotateY(" + a + "deg)";
    pg.style.setProperty("--shade", Math.sin(Math.abs(a) * Math.PI / 180).toFixed(3));
  }
  function sLayout() {
    var n = sPages.length;
    sPages.forEach(function (pg, i) {
      sSet(pg, i < sIdx ? -180 : 0);
      pg.style.zIndex = i < sIdx ? i : n - i;
      pg.style.visibility = (i < sIdx || i > sIdx + 1) ? "hidden" : "visible";
    });
    setCount(sIdx, n - 1, "Page " + sIdx);
  }
  var sEase = function (t) { return -(Math.cos(Math.PI * t) - 1) / 2; };
  function sAnimate(i, a0, a1, dur, done) {
    sBusy = true;
    var pg = sPages[i]; pg.style.zIndex = sPages.length + 2; pg.style.visibility = "visible";
    if (sPages[i + 1]) sPages[i + 1].style.visibility = "visible";
    var st = null; if (reduce) dur = 1;
    function step(ts) {
      if (st === null) st = ts;
      var k = Math.min(1, (ts - st) / dur);
      sSet(pg, a0 + (a1 - a0) * sEase(k));
      if (k < 1) requestAnimationFrame(step); else { sBusy = false; done(); }
    }
    requestAnimationFrame(step);
  }
  function sNext() { if (sBusy || sIdx >= sPages.length - 1) return; var i = sIdx; sAnimate(i, 0, -180, 950, function () { sIdx = i + 1; sLayout(); }); }
  function sPrev() { if (sBusy || sIdx <= 0) return; var i = sIdx - 1; sAnimate(i, -180, 0, 950, function () { sIdx = i; sLayout(); }); }
  var sd = null;
  stage.addEventListener("pointerdown", function (e) {
    if (mode !== "single" || sBusy || e.target.closest("a,button")) return;
    sd = { x: e.clientX, y: e.clientY, moved: false, i: -1, dir: 0, a: 0 };
  });
  stage.addEventListener("pointermove", function (e) {
    if (!sd) return;
    var dx = e.clientX - sd.x, dy = e.clientY - sd.y;
    if (!sd.moved) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      sd.moved = true; sd.dir = dx < 0 ? 1 : -1;
      sd.i = sd.dir > 0 ? sIdx : sIdx - 1;
      if (sd.i < 0 || sd.i >= sPages.length - (sd.dir > 0 ? 1 : 0)) { sd = null; return; }
      sPages[sd.i].style.zIndex = sPages.length + 2; sPages[sd.i].style.visibility = "visible";
      if (sPages[sd.i + 1]) sPages[sd.i + 1].style.visibility = "visible";
    }
    var k = Math.max(0, Math.min(1, Math.abs(dx) / (sW * .9)));
    sd.a = sd.dir > 0 ? -180 * k : -180 + 180 * k;
    sSet(sPages[sd.i], sd.a);
  });
  function sEnd() {
    if (!sd) return; var d = sd; sd = null;
    if (!d.moved) return;
    if (d.dir > 0) {
      if (d.a < -50) sAnimate(d.i, d.a, -180, 450, function () { sIdx = d.i + 1; sLayout(); });
      else sAnimate(d.i, d.a, 0, 350, sLayout);
    } else {
      if (d.a > -130) sAnimate(d.i, d.a, 0, 450, function () { sIdx = d.i; sLayout(); });
      else sAnimate(d.i, d.a, -180, 350, sLayout);
    }
  }
  stage.addEventListener("pointerup", sEnd);
  stage.addEventListener("pointercancel", sEnd);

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
    document.body.classList.add("no-scroll");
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
    document.body.classList.remove("no-scroll");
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
  var lens = document.getElementById("lens");
  if (lens) {
    var lx = 60, ly = 40, tx = 60, ty = 40, active = false, t0 = performance.now();
    lens.addEventListener("pointermove", function (e) {
      var r = lens.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100; active = true;
    });
    lens.addEventListener("pointerleave", function () { active = false; });
    var lensVisible = false;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { lensVisible = es[0].isIntersecting; }).observe(lens);
    (function loop(now) {
      if (lensVisible) {
        if (!active && !reduce) { var s = (now - t0) / 1000; tx = 52 + Math.cos(s * .6) * 18; ty = 42 + Math.sin(s * .9) * 14; }
        lx += (tx - lx) * .12; ly += (ty - ly) * .12;
        lens.style.setProperty("--lx", lx.toFixed(2) + "%");
        lens.style.setProperty("--ly", ly.toFixed(2) + "%");
      }
      requestAnimationFrame(loop);
    })(performance.now());
  }

  /* ---------- kind words ---------- */
  var qs = document.querySelectorAll(".quote"), qns = document.querySelectorAll(".qn"), qi = 0, qTimer = null;
  function showQ(n) {
    qi = (n + qs.length) % qs.length;
    qs.forEach(function (q, i) { q.classList.toggle("is-on", i === qi); });
    qns.forEach(function (b, i) { b.classList.toggle("is-on", i === qi); });
  }
  function qStart() { if (reduce) return; clearInterval(qTimer); qTimer = setInterval(function () { showQ(qi + 1); }, 7000); }
  qns.forEach(function (b) { b.addEventListener("click", function () { showQ(+b.dataset.q); qStart(); }); });
  qStart();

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

  var y = document.getElementById("year"); if (y) y.textContent = String(new Date().getFullYear());
})();
