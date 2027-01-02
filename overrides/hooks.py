"""Az oldal megjelenésének szerkezete: a kész Markdown-oldalakból a nyitóoldal könyvoldala és PC-sora,
a napló fejezetszámai, a bestiárium kártyái és a karakterlap. Az adat mindig az oldalak saját szövegéből jön."""
import re

from bs4 import BeautifulSoup, Tag
from mkdocs.structure.toc import AnchorLink

PCS_INDEX = "karakterek/index.md"
GUIDE = "naplo/newcomer-guide.md"
FULL = {"STR": "Strength", "DEX": "Dexterity", "CON": "Constitution", "INT": "Intelligence", "WIS": "Wisdom", "CHA": "Charisma"}
_pcs = []
_faces = set()
_looks = {}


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
    _faces.clear()
    _looks.clear()
    for x in files:
        if x.src_uri.startswith("assets/images/faces/"):
            _faces.add(x.src_uri.rsplit("/", 1)[-1])
        elif x.src_uri.startswith("handoutok/") and x.src_uri.endswith(".md"):
            m = re.search(r"hm-handout--(\w+)|(hm-diary)", x.content_string)
            if m:
                _looks[x.src_uri[10:-3]] = m[1] or "diary"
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


def on_nav(nav, config, files):
    """A még nem elérhető oldalt (The Wonderbringer) a láblécbeli lapozó is átugorja."""
    for p in nav.pages:
        if p.file.src_uri == "hajo.md":
            if p.previous_page:
                p.previous_page.next_page = p.next_page
            if p.next_page:
                p.next_page.previous_page = p.previous_page
    return nav


# ---------- nyitóoldal ----------
def _home(d):
    now, tiles = d.select_one(".hm-now"), d.select_one(".hm-tiles")
    for p in tiles.find_all("p"):
        p.unwrap()
    # „Hol tartunk most” könyvoldalpár: balra a szöveg, jobbra a dátum, a hely és az XP
    left, right = d.new_tag("div", attrs={"class": "hx-l"}), d.new_tag("div", attrs={"class": "hx-r"})
    data = [now.select_one(s) for s in (".hm-now__when", ".hm-now__where", ".hm-now__xp")]
    if data[2]:
        data[2]["data-search-exclude"] = ""  # a kereső kivonatában egybefolyna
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
    m = re.match(r"(.+?) – (.+)", d.h1.contents[0]) if isinstance(d.h1.contents[0], str) else None
    if m:  # a cím két sorban, mint a Kánon-oldalakon
        d.h1.contents[0].replace_with(*_frag(f'{m[1]} <span class="hm-h1-sub">{m[2]}</span>'))
    for x in d.select(".hm-xp-pill, .hm-xp-row > span, .hm-xp-lvl, .hm-xp-total, .hm-xp-lbl > span, .hm-xp-legend > span"):  # szóköz, hogy a keresőben ne folyjanak egybe
        x.insert_after(" ")
    sessions = d.select("details.hm-session")
    if sessions:
        sessions[-1]["open"] = ""
    for s in sessions:
        m = re.match(r"\d+", s.h2.text)
        if m:
            s["data-n"] = m[0]
        # feliratos gomb, hogy első látásra is kiderüljön, hogy a session lenyitható; a szövege a CSS-ben van, így a keresőbe nem kerül bele
        s.summary.append(d.new_tag("span", attrs={"class": "hm-session-more", "aria-hidden": "true"}))
        for p in s.select(".hm-meta > p"):  # Időpont, Helyszín, Kontextus: soronként egy elem, a folytatás a címke mellé húzva
            rows = [d.new_tag("span", attrs={"class": "hm-meta__r"})]
            for x in list(p.contents):
                x = x.extract()
                if isinstance(x, Tag) and x.name == "br":
                    rows.append(d.new_tag("span", attrs={"class": "hm-meta__r"}))
                else:
                    rows[-1].append(x)
            for x in rows:
                p.append(x)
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
        for th in s.select("thead"):  # értéktábla: az üres fejléc nem kell
            if not th.get_text(strip=True):
                th.decompose()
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
        else:  # kép nélküli lény: a csukott kártyán kérdőjel, kinyitva a szöveg a teljes szélességet kapja
            s["class"] = s["class"] + ["is-plain"]
            head.append(d.new_tag("span", attrs={"class": "hx-beast__q", "aria-hidden": "true"}))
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


