"""
Copies and optimizes generated food photographs into static/images/
and creates crisp transparent SVG visual layers for the Burger Customizer
plus the official Roti Bombal vector badge & favicon.
"""

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ARTIFACT_DIR = Path(r"C:\Users\ADM\.gemini\antigravity\brain\d28e04d5-b910-49f9-8d5e-ae23d170117c")
IMG_DIR = ROOT / "static" / "images"
LAYERS_DIR = IMG_DIR / "layers"

PHOTO_MAP = {
    "hero_burger_1796364129844.jpg": ("hero-burger.webp", 1400),
    "burger_copada_v2_1796364172976.jpg": ("burger-copada.webp", 900),
    "burger_verdadera_1796364131916.jpg": ("burger-verdadera.webp", 900),
    "burger_clasica_1796364136658.jpg": ("burger-clasica.webp", 900),
    "lomo_argentino_1796364138091.jpg": ("lomo-argentino.webp", 900),
    "milanesa_sandwich_1796364192043.jpg": ("milanesa-sandwich.webp", 900),
    "papas_cheddar_1796364190333.jpg": ("papas-cheddar.webp", 900),
    "pizza_empanadas_clean_1796364224083.jpg": ("pizza-empanadas.webp", 900),
    "cocina_grill_v2_1796364215867.jpg": ("cocina-grill.webp", 1100),
}

# Official Roti Bombal mark observed at rotibombal.alacarta.online:
# Deep espresso circle (#260D05), crisp white spatula left, thin vertical divider, condensed emerald RB right.
LOGO_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
  <defs>
    <radialGradient id="rbBg" cx="35%" cy="30%" r="75%">
      <stop offset="0%" stop-color="#361409"/>
      <stop offset="100%" stop-color="#1E0903"/>
    </radialGradient>
  </defs>
  <circle cx="100" cy="100" r="96" fill="url(#rbBg)" stroke="#F5A623" stroke-opacity="0.22" stroke-width="3"/>
  <!-- White Grill Spatula -->
  <g fill="#FFFFFF" transform="translate(45, 58)">
    <rect x="0" y="0" width="28" height="36" rx="5"/>
    <rect x="6" y="6" width="3.5" height="22" rx="1.75" fill="#230B04"/>
    <rect x="12.25" y="6" width="3.5" height="22" rx="1.75" fill="#230B04"/>
    <rect x="18.5" y="6" width="3.5" height="22" rx="1.75" fill="#230B04"/>
    <rect x="12" y="34" width="4" height="18" rx="1.5"/>
    <rect x="10" y="50" width="8" height="32" rx="4"/>
  </g>
  <!-- Vertical Divider -->
  <rect x="92" y="54" width="2.5" height="92" rx="1.25" fill="#FFFFFF" opacity="0.92"/>
  <!-- Condensed Forest Green RB -->
  <text x="105" y="128" font-family="Impact, 'Arial Narrow', 'Bebas Neue', sans-serif" font-weight="900" font-size="80" letter-spacing="-2" fill="#0D7A32">RB</text>
</svg>
"""

LAYER_SVGS = {
    "bun-brioche": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 110">
  <defs>
    <linearGradient id="briocheTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E79A43"/>
      <stop offset="55%" stop-color="#C86D1F"/>
      <stop offset="100%" stop-color="#8A420E"/>
    </linearGradient>
    <radialGradient id="briocheShine" cx="38%" cy="28%" r="45%">
      <stop offset="0%" stop-color="#FFD494" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#FFD494" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <path d="M26 92 C26 28, 108 8, 210 8 C312 8, 394 28, 394 92 C394 102, 376 105, 210 105 C44 105, 26 102, 26 92 Z" fill="url(#briocheTop)"/>
  <path d="M40 84 C45 36, 120 16, 210 16 C300 16, 375 36, 380 84 Z" fill="url(#briocheShine)"/>
  <path d="M32 95 Q210 104 388 95" stroke="#5A2807" stroke-width="4" fill="none" opacity="0.45"/>
</svg>""",
    "bun-papa": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 110">
  <defs>
    <linearGradient id="papaTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#F6CB77"/>
      <stop offset="60%" stop-color="#DFA13C"/>
      <stop offset="100%" stop-color="#AC6F1B"/>
    </linearGradient>
  </defs>
  <path d="M28 92 C28 32, 110 12, 210 12 C310 12, 392 32, 392 92 C392 102, 375 105, 210 105 C45 105, 28 102, 28 92 Z" fill="url(#papaTop)"/>
  <ellipse cx="165" cy="40" rx="75" ry="18" fill="#FFF0BD" opacity="0.45"/>
