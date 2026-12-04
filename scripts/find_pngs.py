import json
import re
import urllib.request
from pathlib import Path
from PIL import Image

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    return urllib.request.urlopen(req, timeout=15).read().decode("utf-8", "ignore")


def download(url: str, dest: Path) -> bool:
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        data = urllib.request.urlopen(req, timeout=20).read()
        if len(data) < 1500:
            return False
        dest.write_bytes(data)
        return True
    except Exception:
        return False


def main() -> None:
    img_dir = Path("static/images")
    # Re-crop empanadas cleanly excluding top-left pizza tip completely (or fetch Unsplash/Wikimedia)
    src_pe = Path(r"C:\Users\ADM\.gemini\antigravity\brain\d28e04d5-b910-49f9-8d5e-ae23d170117c\pizza_empanadas_clean_1796364224083.jpg")
    if src_pe.exists():
        with Image.open(src_pe) as im:
            w, h = im.size
            # x=0.62..0.985, y=0.38..0.92 avoids top-left pizza tip completely while showing whole + cut empanadas!
            emp = im.crop((int(w * 0.62), int(h * 0.38), int(w * 0.985), int(h * 0.92)))
            emp = emp.convert("RGB")
            emp.thumbnail((900, 900), Image.Resampling.LANCZOS)
            emp.save(img_dir / "empanadas.webp", format="WEBP", quality=88)
            print("Saved clean empanadas.webp")

    # Also crop Chorilomo cleanly from milanesa_sandwich_1796364192043.jpg (bottom-right chorizo+steak)
    src_mc = Path(r"C:\Users\ADM\.gemini\antigravity\brain\d28e04d5-b910-49f9-8d5e-ae23d170117c\milanesa_sandwich_1796364192043.jpg")
    if src_mc.exists():
        with Image.open(src_mc) as im:
            w, h = im.size
            mila = im.crop((int(w * 0.04), int(h * 0.14), int(w * 0.66), int(h * 0.88)))
            mila = mila.convert("RGB")
            mila.thumbnail((900, 900), Image.Resampling.LANCZOS)
            mila.save(img_dir / "milanesa-sandwich.webp", format="WEBP", quality=88)
            print("Saved focused milanesa-sandwich.webp")

    # Fetch real transparent PNG cutouts from pngimg.com
    slugs = [
        "burger",
        "bun",
        "cheese",
        "bacon",
        "fried_egg",
        "lettuce",
        "tomato",
        "onion",
        "ham",
        "steak",
        "bread",
        "pickle",
        "ketchup",
        "mayonnaise",
        "sauce",
        "cutlet",
    ]
    cand_dir = Path("scripts/layer_candidates")
    cand_dir.mkdir(parents=True, exist_ok=True)
    results = {}

    for slug in slugs:
        url = f"https://pngimg.com/imgs/food/{slug}/"
        try:
            html = fetch(url)
            raw = re.findall(r"https://pngimg\.com/uploads/[^\s\"'<>]+\.png", html, flags=re.I)
            # Filter to this slug and upgrade /small/ to full size
            urls = []
            for r in raw:
                if f"/uploads/{slug}/" in r.lower() or f"/{slug}_" in r.lower():
                    full = r.replace("/small/", "/")
                    if full not in urls:
                        urls.append(full)
            results[slug] = urls[:6]
            # Download up to 4 candidates per slug
            for idx, u in enumerate(urls[:4]):
                dest = cand_dir / f"{slug}_{idx}.png"
                if download(u, dest):
                    print("DL", dest.name, dest.stat().st_size)
        except Exception as e:
            results[slug] = [f"ERR:{e}"]

    Path("scripts/pngimg_urls.json").write_text(json.dumps(results, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
