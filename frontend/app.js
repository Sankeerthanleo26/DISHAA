"use strict";
// Landing page behaviour.
// Get started: the three tiles shoot down and out, then the two sign-in options (email, Google) take the button's place.
// Sign-in itself is not connected yet (see the open decision in docs/DESIGN.md); these handlers only validate and report.
(function () {
  var hero = document.getElementById("hero");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (hero && reduced && hero.pauseAnimations) {
    hero.pauseAnimations();
    hero.setCurrentTime(100);
  }

  var start = document.getElementById("start");
  var tiles = document.querySelector(".tiles");
  var auth = document.getElementById("auth");
  var email = document.getElementById("email");
  var msg = document.getElementById("auth-msg");
  var form = document.getElementById("email-form");
  var back = document.getElementById("back");
  var tilesTimer;

  start.addEventListener("click", function (e) {
    e.preventDefault();
    document.body.classList.add("auth-open");
    start.hidden = true;
    auth.hidden = false;
    back.hidden = false;
    setTimeout(function () { email.focus(); }, 350);
    // Remove the tiles from the layout once they have left the screen.
    tilesTimer = setTimeout(function () { tiles.hidden = true; }, reduced ? 0 : 900);
  });

  // Back arrow: return to the Get started screen. The tiles come back up from the bottom.
  back.addEventListener("click", function () {
    clearTimeout(tilesTimer);
    auth.hidden = true;
    back.hidden = true;
    msg.textContent = "";
    email.value = "";
    tiles.hidden = false;
    start.hidden = false;
    // Next frame, so the tiles animate back instead of jumping.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { document.body.classList.remove("auth-open"); });
    });
    start.focus();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      msg.textContent = "Enter a valid email address.";
      email.focus();
      return;
    }
    msg.textContent = "Email sign-in is not connected yet.";
  });

  document.getElementById("google").addEventListener("click", function () {
    msg.textContent = "Google sign-in is not connected yet.";
  });
})();
