// Three Arrows — tiny toggle script. No tracking, no network calls.

// Label tree: each .node button opens/closes the <ul> right after it.
document.querySelectorAll(".node").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", open ? "false" : "true");
  });
});

// Doors that open a branch of the tree (music, library): open that branch and every
// branch above it, then bring it into view.
document.querySelectorAll(".doors [data-open]").forEach(function (door) {
  door.addEventListener("click", function (e) {
    var btn = document.querySelector('.node[data-branch="' + door.getAttribute("data-open") + '"]');
    if (!btn) return;
    e.preventDefault();
    for (var li = btn.closest("li"); li; li = li.parentElement.closest("li")) {
      var b = li.querySelector(":scope > .node");
      if (b) b.setAttribute("aria-expanded", "true");
    }
    btn.scrollIntoView({ behavior: "smooth", block: "center" });
    btn.focus({ preventScroll: true });
  });
});

// Band pages: clicking a track title shows/hides its lyrics.
document.querySelectorAll(".track-title").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var lyrics = document.getElementById(btn.getAttribute("aria-controls"));
    if (!lyrics) return;
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", open ? "false" : "true");
    lyrics.hidden = open;
  });
});

// Band pages: play straight through. When a song ends, the next one starts,
// and starting any song stops whatever else was playing.
(function () {
  var players = Array.prototype.slice.call(document.querySelectorAll(".track audio"));
  players.forEach(function (a, i) {
    a.addEventListener("play", function () {
      players.forEach(function (other) { if (other !== a) other.pause(); });
    });
    a.addEventListener("ended", function () {
      var next = players[i + 1];
      if (next) { next.currentTime = 0; next.play(); }
    });
  });
})();

// Band pages: our own player, so it looks and works the same on every phone
// and browser: play/pause, a bar to scrub, the time, and a download link.
// (Without JavaScript the browser's own player shows instead.)
(function () {
  var PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z"/></svg>';
  function clock(s) {
    if (!isFinite(s)) return "-:--";
    s = Math.floor(s);
    return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
  }
  var audios = document.querySelectorAll(".track audio");
  Array.prototype.forEach.call(audios, function (a, i) {
    var li = a.closest(".track");
    var t = li.querySelector(".track-title");
    var name = t ? t.textContent.trim() : "Track " + (i + 1);
    var num = ("0" + (i + 1)).slice(-2);

    var box = document.createElement("div");
    box.className = "player";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "play";
    btn.innerHTML = PLAY;
    btn.setAttribute("aria-label", "Play " + name);

    var bar = document.createElement("input");
    bar.type = "range";
    bar.className = "seek";
    bar.min = 0; bar.max = 1000; bar.step = 1; bar.value = 0;
    bar.setAttribute("aria-label", "Where in " + name);

    var time = document.createElement("span");
    time.className = "time";
    time.textContent = "0:00 / -:--";

    var dl = document.createElement("a");
    dl.className = "dl";
    dl.href = a.getAttribute("src");
    dl.setAttribute("download", num + " " + name + ".mp3");
    dl.textContent = "download";

    box.appendChild(btn); box.appendChild(bar); box.appendChild(time); box.appendChild(dl);
    a.parentNode.insertBefore(box, a.nextSibling);
    a.removeAttribute("controls");
    a.hidden = true;

    var dragging = false;
    function show(at) {
      var d = a.duration;
      var p = isFinite(d) && d > 0 ? at / d : 0;
      if (!dragging) bar.value = Math.round(p * 1000);
      bar.style.setProperty("--p", (bar.value / 10) + "%");
      time.textContent = clock(at) + " / " + clock(d);
    }

    btn.addEventListener("click", function () {
      if (a.paused) a.play(); else a.pause();
    });
    a.addEventListener("play", function () {
      li.classList.add("playing", "started");
      btn.innerHTML = PAUSE;
      btn.setAttribute("aria-label", "Pause " + name);
    });
    a.addEventListener("pause", function () {
      li.classList.remove("playing");
      btn.innerHTML = PLAY;
      btn.setAttribute("aria-label", "Play " + name);
    });
    a.addEventListener("loadedmetadata", function () { show(a.currentTime); });
    a.addEventListener("timeupdate", function () { show(a.currentTime); });
    a.addEventListener("ended", function () { li.classList.remove("started"); show(0); });

    bar.addEventListener("input", function () {
      dragging = true;
      li.classList.add("started");
      var d = a.duration;
      bar.style.setProperty("--p", (bar.value / 10) + "%");
      if (isFinite(d)) time.textContent = clock(bar.value / 1000 * d) + " / " + clock(d);
    });
    bar.addEventListener("change", function () {
      var d = a.duration;
      dragging = false;
      if (isFinite(d)) a.currentTime = bar.value / 1000 * d;
    });
  });
})();
