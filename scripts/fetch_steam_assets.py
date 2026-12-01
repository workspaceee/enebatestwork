"""Dev tool: download official store art from Steam's public CDN (publisher-supplied library assets).
Covers: library_600x900 -> WebP 300w + 600w. Heroes: library_hero -> WebP 960w + 1600w, logo.png -> WebP.
Writes marketplace/public/media/{covers,heroes}/ and media/assets.json (source URL per file).
Game art (c) respective publishers; used for a non-commercial demo. Not fetched from any reseller CDN.
Run: python3 scripts/fetch_steam_assets.py
"""
import io, json, pathlib, urllib.request
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent / "marketplace" / "public" / "media"
CDN = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/{id}/{file}"
GAMES = {
    "cyberpunk-2077": 1091500, "elden-ring": 1245620, "baldurs-gate-3": 1086940, "the-witcher-3-wild-hunt": 292030,
    "red-dead-redemption-2": 1174180, "god-of-war": 1593500, "black-myth-wukong": 2358720, "palworld": 1623730,
    "hogwarts-legacy": 990080, "stardew-valley": 413150, "hades": 1145360, "hollow-knight": 367520,
    "sekiro-shadows-die-twice": 814380, "forza-horizon-5": 1551360, "starfield": 1716740, "helldivers-2": 553850,
    "it-takes-two": 1426210, "split-fiction": 2001120, "ready-or-not": 1144200, "lethal-company": 1966720,
    "terraria": 105600, "doom-eternal": 782330, "resident-evil-4": 2050650, "monster-hunter-wilds": 2246340,
    "kingdom-come-deliverance-2": 1771300,
}
HEROES = ["cyberpunk-2077", "elden-ring", "baldurs-gate-3", "black-myth-wukong", "split-fiction"]


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "nemx-demo-asset-fetch/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def save_webp(img, path, width, quality=80):
    im = img.copy()
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "WEBP", quality=quality, method=6)


def main():
    manifest = {"note": "Game art (c) respective publishers, used for a non-commercial demo. Source: Steam store CDN (official library assets).", "files": {}}
    for slug, app in GAMES.items():
        try:
            url = CDN.format(id=app, file="library_600x900.jpg")
            img = Image.open(io.BytesIO(get(url))).convert("RGB")
            for w in (300, 600):
                save_webp(img, ROOT / "covers" / f"{slug}-{w}.webp", w)
            manifest["files"][f"covers/{slug}"] = {"steam_app_id": app, "source": url}
            print("cover ok", slug)
        except Exception as e:  # noqa
            print("cover FAIL", slug, e)
    for slug in HEROES:
        app = GAMES[slug]
        try:
            url = CDN.format(id=app, file="library_hero.jpg")
            img = Image.open(io.BytesIO(get(url))).convert("RGB")
            for w in (960, 1600):
                save_webp(img, ROOT / "heroes" / f"{slug}-{w}.webp", w, 78)
            lurl = CDN.format(id=app, file="logo.png")
            logo = Image.open(io.BytesIO(get(lurl))).convert("RGBA")
            save_webp(logo, ROOT / "heroes" / f"{slug}-logo.webp", 640, 90)
            manifest["files"][f"heroes/{slug}"] = {"steam_app_id": app, "source": url, "logo": lurl}
            print("hero ok", slug)
        except Exception as e:  # noqa
            print("hero FAIL", slug, e)
    (ROOT / "assets.json").write_text(json.dumps(manifest, indent=1))


if __name__ == "__main__":
    main()
