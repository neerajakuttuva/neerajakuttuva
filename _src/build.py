#!/usr/bin/env python3
"""Builds thelactationway.com.

    pip install jinja2 pyyaml
    python3 _src/build.py

Words live in _src/content/*.yaml, page structure in _src/templates, looks in assets/site.css,
behaviour in assets/site.js. Running this writes index.html, de/index.html, the legal pages,
404.html, sitemap.xml, site.webmanifest and llms.txt. Never edit those by hand: the next build replaces them.

    python3 _src/build.py --out DIR --preview     a copy for previews: relative links, no redirect
"""
import argparse, base64, datetime, hashlib, json, pathlib, re, shutil
import yaml
from jinja2 import Environment, FileSystemLoader, select_autoescape
from markupsafe import Markup

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent
SITE = "https://thelactationway.com/"
EMAIL = "neerajakuttuva@gmail.com"
HANDLE = "@the_lactation_way"
STATS = "https://thelactationway.goatcounter.com"      # visitor statistics, read by assets/count.js
PUBLIC = ["en", "de"]            # languages that are linked and shown to search engines
DRAFTS = ["ta"]                  # built if the file exists, but unlinked and hidden from search engines
QUOTES = {"en": "“”", "de": "„“", "ta": "“”"}

# Neeraja's nappy table (guide, page 10): at least this many in 24 hours
NAPPIES = [dict(wet=w, dirty=d, poo=p) for w, d, p in [
    (1, 1, "dark"), (2, 1, "dark"), (3, 2, "green"), (4, 2, "green"), (6, 2, "yellow"), (6, 2, "yellow"), (6, 2, "yellow")]]
assert len({n["wet"] for n in NAPPIES[4:]}) == 1, "the short table in the answers says one number for day 5 and later"

ap = argparse.ArgumentParser()
ap.add_argument("--out", default=str(ROOT))
ap.add_argument("--preview", action="store_true")
args = ap.parse_args()
OUT = pathlib.Path(args.out).resolve()

env = Environment(loader=FileSystemLoader(SRC / "templates"), autoescape=select_autoescape(["j2", "html"]), trim_blocks=True, lstrip_blocks=True)


def stamp(*names):
    h = hashlib.sha256()
    for n in names:
        h.update((ROOT / n).read_bytes())
    return h.hexdigest()[:8]


def typeset(v, lang):
    """Straight quotes in the content files become real ones on the page. HTML tags are left alone."""
    if isinstance(v, dict):
        return {k: typeset(x, lang) for k, x in v.items()}
    if isinstance(v, list):
        return [typeset(x, lang) for x in v]
    if not isinstance(v, str):
        return v
    v = re.sub(r"(\d) (°C|%|€)", "\\1\u00a0\\2", v)      # a number never loses its unit at the end of a line
    o, q = QUOTES[lang]
    bits = re.split(r"(<[^>]+>)", v)
    return "".join(b if b.startswith("<") else re.sub(r'"([^"]*)"', o + r"\1" + q, b).replace("'", "\u2019") for b in bits)


def load(lang):
    c = typeset(yaml.safe_load((SRC / "content" / f"{lang}.yaml").read_text("utf-8")), lang)
    c["quote_open"], c["quote_close"] = QUOTES[lang]
    c["hero"]["intro"] = Markup(c["hero"]["intro"])
    c["week"]["source"] = Markup(c["week"]["source"])
    c["book"]["stuck"] = Markup(c["book"]["stuck"].replace("{handle}", f'<b class="sel">{HANDLE}</b>').replace("{email}", f'<b class="sel">{EMAIL}</b>'))
    c["urgent"]["jaundice"] = Markup(c["urgent"]["jaundice"])
    return c


def count(line, n):
    return line[0] if n == 1 else line[1].replace("{n}", str(n))


