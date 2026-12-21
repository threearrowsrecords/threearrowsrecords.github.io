// Three Arrows — tiny toggle script. No tracking, no network calls.

// Label tree: each .node button opens/closes the <ul> right after it.
document.querySelectorAll(".node").forEach(function (btn) {
  btn.addEventListener("click", function () {
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", open ? "false" : "true");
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
