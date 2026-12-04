"""
Builds crisp, cohesive, zero-gap photorealistic PNG layers for Hamburguesa and Lomo.
All cutouts have true alpha contours (zero blurry boxes, zero Swiss holes on cheddar,
crisp cooked bacon, slim horizontal lettuce, pure seared beef patty without cheese
tags, and pure shredded vacio without baked-on cheddar).
"""

from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

FULL = Path("scripts/png_sources/full")
ART = Path(r"C:\Users\ADM\.gemini\antigravity\brain\d28e04d5-b910-49f9-8d5e-ae23d170117c")
OUT = Path("static/images/layers")
OUT.mkdir(parents=True, exist_ok=True)


def trim_alpha(im: Image.Image, thresh: int = 18) -> Image.Image:
    arr = np.array(im.convert("RGBA"))
    mask = arr[..., 3] > thresh
    if not mask.any():
        return im
    ys, xs = np.where(mask)
    return im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def tint(im: Image.Image, r_m: float, g_m: float, b_m: float, bright: float = 1.0, sat: float = 1.0) -> Image.Image:
    rgba = im.convert("RGBA")
    r, g, b, a = rgba.split()
    rgb = Image.merge("RGB", (r, g, b))
    if sat != 1.0:
        rgb = ImageEnhance.Color(rgb).enhance(sat)
    if bright != 1.0:
        rgb = ImageEnhance.Brightness(rgb).enhance(bright)
    arr = np.array(rgb, dtype=np.float32)
    arr[..., 0] = np.clip(arr[..., 0] * r_m, 0, 255)
    arr[..., 1] = np.clip(arr[..., 1] * g_m, 0, 255)
    arr[..., 2] = np.clip(arr[..., 2] * b_m, 0, 255)
    out_rgba = Image.fromarray(arr.astype(np.uint8), mode="RGB").convert("RGBA")
    out_rgba.putalpha(a)
    return out_rgba


def fit_size(im: Image.Image, width: int, height: int | None = None, squeeze_y: float = 1.0) -> Image.Image:
    im = trim_alpha(im)
    if height is None:
        h = max(14, int(round(im.height * (width / im.width) * squeeze_y)))
    else:
        h = height
    return im.resize((width, h), Image.Resampling.LANCZOS)


