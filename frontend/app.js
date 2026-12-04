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
    openChat();
  });

  document.getElementById("google").addEventListener("click", function () {
    openChat();
  });

  // ---- Chat screen (design draft: sign-in and answers are not connected yet) ----
  var content = document.querySelector(".content");
  var chat = document.getElementById("chat");
  var msgs = document.getElementById("msgs");
  var thinking = document.getElementById("thinking");
  var pipe = document.getElementById("pipe");
  var pipeOpen = document.getElementById("pipe-open");
  var askForm = document.getElementById("ask-form");
  var query = document.getElementById("query");
  var wide = window.matchMedia("(min-width: 900px)");
  var seeded = false, busy = false, intake = -1;
  var intakeQs = ["Which country are you from?", "Which country do you want to study in?", "What do you plan to study? (degree level and field)"];

  function say(text, who) {
    var p = document.createElement("p");
    p.className = "msg " + who;
    p.textContent = text;
    msgs.appendChild(p);
    msgs.scrollTop = msgs.scrollHeight;
    return p;
  }
  function setPipe(open) {
    pipe.hidden = !open;
    chat.classList.toggle("pipe-closed", !open);
    pipeOpen.setAttribute("aria-expanded", open ? "true" : "false");
  }
  function setBusy(b, text) {
    busy = b;
    thinking.hidden = !b;
    document.getElementById("logo").hidden = b;
    try { window.DishaaPipeline.setBusy(b, text); } catch (err) { /* diagram is optional */ }
  }

  var pipeReady = false;
  function openChat() {
    try { openChatInner(); } catch (err) {
      try { console.error(err); } catch (e) { /* ignore */ }
      chat.hidden = false;
      content.hidden = true;
    }
  }
  function openChatInner() {
    if (!pipeReady) {
      pipeReady = true;
      try { window.DishaaPipeline.init(document.getElementById("diagram")); } catch (err) { /* the chat still works without the diagram */ }
    }
    content.hidden = true;
    back.hidden = true;
    chat.hidden = false;
    if (window.DISHAA_SCENE) window.DISHAA_SCENE.setChat(true);
    setPipe(wide.matches);
    try { window.DishaaPipeline.start(); } catch (err) { /* diagram is optional */ }
    if (!seeded) {
      seeded = true;
      say("Can I ask you a few questions about you?", "bot");
      var chips = document.createElement("div");
      chips.className = "chips";
      chips.innerHTML = '<button class="chip" type="button" data-a="yes">Yes</button><button class="chip" type="button" data-a="no">No</button>';
      msgs.appendChild(chips);
      chips.addEventListener("click", function (e) {
        var b = e.target.closest(".chip");
        if (!b) return;
        chips.setAttribute("data-done", "");
        say(b.textContent, "user");
        if (b.getAttribute("data-a") === "yes") { intake = 0; say(intakeQs[0], "bot"); query.focus(); }
        else say("No problem. I'll answer general questions without tailoring them to you.", "bot");
      });
    }
  }
  function closeChat() {
    chat.hidden = true;
    content.hidden = false;
    back.hidden = false;
    try { window.DishaaPipeline.stop(); } catch (err) { /* ignore */ }
    if (window.DISHAA_SCENE) window.DISHAA_SCENE.setChat(false);
  }

  document.getElementById("chat-back").addEventListener("click", closeChat);
  pipeOpen.addEventListener("click", function () { setPipe(pipe.hidden); });
  document.getElementById("pipe-close").addEventListener("click", function () { setPipe(false); });

  askForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = query.value.trim();
    if (!text || busy) return;
    query.value = "";
    say(text, "user");
    if (intake >= 0) {
      intake += 1;
      if (intake < intakeQs.length) { say(intakeQs[intake], "bot"); return; }
      intake = -1;
      say("Thanks. Ask me anything about your student pathway.", "bot");
      return;
    }
    setBusy(true, text);
    setTimeout(function () {
      setBusy(false);
      say("This is a design draft, so answers are not connected yet.", "bot");
    }, 6600);
  });
})();
