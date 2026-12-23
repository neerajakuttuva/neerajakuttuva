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

## Rules for the words

- Keep it short. One idea per sentence, two sentences per point at most.
- Neeraja does not offer medical help, and nothing on the page may look as if she did. The page only says to call a midwife or doctor, and 112 in an emergency.
- Feeding advice belongs in the guide (`../guides/`), not on the page.
- The fuller version with feeding help by situation and the nappy chart is in the history: `git show 4a038fc`.

## Privacy rules of this site

- No cookies, no third-party files. The security policy in each page blocks them.
- Visits are counted by `assets/count.js` with GoatCounter (address in `STATS` in `build.py`). Never count anything that says something about health. Every new event has to fit section 7 of the privacy policy.
- To see which post or profile brought someone, share links like `thelactationway.com/?from=instagram`.
- The message builder runs only in the visitor's browser. The draft stays in the open tab (sessionStorage). If that ever changes, update the privacy policy first.
- Photos carry the watermark. Never commit the original photo or the certificate.