# ---------- NPC-jegyzet ----------
def _npc(d):
    """A lap tetején csoportonként a szereplők kerek arcképe; kattintásra a szereplő dobozához visz."""
    groups, first = [], None
    for h in d.find_all(["h2", "h3"]):
        if h.name == "h2":
            groups.append((h.contents[0], []))
            first = first or h
            continue
        box = h.find_parent(class_="hm-npc")
        if not box or not groups:
            continue
        img, st = box.find("img"), box.select_one(".hm-npc-status")
        src = img["src"] if img else ""
        face = "../../assets/images/faces/" + src.rsplit("/", 1)[-1]
        if "assets/images/" in src and face.rsplit("/", 1)[-1] in _faces:
            src = face
        pic = f'<img src="{src}" alt="" loading="lazy" width="64" height="64" referrerpolicy="no-referrer">' if src else '<span class="hx-face__q">?</span>'
        dead = ' is-dead" title="halott" aria-label="' + f"{h.contents[0]} (halott)" if st and "hm-npc-status--halott" in st["class"] else ""
        groups[-1][1].append(f'<a class="hx-face{dead}" href="#{h["id"]}">{pic}<span>{h.contents[0]}</span></a>')
    rows = "".join(f'<div class="hx-faces__g"><b>{t}</b><div>{"".join(a)}</div></div>' for t, a in groups if a)
    if first and rows:
        prev = first.find_previous_sibling()
        (prev if prev is not None and prev.name == "hr" else first).insert_before(*_frag(f'<nav class="hx-faces" aria-label="Szereplők" data-search-exclude>{rows}</nav>'))


# ---------- handoutok ----------
def _handouts(d):
    """A kártya a saját iratának anyagát mutatja (levél, napló, pergamen, kristály, bőrkötés)."""
    for c in d.select(".hm-handout-card"):
        a = c if c.name == "a" else c.find("a")
        look = _looks.get(a["href"].strip("/").rsplit("/", 1)[-1])
        if look:
            c["class"] = c["class"] + [f"is-{look}"]


# ---------- játékos karakterek ----------
def _party(d):
    for x in d.select(".hm-pc-card__abil"):  # a képességértékek a keresőben egybefolynának; az elemnév a kereső kihagyása miatt más
        x.name = "div"
        x["data-search-exclude"] = ""


# ---------- newcomer guide ----------
def _guide(d):
    """Bevezetők egy lapon: minden egyes szintű cím festett sávot kap a mottójával, a csapaté a portrésort is."""
    lead = d.find("blockquote")
    lead["class"] = "hm-guide__lead"
    lead.insert_before(*_frag('<p class="hm-guide__kick" data-search-exclude>Newcomer guide</p>'))
    for h, look in zip(d.find_all("h1"), ("desert", "sky", "party", "camp")):
        motto = h.find_next_sibling()
        head = d.new_tag("div", attrs={"class": f"hm-guide__ch is-{look}"})
        h.insert_before(head)
        head.append(h.extract())
        if motto is not None and motto.name == "p" and motto.find("em", recursive=False):
            motto["class"] = "hm-guide__motto"
            head.append(motto.extract())
        if look == "party" and _pcs:
            faces = "".join(f'<a href="../../karakterek/{p["key"]}/" style="{p["style"]}"><img src="../../{p["small"]}" alt="{p["name"]}" loading="lazy"></a>' for p in _pcs)
            head.append(*_frag(f'<nav class="hm-guide__pcs" aria-label="A csapat" data-search-exclude>{faces}</nav>'))
    for t in d.find_all("table"):  # három vagy több oszlop telefonon soronként egy kártya, az oszlop nevével
        heads = [x.get_text(strip=True) for x in t.find_all("th")]
        if len(heads) > 2:
            t["data-cards"] = ""  # osztály nem lehet: a téma csak az osztály nélküli táblázatot formázza
            for row in t.find("tbody").find_all("tr"):
                for head, cell in zip(heads, row.find_all("td")):
                    cell["data-l"] = head
    at = d.find(id=re.compile("^realmspace"))
    if at:
        at.find_next_sibling("ol").insert_after(*_frag(
            '<figure class="hm-guide__fig"><a href="../../csillagterkep/"><img src="../../assets/flow/realmspace-chart.webp" width="2400" height="2400" loading="lazy" '
            'alt="A Realmspace térképe: a nap, körülötte nyolc bolygó pályája és a kristályhéj"></a><figcaption>A Realmspace. A nagyítható térkép: The Flow.</figcaption></figure>'))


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


def _value(s):
    """„+6 (Advantage, …)”: a szám a sor végén marad, a megjegyzés külön sorba kerül."""
    m = re.match(r"(\S+)\s+(\(.+\))$", s)
    return f"<b>{_minus(m[1])}</b> <small>{m[2]}</small>" if m else f"<b>{_minus(s)}</b>"