</svg>""",
    "bun-sesamo": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 110">
  <defs>
    <linearGradient id="sesamoTop" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#DC8D3C"/>
      <stop offset="65%" stop-color="#B8641B"/>
      <stop offset="100%" stop-color="#7F3B09"/>
    </linearGradient>
  </defs>
  <path d="M26 92 C26 28, 108 8, 210 8 C312 8, 394 28, 394 92 C394 102, 376 105, 210 105 C44 105, 26 102, 26 92 Z" fill="url(#sesamoTop)"/>
  <g fill="#FFF3D6" opacity="0.92">
    <ellipse cx="120" cy="42" rx="6" ry="3" transform="rotate(-18 120 42)"/>
    <ellipse cx="160" cy="28" rx="6" ry="3" transform="rotate(14 160 28)"/>
    <ellipse cx="206" cy="24" rx="6" ry="3" transform="rotate(-6 206 24)"/>
    <ellipse cx="255" cy="30" rx="6" ry="3" transform="rotate(20 255 30)"/>
    <ellipse cx="300" cy="44" rx="6" ry="3" transform="rotate(-14 300 44)"/>
    <ellipse cx="145" cy="58" rx="6" ry="3" transform="rotate(10 145 58)"/>
    <ellipse cx="192" cy="48" rx="6" ry="3" transform="rotate(-20 192 48)"/>
    <ellipse cx="238" cy="52" rx="6" ry="3" transform="rotate(12 238 52)"/>
    <ellipse cx="282" cy="60" rx="6" ry="3" transform="rotate(-12 282 60)"/>
    <ellipse cx="95" cy="64" rx="6" ry="3" transform="rotate(22 95 64)"/>
    <ellipse cx="326" cy="64" rx="6" ry="3" transform="rotate(-24 326 64)"/>
  </g>
</svg>""",
    "bun-bottom": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 56">
  <defs>
    <linearGradient id="bunBot" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#D78839"/>
      <stop offset="45%" stop-color="#B9661E"/>
      <stop offset="100%" stop-color="#7D3B0D"/>
    </linearGradient>
  </defs>
  <rect x="28" y="4" width="364" height="44" rx="18" fill="url(#bunBot)"/>
  <rect x="36" y="4" width="348" height="8" rx="4" fill="#F2B974" opacity="0.5"/>
</svg>""",
    "patty": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 52">
  <defs>
    <linearGradient id="meatGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6A2E1A"/>
      <stop offset="50%" stop-color="#4A1D0E"/>
      <stop offset="100%" stop-color="#2D0F06"/>
    </linearGradient>
  </defs>
  <path d="M22 24 C22 10, 46 6, 210 6 C374 6, 398 10, 398 24 C398 40, 374 46, 210 46 C46 46, 22 40, 22 24 Z" fill="url(#meatGrad)"/>
  <ellipse cx="115" cy="18" rx="34" ry="5" fill="#230A04" opacity="0.65" transform="rotate(-4 115 18)"/>
  <ellipse cx="215" cy="20" rx="42" ry="5" fill="#230A04" opacity="0.65"/>
  <ellipse cx="308" cy="18" rx="32" ry="5" fill="#230A04" opacity="0.65" transform="rotate(4 308 18)"/>
  <path d="M40 34 Q210 42 380 34" stroke="#8C4327" stroke-width="2.5" fill="none" opacity="0.45"/>
</svg>""",
    "cheddar": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 38">
  <defs>
    <linearGradient id="chedGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFC233"/>
      <stop offset="100%" stop-color="#E5890A"/>
    </linearGradient>
  </defs>
  <path d="M24 8 L396 8 L390 18 L345 18 L328 35 L312 18 L248 18 L226 37 L206 18 L138 18 L116 34 L98 18 L30 18 Z" fill="url(#chedGrad)" stroke="#C66B04" stroke-width="1.5" stroke-linejoin="round"/>
