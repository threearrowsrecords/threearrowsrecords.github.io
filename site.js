// Three Arrows Records — tiny toggle script. No tracking, no network calls.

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