def script_json(obj):
    return Markup(json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c"))


def boot(root_page):
    # if the page's script never arrives, everything opens after a few seconds
    js = ("(function(d,e,t,l){e.className='js';setTimeout(function(){if(!/ready/.test(e.className))e.className=''},6000);"
          "try{t=localStorage.getItem('tlw-theme');l=localStorage.getItem('tlw-lang')}catch(x){}"
          "if(t)e.setAttribute('data-theme',t);")
    if root_page and not args.preview:
        # German browsers see the German page first, unless the visitor chose English
        # (and nobody is forwarded after pressing "back")
        js += ("try{if(performance.getEntriesByType('navigation')[0].type==='back_forward')l='en'}catch(x){}"
               "if(!l&&d.referrer.indexOf(location.origin)!==0&&/^de\\b/i.test(navigator.language||''))l='de';"
               "if(l==='de'&&location.protocol.indexOf('http')===0){var q=location.search;"
               "if(!q&&d.referrer&&d.referrer.indexOf(location.origin)!==0)try{q='?from='+new URL(d.referrer).hostname}catch(x){}"
               "window.tlwLeaving=1;location.replace('/de/'+q+location.hash)}")
    return js + "})(document,document.documentElement)"


def csp(*inline):
    if args.preview:
        return None
    hashes = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'" for s in inline)
    return ("default-src 'none'; script-src 'self' " + hashes + "; style-src 'self'; img-src 'self' data:; "
            "font-src 'self'; connect-src 'self' " + STATS + "; manifest-src 'self'; base-uri 'none'; form-action 'none'")


def structured_data(c):
    url = SITE + c["path"]
    person = {"@type": "Person", "@id": SITE + "#neeraja", "name": "Neeraja Kuttuva Yathish Kumar", "jobTitle": c["ui"]["tagline"], "url": SITE,
              "image": SITE + "assets/img/neeraja.webp", "knowsLanguage": ["en", "ta", "saz", "de"],
              "hasCredential": {"@type": "EducationalOccupationalCredential", "name": "Certified Advanced Lactation Enabler (CALE)",
                                "recognizedBy": {"@type": "Organization", "name": "Breastfeeding Support for Indian Mothers"}},
              "sameAs": ["https://www.instagram.com/the_lactation_way/"]}
    business = {"@type": "ProfessionalService", "@id": SITE + "#business", "name": "The Lactation Way", "description": c["description"], "url": SITE,
                "logo": SITE + "logo.png", "image": SITE + f"assets/img/share-{'de' if c['lang'] == 'de' else 'en'}.jpg", "email": EMAIL,
                "address": {"@type": "PostalAddress", "postalCode": "10711", "addressLocality": "Berlin", "addressCountry": "DE"},
                "areaServed": [{"@type": "City", "name": "Berlin"}, "Worldwide (online)"], "availableLanguage": ["English", "Tamil", "Sourashtra"],
                "founder": {"@id": SITE + "#neeraja"},
                "sameAs": ["https://www.instagram.com/the_lactation_way/", "https://whatsapp.com/channel/0029Vb6eatNJpe8ou2FiK43g"]}
    page = {"@type": "WebPage", "@id": url, "url": url, "name": c["title"], "inLanguage": c["lang"], "about": {"@id": SITE + "#business"}}
    faq = {"@type": "FAQPage", "@id": url + "#faq", "inLanguage": c["lang"],
           "mainEntity": [{"@type": "Question", "name": i["q"], "acceptedAnswer": {"@type": "Answer", "text": i["a"]}} for i in c["faq"]["items"]]}
    return {"@context": "https://schema.org", "@graph": [business, person, page, faq]}


def path_of(svg):
    return Markup(re.search(r' d="([^"]+)"', (ROOT / "assets/img" / svg).read_text()).group(1))


V = dict(css=stamp("assets/site.css"), js=stamp("assets/site.js"), count=stamp("assets/count.js"), icon=stamp("assets/img/favicon.svg"), face=stamp("assets/img/neeraja-face.webp"),
         portrait=stamp("assets/img/neeraja.webp"), logo=stamp("assets/img/logo.webp"), guide=stamp("assets/img/guide-page-1.webp", "assets/img/guide-page-5.webp", "assets/img/guide-page-10.webp"))
langs = {l: load(l) for l in PUBLIC + DRAFTS if (SRC / "content" / f"{l}.yaml").exists()}
strokes = json.loads((SRC / "strokes.json").read_text())


def write(rel, text):
    f = OUT / rel
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(text, "utf-8")
    print(f"{rel:24}{len(text.encode()) / 1024:7.1f} KB")


def link(frm, to):
    """Relative link between language folders, so the same files work on the live site and in a preview."""
    up = "../" if frm else ""
    if args.preview:
        return up + to + "index.html"
    return "/" + to


for code, c in langs.items():
    b = boot(c["path"] == "")
    r = "../" if c["path"] else ""
    shown = PUBLIC if code in PUBLIC else PUBLIC + [code]
    html = env.get_template("home.html.j2").render(
        c=c, r=r, site=SITE, host=SITE.split("/")[2], stats=STATS, email=EMAIL, v=V, csp=csp(b), boot=Markup(b), noindex=code in DRAFTS,
        public_langs=[dict(lang=l, path=langs[l]["path"]) for l in PUBLIC],
        switch=[dict(lang=l, name=langs[l]["name"], href=link(c["path"], langs[l]["path"])) for l in shown],
        share_lang="de" if code == "de" else "en", legal_lang="de" if code == "de" else "en", jsonld=script_json(structured_data(c)),
        jsdata=script_json(dict(message=c["book"]["message"], copied=c["book"]["copied"], copy_failed=c["book"]["copy_failed"], mail_hint=c["book"]["mail_hint"].replace("{email}", EMAIL), mail_copied=c["book"]["mail_copied"].replace("{email}", EMAIL), added=c["book"]["added"], removed=c["book"]["removed"], empty=c["book"]["empty"], dim=c["ui"]["dim_short"], bright=c["ui"]["bright_short"])),
        nappies=NAPPIES, count=count, mark=path_of("mark.svg"), mark_bold=path_of("mark-bold.svg"), strokes=strokes)
    write(c["path"] + "index.html", html)

PLAIN_BOOT = boot(False).replace("})(document,document.documentElement)",
    "var h=location.hash.slice(1);l=h==='de'||h==='en'?h:l||(/^de\\b/i.test(navigator.language||'')?'de':'en');if(l!=='de')l='en';e.setAttribute('data-show',l);e.lang=l;})(document,document.documentElement)")


def fragment(name):
    t = (SRC / "content" / name).read_text("utf-8").replace("'", "\u2019")
    return Markup(re.sub(r"(§|Art\.|Abs\.|lit\.|Nr\.|no\.) (?=[\da-z]\w*)", "\\1\u00a0", t))      # "§ 5" stays together


def plain(page, tpl, title, r="", **more):
    write(page, env.get_template(tpl).render(title=title, r=r, home=link("", ""), home_de=link("", "de/"), host=SITE.split("/")[2], stats=STATS, v=V, csp=csp(PLAIN_BOOT), boot=Markup(PLAIN_BOOT),
                                             mark_bold=path_of("mark-bold.svg"), **more))


plain("impressum.html", "legal.html.j2", "Impressum | The Lactation Way", title_de="Impressum | The Lactation Way", title_en="Legal notice | The Lactation Way",
      de=fragment("impressum.de.html"), en=fragment("impressum.en.html"))
plain("datenschutz.html", "legal.html.j2", "Datenschutz | The Lactation Way", title_de="Datenschutz | The Lactation Way", title_en="Privacy policy | The Lactation Way",
      de=fragment("datenschutz.de.html"), en=fragment("datenschutz.en.html"))
plain("404.html", "404.html.j2", "Page not found | The Lactation Way", r="" if args.preview else "/")

today = datetime.date.today().isoformat()
alt = "".join(f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{SITE}{langs[l]["path"]}"/>' for l in PUBLIC) + f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}"/>'
urls = "".join(f'\n  <url>\n    <loc>{SITE}{langs[l]["path"]}</loc>\n    <lastmod>{today}</lastmod>{alt}\n  </url>' for l in PUBLIC)
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'
      + urls + f"\n  <url>\n    <loc>{SITE}guides/first-7-days-of-breastfeeding.pdf</loc>\n    <lastmod>{today}</lastmod>\n  </url>\n</urlset>\n")
write("site.webmanifest", json.dumps({"name": "The Lactation Way", "short_name": "Lactation Way", "description": langs["en"]["share_text"], "start_url": "/", "display": "browser",
      "background_color": "#d7eb91", "theme_color": "#d7eb91", "icons": [
          {"src": "/assets/img/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/assets/img/icon-512.png", "sizes": "512x512", "type": "image/png"},
          {"src": "/assets/img/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, indent=1) + "\n")

# a plain summary for assistants and other machines that read llms.txt
e = langs["en"]
write("llms.txt", f"# The Lactation Way\n\n> {e['description']}\n\n{e['about']['cert_title']}. {e['about']['cert_text']}\n\n## Questions parents ask\n\n"
      + "\n".join(f"- {i['q']} {i['a']}" for i in e["faq"]["items"])
      + f"\n\n## Pages\n\n- [English]({SITE})\n- [Deutsch]({SITE}de/)\n- [{e['resources']['item_title']} (free guide, PDF)]({SITE}guides/first-7-days-of-breastfeeding.pdf)\n"
      + f"- [Impressum]({SITE}impressum.html)\n- [Privacy policy]({SITE}datenschutz.html)\n\n## Contact\n\n- Instagram: https://www.instagram.com/the_lactation_way/\n- Email: {EMAIL}\n\n{e['footer']['disclaimer']}\n")

if OUT != ROOT:
    for d in ("assets", "guides"):
        shutil.copytree(ROOT / d, OUT / d, dirs_exist_ok=True)
    shutil.copy(ROOT / "favicon.png", OUT / "favicon.png")
