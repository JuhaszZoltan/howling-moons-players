"""Az oldal megjelenésének szerkezete: a kész Markdown-oldalakból a nyitóoldal könyvoldala és PC-sora,
a napló fejezetszámai, a bestiárium kártyái és a karakterlap. Az adat mindig az oldalak saját szövegéből jön."""
import re

from bs4 import BeautifulSoup, Tag

PCS_INDEX = "karakterek/index.md"
FULL = {"STR": "Strength", "DEX": "Dexterity", "CON": "Constitution", "INT": "Intelligence", "WIS": "Wisdom", "CHA": "Charisma"}
_pcs = []


def _soup(html):
    return BeautifulSoup(html, "html.parser")


def _frag(html):
    return [x.extract() for x in list(_soup(html).contents)]


def _inner(e):
    return e.decode_contents().strip()


def _minus(s):
    return s.replace("-", "−")


# ---------- a PC-k adatai a Játékos karakterek oldal kártyáiból ----------
def on_files(files, config):
    """A kártyák egyszer olvasódnak be, minden oldal ezekből dolgozik."""
    _pcs.clear()
    f = files.get_file_from_path(PCS_INDEX)
    if not f:
        return files
    small = {x.src_uri for x in files}
    for c in _soup(f.content_string).select("a.hm-pc-card"):
        key = c["href"].strip("/")
        thumb = f"assets/pcs/small/{key}.webp"
        _pcs.append({
            "key": key,
            "name": c.select_one(".hm-pc-card__name").text,
            "cls": c.select_one(".hm-pc-card__class").text,
            "style": c["style"],
            "img": f"assets/pcs/{key}.webp",
            "small": thumb if thumb in small else f"assets/pcs/{key}.webp",
            "primary": [a.b.text for a in c.select(".is-primary")],
        })
    return files


# ---------- nyitóoldal ----------
def _home(d):
    now, tiles = d.select_one(".hm-now"), d.select_one(".hm-tiles")
    for p in tiles.find_all("p"):
        p.unwrap()
    # „Hol tartunk most” könyvoldalpár: balra a szöveg, jobbra a dátum, a hely és az XP
    left, right = d.new_tag("div", attrs={"class": "hx-l"}), d.new_tag("div", attrs={"class": "hx-r"})
    data = [now.select_one(s) for s in (".hm-now__when", ".hm-now__where", ".hm-now__xp")]
    for x in data:
        if x:
            right.append(x.extract())
    for x in list(now.children):
        if isinstance(x, Tag):
            left.append(x.extract())
    now.clear()
    now.append(left)
    now.append(right)
    party = "".join(
        f'<a href="karakterek/{p["key"]}/" style="{p["style"]}"><span class="hx-party__img">'
        f'<img src="{p["small"]}" alt="{p["name"]} portréja" loading="lazy"></span>'
        f'<span class="hx-party__t"><b>{p["name"]}</b><small>{p["cls"]}</small></span></a>' for p in _pcs)
    now.insert_after(*_frag(f'<div class="hx-sec" data-search-exclude><h2>A csapat</h2><nav class="hx-party" aria-label="Játékos karakterek">{party}</nav></div>'
                            '<h2 class="hx-toc-h" data-search-exclude>Tartalom</h2>'))


# ---------- kampánynapló ----------
def _log(d):
    sessions = d.select("details.hm-session")
    if sessions:
        sessions[-1]["open"] = ""
    for s in sessions:
        m = re.match(r"\d+", s.h2.text)
        if m:
            s["data-n"] = m[0]
        for h in s.select("h3"):  # iniciálé a jelenetek első bekezdésén
            p = h.find_next_sibling("p")
            if p is not None and not p.find("strong", recursive=False):
                p["class"] = p.get("class", []) + ["hx-first"]