def soften_cut_edge(im: Image.Image, top_px: int = 0, bot_px: int = 0) -> Image.Image:
    arr = np.array(im.convert("RGBA"), dtype=np.float32)
    h = arr.shape[0]
    if top_px > 0 and h > top_px:
        arr[:top_px, :, 3] *= np.linspace(0.0, 1.0, top_px)[:, None]
    if bot_px > 0 and h > bot_px:
        arr[-bot_px:, :, 3] *= np.linspace(1.0, 0.0, bot_px)[:, None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGBA")


def build_all() -> None:
    tall = Image.open(FULL / "tall_96754.png").convert("RGBA")
    tw, th = tall.size

    sesame = Image.open(FULL / "sesame_96755.png").convert("RGBA")
    sw, sh = sesame.size

    sub = Image.open(FULL / "sub_96736.png").convert("RGBA")
    sub_w, sub_h = sub.size

    bread = Image.open(FULL / "bread_2312.png").convert("RGBA")
    bw, bh = bread.size

    # 1. BURGER BUNS
    brioche = trim_alpha(tall.crop((0, 0, tw, int(th * 0.298))))
    brioche = fit_size(soften_cut_edge(brioche, bot_px=3), 460)
    brioche.save(OUT / "bun-brioche.png", optimize=True)

    papa = tint(brioche, 1.06, 1.03, 0.85, bright=1.08, sat=1.12)
    papa.save(OUT / "bun-papa.png", optimize=True)

    # Clean sesame top bun (0%..45.5% so zero bacon shadow leaks on left/right corners!)
    ses_top = sesame.crop((0, 0, sw, int(sh * 0.455)))
    ses_arr = np.array(ses_top, dtype=np.float32)
    sh_c, sw_c = ses_arr.shape[:2]
    yy, xx = np.mgrid[0:sh_c, 0:sw_c]
    nx = (xx - sw_c / 2.0) / (sw_c * 0.49)
    cut_y = sh_c * (0.97 - 0.07 * (nx ** 2))
    ses_arr[..., 3] *= np.clip((cut_y - yy) / 6.0, 0.0, 1.0)
    ses_clean = fit_size(Image.fromarray(ses_arr.astype(np.uint8), mode="RGBA"), 460, height=brioche.height)
    ses_clean.save(OUT / "bun-sesamo.png", optimize=True)

    bun_bot = trim_alpha(tall.crop((0, int(th * 0.880), tw, th)))
    bb_arr = np.array(bun_bot, dtype=np.float32)
    mayo_mask = (bb_arr[..., 0] > 210) & (bb_arr[..., 1] > 175) & (bb_arr[..., 2] > 135)
    top_zone = np.zeros(bb_arr.shape[:2], dtype=bool)
    top_zone[: int(bb_arr.shape[0] * 0.40), :] = True
    bb_arr[mayo_mask & top_zone, 3] *= 0.0
    bun_bot_clean = fit_size(soften_cut_edge(Image.fromarray(bb_arr.astype(np.uint8), mode="RGBA"), top_px=3), 450, height=74)
    bun_bot_clean.save(OUT / "bun-bottom.png", optimize=True)

    # 2. LOMO BREADS (wide artisan ciabatta/baguette)
    lomo_top = trim_alpha(sub.crop((0, 0, sub_w, int(sub_h * 0.358))))
    lomo_top = fit_size(soften_cut_edge(lomo_top, bot_px=4), 580, height=130)
    lomo_top.save(OUT / "lomo-bun-top.png", optimize=True)

    lomo_bot_raw = trim_alpha(bread.crop((0, int(bh * 0.57), bw, bh)))
    lomo_bot_clean = fit_size(soften_cut_edge(lomo_bot_raw, top_px=4), 575, height=74)
    lomo_bot_clean = tint(lomo_bot_clean, 1.02, 0.98, 0.92, bright=0.96)
    lomo_bot_clean.save(OUT / "lomo-bun-bottom.png", optimize=True)

    # 3. BURGER PATTY (clean inner seared beef patty strip without cheese corner artifacts)
    patty_band = tall.crop((int(tw * 0.085), int(th * 0.362), int(tw * 0.835), int(th * 0.448)))
    p_arr = np.array(patty_band, dtype=np.float32)
    pw_b = p_arr.shape[1]
    xx_p = np.broadcast_to(np.arange(pw_b)[None, :], p_arr.shape[:2])
    # Mask cheese ONLY on outer edges (x < 12% or x > 86%), keeping inner beef texture intact!
    edge_zone = (xx_p < pw_b * 0.14) | (xx_p > pw_b * 0.84)
    is_edge_cheese = edge_zone & (p_arr[..., 0] > 155) & (p_arr[..., 1] > 95) & ((p_arr[..., 0] - p_arr[..., 2]) > 75)
    c_img = Image.fromarray((is_edge_cheese * 255).astype(np.uint8), mode="L").filter(ImageFilter.GaussianBlur(2.0))
    p_arr[..., 3] *= (1.0 - np.array(c_img, dtype=np.float32) / 255.0)
    patty_clean = fit_size(soften_cut_edge(Image.fromarray(p_arr.astype(np.uint8), mode="RGBA"), top_px=2, bot_px=2), 452, height=60)
    patty_clean.save(OUT / "patty.png", optimize=True)

    # 4. LOMO MEATS
    steak = trim_alpha(Image.open(FULL / "steak_88.png").convert("RGBA"))
    steak_rot = steak.rotate(-9, resample=Image.Resampling.BICUBIC, expand=True)
    lomo_bife = fit_size(steak_rot, 540, height=74)
    lomo_bife.save(OUT / "lomo-bife.png", optimize=True)

    # Pure shredded dark roast beef (repeating clean brown shredded fibers x=0.245..0.385, y=0.568..0.618)
    lomo_src = Image.open(ART / "lomo_argentino_1796364138091.jpg").convert("RGB")
    lw, lh = lomo_src.size
    pure_shred = lomo_src.crop((int(lw * 0.245), int(lh * 0.570), int(lw * 0.385), int(lh * 0.618)))
    mirror_shred = pure_shred.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    pw_s, ph_s = pure_shred.size
    combined_vacio = Image.new("RGB", (pw_s * 3 - 24, ph_s))
    combined_vacio.paste(pure_shred, (0, 0))
    combined_vacio.paste(mirror_shred, (pw_s - 12, 0))
    combined_vacio.paste(pure_shred, (pw_s * 2 - 24, 0))
    v_rgb = np.array(combined_vacio, dtype=np.float32)

    vh, vw, _ = v_rgb.shape
    yy, xx = np.mgrid[0:vh, 0:vw]
    nx = (xx - vw / 2.0) / (vw * 0.48)
    ny = (yy - vh / 2.0) / (vh * 0.46)
    wave = 0.08 * np.sin(xx / 14.0) + 0.05 * np.cos(xx / 6.0)
    dist = (nx ** 2) * 0.88 + ((ny + wave) ** 2)
    alpha_v = np.clip((1.03 - dist) / 0.14, 0.0, 1.0) * 255.0
    lum = v_rgb.max(axis=2)
    edge_drop = np.clip((lum - 24.0) / 16.0, 0.0, 1.0)
    alpha_v = np.where(dist > 0.72, alpha_v * edge_drop, alpha_v)
    v_rgba = np.dstack([np.clip(v_rgb, 0, 255).astype(np.uint8), np.clip(alpha_v, 0, 255).astype(np.uint8)])
    lomo_vacio = fit_size(Image.fromarray(v_rgba, mode="RGBA"), 555, height=62)
    lomo_vacio.save(OUT / "lomo-vacio.png", optimize=True)

    # 5. CHEESES (smooth golden melted cheddar band from tall_96754 y=29.5%..47.2% WITHOUT Swiss holes!)
    # Isolate ONLY yellow melted cheese drapery from tall_96754 upper patty cheese slice
    ch_zone = tall.crop((int(tw * 0.07), int(th * 0.295), int(tw * 0.93), int(th * 0.475)))
    ch_arr = np.array(ch_zone, dtype=np.float32)
    # Cheese pixels are luminous warm golden-yellow; dark brown patty pixels get transparent!
    is_real_cheese = (ch_arr[..., 0] > 165) & (ch_arr[..., 1] > 108) & ((ch_arr[..., 0] - ch_arr[..., 2]) > 75)
    # Smooth slightly vertically for anti-aliased edge
    ch_mask_img = Image.fromarray((is_real_cheese * 255).astype(np.uint8), mode="L").filter(ImageFilter.GaussianBlur(1.2))
    ch_arr[..., 3] = np.minimum(ch_arr[..., 3], np.array(ch_mask_img, dtype=np.float32))
    cheddar_melt = fit_size(Image.fromarray(ch_arr.astype(np.uint8), mode="RGBA"), 455, height=58)
    cheddar_melt.save(OUT / "cheddar.png", optimize=True)

    tivo = tint(fit_size(Image.fromarray(ch_arr.astype(np.uint8), mode="RGBA"), 450, height=52), 1.02, 1.06, 1.55, bright=1.08, sat=0.55)
    tivo.save(OUT / "cheese-tivo.png", optimize=True)

    barra = tint(fit_size(Image.fromarray(ch_arr.astype(np.uint8), mode="RGBA"), 445, height=46), 1.00, 1.04, 1.85, bright=1.12, sat=0.30)
    barra.save(OUT / "cheese-barra.png", optimize=True)

    # 6. VEGGIES (slim crisp studio horizontal slices)
    let_im = trim_alpha(Image.open(FULL / "lettuce_117929.png").convert("RGBA"))
    lettuce = fit_size(let_im, 480, height=62)
    lettuce.save(OUT / "lettuce.png", optimize=True)

    tom_im = fit_size(Image.open(FULL / "tomato_117851.png").convert("RGBA"), 240, height=44)
    tom_canvas = Image.new("RGBA", (425, 48), (0, 0, 0, 0))
    tom_canvas.paste(tom_im, (6, 4), tom_im)
    tom_canvas.paste(tom_im.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (180, 0), tom_im.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
    tom_canvas.save(OUT / "tomato.png", optimize=True)

    on_src = Image.open(FULL / "onion_99228.png").convert("RGBA")
    ow, oh = on_src.size
    ring = trim_alpha(on_src.crop((0, 0, int(ow * 0.42), int(oh * 0.48))))
    ring_flat = fit_size(ring, 210, height=34)
    on_canvas = Image.new("RGBA", (410, 38), (0, 0, 0, 0))
    on_canvas.paste(ring_flat, (10, 4), ring_flat)
    on_canvas.paste(ring_flat.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (190, 0), ring_flat.transpose(Image.Transpose.FLIP_LEFT_RIGHT))
    on_canvas.save(OUT / "onion-raw.png", optimize=True)
    tint(on_canvas, 0.92, 0.56, 0.22, bright=0.72, sat=1.35).save(OUT / "onion-caramelized.png", optimize=True)

    cuc_src = trim_alpha(Image.open(FULL / "cucumber_84329.png").convert("RGBA"))
    cuc_flat = fit_size(tint(cuc_src, 0.85, 0.95, 0.72, bright=0.88), 350, height=42)
    cuc_flat.save(OUT / "pickles.png", optimize=True)

    # 7. ADDITIONS (real seared crispy bacon, fried egg, ham)
    # Cooked crispy smoked bacon crop (crop upper seared strips from sesame_96755 y=46%..61% OR warm-crisped bacon_10903 trimmed slim)
    bac_src = trim_alpha(Image.open(FULL / "bacon_10903.png").convert("RGBA"))
    bw_r, bh_r = bac_src.size
    bac_slim = trim_alpha(bac_src.crop((0, 0, bw_r, int(bh_r * 0.62))))
    bac_rot = bac_slim.rotate(-10, resample=Image.Resampling.BICUBIC, expand=True)
    bacon = fit_size(tint(bac_rot, 0.98, 0.66, 0.56, bright=0.76, sat=1.35), 445, height=48)
    bacon.save(OUT / "bacon.png", optimize=True)

    egg_src = trim_alpha(Image.open(FULL / "egg_97899.png").convert("RGBA"))
    egg = fit_size(egg_src, 360, height=58)
    egg.save(OUT / "egg.png", optimize=True)

    ham_src = trim_alpha(Image.open(FULL / "ham_63.png").convert("RGBA"))
    ham = fit_size(ham_src, 420, height=46)
    ham.save(OUT / "ham.png", optimize=True)

    # 8. SAUCES (creamy sleek horizontal sauce ribbons)
    mayo_src = trim_alpha(Image.open(FULL / "mayo_82.png").convert("RGBA"))
    mayo_rib = fit_size(mayo_src, 320, height=28)
    mayo_rib.save(OUT / "sauce-lactonesa.png", optimize=True)
    tint(mayo_rib, 0.50, 0.22, 0.14, bright=0.52, sat=1.45).save(OUT / "sauce-bbq.png", optimize=True)
    tint(mayo_rib, 1.15, 0.25, 0.14, bright=0.70, sat=1.95).save(OUT / "sauce-spicy.png", optimize=True)
    tint(mayo_rib, 1.18, 0.88, 0.18, bright=0.92, sat=1.80).save(OUT / "sauce-mustard.png", optimize=True)
    bacon.save(OUT / "adicional-generic.png", optimize=True)
    print("Rebuilt all ultra-clean cohesive layers!")


def render_test_preview() -> None:
    canvas = Image.new("RGB", (1120, 560), (17, 17, 17))
    draw = ImageDraw.Draw(canvas)

    def draw_stack(title: str, cx: int, layer_specs: list[tuple[str, int, int]]):
        draw.text((cx - 120, 18), title, fill=(245, 166, 35))
        y = 58
        for key, target_w, overlap in layer_specs:
            im = Image.open(OUT / f"{key}.png").convert("RGBA")
            scale = target_w / 460.0
            nw = int(im.width * scale)
            nh = max(8, int(im.height * scale))
            im_r = im.resize((nw, nh), Image.Resampling.LANCZOS)
            canvas.paste(im_r, (cx - nw // 2, y), im_r)
            y += max(6, nh - overlap)

    draw_stack(
        "HAMBURGUESA CLASICA",
        175,
        [
            ("bun-brioche", 270, 10),
            ("sauce-lactonesa", 265, 12),
            ("tomato", 265, 14),
            ("lettuce", 270, 18),
            ("cheddar", 270, 26),
            ("patty", 270, 8),
            ("bun-bottom", 270, 0),
        ],
    )
    draw_stack(
        "HAMBURGUESA COPADA DOBLE",
        465,
        [
            ("bun-sesamo", 270, 14),
            ("egg", 265, 18),
            ("bacon", 270, 14),
            ("tomato", 265, 14),
            ("lettuce", 270, 18),
            ("cheddar", 270, 26),
            ("patty", 270, 14),
            ("cheddar", 270, 26),
            ("patty", 270, 8),
            ("bun-bottom", 270, 0),
        ],
    )
    draw_stack(
        "LOMO VACIO AL DISCO (390px)",
        840,
        [
            ("lomo-bun-top", 315, 16),
            ("sauce-lactonesa", 315, 16),
            ("onion-raw", 315, 18),
            ("tomato", 320, 20),
            ("lettuce", 325, 24),
            ("egg", 315, 22),
            ("bacon", 320, 18),
            ("cheddar", 325, 28),
            ("lomo-vacio", 325, 14),
            ("lomo-bun-bottom", 325, 0),
        ],
    )

    canvas.save("scripts/test_natural_stacks.png", optimize=True)
    print("Rendered improved scripts/test_natural_stacks.png")


if __name__ == "__main__":
    build_all()
    render_test_preview()
