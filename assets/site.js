/* The Lactation Way: small helpers for the page.
   Nothing here sends data anywhere. The message is put together in the visitor's own browser. */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js", "ready");
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var data = $("#i18n");
  var T = data ? JSON.parse(data.textContent) : {};
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private window */ } }
  };
  var stay = function () {};      // keeps the header in place during a jump, see below

  /* ---- header: menu and background ---- */
  var top = $(".top"), burger = $(".burger");
  if (top) {
    // on phones the header steps aside while you read down and comes back as soon as you scroll up
    var small = window.matchMedia("(max-width: 899px)"), last = window.scrollY, hold = 0;
    var away = function () {
      var y = Math.max(0, window.scrollY), step = y - last;
      top.classList.toggle("away", y > 24);
      if (Math.abs(step) < 6) return;
      last = y;
      top.classList.toggle("tucked", small.matches && step > 0 && y > 160 && Date.now() > hold && !top.classList.contains("open"));
    };
    window.addEventListener("scroll", away, { passive: true });
    stay = function () { hold = Date.now() + 1600; top.classList.remove("tucked"); };      // a jump places its target right under the header
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest('a[href^="#"]')) stay(); });
    away();
  }
  if (burger) {
    var setMenu = function (open) {
      top.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", burger.getAttribute(open ? "data-close" : "data-open"));
    };
    burger.addEventListener("click", function () { setMenu(!top.classList.contains("open")); });
    $$("#nav a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && top.classList.contains("open")) { setMenu(false); burger.focus(); }
    });
    document.addEventListener("click", function (e) { if (!top.contains(e.target)) setMenu(false); });
  }

  /* ---- inside Instagram's own browser some things work differently: show the hints for it ---- */
  if (/Instagram/i.test(navigator.userAgent)) root.classList.add("from-ig");

  /* ---- language: remember the choice ---- */
  $$("[data-set-lang]").forEach(function (a) {
    a.addEventListener("click", function () {
      store.set("tlw-lang", a.getAttribute("data-set-lang"));
      if (location.hash) a.hash = location.hash;
    });
  });

  /* ---- legal pages and 404 hold both languages in one file ---- */
  var shows = $$("[data-show-lang]");
  if (shows.length) {
    var show = function (l) {
      root.setAttribute("data-show", l); root.lang = l;
      shows.forEach(function (a) { if (a.getAttribute("data-show-lang") === l) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      var t = $("[data-title].t-" + l);
      if (t) document.title = t.getAttribute("data-title");
    };
    shows.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var l = a.getAttribute("data-show-lang");
        show(l); store.set("tlw-lang", l);
        try { history.replaceState(null, "", "#" + l); } catch (x) { /* fine without */ }
      });
    });
    show(root.getAttribute("data-show") === "de" ? "de" : "en");
  }

  /* ---- dim the page for night feeds ---- */
  var prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
  var isDim = function () { var t = root.getAttribute("data-theme"); return t ? t === "dark" : prefersDark.matches; };
  var showDim = function () {
    var on = isDim(), meta = $('meta[name="theme-color"]');
    $$("[data-dim]").forEach(function (b) { b.setAttribute("aria-pressed", String(on)); });
    $$("[data-dim-label]").forEach(function (l) { l.textContent = on ? T.bright : T.dim; });
    if (meta) meta.setAttribute("content", on ? "#261124" : "#d7eb91");
    var offer = $("[data-dim-on]");
    if (offer) offer.hidden = on;
  };
  var setDim = function (on) { root.setAttribute("data-theme", on ? "dark" : "light"); store.set("tlw-theme", on ? "dark" : "light"); showDim(); };
  $$("[data-dim]").forEach(function (b) { b.addEventListener("click", function () { setDim(!isDim()); }); });
  var offer = $("[data-dim-on]");
  if (offer) offer.addEventListener("click", function () { setDim(true); });
  if (prefersDark.addEventListener) prefersDark.addEventListener("change", showDim);
  showDim();

  /* ---- between 10 p.m. and 6 a.m. the page says hello ---- */
  var night = $(".night");
  if (night) {
    var tick = function () {
      var now = new Date(), h = now.getHours(), two = function (n) { return (n < 10 ? "0" : "") + n; };
      night.hidden = !(h >= 22 || h < 6);
      $("span", night).textContent = night.getAttribute("data-text").replace("{time}", two(h) + ":" + two(now.getMinutes()));
    };
    tick();
    setInterval(tick, 20000);
  }

  /* ---- "What's going on right now?" ---- */
  var says = $$(".say button"), wide = window.matchMedia("(min-width: 900px)");
  if (says.length) {
    var panelOf = function (b) { return document.getElementById(b.getAttribute("aria-controls")); };
    var set = function (b, on) { b.setAttribute("aria-expanded", String(on)); panelOf(b).hidden = !on; };
    var openOnly = function (b) {
      var before = b.getBoundingClientRect().top;
      says.forEach(function (o) { set(o, o === b); });
      var jump = b.getBoundingClientRect().top - before;          // a panel above may have closed: keep the tapped line under the thumb
      if (Math.abs(jump) > 1) window.scrollBy({ top: jump, behavior: "instant" });
    };
    var lift = function (b) {                                       // phones: the tapped line glides up under the header, so its answer is on the screen
      var way = b.getBoundingClientRect().top - top.getBoundingClientRect().height;
      if (!wide.matches && way > 1) { stay(); window.scrollBy({ top: way }); }
    };
    says.forEach(function (b) {
      set(b, false);
      b.addEventListener("click", function () {
        var open = b.getAttribute("aria-expanded") === "true";
        if (!open) { openOnly(b); lift(b); } else if (!wide.matches) set(b, false);
      });
    });
    var ensure = function () {
      if (wide.matches && !says.some(function (b) { return b.getAttribute("aria-expanded") === "true"; })) set(says[0], true);
    };
    if (wide.addEventListener) wide.addEventListener("change", ensure);
    ensure();
    var openLinked = function (hash) {
      var b = hash.indexOf("#help-") === 0 && document.getElementById("say-" + hash.slice(6));
      if (b) { openOnly(b); b.scrollIntoView(); b.focus({ preventScroll: true }); }
      return !!b;
    };
    openLinked(location.hash);
    $$('a[href^="#help-"]').forEach(function (a) {
      a.addEventListener("click", function (e) { if (openLinked(a.getAttribute("href"))) e.preventDefault(); });
    });
  }

  /* ---- the message: ready to send, easy to change ----
     Tapped details add their own sentence and take it back again. Whatever the visitor types stays. */
  var box = $("#msg"), form = $(".ask"), choose = function () {};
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
    choose = function (k) {
      if (FEEDING.indexOf(k) > -1) chip("topic-pregnant").checked = false;
      chip("topic-" + k).checked = true;
      tidy(); fill();
    };
    $$("[data-topic]").forEach(function (a) { a.addEventListener("click", function () { choose(a.getAttribute("data-topic")); }); });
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
    $("#copy-msg").addEventListener("click", function () {
      if (!box.value.trim()) { say(T.empty); return; }
      var done = function () { say(T.copied); };
      if (copyNow(box.value)) done(); else later(done);
    });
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

  /* ---- share the guide ---- */
  var share = $("#share");
  if (share) {
    var label = share.textContent;
    share.addEventListener("click", function () {
      var url = share.getAttribute("data-url"), title = share.getAttribute("data-title");
      var copyLink = function () {
        copy(url, function (ok) {
          share.textContent = ok ? share.getAttribute("data-done") : url;
          setTimeout(function () { share.textContent = label; }, 2600);
        });
      };
      if (!navigator.share) { copyLink(); return; }
      navigator.share({ title: title, url: url }).catch(function (e) { if (!e || e.name !== "AbortError") copyLink(); });   // closing the sheet is fine, anything else falls back
    });
  }

  /* ---- open where there is room, one tap away on phones ---- */
  if (window.matchMedia("(min-width: 761px)").matches) $$(".qa details").forEach(function (d) { d.open = true; });
  var folds = $$(".fold"), room = window.matchMedia("(min-width: 900px)");
  var unfold = function () { folds.forEach(function (d) { d.open = room.matches; }); };
  if (room.matches) unfold();
  if (room.addEventListener) room.addEventListener("change", unfold);
  $$("summary", document).forEach(function (s) {
    s.addEventListener("click", function () {
      var d = s.parentNode;
      if (d.classList.contains("day-text")) { var open = !d.open; $$(".day-text").forEach(function (o) { if (o !== d) o.open = open; }); }      // same choice for every day
    });
  });
  var goal = location.hash && document.getElementById(location.hash.slice(1));
  if (goal && goal.tagName === "DETAILS") goal.open = true;

  /* ---- within reach of the thumb: medical help and booking. In the medical part the two numbers to call,
     while the message is being written the send buttons. A bar steps aside while its own buttons are on the screen. ---- */
  var bars = { book: $("#bar-book"), call: $("#bar-call"), send: $("#bar-send") };
  if (bars.book && "IntersectionObserver" in window) {
    var seen = { hero: true }, zones = { help: $("#services"), urgent: $("#urgent"), dial1: $(".call .dial"), dial2: $(".today .dial"), book: $("#contact"), write: $(".composer"), send: $(".send-acts"), foot: $(".foot") };
    bars.book.hidden = bars.call.hidden = bars.send.hidden = false;
    var show = function () {
      bars.book.classList.toggle("on", !seen.hero && !seen.urgent && !seen.book && !seen.foot);
      bars.call.classList.toggle("on", !!seen.urgent && !seen.dial1 && !seen.dial2);
      bars.send.classList.toggle("on", !!seen.write && !seen.send && !seen.urgent);
    };
    var toBook = $(".go-book", bars.book);
    toBook.addEventListener("click", function () {                  // while an answer is open, its topic goes into the message
      var open = seen.help && says.filter(function (b) { return b.getAttribute("aria-expanded") === "true"; })[0];
      if (open) choose(open.id.slice(4));
      toBook.hash = open ? "#message" : "#contact";
    });
    var watch = new IntersectionObserver(function (list) {
      list.forEach(function (e) { seen[e.target.getAttribute("data-zone")] = e.isIntersecting; });
      show();
    }, { rootMargin: "-90px 0px -90px 0px" });
    Object.keys(zones).forEach(function (k) { if (zones[k]) { zones[k].setAttribute("data-zone", k); watch.observe(zones[k]); } });
    // the first buttons count as "still there" until they have left through the top, however fast or far the page jumps
    new IntersectionObserver(function (list) { seen.hero = list[list.length - 1].isIntersecting; show(); }, { rootMargin: "-70px 0px 200000px 0px" }).observe($(".hero .acts"));
    // while a medical box is on screen, medical help is the louder of the two buttons. Both keep their places.
    var alerts = [], look = new IntersectionObserver(function (list) {
      list.forEach(function (e) { var i = alerts.indexOf(e.target); if (e.isIntersecting && i < 0) alerts.push(e.target); if (!e.isIntersecting && i > -1) alerts.splice(i, 1); });
      bars.book.classList.toggle("alert", alerts.length > 0);
    }, { rootMargin: "-70px 0px -84px 0px" });
    $$(".k-today, .triage").forEach(function (el) { look.observe(el); });
  }

  /* ---- the pen waits until the drawing is on the screen ---- */
  var art = $(".art");
  if (art) {
    var draw = function () { art.classList.add("drawn"); };
    if (!("IntersectionObserver" in window) || window.matchMedia("(min-width: 821px)").matches) draw();      // beside the headline it starts at once
    else new IntersectionObserver(function (list, me) { if (list[list.length - 1].isIntersecting) { draw(); me.disconnect(); } }, { threshold: 0.45 }).observe(art);
  }

  /* ---- her photo: no right-click or long-press saving ---- */
  $$("[data-keep]").forEach(function (img) {
    var stop = function (e) { e.preventDefault(); };
    [img, img.parentNode].forEach(function (el) {
      el.addEventListener("dragstart", stop);
      el.addEventListener("contextmenu", function (e) {
        var r = img.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) e.preventDefault();
      });
    });
  });
})();
