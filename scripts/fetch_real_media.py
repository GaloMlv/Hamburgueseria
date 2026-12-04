import json
import re
import urllib.request
from pathlib import Path
from PIL import Image

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    return urllib.request.urlopen(req, timeout=15).read().decode("utf-8", "ignore")


def download_file(url: str, dest: Path) -> None:
    req = urllib.request.Request(url, headers=HEADERS)
    dest.write_bytes(urllib.request.urlopen(req, timeout=20).read())


def main() -> None:
    cats = [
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
        "sauce",
        "ketchup",
        "mayonnaise",
        "cutlet",
        "coca_cola",
        "beer",
    ]
    out = {}
    for c in cats:
        found = []
        for url in (f"https://pngimg.com/imgs/food/{c}/", f"https://pngimg.com/uploads/{c}/"):
            try:
                html = fetch_text(url)
                imgs = re.findall(rf"/uploads/{c}/[^\"'\s>]+\.png", html, flags=re.I)
                imgs = [i for i in imgs if "/small/" not in i]
                if not imgs:
                    imgs = re.findall(rf"/uploads/[^\"'\s>]*{c}[^\"'\s>]*\.png", html, flags=re.I)
                    imgs = [i for i in imgs if "/small/" not in i]
                if imgs:
                    found = list(dict.fromkeys(imgs))[:12]
                    break
            except Exception as e:
                continue
        out[c] = found

    Path("scripts/pngimg_index.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    for k, v in out.items():
        print(k, len(v), v[:3])

    # Also download / crop dedicated menu photos into static/images/
    img_dir = Path("static/images")
    img_dir.mkdir(parents=True, exist_ok=True)

    # 1. Crop pure Empanadas (right half) and pure Pizza (left half) from pizza_empanadas_clean
    src_pe = Path(r"C:\Users\ADM\.gemini\antigravity\brain\d28e04d5-b910-49f9-8d5e-ae23d170117c\pizza_empanadas_clean_1796364224083.jpg")
    if src_pe.exists():
        with Image.open(src_pe) as im:
            w, h = im.size
            # Empanadas occupy right half (~53% to 98% width, 28% to 92% height)
            emp = im.crop((int(w * 0.525), int(h * 0.25), int(w * 0.99), int(h * 0.93)))
            emp = emp.convert("RGB")
            emp.thumbnail((900, 900), Image.Resampling.LANCZOS)
            emp.save(img_dir / "empanadas.webp", format="WEBP", quality=88)

            # Pizza occupies left half (~3% to 58% width, 16% to 88% height)
            piz = im.crop((int(w * 0.03), int(h * 0.16), int(w * 0.56), int(h * 0.88)))
            piz = piz.convert("RGB")
            piz.thumbnail((900, 900), Image.Resampling.LANCZOS)
            piz.save(img_dir / "pizzas.webp", format="WEBP", quality=88)
            print("Saved cropped empanadas.webp and pizzas.webp cleanly")

    # 2. Download clean classic fries & drinks from Unsplash
    unsplash_targets = {
        "papas-clasicas.webp": "https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=900&q=85&auto=format&fit=crop",
        "bebida-gaseosa.webp": "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=900&q=85&auto=format&fit=crop",
        "bebida-cerveza.webp": "https://images.unsplash.com/photo-1608270586620-248524c67de9?w=900&q=85&auto=format&fit=crop",
    }
    for fname, u in unsplash_targets.items():
        try:
            tmp = img_dir / (fname + ".tmp")
            download_file(u, tmp)
            with Image.open(tmp) as im:
                im = im.convert("RGB")
                im.thumbnail((900, 900), Image.Resampling.LANCZOS)
                im.save(img_dir / fname, format="WEBP", quality=86)
            tmp.unlink(missing_ok=True)
            print("Saved", fname)
        except Exception as e:
            print("Failed", fname, e)


if __name__ == "__main__":
    main()
