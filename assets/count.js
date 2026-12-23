/* Visitor statistics without cookies: see the privacy policy, "Visitor statistics".
   Sends only: which page, a rough source, and that something was used. Never which feeding topic was opened,
   never who called for help, never a word of the message. Nothing about the device is read or stored.
   "Do not count my visits" (privacy policy page) switches this off for good. */
(function () {
  "use strict";
  var me = document.currentScript, to = me.getAttribute("data-to"), OFF = "tlw-nocount";
  var off = function () { try { return localStorage.getItem(OFF) === "1"; } catch (e) { return false; } };

  /* ---- the switch on the privacy policy page ---- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-count-switch]"), function (b) {
    var say = function () { b.textContent = b.getAttribute(off() ? "data-on" : "data-off"); b.nextElementSibling.textContent = off() ? b.getAttribute("data-is-off") : ""; };
    b.hidden = false; say();
    b.addEventListener("click", function () {
      try { if (off()) localStorage.removeItem(OFF); else localStorage.setItem(OFF, "1"); } catch (e) { b.nextElementSibling.textContent = b.getAttribute("data-failed"); return; }
      say();
    });
  });

  /* ---- counting: only the real site, only the two home pages, only people, only if they do not object ---- */
  var page = me.getAttribute("data-page"), from = "";
  if (!page || location.hostname !== me.getAttribute("data-host") || window.tlwLeaving || off() || navigator.globalPrivacyControl || navigator.doNotTrack === "1" || navigator.webdriver) return;
  var hit = function (what, title, event) {
    var q = "?p=" + encodeURIComponent(what) + "&t=" + encodeURIComponent(title) + (event ? "&e=true" : from ? "&r=" + encodeURIComponent(from) : "") + "&rnd=" + Math.random().toString(36).slice(2, 8);
    try { fetch(to + q, { mode: "no-cors", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" }).catch(function () {}); } catch (e) { /* never disturbs the page */ }
  };
  // where from: a link like thelactationway.com/?from=instagram, or the name of the site she came from. Never the full address.
  var tag = /[?&]from=([a-z0-9.-]{1,40})(?:&|$)/i.exec(location.search);
  if (tag) {
    from = tag[1].toLowerCase();
    try { history.replaceState(history.state, "", location.pathname + location.hash); } catch (e) { /* the address stays as it is */ }
  } else {
    try { from = new URL(document.referrer).hostname; } catch (e) { from = ""; }
    if (from === location.hostname) from = "";
  }
  if (from.indexOf(".") > 0) from = "https://" + from;      // a website, so all of Google's addresses end up under "Google"
  hit(page, page === "/de/" ? "Home page, German" : "Home page, English");

  var done = {}, did = function (name) { if (!done[name]) { done[name] = true; hit(name, "", true); } };      // each action once per visit to the page
  var on = function (sel, name) { document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(sel)) did(name); }); };
  on(".say button", "Help: opened an answer");
  on(".chart label", "First week: tapped a day");
  on('a[href="#contact"], a[href="#message"]', "Booking: tapped Book a consult");
  on('[data-send="ig"]', "Booking: tapped Copy and open Instagram");
  on('[data-send="mail"]', "Booking: tapped Send by email");
  on("#copy-msg", "Booking: copied the message");
  on('a[href$=".pdf"]', "Guide: opened");
  on("#share", "Guide: shared");
  on('a[href*="instagram.com/the_lactation_way"]', "Link: Instagram profile");
  on('a[href*="whatsapp.com/channel"]', "Link: WhatsApp channel");
  on("[data-set-lang]", "Switched the language");

  /* ---- which parts are read: a part counts after two seconds on the screen, so jumping past does not ---- */
  if (!("IntersectionObserver" in window)) return;
  var parts = { "first-week": "Read: First week", about: "Read: About Neeraja", contact: "Read: Book a consult", resources: "Read: Free resources", faq: "Read: Questions" }, wait = {};
  var look = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      var id = e.target.id;
      clearTimeout(wait[id]);
      if (e.isIntersecting) wait[id] = setTimeout(function () { did(parts[id]); look.unobserve(e.target); }, 2000);
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  Object.keys(parts).forEach(function (id) { var el = document.getElementById(id); if (el) look.observe(el); });
})();
