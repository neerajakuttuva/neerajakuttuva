/* Small helpers. Everything on the page also works without this file. Visitor statistics live in count.js. */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var data = $("#i18n"), T = data ? JSON.parse(data.textContent) : {};
  var keep = function (v) { try { localStorage.setItem("tlw-lang", v); } catch (e) { /* private window */ } };
  try { localStorage.removeItem("tlw-theme"); } catch (e) { /* left over from an earlier version of the site */ }

  /* ---- language: remember what she chose ---- */
  $$("[data-set-lang]").forEach(function (a) { a.addEventListener("click", function () { keep(a.getAttribute("data-set-lang")); }); });

  /* ---- legal pages hold both languages ---- */
  var show = function (l) {
    root.setAttribute("data-show", l); root.lang = l;
    var t = $(".t-" + l + "[data-title]"); if (t) document.title = t.getAttribute("data-title");
    $$("[data-show-lang]").forEach(function (a) { if (a.getAttribute("data-show-lang") === l) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  };
  if ($("[data-show-lang]")) {
    show(root.getAttribute("data-show") || "en");
    $$("[data-show-lang]").forEach(function (a) {
      a.addEventListener("click", function (e) { var l = a.getAttribute("data-show-lang"); e.preventDefault(); keep(l); show(l); history.replaceState(null, "", "#" + l); });
    });
    window.addEventListener("hashchange", function () { var l = location.hash.slice(1); if (l === "de" || l === "en") show(l); });
  }

  /* ---- menu on phones ---- */
  var burger = $(".burger"), nav = $("#nav");
  if (burger) {
    var menu = function (open) {
      nav.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", burger.getAttribute(open ? "data-close" : "data-open"));
    };
    burger.addEventListener("click", function () { menu(burger.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) menu(false); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".top")) menu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { menu(false); burger.focus(); } });
  }

  /* ---- booking bar on phones: not beside the first buttons, the booking section or the footer ---- */
  var bar = $("#bar-book");
  if (bar && "IntersectionObserver" in window) {
    var seen = { hero: true };
    bar.hidden = false;
    var look = new IntersectionObserver(function (list) {
      list.forEach(function (e) { seen[e.target.getAttribute("data-zone")] = e.isIntersecting; });
      bar.classList.toggle("on", !seen.hero && !seen.book && !seen.foot);
    }, { rootMargin: "-66px 0px 0px 0px" });
    [["hero", $(".hero .acts")], ["book", $("#contact")], ["foot", $(".foot")]].forEach(function (z) { if (z[1]) { z[1].setAttribute("data-zone", z[0]); look.observe(z[1]); } });
  }

  /* ---- the message: ready to send, easy to change ----
     Tapped details add their own sentence and take it back again. Whatever the visitor types stays. */
  var box = $("#msg"), form = $(".ask");
  if (box && form && T.message) {
    var M = T.message, chips = $$("input", form), sends = $$("[data-send]"), FEEDING = ["pain", "latch", "supply", "cluster", "check"];
    var address = $("#send-mail").getAttribute("href").split("?")[0], added = [], edited = false, own = {};
    var hush, say = function (t, brief) {
      clearTimeout(hush);
      $$(".status").forEach(function (p) { p.textContent = t; });
      if (brief) hush = setTimeout(function () { say(""); }, 3500);
    };
    var chip = function (id) { return document.getElementById(id); };
    var sentences = function () {                                  // [{k: detail, x: its sentence}]
      var words = chip("topic-partner").checked ? M.partner : M.me;
      var on = chips.filter(function (c) { return c.checked && c.value !== "partner"; }).map(function (c) { return { k: c.value, x: words[c.value] }; });
      return words.partner ? [{ k: "partner", x: words.partner }].concat(on) : on;
    };
    // the draft stays in this tab, so a reload or a slip onto the language switch loses nothing. Closing the tab deletes it.
    var draft = {
      get: function () { try { return JSON.parse(sessionStorage.getItem("tlw-draft")); } catch (e) { return null; } },
      set: function () {
        var on = chips.filter(function (c) { return c.checked; }).map(function (c) { return c.id; });
        try {
          if (edited || on.length) sessionStorage.setItem("tlw-draft", JSON.stringify({ t: box.value, e: edited, c: on, a: added, o: own, h: M.hello, q: M.ask }));
          else sessionStorage.removeItem("tlw-draft");
        } catch (e) { /* private window */ }
      }
    };
    var grow = function () { box.style.height = "auto"; box.style.height = box.scrollHeight + 4 + "px"; };
    var link = function () {
      var href = address + "?subject=" + encodeURIComponent(M.subject) + "&body=" + encodeURIComponent(box.value.replace(/\r?\n/g, "\r\n"));
      sends.forEach(function (a) { if (a.getAttribute("data-send") === "mail") a.href = href; });
      say("");
      grow();
      draft.set();
    };
    var put = function (t, x) {      // before the closing question, or after the first sentence if she has removed it
      var at = t.lastIndexOf(M.ask), first = /^[\s\S]*?[.!?](?=\s|$)/.exec(t);
      if (at > -1) return t.slice(0, at).replace(/\s+$/, "") + " " + x + "\n" + t.slice(at);
      return first ? first[0] + " " + x + t.slice(first[0].length) : t.replace(/\s+$/, "") + " " + x;
    };
    var fill = function () {
      var next = sentences();
      if (!edited) {
        box.value = [M.hello, next.map(function (n) { return n.x; }).join(" "), M.ask].filter(Boolean).join("\n");
      } else {
        var t = box.value, has = function (list, k) { return list.filter(function (n) { return n.k === k; })[0]; };
        added.forEach(function (old) {                              // gone, or now said for the partner or in the other language: in the same place
          var now = has(next, old.k);
          if (!now || now.x !== old.x) t = t.replace(old.x, function () { return now ? now.x : ""; });
        });
        next.forEach(function (n) { if (!has(added, n.k) && !own[n.k] && t.indexOf(n.x) < 0) t = put(t, n.x); });
        box.value = t.replace(/ {2,}/g, " ").replace(/ ?\n ?/g, "\n").trim();
      }
      added = next;
      link();
    };
    var tidy = function (c) {
      var group = c && c.closest("[data-one]");
      if (group && c.checked) $$("input", group).forEach(function (o) { if (o !== c) o.checked = false; });      // one age, one place, one language
      var pregnant = chip("topic-pregnant").checked;                                                              // no baby yet: no age, no feeding trouble
      $(".q-age").hidden = pregnant;
      if (pregnant) $$(".q-age input").forEach(function (o) { o.checked = false; });
      FEEDING.forEach(function (k) {
        var o = chip("topic-" + k);
        o.hidden = o.nextElementSibling.hidden = pregnant;
        if (pregnant) o.checked = false;
      });
    };
    form.addEventListener("change", function (e) {
      var c = e.target, label = $('label[for="' + c.id + '"]', form), before = label.getBoundingClientRect().top;
      var line = c.checked ? null : added.filter(function (n) { return n.k === c.value; })[0];
      tidy(c); fill();
      if (c.checked) line = added.filter(function (n) { return n.k === c.value; })[0];
      var jump = label.getBoundingClientRect().top - before;      // the message may have grown a line: keep the tapped detail under the thumb
      if (Math.abs(jump) > 1) window.scrollBy({ top: jump, behavior: "instant" });
      if (line && box.getBoundingClientRect().bottom < 120) say((c.checked ? T.added : T.removed).replace("{text}", line.x), true);      // the message is out of sight: say what happened to it
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    // while the keyboard is up it needs the room: the bar steps aside, and comes back even if the cursor stays in the text (Android)
    var view = window.visualViewport, full = 0;
    var keyboard = function () { full = Math.max(full, view.height); root.classList.toggle("typing", document.activeElement === box && view.height < full * 0.8); };
    if (view) {
      full = view.height;
      view.addEventListener("resize", keyboard); box.addEventListener("focus", keyboard); box.addEventListener("blur", keyboard);
      window.addEventListener("orientationchange", function () { full = 0; });
    }
    box.addEventListener("input", function () {
      edited = true;
      added.forEach(function (n) { if (box.value.indexOf(n.x) < 0) own[n.k] = true; });      // she has put this in her own words: never add it again
      link();
    });
    window.addEventListener("resize", grow);
    sends.forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (!box.value.trim()) { e.preventDefault(); say(T.empty); return; }
        var mail = a.getAttribute("data-send") === "mail", done = mail ? T.mail_copied : T.copied;
        if (copyNow(box.value)) { say(done); return; }                                                           // the link opens the chat or the email app
        if (mail) { say(T.mail_hint); return; }                                                                 // the email carries the text anyway
        e.preventDefault();                                                                                     // stay here until the text is safely copied
        later(function () { say(done); location.href = a.href; });
      });
    });
    var later = function (then) {                                                                               // the newer way to copy, or the text marked for copying by hand
      var stuck = function () { say(T.copy_failed); box.focus(); box.setSelectionRange(0, box.value.length); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(then, stuck);
      else stuck();
    };
    var kept = draft.get();
    if (kept && kept.t && kept.t.trim()) {
      kept.c.forEach(function (id) { var c = chip(id); if (c) c.checked = true; });
      if (kept.e) { edited = true; added = kept.a; own = kept.o; box.value = kept.t.replace(kept.h, function () { return M.hello; }).replace(kept.q, function () { return M.ask; }); }
    }
    tidy(); fill();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(grow);
  }

  function copyNow(value) {
    var ok = false, tmp = document.createElement("textarea");
    tmp.value = value; tmp.setAttribute("readonly", ""); tmp.className = "vh";
    document.body.appendChild(tmp); tmp.select(); tmp.setSelectionRange(0, value.length);
    try { ok = document.execCommand("copy"); } catch (e) { /* fall through */ }
    tmp.remove();
    return ok;
  }
  function copy(value, done) {
    var ok = copyNow(value);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () { done(true); }, function () { done(ok); });
    } else { done(ok); }
  }

  /* ---- the pen starts drawing once the picture is on the screen ---- */
  var art = $(".art");
  if (art) {
    var draw = function () { art.classList.add("drawn"); };
    if (!("IntersectionObserver" in window)) draw();
    else new IntersectionObserver(function (list, me) { if (list[list.length - 1].isIntersecting) { draw(); me.disconnect(); } }, { threshold: 0.3 }).observe(art);
  }

  /* ---- her photo: no right-click or long-press saving ---- */
  $$("[data-keep]").forEach(function (i) { ["contextmenu", "dragstart"].forEach(function (n) { i.addEventListener(n, function (e) { e.preventDefault(); }); }); });
})();