</svg>""",
    "cheese-tivo": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 36">
  <path d="M26 8 L394 8 L388 18 L330 28 L292 17 L214 31 L176 17 L104 28 L66 17 L32 18 Z" fill="#FBE8A6" stroke="#D9B65B" stroke-width="1.5"/>
</svg>""",
    "cheese-barra": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 26">
  <rect x="28" y="4" width="364" height="16" rx="5" fill="#FFF3C4" stroke="#E0C374" stroke-width="1.5"/>
</svg>""",
    "bacon": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 34">
  <g>
    <path d="M28 16 Q95 4 165 16 T300 16 T392 14 L392 26 Q300 28 165 26 T28 26 Z" fill="#8B2318"/>
    <path d="M35 18 Q100 9 168 18 T302 18 T386 17" stroke="#F4B29D" stroke-width="3.5" fill="none" opacity="0.85"/>
    <path d="M44 23 Q120 15 210 23 T378 22" stroke="#5E120A" stroke-width="2.5" fill="none" opacity="0.7"/>
  </g>
</svg>""",
    "egg": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 44">
  <path d="M48 26 C40 14, 110 10, 210 10 C310 10, 380 15, 372 26 C364 36, 300 40, 210 38 C120 36, 56 38, 48 26 Z" fill="#FFFDF8" stroke="#E5DDD0" stroke-width="2"/>
  <ellipse cx="210" cy="18" rx="48" ry="15" fill="#FFB81C"/>
  <ellipse cx="196" cy="13" rx="14" ry="4" fill="#FFE89E" opacity="0.8"/>
</svg>""",
    "ham": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 26">
  <path d="M28 12 Q210 3 392 12 L386 22 Q210 18 34 22 Z" fill="#E88B8C" stroke="#C7676A" stroke-width="1.5"/>
</svg>""",
    "lettuce": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 36">
  <path d="M22 18 Q45 5 72 17 Q98 4 128 16 Q158 3 190 17 Q222 4 252 16 Q284 4 316 17 Q348 5 376 16 Q398 10 398 22 Q370 33 340 24 Q306 34 274 23 Q240 34 206 23 Q172 34 140 23 Q106 34 74 23 Q44 33 22 18 Z" fill="#2CA03B" stroke="#1B7025" stroke-width="1.8"/>
  <path d="M42 18 Q125 11 210 18 T378 18" stroke="#65D66B" stroke-width="2" fill="none" opacity="0.55"/>
</svg>""",
    "tomato": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 28">
  <rect x="44" y="5" width="160" height="18" rx="8" fill="#D92E20" stroke="#9B1B10" stroke-width="1.5"/>
  <rect x="216" y="5" width="160" height="18" rx="8" fill="#E5392B" stroke="#9B1B10" stroke-width="1.5"/>
  <rect x="56" y="9" width="136" height="4" rx="2" fill="#FF8C7A" opacity="0.55"/>
  <rect x="228" y="9" width="136" height="4" rx="2" fill="#FF8C7A" opacity="0.55"/>
</svg>""",
    "onion-caramelized": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 26">
  <path d="M48 16 Q92 6 138 15 T228 14 T318 15 T374 14" stroke="#8C4814" stroke-width="7" stroke-linecap="round" fill="none"/>
  <path d="M62 18 Q112 9 162 17 T262 16 T356 17" stroke="#BA6C24" stroke-width="4" stroke-linecap="round" fill="none"/>