# ---------- bestiárium ----------
def _bestiary(d):
    """Lényenként egy kártya; a kártya helyben nyílik ki a teljes leírással."""
    cards = []
    for h in d.find_all("h2"):
        s = d.new_tag("details", attrs={"class": "hx-beast"})
        h.insert_before(s)
        n = h
        while n is not None and not (isinstance(n, Tag) and (n.name == "hr" or (n.name == "h2" and n is not h))):
            nx = n.next_sibling
            s.append(n.extract())
            n = nx
        cards.append(s)
    if not cards:
        return
    for s in cards:
        for p in s.find_all("p", recursive=False):
            st = p.find("strong")
            if st and re.match(r"Ahol|\d+\. session", st.text):
                p["class"] = ["hx-met"]
            elif p.em and p.em.text == p.text and not s.select_one(".hx-lead"):
                p["class"] = ["hx-lead"]
        fig, h, lead = s.find("figure"), s.h2, s.select_one(".hx-lead")
        rest = [x.extract() for x in list(s.children)]
        head, body = d.new_tag("summary"), d.new_tag("div", attrs={"class": "hx-beast__b"})
        cap = fig.find("figcaption") if fig else None
        if fig and fig.img:
            head.append(fig.img.extract())
        head.append(h)
        if lead:
            head.append(lead)
        for x in rest:
            if x is not h and x is not lead and x is not fig:
                body.append(x)
        if cap:
            cap.name = "p"
            cap["class"] = ["hx-src"]
            body.append(cap.extract())
        s.append(head)
        s.append(body)
    grid = d.new_tag("div", attrs={"class": "hx-beasts"})
    cards[0].insert_before(grid)
    for c in cards:
        grid.append(c.extract())
    for hr in d.find_all("hr"):
        hr.decompose()


# ---------- karakterlap ----------
def _table(t):
    return [tr.find_all(["td", "th"]) for tr in t.find_all("tr")]


def _split(li):
    """A felsorolást a zárójelen kívüli vesszőknél szétszedi, a linkeket megtartva."""
    out, cur, depth = [], "", 0
    for part in re.split(r"(<[^>]+>)", li.decode_contents()):
        if part.startswith("<"):
            cur += part
            continue
        for c in part:
            depth += (c == "(") - (c == ")")
            if c == "," and depth == 0:
                out.append(cur)
                cur = ""
            else:
                cur += c
    out.append(cur)
    return [re.sub(r"^[:\s]+", "", x).strip() for x in out if x.strip(" :")]


def _dot(s):
    cls, title = ((" is-2", "expertise") if "●●" in s else (" is-h", "Jack of All Trades") if "½" in s
                  else (" is-1", "jártas") if "●" in s else ("", ""))
    return f'<i class="hs-dot{cls}"' + (f' title="{title}"' if title else "") + "></i>"


