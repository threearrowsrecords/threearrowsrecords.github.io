// Three Arrows library: the flipbook reader. No tracking, no network calls beyond the page images.
//
// The page tells us about the book on <body>:
//   data-pages="41"        how many pages
//   data-src="../pages/"   where the page images are (01.jpg, 02.jpg, ...)
//   data-ratio="0.647"     page width divided by page height
//
// Wide screen: a two-page spread, cover alone on the right, like a real book.
// Phone: one page at a time. Tap the right half, swipe, or use the arrow keys to turn.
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
  var spread = false;
  var busy = false;

  function url(n) { return SRC + ("0" + n).slice(-2) + ".jpg"; }
  function img(n) {
    var i = new Image();
    i.alt = n ? "Page " + n : "";
    i.draggable = false;
    if (n) i.src = url(n);
    return i;
  }
  function preload(n) { if (n >= 1 && n <= N) { var i = new Image(); i.src = url(n); } }

  // ---- build the stage ----
  stage.textContent = "";
  var view = document.createElement("div");
  view.className = "view";
  var left = document.createElement("div"), right = document.createElement("div");
  left.className = "slot left"; right.className = "slot right";
  view.appendChild(left); view.appendChild(right);
  var zonePrev = document.createElement("button"), zoneNext = document.createElement("button");
  zonePrev.type = zoneNext.type = "button";
  zonePrev.className = "turn prev"; zoneNext.className = "turn next";
  zonePrev.setAttribute("aria-label", "Previous page");
  zoneNext.setAttribute("aria-label", "Next page");
  stage.appendChild(view); stage.appendChild(zonePrev); stage.appendChild(zoneNext);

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
    var w = stage.clientWidth - 16, h = stage.clientHeight - 16;
    var wasSpread = spread;
    spread = w > h * RATIO * 1.55 && w >= 700;
    var cols = spread ? 2 : 1;
    var ph = Math.min(h, w / (RATIO * cols));
    var pw = ph * RATIO;
    view.classList.toggle("spread", spread);
    left.style.display = spread ? "" : "none";
    left.style.width = right.style.width = pw + "px";
    left.style.height = right.style.height = ph + "px";
    if (spread !== wasSpread) show();
  }

  function label() {
    var p = pair(page), a = p[0] || p[1], b = p[1] && p[0] ? p[1] : 0;
    count.textContent = (b ? a + "\u2013" + b : a) + " / " + N;
    var first = page <= 1, last = (b || a) >= N;
    btnPrev.disabled = zonePrev.disabled = first;
    btnNext.disabled = zoneNext.disabled = last;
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

  function turn(dir) {
    if (busy) return;
    var t = target(dir);
    if (t < 1 || t > N) return;
    var from = pair(page);
    page = t;
    var to = pair(page);
    page = to[0] || to[1];
    if (reduced || !view.animate) { show(); return; }

    busy = true;
    var pw = right.offsetWidth, ph = right.offsetHeight;
    var leaf = document.createElement("div");
    leaf.className = "leaf";
    leaf.style.width = pw + "px"; leaf.style.height = ph + "px";
    var front = document.createElement("div"), back = document.createElement("div");
    front.className = "face front"; back.className = "face back";
    leaf.appendChild(front); leaf.appendChild(back);
    var frames, done;

    if (spread && dir > 0) {
      // the right-hand page lifts and lands on the left
      leaf.style.left = pw + "px"; leaf.style.transformOrigin = "left center";
      front.appendChild(img(from[1])); back.appendChild(img(to[0]));
      fill(right, to[1]);
      frames = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }];
      done = function () { fill(left, to[0]); };
    } else if (spread) {
      // the left-hand page lifts and lands on the right
      leaf.style.left = "0px"; leaf.style.transformOrigin = "right center";
      front.appendChild(img(from[0])); back.appendChild(img(to[1]));
      fill(left, to[0]);
      frames = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }];
      done = function () { fill(right, to[1]); };
    } else if (dir > 0) {
      // one page: it swings away on its left edge and the next one is underneath
      leaf.style.left = "0px"; leaf.style.transformOrigin = "left center";
      front.appendChild(img(from[1]));
      fill(right, to[1]);
      frames = [{ transform: "rotateY(0deg)", opacity: 1 }, { transform: "rotateY(-88deg)", opacity: 0.2 }];
      done = function () {};
    } else {
      // one page, going back: the earlier page swings in over the one you were on
      leaf.style.left = "0px"; leaf.style.transformOrigin = "left center";
      front.appendChild(img(to[1]));
      frames = [{ transform: "rotateY(-88deg)", opacity: 0.2 }, { transform: "rotateY(0deg)", opacity: 1 }];
      done = function () { fill(right, to[1]); };
    }

    view.appendChild(leaf);
    label();
    var finish = function () { done(); leaf.remove(); busy = false; };
    var anim = leaf.animate(frames, { duration: spread ? 620 : 380, easing: "cubic-bezier(.3,.1,.3,1)", fill: "forwards" });
    anim.finished.then(finish, finish);
  }

  zoneNext.addEventListener("click", function () { turn(1); });
  zonePrev.addEventListener("click", function () { turn(-1); });
  btnNext.addEventListener("click", function () { turn(1); });
  btnPrev.addEventListener("click", function () { turn(-1); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); turn(1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); turn(-1); }
    else if (e.key === "Home") { page = 1; show(); }
    else if (e.key === "End") { page = N; show(); }
  });

  // swipe
  var sx = null, sy = null;
  stage.addEventListener("touchstart", function (e) {
    if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
  }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (sx === null) return;
    var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { e.preventDefault(); turn(dx < 0 ? 1 : -1); }
  });

  // open where the address says (#p=12), otherwise the cover
  var m = /p=(\d+)/.exec(location.hash);
  if (m) page = Math.max(1, Math.min(N, Number(m[1])));

  window.addEventListener("resize", function () { layout(); });
  window.addEventListener("orientationchange", function () { setTimeout(layout, 200); });
  layout();
  show();
})();
