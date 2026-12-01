#!/usr/bin/env python3
"""Festive ThuraGirl mascots: the drawings, and the script that switches them on by date.

Each look is the everyday mascot (same head, same proportions) with its own headband, eyes,
earring and one festive idea. Run from the repo root:

    python3 src/festive.py                 # writes src/festive.js and web/festive.js
    python3 src/festive.py --export DIR    # also writes mascot-*.svg and icon-*.svg into DIR

src/festive.js is generated: change the drawings or the dates here, then run this again and
`python3 src/build.py` (app) and `python3 src/build_site.py` (website).
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INK = "#0A0A0A"
S = f'stroke="{INK}" stroke-linejoin="round" stroke-linecap="round"'

# The everyday mascot, in a 64-unit box (same paths as the #tg symbol and app-icon.svg).
HAIR = "M9 36 C 9 17, 19 6, 32 6 C 45 6, 55 17, 55 36 C 55 44, 54 50, 51.5 53 C 50 54.8, 47 54.5, 47 51.5 L 47 41.5 L 17 41.5 L 17 51.5 C 17 54.5, 14 54.8, 12.5 53 C 10 50, 9 44, 9 36 Z"
BAND = "M11 27.5 C 14 18, 22.5 13.5, 32 13.5 C 41.5 13.5, 50 18, 53 27.5 C 53.35 28.75, 52.6 30, 51 30 L 13 30 C 11.4 30, 10.65 28.75, 11 27.5 Z"
FACE = "M17 35 C 17 31.2, 19.2 29.8, 22.6 29.8 L 41.4 29.8 C 44.8 29.8, 47 31.2, 47 35 L 47 43 C 47 49.8, 40.8 54, 32 54 C 23.2 54, 17 49.8, 17 43 Z"
HEART = "M0,-3 C-1.5,-6 -6,-5 -6,-1.5 C-6,2 -2,4.5 0,6.5 C2,4.5 6,2 6,-1.5 C6,-5 1.5,-6 0,-3Z"


# ---------- small shapes ----------
def heart(x, y, s, rot=0, fill="#F43F5E", sw=1.6):
    return f'<path d="{HEART}" transform="translate({x},{y}) rotate({rot}) scale({s})" fill="{fill}" {S} stroke-width="{sw / s:.2f}"/>'


def spark(x, y, s, fill="#FFC83D"):
    return f'<path d="M0 -4 Q.6 -.6 4 0 Q.6 .6 0 4 Q-.6 .6 -4 0 Q-.6 -.6 0 -4Z" transform="translate({x},{y}) scale({s})" fill="{fill}"/>'


def blossom(x, y, s, fill="#FFD45C", centre="#D62828"):
    petals = "".join(f'<circle cx="0" cy="-2.9" r="2.3" transform="rotate({a})" fill="{fill}" {S} stroke-width="{1.3 / s:.2f}"/>' for a in range(0, 360, 72))
    return f'<g transform="translate({x},{y}) scale({s})">{petals}<circle r="2.6" fill="{fill}"/><circle r="1.3" fill="{centre}"/></g>'


def flower(x, y, s, fill, centre="#FFC83D", rot=0):
    petals = "".join(f'<ellipse cx="0" cy="-2.9" rx="2.1" ry="2.9" transform="rotate({a})" fill="{fill}"/>' for a in range(0, 360, 72))
    return f'<g transform="translate({x},{y}) rotate({rot}) scale({s})">{petals}<circle r="1.5" fill="{centre}"/></g>'


def water_drop(x, y, s):
    return (f'<g transform="translate({x},{y}) scale({s})"><path d="M0,-6.4 C 2.4,-2.8 4.2,-.4 4.2,2 A4.2,4.2 0 1 1 -4.2,2 C-4.2,-.4 -2.4,-2.8 0,-6.4Z" fill="#7DD3F7" {S} stroke-width="{1.7 / s:.2f}"/>'
            f'<path d="M-2.3 2.2 a2.4 2.4 0 0 0 1.9 2.2" fill="none" stroke="#FFFFFF" stroke-width="{1.1 / s:.2f}" stroke-linecap="round"/></g>')


def asterisk(x, y, r, opacity=1):
    arms = "".join(f'<path d="M0 {-r} V{r}" transform="rotate({a})"/>' for a in (0, 60, 120))
    return f'<g transform="translate({x},{y})" stroke="#FFFFFF" stroke-width="{r * .36:.1f}" stroke-linecap="round" opacity="{opacity}">{arms}</g>'


def grad(name, top, bottom, diagonal=False):
    xy = 'x1="0" y1="0" x2="1" y2="1"' if diagonal else 'x1="0" y1="0" x2="0" y2="1"'
    return f'<linearGradient id="tg-{name}" {xy}><stop offset="0%" stop-color="{top}"/><stop offset="100%" stop-color="{bottom}"/></linearGradient>'


# ---------- face parts ----------
def eye(cx, glint="circle", ring=INK):
    g = (f'<circle cx="{cx + 1.2}" cy="38.6" r="1.3" fill="#FFFFFF"/>' if glint == "circle" else spark(cx + 0.6, 39.2, 0.62, "#FFFFFF"))
    return f'<g class="tg-eye"><ellipse cx="{cx}" cy="40" rx="3.4" ry="4.2" fill="{ring}"/><ellipse cx="{cx}" cy="40" rx="2.6" ry="3.4" fill="url(#tg-eye)"/>{g}</g>'


def heart_eye(cx):
    return f'<g class="tg-eye">{heart(cx, 39.6, .66, 0, "url(#tg-big)", 1.7)}<circle cx="{cx - 1.5}" cy="38.2" r=".95" fill="#FFFFFF"/></g>'


def cheeks(fill="#FBB6CE", r=1.6, extra=""):
    return f'<circle cx="22.5" cy="46" r="{r}" fill="{fill}"{extra}/><circle cx="41.5" cy="46" r="{r}" fill="{fill}"{extra}/>'


def stud(fill):
    """A plain round earring in a festive colour."""
    return f'<circle cx="47" cy="37.5" r="2.3" fill="{fill}" {S} stroke-width="1.6"/><circle cx="46.3" cy="36.8" r=".7" fill="#FFFFFF"/>'


EARRING = f'<circle cx="47" cy="37.5" r="2.2" fill="url(#tg-dot)" {S} stroke-width="1.6"/><circle cx="47" cy="37.5" r="0.8" fill="#FFFFFF"/>'
SMILE = f'<path d="M29 48 Q 32 51 35 48" stroke="{INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
GLOSS = '<path d="M17.5 22.5 C 21 18.6, 26 16.8, 31 16.5" fill="none" stroke="{c}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>'

# ---------- the looks ----------
EVERYDAY = dict(name="Everyday", hair=("#FBB6CE", "#EC4899"), band=("#0FBFB6", "#0AA39B"), eye_colours=("#A7F3D0", "#0FBFB6", "#0D9488"), skin="#FFE4CC",
                defs="", under="", band_art="", show_band=True, on_head="", eyes=eye(26) + eye(38), cheeks=cheeks(), mouth=SMILE, earring=EARRING, over="",
                icon_bg=("#EAF8F6", "#C9F1EA"), icon_art="", icon_scale=6.4, icon_y=61.5)
LOOKS = {"default": EVERYDAY}


def look(key, **changes):
    LOOKS[key] = dict(EVERYDAY, **changes)


# New Year: gold headband, a small party hat sitting on the hair line, star eyes, a little confetti.
HAT = "M30 6.4 L40.4 -6.6 L44.8 10.2 Q 37.4 10.8 30 6.4 Z"
party_hat = (f'<clipPath id="tg-hatclip"><path d="{HAT}"/></clipPath><path d="{HAT}" fill="#FFC83D"/>'
             f'<g clip-path="url(#tg-hatclip)" stroke="#EC4899" stroke-width="3" fill="none"><path d="M30 1.6 L50 6.6 M33 -4.6 L50 -.4"/></g>'
             f'<path d="{HAT}" fill="none" {S} stroke-width="2"/><circle cx="40.4" cy="-7.4" r="2.9" fill="#0FBFB6" {S} stroke-width="1.8"/>')
confetti = ('<circle cx="6" cy="12" r="1.5" fill="#EC4899"/><circle cx="58.5" cy="8" r="1.5" fill="#0FBFB6"/><circle cx="24" cy="-7" r="1.2" fill="#FFC83D"/>'
            '<rect x="13" y="-2" width="3.2" height="3.2" rx=".8" transform="rotate(22 14.6 -.4)" fill="#0FBFB6"/><rect x="54" y="-5" width="3" height="3" rx=".7" transform="rotate(-18 55.5 -3.5)" fill="#EC4899"/>'
            '<rect x="61" y="19" width="2.8" height="2.8" rx=".7" transform="rotate(30 62.4 20.4)" fill="#FFC83D"/>'
            '<path d="M2.5 24 q2 -1.8 0 -3.6 q-2 -1.8 0 -3.6" fill="none" stroke="#FFC83D" stroke-width="1.6" stroke-linecap="round"/><path d="M62.5 -2 q-2 1.8 0 3.6 q2 1.8 0 3.6" fill="none" stroke="#EC4899" stroke-width="1.6" stroke-linecap="round"/>')
look("newyear", name="New Year", band=("#FFD45C", "#F5A800"), band_art=GLOSS.format(c="#FFFFFF"), eyes=eye(26, "spark") + eye(38, "spark"), earring=stud("#FFC83D"),
     over=party_hat + confetti + spark(8.5, 2, .8), icon_bg=("#FFF3CC", "#FFE08A"), icon_scale=6.0, icon_y=82)


# Chinese New Year: two hair buns, red headband with a gold trim and one gold blossom.
def bun(cx):
    return (f'<circle cx="{cx}" cy="9.5" r="7.2" fill="url(#tg-hair)" {S} stroke-width="2"/>'
            f'<path d="M{cx - 3.6} 6.6 q3 -3.4 6.6 -1" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".6"/>')


look("cny", name="Chinese New Year", under=bun(12.2) + bun(51.8), band=("#F0564A", "#D62828"),
     band_art='<path d="M9 27.2 H55" stroke="#FFC83D" stroke-width="1.8"/>' + GLOSS.format(c="#FFFFFF"), on_head=blossom(32, 20, 1.15),
     cheeks=cheeks("#FB7185", 2.1), earring=stud("#FFC83D"), icon_bg=("#EF4B45", "#D0222C"))

# Valentine's Day: red headband with one white heart, heart eyes, heart earring.
look("valentine", name="Valentine's Day", defs=grad("big", "#FB7185", "#E11D48"), band=("#FB7185", "#E11D48"), band_art=GLOSS.format(c="#FFFFFF"),
     on_head=heart(32, 22, .9, 0, "#FFFFFF", 1.8), eyes=heart_eye(26) + heart_eye(38), cheeks=cheeks("#FDA4AF", 1.9), earring=heart(47, 38.3, .4, 8, sw=1.5),
     over=heart(57, 7, .5, 14, "#F43F5E", 1.5), icon_bg=("#FFE3EA", "#FFC2D2"))

# Songkran: flower-shirt headband, white powder on the cheeks, three water drops.
shirt = (flower(32, 21.6, 1.1, "#FFFFFF") + flower(21.6, 24.4, .8, "#FF9EC4", "#FFFFFF", 20) + flower(42.4, 24.4, .8, "#FFD45C", "#FFFFFF", -20)
         + "".join(f'<circle cx="{x}" cy="{y}" r=".8" fill="#FFFFFF"/>' for x, y in [(26.2, 17.6), (37.8, 17.6), (15.6, 27), (48.4, 27), (27, 27.4), (37, 27.4)]))
powder = "".join(f'<path d="M{cx - 2.0} 45.1 l4.2 -.9 M{cx - 2.0} 47.1 l4.2 -.9" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" fill="none"/>' for cx in (22.4, 41.6))
look("songkran", name="Songkran", band=("#22B8E6", "#0E8FC9"), band_art=shirt, cheeks=cheeks("#FBB6CE", 2.6, ' opacity=".55"') + powder,
     over=water_drop(57.5, 1, 1.0) + water_drop(6.5, 5.5, .72) + water_drop(63.6, 15.5, .5), icon_bg=("#DDF3FF", "#AEE0FA"))

# Halloween: ghost makeup (pale face, dark eye shadows, stitched smile), purple hair, one little ghost.
shadows = "".join(f'<ellipse cx="{cx}" cy="40.2" rx="4.7" ry="5.5" fill="#2B2140"/>' for cx in (26, 38))
stitched = (f'<path d="M27 48.4 Q 32 51.6 37 48.4" stroke="{INK}" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
            + "".join(f'<path d="M{x} {y - 1.1} V{y + 1.1}" stroke="{INK}" stroke-width="1.2" stroke-linecap="round"/>' for x, y in [(29.5, 49.7), (32, 50.1), (34.5, 49.7)]))
ghost = (f'<g transform="translate(57.5,3) rotate(8) scale(1.12)"><path d="M-5 6 V-1.5 A5 5 0 0 1 5 -1.5 V6 A1.667 1.667 0 0 1 1.667 6 A1.667 1.667 0 0 1 -1.667 6 A1.667 1.667 0 0 1 -5 6 Z" fill="#FFFFFF" {S} stroke-width="1.6"/>'
         f'<ellipse cx="-1.8" cy="-.8" rx=".95" ry="1.35" fill="{INK}"/><ellipse cx="1.8" cy="-.8" rx=".95" ry="1.35" fill="{INK}"/></g>')
look("halloween", name="Halloween", hair=("#C9B8F5", "#6D3FC4"), band=("#3A2D57", "#221A36"), band_art=GLOSS.format(c="#B9A6F0"), skin="#F4F0FB",
     eye_colours=("#F7FEE7", "#BEF264", "#65A30D"), eyes=shadows + eye(26, ring="#120D1F") + eye(38, ring="#120D1F"), cheeks="", mouth=stitched,
     earring=stud("#FB923C"), over=ghost, icon_bg=("#FFDDB5", "#FDB86B"))

# Christmas: a Santa hat in place of the headband; evergreen icon with asterisk snow.
santa_hat = (f'<path d="M10.5 26 C 10.5 10, 21 0.5, 34 0.5 C 47 0.5, 58 8, 60.8 23 L 53.6 26 Z" fill="url(#tg-santa)" {S} stroke-width="2"/>'
             f'<path d="M17 12 C 21 6.5, 27 4.2, 33 4" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity=".5"/>'
             f'<rect x="7.6" y="22.4" width="48.8" height="9.2" rx="4.6" fill="#FFFFFF" {S} stroke-width="2"/><circle cx="60.6" cy="26.4" r="4.6" fill="#FFFFFF" {S} stroke-width="2"/>')
snow = (asterisk(74, 104, 17) + asterisk(140, 44, 9, .8) + asterisk(440, 84, 13) + asterisk(52, 290, 11, .85) + asterisk(462, 318, 16) + asterisk(92, 440, 14)
        + asterisk(424, 452, 10, .85) + asterisk(256, 474, 8, .8) + asterisk(380, 30, 7, .7))
look("christmas", name="Christmas", defs=grad("santa", "#F0564A", "#D62839"), show_band=False, on_head=santa_hat, cheeks=cheeks("#FDA4AF", 1.9),
     earring=stud("#E5484D"), icon_bg=("#1E8A66", "#0F6149"), icon_art=snow)

FESTIVALS = ["newyear", "cny", "valentine", "songkran", "halloween", "christmas"]

# Chinese New Year's Day moves every year: (month, day), Bangkok calendar.
CNY = {2027: (2, 6), 2028: (1, 26), 2029: (2, 13), 2030: (2, 3), 2031: (1, 23), 2032: (2, 11), 2033: (1, 31), 2034: (2, 19), 2035: (2, 8), 2036: (1, 28)}


# ---------- assembling ----------
def mascot(key, prefix=""):
    """The mascot's drawing, as SVG markup in the 64-unit box. `prefix` keeps ids unique when several sit on one page."""
    v = LOOKS[key]
    a, b, c = v["eye_colours"]
    defs = ("<defs>" + grad("hair", *v["hair"]) + grad("band", *v["band"], diagonal=True)
            + f'<radialGradient id="tg-eye" cx="0.4" cy="0.3"><stop offset="0%" stop-color="{a}"/><stop offset="55%" stop-color="{b}"/><stop offset="100%" stop-color="{c}"/></radialGradient>'
            + '<radialGradient id="tg-dot" cx="0.5" cy="0.5"><stop offset="0%" stop-color="#A7F3D0"/><stop offset="100%" stop-color="#0FBFB6"/></radialGradient>'
            + f'<clipPath id="tg-bandclip"><path d="{BAND}"/></clipPath>' + v["defs"] + "</defs>")
    band = (f'<path d="{BAND}" fill="url(#tg-band)"/><g clip-path="url(#tg-bandclip)">{v["band_art"]}</g><path d="{BAND}" fill="none" {S} stroke-width="2"/>') if v["show_band"] else ""
    s = (defs + v["under"] + f'<path d="{HAIR}" fill="url(#tg-hair)" {S} stroke-width="2"/>' + band + f'<path d="{FACE}" fill="{v["skin"]}" {S} stroke-width="2"/>'
         + v["on_head"] + v["eyes"] + v["cheeks"] + v["mouth"] + v["earring"] + v["over"])
    # every id is "tg-…"; the page's own ids ("tg", "g-hair") never start with "tg-"
    return s.replace('id="tg-', f'id="{prefix}tg-').replace("url(#tg-", f"url(#{prefix}tg-")


