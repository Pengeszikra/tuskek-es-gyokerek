# Builds dist/spider-diorama.html for the Tüskék és Gyökerek site (EN / HU, the site's shared header, footer and style).
# Run from anywhere with the sibling checkouts in /home/claude (spider-diorama, the cheat sheet PNGs); writes dist/spider-diorama.html and its assets.
import html, pathlib, re, shutil
from PIL import Image

site = pathlib.Path('/home/claude/tuskek-es-gyokerek/dist')
src = (site / 'spider-paint.html').read_text()

# the cheat sheet cards and the spider, as site assets
for p in sorted(pathlib.Path('/home/claude/cheatsheet').glob('spider-diorama-cheatsheet-*.png')):
    Image.open(p).convert('RGB').save(site / 'assets' / (p.stem + '.webp'), 'WEBP', quality=86, method=6)
shutil.copy('/home/claude/spider-diorama/src/client/public/spider.svg', site / 'assets' / 'spider-diorama.svg')

def a(s):
    return html.escape(s, quote=True)

def t(tag, en, hu, cls='', extra=''):
    c = f' class="{cls}"' if cls else ''
    return f'<{tag}{c}{extra} data-en="{a(en)}" data-hu="{a(hu)}">{en}</{tag}>'

def link(href, en, hu, cls='', ext=True):
    target = ' target="_blank" rel="noopener noreferrer"' if ext else f' data-lang-link="{href}"'
    c = f' class="{cls}"' if cls else ''
    return f'<a href="{href}"{target}{c} data-en="{a(en)}" data-hu="{a(hu)}">{en}</a>'

PLAY = 'https://spider-paint.vercel.app/?diorama'
SUB = 'https://www.reddit.com/r/spider_diorama_dev/'
DEVPOST = 'https://devpost.com/Pengeszikra'
GH = 'https://github.com/Pengeszikra/spider-diorama'

def item(num, en_h, hu_h, en_p, hu_p):
    return f'<article class="item"><span class="num">{num}</span>{t("h3", en_h, hu_h)}{t("p", en_p, hu_p)}</article>'

def step(en_h, hu_h, en_p, hu_p):
    return f'<li><div>{t("h3", en_h, hu_h)}{t("p", en_p, hu_p)}</div></li>'

hero = f'''<section class="page-hero page-split"><div>{t("p", "REDDIT GAME OF THE DAY 2026 · BUILT ON SPIDER PAINT", "REDDIT GAME OF THE DAY 2026 · SPIDER PAINT-ALAPON", "eyebrow")}<h1>Spider-<em>Diorama.</em></h1>{t("p",
 "Build a little world in 3D, right inside Reddit. Pick a planet — a globe, a flat earth or a cube — and build on its surface with a finger, a pen or a mouse. Then post it with <code class=\"inline\">/daily</code>: your world becomes a post anyone can fly round.",
 "Építs kis világot 3D-ben, közvetlenül a Redditen. Válassz bolygót — gömböt, lapos földet vagy kockát —, és építs a felszínén ujjal, tollal vagy egérrel. Aztán posztold a <code class=\"inline\">/daily</code> paranccsal: a világodból poszt lesz, amit bárki körberepülhet.", "lead")}
<div class="links">{link("#play", "Play it here ↓", "Kipróbálom itt ↓", "button orange", ext=False).replace(' data-lang-link="#play"', '')}{link(SUB, "r/spider_diorama_dev ↗", "r/spider_diorama_dev ↗")}{link(DEVPOST, "Devpost ↗", "Devpost ↗")}{link(GH, "GitHub ↗", "GitHub ↗")}</div></div>
<figure class="figure diorama-spider"><div class="spider-box"><img src="assets/spider-diorama.svg" alt="The Spider-Diorama spider hanging on its thread" loading="eager"></div>{t("figcaption", "The spider that hangs over every Spider-Diorama post.", "A pók, amely minden Spider-Diorama poszt fölött lóg.")}</figure></section>'''

motto = f'''<section class="sec dark"><div class="sec-inner">{t("p", "THE MOTTO", "A MOTTÓ", "eyebrow")}{t("h2", "The world first.<br><em>The UI last.</em>", "Előbb a világ.<br><em>A kezelőfelület a végén.</em>")}
<div class="grid-4">
{item("WORLD-FIRST", "You are in the world.", "A világban vagy.",
 "No editor window round a model in the middle: you stand on the planet you build, at true scale, and walk, fly or drive on it.",
 "Nincs szerkesztőablak egy középre tett modell körül: azon a bolygón állsz, amit építesz, valódi méretben, és sétálsz, repülsz vagy autózol rajta.")}
{item("SURFACE-FIRST", "On the surface.", "A felületen.",
 "Interaction happens on the surface. Aim at it and things land there, stand by its up and slide along it — round a globe too.",
 "Az interakció a felületen történik. Célozz rá, és oda kerül a tárgy, a felület szerint áll fel, azon csúszik tovább — egy gömbön körbe is.")}
{item("GEOMETRY-FIRST", "Geometry speaks.", "A geometria beszél.",
 "Geometry carries the visual information: low-poly shapes with materials painted on their faces, no textures to hide behind.",
 "A geometria hordozza a vizuális információt: low-poly formák, a lapjaikra festett anyagokkal, textúrák nélkül, amik mögé el lehetne bújni.")}
{item("UI-LAST", "The UI follows.", "A felület következik.",
 "The interface is a consequence of the interaction, not its starting point: the gizmo appears on what you touch, the steering wheel when you drive.",
 "A kezelőfelület az interakció következménye, nem annak kiindulópontja: a gizmó azon jelenik meg, amihez hozzányúlsz, a kormány akkor, amikor vezetsz.")}
</div></div></section>'''

