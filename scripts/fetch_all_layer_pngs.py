import json
import re
import urllib.request
from pathlib import Path

H = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}


def fetch(url: str) -> str:
    return urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=15).read().decode("utf-8", "ignore")


def main() -> None:
    targets = [
        ("vegetables", "lettuce"),
        ("vegetables", "tomato"),
        ("vegetables", "onion"),
        ("vegetables", "cucumber"),
        ("food", "burger_sandwich"),
        ("food", "bun"),
        ("food", "bread"),
        ("food", "cheese"),
        ("food", "bacon"),
        ("food", "fried_egg"),
        ("food", "ham"),
        ("food", "steak"),
        ("food", "cutlet"),
        ("food", "ketchup"),
        ("food", "mayonnaise"),
        ("food", "mustard"),
        ("food", "sauce"),
        ("food", "barbecue"),
    ]
    catalog = {}
    for section, slug in targets:
        # Check the category page HTML for all PNGs (removing /small/)
        urls = []
        for page_url in (
            f"https://pngimg.com/imgs/{section}/{slug}/",
            f"https://pngimg.com/uploads/{slug}/",
        ):
            try:
                html = fetch(page_url)
                matches = re.findall(r'[^\s"\'<>]+\.png', html, flags=re.I)
                for m in matches:
                    if "/small/" in m:
                        m = m.replace("/small/", "/")
                    if not m.startswith("http"):
                        if m.startswith("/"):
                            m = "https://pngimg.com" + m
                        else:
                            m = f"https://pngimg.com/uploads/{slug}/{m}"
                    if f"/uploads/{slug}/" in m.lower() and m not in urls:
                        urls.append(m)
            except Exception:
                pass
        catalog[slug] = urls[:20]
        print(f"{slug}: {len(urls)} found -> {urls[:3]}")

    Path("scripts/pngimg_catalog.json").write_text(json.dumps(catalog, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