# The square a look needs when it stands alone (browser tab icon): head plus whatever sits above or beside it.
ALONE = "-2 -13 68 70"


def head_svg(key, prefix=""):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{ALONE}" role="img" aria-label="ThuraGirl">{mascot(key, prefix)}</svg>'


def icon_svg(key, prefix=""):
    """Home screen icon: the head stays where the everyday icon has it (New Year is a touch smaller so the hat fits)."""
    v = LOOKS[key]
    sc = v["icon_scale"]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="ThuraGirl"><defs><linearGradient id="{prefix}bg" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0%" stop-color="{v["icon_bg"][0]}"/><stop offset="100%" stop-color="{v["icon_bg"][1]}"/></linearGradient></defs>'
            f'<rect width="512" height="512" fill="url(#{prefix}bg)"/>{v["icon_art"]}<g transform="translate({256 - 32 * sc:.1f},{v["icon_y"]}) scale({sc})">{mascot(key, prefix)}</g></svg>')


JS = r"""/* ThuraGirl festive mascots. GENERATED by src/festive.py: change the drawings or the dates there, not here. */
(function () {
  "use strict";
  var LOOKS = __LOOKS__;
  var CNY = __CNY__;
  var NS = "http://www.w3.org/2000/svg";

  // Which festival is on at this moment, by the calendar in Bangkok (UTC+7, no daylight saving). null = everyday.
  function pick(ms) {
    var t = new Date(ms + 7 * 3600e3), y = t.getUTCFullYear(), md = (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
    var c = CNY[y], cny = c && Math.abs(Date.UTC(y, t.getUTCMonth(), t.getUTCDate()) - Date.UTC(y, c[0] - 1, c[1])) <= 3 * 864e5;
    if (md === 214) return "valentine";                 // the day itself, even when Chinese New Year is the same week
    if (cny) return "cny";                               // 3 days before to 3 days after
    if (md >= 1226 || md <= 103) return "newyear";       // 26 Dec to 3 Jan
    if (md >= 210 && md <= 214) return "valentine";      // 10 to 14 Feb
    if (md >= 410 && md <= 416) return "songkran";       // 10 to 16 Apr
    if (md >= 1025 && md <= 1031) return "halloween";    // 25 to 31 Oct
    if (md >= 1215 && md <= 1225) return "christmas";    // 15 to 25 Dec
    return null;
  }

  // For checking a look on any day: add ?festive=songkran (or newyear, cny, valentine, halloween, christmas, off) to the address.
  var ask = null;
  try { ask = (/[?&]festive=([a-z]+)/.exec(location.search) || [])[1] || null; } catch (e) {}
  var key = ask === "off" ? null : (ask && LOOKS[ask] ? ask : pick(Date.now()));
  window.tgFestive = { key: key, pick: pick };
  if (!key) return;
  var art = LOOKS[key];

  // Only the logo at the top of the page and the browser tab icon dress up. Every other mascot on the page stays everyday.
  var TOP = ".logo > svg.tg > use, svg.mb-logo > use";

  function draw() {
    var base = document.getElementById("tg");
    if (!base || document.getElementById("tg-f")) return;
    var sym = document.createElementNS(NS, "symbol");
    sym.setAttribute("id", "tg-f"); sym.setAttribute("viewBox", base.getAttribute("viewBox"));
    sym.innerHTML = art;
    sym.style.overflow = "visible";                      // hats and drops sit outside the head's own box
    base.parentNode.appendChild(sym);
    document.documentElement.setAttribute("data-festive", key);
    var css = document.createElement("style");
    css.textContent = "svg.tgf{overflow:visible}" +
      ".tgf-logo{position:relative;display:inline-flex;line-height:0}.tgf-logo>img{clip-path:inset(0 0 0 21%)}" +
      ".tgf-logo>svg.tg{position:absolute;left:-.4%;top:-1.96%;width:19.76%;height:auto;aspect-ratio:50/52;margin:0}";
    document.head.appendChild(css);
    // browser tab icon
    var uri = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="' + NS + '" viewBox="__ALONE__">' + art + "</svg>");
    var links = document.querySelectorAll('link[rel="icon"]');
    for (var i = 0; i < links.length; i++) { links[i].removeAttribute("sizes"); links[i].type = "image/svg+xml"; links[i].href = uri; }
  }

  // The app's top logo is a drawing: point it at the festive head.
  function tops() {
    var u = document.querySelectorAll(TOP);
    for (var i = 0; i < u.length; i++) {
      if (u[i].getAttribute("href") === "#tg-f") continue;
      u[i].setAttribute("href", "#tg-f"); u[i].parentNode.classList.add("tgf");
    }
  }

  // The website's top wordmark is a picture with the everyday head in it: hide that head and stand the festive one in its place.
  function logos() {
    var imgs = document.querySelectorAll('header a.logo > img[src*="logo-day."],header a.logo > img[src*="logo-night."]');
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i], wrap = document.createElement("span"), svg = document.createElementNS(NS, "svg"), use = document.createElementNS(NS, "use");
      wrap.className = "tgf-logo"; img.parentNode.insertBefore(wrap, img); wrap.appendChild(img);
      svg.setAttribute("class", "tg tgf"); svg.setAttribute("viewBox", "7 4 50 52"); svg.setAttribute("aria-hidden", "true");
      use.setAttribute("href", "#tg-f"); svg.appendChild(use); wrap.appendChild(svg);
    }
  }

  var watching = false;
  function go() {
    draw(); tops(); logos();
    if (!watching && window.MutationObserver && document.body) {     // the app builds some screens after the page loads
      watching = true;
      new MutationObserver(tops).observe(document.body, { childList: true, subtree: true });
    }
  }
  draw();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
"""


def build_js():
    looks = {k: mascot(k) for k in FESTIVALS}
    return (JS.replace("__LOOKS__", json.dumps(looks, separators=(",", ":"))).replace("__CNY__", json.dumps({str(y): list(md) for y, md in CNY.items()}, separators=(",", ":")))
            .replace("__ALONE__", ALONE))


def main():
    js = build_js()
    (ROOT / "src" / "festive.js").write_text(js)
    (ROOT / "web" / "festive.js").write_text(js)
    print("wrote src/festive.js and web/festive.js (%d bytes)" % len(js))
    if "--export" in sys.argv:
        out = Path(sys.argv[sys.argv.index("--export") + 1])
        out.mkdir(parents=True, exist_ok=True)
        for k in LOOKS:
            (out / f"mascot-{k}.svg").write_text(head_svg(k))
            (out / f"icon-{k}.svg").write_text(icon_svg(k))
        print("exported %d looks to %s" % (len(LOOKS), out))


if __name__ == "__main__":
    main()