how = f'''<section class="sec"><div class="sec-inner">{t("p", "HOW A WORLD IS MADE", "ÍGY KÉSZÜL EGY VILÁG", "eyebrow")}{t("h2", "Pick a planet.<br><em>Build on it.</em>", "Válassz bolygót.<br><em>Építs rá.</em>")}
<div class="steps"><ol>
{step("Choose your base", "Válaszd ki az alapot",
 "Globe, Flat Earth or Cube, 21 metres across, at real scale: a human is 1.75 m, so you see what a tree or a house really means beside you.",
 "Gömb, lapos föld vagy kocka, 21 méter átmérővel, valódi méretben: egy ember 1,75 m, így látod, mit jelent melletted egy fa vagy egy ház.")}
{step("Put things down", "Rakd le a dolgokat",
 "<kbd>M</kbd> drops a prism where you aim, <kbd>Shift+H</kbd> a random human, <kbd>Shift+M</kbd> takes up a model so <kbd>M</kbd> plants copies of it — a forest from one tree. The gg gizmo turns, moves, sizes and leans what you touch.",
 "<kbd>M</kbd> hasábot tesz oda, ahová célzol, <kbd>Shift+H</kbd> egy véletlen embert, <kbd>Shift+M</kbd> felvesz egy modellt, és onnan <kbd>M</kbd> annak a másolatait ülteti — egy fából erdő lesz. A gg gizmó elforgatja, mozgatja, méretezi és dönti, amihez hozzányúlsz.")}
{step("Shape and sketch", "Formázz és vázolj",
 "<kbd>Q</kbd> edits a model: extrude, bevel, loop cut. <kbd>V V</kbd> is the vector sketch: draw an outline on the surface, tap inside, and it becomes a solid. <kbd>Y Y</kbd> brings out a katana that cuts.",
 "<kbd>Q</kbd> szerkeszti a modellt: extrudálás, bevel, hurokvágás. <kbd>V V</kbd> a vektoros vázlat: rajzolj körvonalat a felületre, koppints bele, és test lesz belőle. <kbd>Y Y</kbd> előhoz egy katanát, ami vág.")}
{step("Drive it, then share it", "Vezesd, aztán oszd meg",
 "<code class=\"inline\">/drive-car</code> takes you round your planet on wheels. <code class=\"inline\">/daily</code> posts the world to the subreddit: the post opens it in a viewer, and the feed shows its turntable.",
 "A <code class=\"inline\">/drive-car</code> autóval visz körbe a bolygódon. A <code class=\"inline\">/daily</code> kiposztolja a világot a subredditre: a poszt nézegetőben nyitja meg, a hírfolyamban pedig körbeforgó képe látszik.")}
</ol></div></div></section>'''

play = f'''<section class="sec tan" id="play"><div class="sec-inner">{t("p", "PLAY IT HERE", "PRÓBÁLD KI ITT", "eyebrow")}{t("h2", "Your own planet,<br><em>in this page.</em>", "Saját bolygó,<br><em>ezen az oldalon.</em>")}{t("p",
 "The same program as on Reddit, with the touch HUD and the planet choice. Outside Reddit <code class=\"inline\">/daily</code> cannot post, so it downloads your world's turntable as an animated GIF instead — the card a Reddit post would get.",
 "Ugyanaz a program, mint a Redditen, érintős HUD-dal és bolygóválasztással. A Redditen kívül a <code class=\"inline\">/daily</code> nem tud posztolni, ezért a világod körbeforgó képét tölti le animált GIF-ként — azt a kártyát, amit egy Reddit-poszt kapna.", "intro-copy")}
<div class="diorama-play"><button type="button" class="diorama-launch" data-src="{PLAY}"><img src="assets/spider-diorama.svg" alt="" aria-hidden="true">{t("span", "Start Spider-Diorama", "Spider-Diorama indítása")}{t("small", "click, then choose a planet · Enter /help", "kattints, aztán válassz bolygót · Enter /help")}</button></div>
<div class="links">{link(PLAY, "Open it full screen ↗", "Megnyitás teljes képernyőn ↗")}{link(SUB, "Play on Reddit: r/spider_diorama_dev ↗", "Játék a Redditen: r/spider_diorama_dev ↗")}</div></div></section>'''