</svg>""",
    "onion-raw": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 24">
  <ellipse cx="120" cy="12" rx="54" ry="7" fill="none" stroke="#9D3576" stroke-width="5"/>
  <ellipse cx="215" cy="12" rx="58" ry="7" fill="none" stroke="#F4D7EA" stroke-width="3"/>
  <ellipse cx="305" cy="12" rx="52" ry="7" fill="none" stroke="#8E2967" stroke-width="5"/>
</svg>""",
    "pickles": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 22">
  <rect x="65" y="5" width="76" height="12" rx="6" fill="#4A7E29" stroke="#2C4F16" stroke-width="1.5"/>
  <rect x="172" y="5" width="76" height="12" rx="6" fill="#589432" stroke="#2C4F16" stroke-width="1.5"/>
  <rect x="278" y="5" width="76" height="12" rx="6" fill="#4A7E29" stroke="#2C4F16" stroke-width="1.5"/>
</svg>""",
    "sauce-lactonesa": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 20">
  <path d="M44 10 Q85 2 126 10 T210 10 T294 10 T376 10" stroke="#FFF4D8" stroke-width="8" stroke-linecap="round" fill="none"/>
  <circle cx="110" cy="9" r="1.8" fill="#2E7D32"/>
  <circle cx="195" cy="11" r="1.8" fill="#2E7D32"/>
  <circle cx="280" cy="9" r="1.8" fill="#2E7D32"/>
</svg>""",
    "sauce-bbq": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 20">
  <path d="M46 10 Q90 3 135 11 T225 10 T315 11 T374 10" stroke="#5F1B0E" stroke-width="8" stroke-linecap="round" fill="none"/>
  <path d="M60 9 Q130 5 210 10 T355 9" stroke="#8A2F1D" stroke-width="3" stroke-linecap="round" fill="none"/>
</svg>""",
    "sauce-spicy": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 20">
  <path d="M46 10 Q90 3 135 11 T225 10 T315 11 T374 10" stroke="#D9381E" stroke-width="7.5" stroke-linecap="round" fill="none"/>
</svg>""",
    "sauce-mustard": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 20">
  <path d="M46 10 Q90 3 135 11 T225 10 T315 11 T374 10" stroke="#EAB308" stroke-width="7.5" stroke-linecap="round" fill="none"/>
</svg>""",
    "adicional-generic": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 22">
  <rect x="64" y="5" width="292" height="12" rx="6" fill="#F5A623" opacity="0.85"/>
</svg>""",
    "extra-fries-cheddar": """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 34">
  <g fill="#FBBF24" stroke="#B45309" stroke-width="1.2">
    <rect x="44" y="10" width="54" height="12" rx="4" transform="rotate(-8 44 10)"/>
    <rect x="96" y="8" width="60" height="12" rx="4" transform="rotate(6 96 8)"/>
    <rect x="166" y="10" width="58" height="12" rx="4" transform="rotate(-5 166 10)"/>
    <rect x="234" y="9" width="60" height="12" rx="4" transform="rotate(7 234 9)"/>
    <rect x="304" y="11" width="56" height="12" rx="4" transform="rotate(-6 304 11)"/>
  </g>
  <path d="M52 14 Q140 24 220 14 T365 16" stroke="#F59E0B" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.9"/>
</svg>""",
}


def main() -> None:
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    LAYERS_DIR.mkdir(parents=True, exist_ok=True)

    for src_name, (dest_name, max_w) in PHOTO_MAP.items():
        src_path = ARTIFACT_DIR / src_name
        dest_path = IMG_DIR / dest_name
        if src_path.exists():
            with Image.open(src_path) as im:
                im = im.convert("RGB")
                if im.width > max_w:
                    ratio = max_w / im.width
                    im = im.resize((max_w, int(im.height * ratio)), Image.Resampling.LANCZOS)
                im.save(dest_path, format="WEBP", quality=86, method=6)
                print(f"Saved {dest_path} ({im.size})")
        else:
            print(f"MISSING {src_path}")

    (IMG_DIR / "logo-rb.svg").write_text(LOGO_SVG, encoding="utf-8")
    for key, svg in LAYER_SVGS.items():
        (LAYERS_DIR / f"{key}.svg").write_text(svg, encoding="utf-8")
    print(f"Generated {len(LAYER_SVGS)} ingredient SVG layers and logo-rb.svg")


if __name__ == "__main__":
    main()
