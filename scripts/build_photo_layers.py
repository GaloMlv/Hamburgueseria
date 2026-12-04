"""
Builds crisp, isolated, transparent-background PNG photographic ingredient layers
extracted from studio food photography with tight elliptical/organic contours so
stacked layers blend seamlessly with zero background bleed or hard horizontal seams.
"""

from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ART = Path(r"C:\Users\ADM\.gemini\antigravity\brain\d28e04d5-b910-49f9-8d5e-ae23d170117c")
CAND = Path("scripts/layer_candidates")
OUT = Path("static/images/layers")


def _compute_alpha(
    rgb_arr: np.ndarray,
    shape_mode: str = "pill",
    lum_thresh: float = 36.0,
    top_fade: int = 8,
    bot_fade: int = 8,
) -> np.ndarray:
    h, w, _ = rgb_arr.shape
    yy, xx = np.mgrid[0:h, 0:w]
    nx = (xx - (w - 1) / 2.0) / ((w - 1) / 2.0)
    ny = yy / max(1.0, (h - 1))

    if shape_mode == "dome":
        # Tight elliptical dome covering the bun crown cleanly
        dist = (nx / 0.94) ** 2 + ((1.0 - ny) / 0.96) ** 2
        alpha = np.clip((1.04 - dist) / 0.12, 0.0, 1.0) * 255.0
    elif shape_mode == "bottom":
        # Tapered rounded lower bun silhouette
        dist = (nx / 0.95) ** 2 + (ny / 0.96) ** 2
        alpha = np.clip((1.06 - dist) / 0.14, 0.0, 1.0) * 255.0
    else:
        mask_img = Image.new("L", (w, h), 0)
        draw = ImageDraw.Draw(mask_img)
        draw.rounded_rectangle([6, 2, w - 6, h - 2], radius=min(22, h // 2), fill=255)
        alpha = np.array(mask_img.filter(ImageFilter.GaussianBlur(radius=3.0)), dtype=np.float32)

    # Key out dark studio background on left/right margins
    max_rgb = rgb_arr.max(axis=2).astype(np.float32)
    outer_x = np.clip((np.abs(nx) - 0.62) / 0.38, 0.0, 1.0)
    bg_alpha = np.clip((max_rgb - lum_thresh) / 24.0, 0.0, 1.0) * 255.0
    alpha = np.where(outer_x > 0.1, np.minimum(alpha, bg_alpha * outer_x + alpha * (1.0 - outer_x)), alpha)

    if top_fade > 0 and h > top_fade * 2:
        alpha[:top_fade, :] *= np.linspace(0.0, 1.0, top_fade)[:, None]
    if bot_fade > 0 and h > bot_fade * 2:
        alpha[-bot_fade:, :] *= np.linspace(1.0, 0.0, bot_fade)[:, None]

    return np.clip(alpha, 0, 255).astype(np.uint8)


def extract_layer(
    src_path: Path,
    box_pct: tuple[float, float, float, float],
    target_size: tuple[int, int],
    dest_name: str,
    shape_mode: str = "pill",
    lum_thresh: float = 36.0,
    top_fade: int = 8,
    bot_fade: int = 8,
    tint_rgb: tuple[float, float, float] | None = None,
    brightness: float = 1.0,
) -> Path:
    with Image.open(src_path) as im:
        im = im.convert("RGB")
        w, h = im.size
        x0, y0, x1, y1 = box_pct
        crop = im.crop((int(w * x0), int(h * y0), int(w * x1), int(h * y1)))
        crop = crop.resize(target_size, Image.Resampling.LANCZOS)

        if tint_rgb is not None:
            arr = np.array(crop, dtype=np.float32)
            arr[..., 0] *= tint_rgb[0]
            arr[..., 1] *= tint_rgb[1]
            arr[..., 2] *= tint_rgb[2]
            crop = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB")

        if brightness != 1.0:
            crop = ImageEnhance.Brightness(crop).enhance(brightness)

        rgb_arr = np.array(crop, dtype=np.uint8)
        alpha = _compute_alpha(
            rgb_arr,
            shape_mode=shape_mode,
            lum_thresh=lum_thresh,
            top_fade=top_fade,
            bot_fade=bot_fade,
        )
        rgba = np.dstack([rgb_arr, alpha])
        dest = OUT / dest_name
        Image.fromarray(rgba, mode="RGBA").save(dest, format="PNG", optimize=True)
        return dest


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    clasica = ART / "burger_clasica_1796364136658.jpg"
    copada = ART / "burger_copada_v2_1796364172976.jpg"
    verdadera = ART / "burger_verdadera_1796364131916.jpg"
    lomo = ART / "lomo_argentino_1796364138091.jpg"

    # --- BURGER BUNS ---
    extract_layer(clasica, (0.20, 0.165, 0.59, 0.305), (440, 118), "bun-brioche.png", shape_mode="dome", lum_thresh=40, top_fade=3, bot_fade=8)
    extract_layer(clasica, (0.20, 0.165, 0.59, 0.305), (440, 114), "bun-papa.png", shape_mode="dome", lum_thresh=40, top_fade=3, bot_fade=8, tint_rgb=(1.08, 1.06, 0.88), brightness=1.12)
    extract_layer(copada, (0.145, 0.135, 0.53, 0.295), (440, 118), "bun-sesamo.png", shape_mode="dome", lum_thresh=40, top_fade=3, bot_fade=8)
    extract_layer(clasica, (0.20, 0.715, 0.585, 0.785), (435, 58), "bun-bottom.png", shape_mode="bottom", lum_thresh=42, top_fade=6, bot_fade=3)

    # --- LOMO BREADS (wider crusty ciabatta) ---
    extract_layer(lomo, (0.24, 0.29, 0.745, 0.425), (540, 108), "lomo-bun-top.png", shape_mode="dome", lum_thresh=42, top_fade=3, bot_fade=8)
    extract_layer(lomo, (0.215, 0.695, 0.755, 0.775), (540, 62), "lomo-bun-bottom.png", shape_mode="bottom", lum_thresh=44, top_fade=6, bot_fade=3)

    # --- MEATS ---
    extract_layer(clasica, (0.215, 0.535, 0.585, 0.618), (430, 58), "patty.png", lum_thresh=32, top_fade=9, bot_fade=9)
    # Pure shredded vacío al disco (avoiding upper egg/bacon edge)
    extract_layer(lomo, (0.24, 0.555, 0.73, 0.608), (525, 54), "lomo-vacio.png", lum_thresh=32, top_fade=8, bot_fade=8)

    steak_src = CAND / "steak_0.png"
    if steak_src.exists():
        with Image.open(steak_src) as st:
            st = st.convert("RGBA").resize((520, 80), Image.Resampling.LANCZOS)
            st.save(OUT / "lomo-bife.png", format="PNG", optimize=True)
    else:
        extract_layer(lomo, (0.24, 0.555, 0.73, 0.608), (525, 62), "lomo-bife.png", lum_thresh=32, brightness=0.92)

    # --- CHEESES (pure melted cheese band) ---
    extract_layer(copada, (0.17, 0.50, 0.505, 0.545), (425, 34), "cheddar.png", lum_thresh=36, top_fade=7, bot_fade=7)
    extract_layer(copada, (0.17, 0.50, 0.505, 0.545), (425, 32), "cheese-tivo.png", lum_thresh=36, top_fade=7, bot_fade=7, tint_rgb=(1.05, 1.15, 1.45), brightness=1.25)
    extract_layer(copada, (0.18, 0.505, 0.495, 0.54), (415, 26), "cheese-barra.png", lum_thresh=36, top_fade=6, bot_fade=6, tint_rgb=(1.02, 1.12, 1.55), brightness=1.30)

    # --- PREMIUM ADDITIONS ---
    extract_layer(copada, (0.085, 0.42, 0.585, 0.478), (445, 42), "bacon.png", lum_thresh=32, top_fade=7, bot_fade=7)
    extract_layer(clasica, (0.215, 0.348, 0.59, 0.448), (425, 58), "egg.png", lum_thresh=36, top_fade=8, bot_fade=8)
    extract_layer(clasica, (0.21, 0.45, 0.58, 0.492), (420, 34), "ham.png", lum_thresh=36, top_fade=6, bot_fade=6)

    # --- FRESH VEGGIES ---
    extract_layer(clasica, (0.17, 0.652, 0.615, 0.708), (445, 42), "lettuce.png", lum_thresh=34, top_fade=7, bot_fade=7)
    extract_layer(clasica, (0.298, 0.622, 0.57, 0.656), (415, 30), "tomato.png", lum_thresh=34, top_fade=6, bot_fade=6)
    extract_layer(verdadera, (0.27, 0.402, 0.61, 0.442), (420, 32), "onion-caramelized.png", lum_thresh=28, top_fade=6, bot_fade=6)
    extract_layer(verdadera, (0.27, 0.578, 0.625, 0.608), (420, 26), "onion-raw.png", lum_thresh=34, top_fade=6, bot_fade=6)
    extract_layer(clasica, (0.298, 0.622, 0.57, 0.656), (405, 26), "pickles.png", lum_thresh=34, top_fade=6, bot_fade=6, tint_rgb=(0.45, 1.35, 0.50), brightness=0.85)

    # --- SAUCES ---
    extract_layer(clasica, (0.25, 0.318, 0.55, 0.348), (390, 24), "sauce-lactonesa.png", lum_thresh=40, top_fade=6, bot_fade=6)
    extract_layer(copada, (0.21, 0.582, 0.47, 0.622), (390, 24), "sauce-bbq.png", lum_thresh=26, top_fade=6, bot_fade=6, tint_rgb=(1.15, 0.55, 0.45), brightness=0.88)
    extract_layer(copada, (0.21, 0.582, 0.47, 0.622), (390, 24), "sauce-spicy.png", lum_thresh=26, top_fade=6, bot_fade=6, tint_rgb=(1.65, 0.45, 0.30))
    extract_layer(copada, (0.18, 0.502, 0.50, 0.538), (390, 24), "sauce-mustard.png", lum_thresh=34, top_fade=6, bot_fade=6, tint_rgb=(1.2, 1.1, 0.35), brightness=1.1)
    extract_layer(copada, (0.18, 0.502, 0.50, 0.538), (390, 24), "adicional-generic.png", lum_thresh=34, top_fade=6, bot_fade=6)
    extract_layer(ART / "papas_cheddar_1796364190333.jpg", (0.25, 0.43, 0.75, 0.62), (420, 48), "extra-fries-cheddar.png", lum_thresh=34, top_fade=6, bot_fade=6)

    # Preview Burger + Lomo with natural tight overlap
    bg = Image.new("RGBA", (1120, 460), (17, 17, 17, 255))
    burger_stack = [
        ("bun-brioche.png", -12),
        ("sauce-lactonesa.png", -12),
        ("egg.png", -14),
        ("bacon.png", -14),
        ("cheddar.png", -14),
        ("patty.png", -14),
        ("cheddar.png", -14),
        ("patty.png", -14),
        ("tomato.png", -12),
        ("lettuce.png", -14),
        ("bun-bottom.png", 0),
    ]
    y = 40
    for fname, overlap in burger_stack:
        layer = Image.open(OUT / fname).convert("RGBA")
        bg.paste(layer, (280 - layer.width // 2, y), layer)
        y += layer.height + overlap

    lomo_stack = [
        ("lomo-bun-top.png", -14),
        ("egg.png", -14),
        ("bacon.png", -14),
        ("cheddar.png", -14),
        ("lomo-vacio.png", -14),
        ("tomato.png", -12),
        ("lettuce.png", -14),
        ("lomo-bun-bottom.png", 0),
    ]
    y = 65
    for fname, overlap in lomo_stack:
        layer = Image.open(OUT / fname).convert("RGBA")
        bg.paste(layer, (840 - layer.width // 2, y), layer)
        y += layer.height + overlap

    bg.save("scripts/test_stack_preview.png")
    print("Polished PNG cutouts saved cleanly.")


if __name__ == "__main__":
    main()
