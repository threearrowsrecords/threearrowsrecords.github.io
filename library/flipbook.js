// Three Arrows library: the flipbook reader. No tracking, no network calls beyond the page images.
//
// The page tells us about the book on <body>:
//   data-pages="41"        how many pages
//   data-src="../pages/"   where the page images are (01.jpg, 02.jpg, ...)
//   data-ratio="0.647"     page width divided by page height
//
// Wide screen: a two-page spread, cover alone on the right, like a real book.
// Phone held upright: one page at a time.
// Phone on its side: the open book at full width; scroll the page down to read the rest of the spread.
// To turn: drag the page with your finger (it follows you), tap the right or left half,
// or use the arrow keys or the buttons at the bottom.
(function () {
  var body = document.body;
  var N = Number(body.getAttribute("data-pages"));
  var SRC = body.getAttribute("data-src") || "../pages/";
  var RATIO = Number(body.getAttribute("data-ratio")) || 0.65;
  var stage = document.getElementById("stage");
  var count = document.getElementById("count");
  var btnPrev = document.getElementById("prev"), btnNext = document.getElementById("next");
  if (!N || !stage) return;

  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var page = 1;          // the page you are on (in a spread, the lower-numbered page showing)
  var spread = false;    // two pages side by side
  var scrolly = false;   // phone on its side: pages are taller than the screen, so the page scrolls
  var busy = false;

  function url(n) { return SRC + ("0" + n).slice(-2) + ".jpg"; }
  function img(n) {
    var i = new Image();
    i.alt = n ? "Page " + n : "";
    i.draggable = false;
    if (n) i.src = url(n);
    return i;
  }
  function div(cls) { var d = document.createElement("div"); d.className = cls; return d; }
  function preload(n) { if (n >= 1 && n <= N) { var i = new Image(); i.src = url(n); } }

  // ---- build the stage ----
  stage.textContent = "";
  var view = div("view");
  var left = div("slot left"), right = div("slot right");
  view.appendChild(left); view.appendChild(right);
  var persp = div("persp");      // gives the turning page its depth; kept separate from the part that scrolls
  persp.appendChild(view);
  stage.appendChild(persp);

  // In a spread, page 1 sits alone on the right; after that even pages are on the left.
  function pair(p) {
    if (!spread) return [0, p];
    if (p <= 1) return [0, 1];
    var l = p % 2 === 0 ? p : p - 1;
    return [l, l + 1 <= N ? l + 1 : 0];
  }
  function fill(slot, n) {
    slot.textContent = "";
    slot.appendChild(img(n));
    slot.classList.toggle("blank", !n);
  }

  function layout() {
    var pad = 12, wasSpread = spread;
    var onItsSide = window.innerHeight < 520 && window.innerWidth > window.innerHeight;   // a phone turned sideways
    scrolly = onItsSide;
    body.classList.toggle("tall", scrolly);           // the whole page scrolls, not a box inside it
    var w = stage.clientWidth, h = stage.clientHeight;
    spread = onItsSide ? true : (w > h * RATIO * 1.55 && w >= 700);
    var cols = spread ? 2 : 1, pw, ph;
    if (scrolly) { pw = Math.floor((w - pad) / cols); ph = pw / RATIO; }
    else { ph = Math.min(h - pad, (w - pad) / (RATIO * cols)); pw = ph * RATIO; }
    view.classList.toggle("spread", spread);
    left.style.display = spread ? "" : "none";
    left.style.width = right.style.width = pw + "px";
    left.style.height = right.style.height = ph + "px";
    if (spread !== wasSpread) show();
  }

  function label() {
    var p = pair(page), a = p[0] || p[1], b = p[1] && p[0] ? p[1] : 0;
    count.textContent = (b ? a + "\u2013" + b : a) + " / " + N;
    btnPrev.disabled = page <= 1;
    btnNext.disabled = (b || a) >= N;
    try { history.replaceState(null, "", "#p=" + a); } catch (e) {}
    preload((b || a) + 1); preload((b || a) + 2); preload(a - 1); preload(a - 2);
  }

  function show() {
    var p = pair(page);
    page = p[0] || p[1];
    if (spread) fill(left, p[0]);
    fill(right, p[1]);
    label();
  }

  // ---- turning ----
  function target(dir) {
    if (!spread) return page + dir;
    var p = pair(page);
    if (dir > 0) return (p[1] || p[0]) + 1;
    return p[0] ? p[0] - 1 : 0;
  }
  function jump(dir) {              // no animation
    var t = target(dir);
    if (t < 1 || t > N) return;
    page = t; show();
    if (scrolly) window.scrollTo(0, 0);
  }

  // Set up one page turn and hand back the controls for it:
  //   set(p)        put the turning page at p, from 0 (flat, not turned) to 1 (turned)
  //   end(finish)   let go: finish the turn, or fall back to where it started
  function makeTurn(dir, easing) {
    if (busy) return null;
    var t = target(dir);
    if (t < 1 || t > N) return null;
    var from = pair(page);
    var was = page; page = t;
    var to = pair(page), toPage = to[0] || to[1];
    page = was;

    var pw = right.offsetWidth, ph = right.offsetHeight;
    var leaf = div("leaf");
    leaf.style.width = pw + "px"; leaf.style.height = ph + "px";
    var front = div("face front"), back = div("face back");
    var frontShade = div("shade"), backShade = div("shade");
    var under = div("under");                 // the shadow the turning page throws on the page below it
    leaf.appendChild(front); leaf.appendChild(back);
    var parts = [], commit, cancel;

    if (spread && dir > 0) {
      // the right-hand page lifts and lands on the left
      leaf.style.left = pw + "px"; leaf.style.transformOrigin = "left center";
      front.appendChild(img(from[1])); back.appendChild(img(to[0]));
      fill(right, to[1]); right.appendChild(under);
      parts.push([leaf, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }]]);
      parts.push([frontShade, [{ opacity: 0 }, { opacity: 0.55, offset: 0.5 }, { opacity: 0.55 }]]);
      parts.push([backShade, [{ opacity: 0.55 }, { opacity: 0.55, offset: 0.5 }, { opacity: 0 }]]);
      parts.push([under, [{ opacity: 0.7 }, { opacity: 0 }]]);
      commit = function () { fill(left, to[0]); };
      cancel = function () { fill(right, from[1]); };
    } else if (spread) {
      // the left-hand page lifts and lands on the right
      leaf.style.left = "0px"; leaf.style.transformOrigin = "right center";
      front.appendChild(img(from[0])); back.appendChild(img(to[1]));
      fill(left, to[0]); under.className = "under mirror"; left.appendChild(under);
      parts.push([leaf, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }]]);
      parts.push([frontShade, [{ opacity: 0 }, { opacity: 0.55, offset: 0.5 }, { opacity: 0.55 }]]);
      parts.push([backShade, [{ opacity: 0.55 }, { opacity: 0.55, offset: 0.5 }, { opacity: 0 }]]);
      parts.push([under, [{ opacity: 0.7 }, { opacity: 0 }]]);
      commit = function () { fill(right, to[1]); };
      cancel = function () { fill(left, from[0]); };
    } else if (dir > 0) {
      // one page: it swings up off its left edge, the next page is underneath
      leaf.style.left = "0px"; leaf.style.transformOrigin = "left center";
      front.appendChild(img(from[1]));
      fill(right, to[1]); right.appendChild(under);
      parts.push([leaf, [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-96deg)" }]]);
      parts.push([frontShade, [{ opacity: 0 }, { opacity: 0.6 }]]);
      parts.push([under, [{ opacity: 0.75 }, { opacity: 0 }]]);
      commit = function () {};
      cancel = function () { fill(right, from[1]); };
    } else {
      // one page, going back: the earlier page swings down over the one you were on
      leaf.style.left = "0px"; leaf.style.transformOrigin = "left center";
      front.appendChild(img(to[1]));
      right.appendChild(under);
      parts.push([leaf, [{ transform: "rotateY(-96deg)" }, { transform: "rotateY(0deg)" }]]);
      parts.push([frontShade, [{ opacity: 0.6 }, { opacity: 0 }]]);
      parts.push([under, [{ opacity: 0 }, { opacity: 0.75 }]]);
      commit = function () { fill(right, to[1]); };
      cancel = function () {};
    }
    front.appendChild(frontShade); back.appendChild(backShade);
    view.appendChild(leaf);

    var D = spread ? 640 : 430;
    var anims = parts.map(function (p) {
      var a = p[0].animate(p[1], { duration: D, fill: "both", easing: easing || "linear" });
      a.pause();
      return a;
    });
    busy = true;
    var at = 0;

    function done(finish) {
      leaf.remove(); under.remove();
      if (finish) { commit(); page = toPage; label(); if (scrolly) window.scrollTo(0, 0); }
      else cancel();
      busy = false;
    }
    return {
      set: function (p) { at = p; anims.forEach(function (a) { a.currentTime = p * D; }); },
      end: function (finish) {
        if ((finish && at >= 0.999) || (!finish && at <= 0.001)) { done(finish); return; }
        anims.forEach(function (a) { a.playbackRate = finish ? 1 : -1; a.play(); });
        var f = function () { done(finish); };
        anims[0].finished.then(f, f);
      }
    };
  }

  function turn(dir) {
    if (busy) return;
    if (reduced || !view.animate) { jump(dir); return; }
    var c = makeTurn(dir, "cubic-bezier(.35,.05,.25,1)");
    if (c) c.end(true);
  }

  // ---- ways to turn ----
  btnNext.addEventListener("click", function () { turn(1); });
  btnPrev.addEventListener("click", function () { turn(-1); });

  // tap or click: right half goes forward, left half goes back
  var skipClick = false;
  stage.addEventListener("click", function (e) {
    if (skipClick) return;
    var r = stage.getBoundingClientRect();
    turn(e.clientX < r.left + r.width / 2 ? -1 : 1);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); turn(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); turn(-1); }
    else if (e.key === "Home") { page = 1; show(); }
    else if (e.key === "End") { page = N; show(); }
  });

  // drag: the page follows your finger. Let go past a third of the way (or flick) and it turns;
  // let go sooner and it falls back. Up-and-down drags are left alone so the page can scroll,
  // and nothing is hijacked while you are pinch-zoomed in.
  var ts = null;
  function zoomed() { return window.visualViewport && window.visualViewport.scale > 1.05; }
  stage.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1 || busy) { ts = null; return; }
    var t = e.touches[0];
    ts = { x: t.clientX, y: t.clientY, mode: null, ctl: null, dir: 0, p: 0, t0: Date.now(), dx: 0 };
  }, { passive: true });
  stage.addEventListener("touchmove", function (e) {
    if (!ts) return;
    if (e.touches.length !== 1) {
      if (ts.mode === "turn") ts.ctl.end(false);
      ts = null; return;
    }
    var t = e.touches[0], dx = t.clientX - ts.x, dy = t.clientY - ts.y;
    ts.dx = dx;
    if (!ts.mode) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (!zoomed() && Math.abs(dx) > Math.abs(dy) * 1.2) {
        ts.dir = dx < 0 ? 1 : -1;
        if (reduced || !view.animate) ts.mode = "swipe";
        else { ts.ctl = makeTurn(ts.dir, "linear"); ts.mode = ts.ctl ? "turn" : "none"; }
      } else ts.mode = "none";
    }
    if (ts.mode === "turn" || ts.mode === "swipe") e.preventDefault();
    if (ts.mode === "turn") {
      var span = view.offsetWidth * (spread ? 0.5 : 0.8);
      ts.p = Math.max(0, Math.min(1, (ts.dir > 0 ? -dx : dx) / span));
      ts.ctl.set(ts.p);
    }
  }, { passive: false });
  function touchDone(cancelled) {
    if (!ts) return;
    if (ts.mode === "turn") {
      var flick = Date.now() - ts.t0 < 320 && ts.p > 0.06;
      ts.ctl.end(!cancelled && (ts.p > 0.33 || flick));
    } else if (ts.mode === "swipe" && !cancelled && Math.abs(ts.dx) > 45) {
      jump(ts.dir);
    }
    if (ts.mode === "turn" || ts.mode === "swipe") {
      skipClick = true; setTimeout(function () { skipClick = false; }, 400);
    }
    ts = null;
  }
  stage.addEventListener("touchend", function () { touchDone(false); });
  stage.addEventListener("touchcancel", function () { touchDone(true); });

  // open where the address says (#p=12), otherwise the cover
  var m = /p=(\d+)/.exec(location.hash);
  if (m) page = Math.max(1, Math.min(N, Number(m[1])));

  var relayout = function () { if (!busy) layout(); };
  window.addEventListener("resize", relayout);
  window.addEventListener("orientationchange", function () { setTimeout(relayout, 250); });
  layout();
  show();
})();