def _sheet(d, me):
    root = "../../"
    info = {c[0].text.strip(): _inner(c[1]) for c in _table(d.find("table")) if len(c) > 1 and c[0].text.strip()}
    sec, cur = {}, None
    for n in d.children:
        if not isinstance(n, Tag) or n.name == "hr":
            continue
        if n.name == "h2":
            cur = n["id"]
            sec[cur] = [n]
        elif cur:
            sec[cur].append(n)
    head = lambda i: str(sec[i][0])
    combat = sec["harci-adatok"]
    tabs = [n for n in combat if n.name == "table"]
    senses = [(c[0].text.strip(), _inner(c[1])) for c in _table(tabs[0]) if c[0].text.strip()]
    abil = [[x.text.strip() for x in c] for c in _table(tabs[1])[1:]]
    skills = [[x.text.strip() for x in c] for c in _table(d.select_one(".hm-skills-narrow table"))[1:]]
    prof = next(n for n in combat if n.name == "ul")
    abs_html = "".join(
        f'<div class="hs-ab{" is-primary" if a[0] in me["primary"] else ""}"><b>{a[0]}</b><span class="hs-ab__m">{_minus(a[2])}</span>'
        f'<span class="hs-ab__s">{a[1]}</span><span class="hs-ab__sv">{_dot(a[3])}mentő {_minus(a[3].replace("●", "").replace("½", "").strip())}</span></div>'
        for a in abil)
    sk = ""
    for a, full in FULL.items():
        rows = [s for s in skills if s[0].endswith(f"({a})")]
        if rows:
            sk += f'<div class="hs-sk"><h4>{full}</h4><ul>' + "".join(
                f'<li class="{"on" if s[1] else "off"}">{_dot(s[1])}<span>{s[0].rsplit(" (", 1)[0]}</span><b>{_minus(s[2])}</b></li>' for s in rows) + "</ul></div>"
    half = ' <i class="hs-dot is-h"></i>Jack of All Trades' if any("½" in s[1] for s in skills) else ""
    vit = "".join(f'<div class="hs-v">{_inner(s)}</div>' for s in d.select(".hm-stat")).replace("hm-stat__", "hs-v__")
    atk = "".join(
        f'<li><b>{_inner(r[0])}</b><span class="hs-hit">{_inner(r[1])}</span><span class="hs-dmg">{_inner(r[2])}</span>'
        + (f"<small>{_inner(r[3])}</small>" if len(r) > 3 and r[3].text.strip() else "") + "</li>"
        for r in _table(d.select_one(".hm-attacks table"))[1:])
    feats, box = "", ""
    for n in sec["kepessegek"][1:]:
        if n.name == "h3" and box:
            feats += f'<div class="hs-ft">{box}</div>'
            box = ""
        box += str(n)
    feats += f'<div class="hs-ft">{box}</div>' if box else ""
    spells_box = ""
    if "varazslatok" in sec:
        slots, levels, tail = "", "", ""
        for n in sec["varazslatok"][1:]:
            if n.name == "ul":
                for li in n.find_all("li", recursive=False):
                    st = li.strong.extract() if li.strong else None
                    label = st.text.rstrip(":") if st else ""
                    if st and re.match(r"Cantrips|\d", label):
                        levels += f'<div class="hs-lv"><h4>{label}</h4><ul>' + "".join(f"<li>{x}</li>" for x in _split(li)) + "</ul></div>"
                    else:
                        tail += "<p>" + (f"<b>{label}:</b> " if label else "") + re.sub(r"^[:\s]+", "", _inner(li)) + "</p>"
            elif "hm-slots" in n.get("class", []):
                slots = str(n)
            else:
                tail += str(n)
        spells_box = f'<section class="hs-box hs-spl">{head("varazslatok")}{slots}<div class="hs-lvs">{levels}</div>{tail}</section>'
    gear = "".join(str(n) for n in sec["felszereles"][1:])
    extra = "".join('<section class="hs-box">' + "".join(map(str, v)) + "</section>" for k, v in sec.items()
                    if k not in ("harci-adatok", "kepessegek", "varazslatok", "felszereles"))
    tag = next((p.text for p in d.find_all("p", recursive=False) if p.em and p.em.text == p.text), "")
    btns = "".join(str(b) for b in d.select(".hm-backstory-btn"))
    cls, xp, full_name = info.pop("Kaszt", ""), info.pop("XP", ""), info.pop("Teljes név", "")
    meta = "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in info.items())
    switch = "".join(f'<a href="../{p["key"]}/" style="{p["style"]}"' + (' aria-current="page"' if p is me else "")
                     + f'><img src="{root}{p["small"]}" alt=""><span>{p["name"]}</span></a>' for p in _pcs)
    dl = "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in senses)
    return f'''<nav class="hs-sw" aria-label="Játékos karakterek" data-search-exclude>{switch}</nav>{d.select_one(".hm-pc-marker")}<div class="hs">
<header class="hs-head"><div class="hs-por"><img src="{root}{me["img"]}" alt="{me["name"]} portréja"></div>
<div class="hs-id">{d.h1}<p class="hs-cl">{cls}</p>{f'<p class="hs-tag">{tag}</p>' if tag else ""}{f'<p class="hs-full">{full_name}</p>' if full_name else ""}
<dl class="hs-meta">{meta}<div class="hs-xp"><dt>XP</dt><dd>{xp}</dd></div></dl><p class="hs-btns">{btns}</p></div></header>
<div class="hs-abs">{abs_html}</div><div class="hs-vit">{vit}</div>
<section class="hs-box hs-skills"><h2 id="skills">Skills</h2>{sk}<p class="hs-key"><i class="hs-dot is-1"></i>jártas <i class="hs-dot is-2"></i>expertise{half}</p></section>
<section class="hs-box hs-atk"><h2 id="tamadasok">Támadások</h2><ul class="hs-at">{atk}</ul></section>
<section class="hs-box hs-sen">{head("harci-adatok")}<dl>{dl}</dl><h4>Jártasságok</h4>{prof}</section>
{spells_box}
<section class="hs-box hs-fts">{head("kepessegek")}<div class="hs-ftg">{feats}</div></section>
<section class="hs-box hs-gear">{head("felszereles")}{gear}</section>{extra}</div>'''


PAGES = {"index.md": ("home", _home), "naplo/kampanynaplo.md": ("log", _log), "kanon/bestiarium.md": ("bestiary", _bestiary)}


def _pc_of(page):
    return next((p for p in _pcs if page.file.src_uri == f'karakterek/{p["key"]}.md'), None)


def on_page_content(html, page, config, files):
    uri = page.file.src_uri
    me = _pc_of(page)
    if me:
        return _sheet(_soup(html), me)
    if uri in PAGES:
        d = _soup(html)
        PAGES[uri][1](d)
        return str(d)
    return html


def _body_class(output, cls):
    return re.sub(r"<body\b", f'<body class="{cls}"', output, count=1)


def on_post_page(output, page, config):
    kind = "sheet" if _pc_of(page) else PAGES.get(page.file.src_uri, ("page",))[0]
    return _body_class(output, f"hm pg-{kind}")


def on_post_template(output, template_name, config):
    return _body_class(output, "hm pg-page") if template_name.endswith(".html") else output