def _tile(s):
    note = s.select_one(".hm-stat__s")
    return f'<div class="hs-v{" is-wide" if note and len(note.text) > 45 else ""}">{_inner(s)}</div>'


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
            sk += f'<div class="hs-sk"><h4 aria-level="3">{full}</h4><ul>' + "".join(
                f'<li class="{"on" if s[1] else "off"}">{_dot(s[1])}<span>{s[0].rsplit(" (", 1)[0]}</span>{_value(s[2])}</li>' for s in rows) + "</ul></div>"
    half = ' <i class="hs-dot is-h"></i>Jack of All Trades' if any("½" in s[1] for s in skills) else ""
    stats = d.select(".hm-stat")
    vit = "".join(map(_tile, stats)).replace("hm-stat__", "hs-v__")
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
                        levels += f'<div class="hs-lv"><h4 aria-level="3">{label}</h4><ul>' + "".join(f"<li>{x}</li>" for x in _split(li)) + "</ul></div>"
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
    meta = "".join(f'<div{" class=is-long" if len(_soup(v).text) > 40 else ""}><dt>{k}</dt><dd>{v}</dd></div>' for k, v in info.items())
    switch = "".join(f'<a href="../{p["key"]}/" style="{p["style"]}"' + (' aria-current="page"' if p is me else "")
                     + f'><img src="{root}{p["small"]}" alt=""><span>{p["name"]}</span></a>' for p in _pcs)
    dl = "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in senses)
    return f'''<nav class="hs-sw" aria-label="Játékos karakterek" data-search-exclude>{switch}</nav>{d.select_one(".hm-pc-marker")}<div class="hs">
<header class="hs-head"><div class="hs-por"><img src="{root}{me["img"]}" alt="{me["name"]} portréja"></div>
<div class="hs-id">{d.h1}<p class="hs-cl">{cls}</p>{f'<p class="hs-tag">{tag}</p>' if tag else ""}{f'<p class="hs-full">{full_name}</p>' if full_name else ""}
<dl class="hs-meta">{meta}<div class="hs-xp"><dt>XP</dt><dd>{xp}</dd></div></dl><p class="hs-btns">{btns}</p></div></header>
<section class="hs-abs" data-search-exclude>{abs_html}</section><section class="hs-vit" style="--n: {len(stats) + vit.count("is-wide")}" data-search-exclude>{vit}</section>
<section class="hs-box hs-skills"><h2 id="skills">Skills</h2>{sk}<p class="hs-key"><i class="hs-dot is-1"></i>jártas <i class="hs-dot is-2"></i>expertise{half}</p></section>
<section class="hs-box hs-atk"><h2 id="tamadasok">Támadások</h2><ul class="hs-at">{atk}</ul></section>
<section class="hs-box hs-sen">{head("harci-adatok")}<dl>{dl}</dl><h4 aria-level="3">Jártasságok</h4>{prof}</section>
{spells_box}
<section class="hs-box hs-fts">{head("kepessegek")}<div class="hs-ftg">{feats}</div></section>
<section class="hs-box hs-gear">{head("felszereles")}{gear}</section>{extra}</div>'''


PAGES = {"index.md": ("home", _home), "naplo/kampanynaplo.md": ("log", _log), "kanon/bestiarium.md": ("bestiary", _bestiary),
         "kanon/npc-jegyzet.md": ("npc", _npc), "handoutok/index.md": ("handouts", _handouts),
         GUIDE: ("guide", _guide), PCS_INDEX: ("page", _party)}


def _pc_of(page):
    return next((p for p in _pcs if page.file.src_uri == f'karakterek/{p["key"]}.md'), None)


def on_page_markdown(markdown, page, config, files):
    """Bekezdés után közvetlenül kezdődő felsorolás elé üres sor kerül, különben egybefolyó szövegként jelenne meg."""
    # kereső: a kezdőlap a saját nevén, a karakterlapok előrébb
    if page.is_homepage:
        page.meta.setdefault("title", config["site_name"])
    if _pc_of(page):
        page.meta.setdefault("search", {"boost": 3})
    out, item = [], re.compile(r" {0,3}([-*]|\d+\.) ")
    for line in markdown.split("\n"):
        prev = out[-1] if out else ""
        if item.match(line) and prev.strip() and not item.match(prev) and not re.match(r"\s|[|>#<]|---|```", prev):
            out.append("")
        out.append(line)
    return "\n".join(out)


def on_page_content(html, page, config, files):
    uri = page.file.src_uri
    html = html.replace('<sup id="fnref', '<sup data-search-exclude id="fnref')  # a lábjegyzetszám a keresőben a szóhoz tapadna
    me = _pc_of(page)
    if me:
        return _sheet(_soup(html), me)
    if uri == GUIDE:  # a sablon csak az első egyes szintű cím alcímeit tenné a tartalomjegyzékbe; közös gyökér alatt mind látszik
        root = AnchorLink("Newcomer guide", "", 1)
        root.children = list(page.toc)
        page.toc.items = [root]
    if uri in PAGES:
        d = _soup(html)
        PAGES[uri][1](d)
        for a in d.select("summary .headerlink"):  # a láthatatlan horgonyjel ne legyen külön megálló a Tab billentyűnek
            a["tabindex"] = "-1"
        return str(d)
    return html


def _body_class(output, cls):
    output = output.replace('data-md-component="search" role="dialog"', 'data-md-component="search" role="dialog" aria-label="Keresés"', 1)
    return re.sub(r"<body\b", f'<body class="{cls}"', output, count=1)


def on_post_page(output, page, config):
    kind = "sheet" if _pc_of(page) else PAGES.get(page.file.src_uri, ("page",))[0]
    band = " hm-band" if kind in ("log", "bestiary", "npc", "handouts") else ""
    return _body_class(output, f"hm pg-{kind}{band}")


def on_post_template(output, template_name, config):
    return _body_class(output, "hm pg-page") if template_name.endswith(".html") else output
