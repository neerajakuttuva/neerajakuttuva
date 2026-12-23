# How this website is put together

The pages are generated. Change the source here, run the build, commit everything.

```
pip install jinja2 pyyaml
python3 _src/build.py
```

| What | Where |
| --- | --- |
| All words | `content/en.yaml`, `content/de.yaml` |
| Legal texts | `content/impressum.*.html`, `content/datenschutz.*.html` |
| Page structure | `templates/` |
| Looks | `../assets/site.css` |
| Behaviour | `../assets/site.js` |

Do not edit `index.html`, `de/index.html`, `impressum.html`, `datenschutz.html` or `404.html` by hand. The next build replaces them.

## Add testimonials

Add this block to both content files. The section appears by itself.

```yaml
voices:
  title: "What parents say"
  items:
    - {text: "Their words.", name: "First name", place: "Berlin"}
```

Only publish words that the parent has agreed to in writing.

## Change the nappy numbers

They are in `NAPPIES` in `build.py` and come from page 10 of the guide. Change the guide and the website together.

## Safety rules

- Plum means immediately, lilac means today. These are the colours of the guide.
- Neeraja does not offer medical help, and nothing on the page may look as if she did: no "Medical help" in the menu or on a button. The page only says when to call a midwife, a doctor or 112.
- A danger sign never leads only to a booking. Its box links to the medical section.
- On a phone, what a tap promises is on the screen right after the tap. The warning comes before the reassurance.
- The same sign gets the same answer everywhere on the page.
- Lines marked ADDED in `content/en.yaml` (ERGÄNZT in German) are not in the guide. Neeraja has to agree to them.

## Privacy rules of this site

- No cookies, no third-party files. The security policy in each page blocks them.
- Visits are counted by `assets/count.js` with GoatCounter (address in `STATS` in `build.py`). It never sends the feeding topic, a tap on an emergency number or the message: that would be health data. Every new event has to fit section 7 of the privacy policy.
- To see which post or profile brought someone, share links like `thelactationway.com/?from=instagram`.
- The message helper runs only in the visitor's browser. The draft stays in the open tab (sessionStorage). If that ever changes, update the privacy policy first.
- Photos carry the watermark. Never commit the original photo or the certificate.