cards = [('1-fly-and-look', 'Fly & look', 'Repülés és nézelődés'), ('2-build', 'Build', 'Építés'), ('3-edit-mode', 'Edit mode (Q)', 'Szerkesztő mód (Q)'), ('4-sketch-drive-share', 'Sketch, drive & share', 'Vázlat, vezetés, megosztás')]
cheat = f'''<section class="sec"><div class="sec-inner">{t("p", "CHEAT SHEET", "PUSKA", "eyebrow")}{t("h2", "Every key<br><em>on four cards.</em>", "Minden billentyű<br><em>négy kártyán.</em>")}
<div class="diorama-cards">{''.join(f'<a href="assets/spider-diorama-cheatsheet-{k}.webp" target="_blank" rel="noopener"><img src="assets/spider-diorama-cheatsheet-{k}.webp" alt="Spider-Diorama cheat sheet: {html.escape(en)}" loading="lazy"></a>' for k, en, hu in cards)}</div>
<div class="links">{link("spider-docs.html", "The full docs: every key and command →", "A teljes dokumentáció: minden billentyű és parancs →", ext=False)}{link("spider-paint.html", "Spider Paint, the workshop behind it →", "Spider Paint, a mögötte álló műhely →", ext=False)}</div></div></section>'''

links = f'''<section class="sec dark"><div class="sec-inner">{t("p", "FIND IT", "HOL TALÁLOD", "eyebrow")}{t("h2", "On Reddit,<br><em>on Devpost, on GitHub.</em>", "A Redditen,<br><em>a Devposton, a GitHubon.</em>")}
<div class="grid-3">
<article class="item"><span class="num">REDDIT</span><h3>r/spider_diorama_dev</h3>{t("p", "The playtest subreddit: open the app's post, build, and /daily your world into a new post.", "A tesztelő subreddit: nyisd meg az app posztját, építs, és a /daily új posztot csinál a világodból.")}<p>{link(SUB, "Open the subreddit ↗", "A subreddit megnyitása ↗")}</p></article>
<article class="item"><span class="num">DEVPOST</span><h3>Reddit Game of the Day</h3>{t("p", "The hackathon entry and the rest of the portfolio.", "A hackathon-nevezés és a portfólió többi része.")}<p>{link(DEVPOST, "Devpost profile ↗", "Devpost-profil ↗")}</p></article>
<article class="item"><span class="num">GITHUB</span><h3>spider-diorama</h3>{t("p", "The Devvit app: Spider Paint inside Reddit, the /daily posts and the viewer.", "A Devvit-app: Spider Paint a Redditen belül, a /daily posztok és a nézegető.")}<p>{link(GH, "Source code ↗", "Forráskód ↗")}</p></article>
</div></div></section>'''

script = '''<script>
document.querySelectorAll('.diorama-launch').forEach((b) => b.addEventListener('click', () => {
 const f = document.createElement('iframe');
 f.src = b.dataset.src;
 f.title = 'Spider-Diorama';
 f.allow = 'fullscreen; xr-spatial-tracking';
 f.allowFullscreen = true;
 b.replaceWith(f);
 f.focus();
}));
</script>'''

# the shared header with this page marked, the shared footer
head_end = src.index('<main>')
header = src[:head_end]
header = re.sub(r'<title>.*?</title>', '<title>Spider-Diorama — build a little world in 3D | Tüskék és Gyökerek</title>', header)
header = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="Spider-Diorama: build a little world in 3D inside Reddit, on a globe, a flat earth or a cube, and post it with /daily. Reddit Game of the Day 2026 entry, built on Spider Paint.">', header)
header = re.sub(r'data-title-en="[^"]*" data-title-hu="[^"]*"', 'data-title-en="Spider-Diorama — build a little world in 3D | Tüskék és Gyökerek" data-title-hu="Spider-Diorama — építs kis világot 3D-ben | Tüskék és Gyökerek"', header)
header = header.replace(' aria-current="page">Spider Paint</a>', '>Spider Paint</a>')
header = header.replace('<a href="spider-diorama.html" data-lang-link="spider-diorama.html">Spider-Diorama</a>', '<a href="spider-diorama.html" data-lang-link="spider-diorama.html" aria-current="page">Spider-Diorama</a>', 1)
footer = src[src.index('</main>'):]
footer = footer.replace('<span>3Draft · HEXAW · Spider Paint · Five Percent', '<span>3Draft · HEXAW · Spider Paint · Spider-Forge · Spider-Diorama · Five Percent')
footer = footer.replace('<script src="app.js"></script>', '<script src="app.js"></script>' + script)
(site / 'spider-diorama.html').write_text(header + '<main>' + hero + motto + how + play + cheat + links + footer)
print('written', (site / 'spider-diorama.html').stat().st_size)
