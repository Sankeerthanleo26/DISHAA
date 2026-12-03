"use strict";
// Landing page behaviour. The chat screen is being redesigned, so this only handles reduced motion
// for the flat SVG fallback. The 3D scene (assets/scene.min.js) handles its own reduced-motion case.
(function () {
  var hero = document.getElementById("hero");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (hero && reduced && hero.pauseAnimations) {
    hero.pauseAnimations();
    hero.setCurrentTime(100);
  }
})();
