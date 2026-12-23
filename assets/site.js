/* Small helpers. Everything on the page also works without this file. Visitor statistics live in count.js. */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.add("js");
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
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
