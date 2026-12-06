"""
Roti Bombal — Production Web Server (Starlette + SQLite + Secure Admin API).
Serves the modern React + Tailwind storefront, customizer, recommender,
live order tracking, WhatsApp checkout, and protected Admin dashboard.
"""

from __future__ import annotations

import hashlib
import io
import json
import os
import random
import re
import secrets
from datetime import datetime
from pathlib import Path
from typing import Any

from PIL import Image
from starlette.applications import Starlette
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.middleware.gzip import GZipMiddleware
from starlette.requests import Request
from starlette.responses import FileResponse, JSONResponse, Response
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

from .auth import (
    SESSION_COOKIE_NAME,
    SESSION_MAX_AGE_SECONDS,
    create_session_token,
    get_current_admin,
    verify_admin_password,
)
from .db import (
    BASE_DIR,
    UPLOAD_DIR,
    generate_order_id,
    get_connection,
    init_db,
    utc_now_iso,
)

FRONTEND_DIR = BASE_DIR / "frontend"
STATIC_DIR = BASE_DIR / "static"

VALID_ORDER_STATUSES = ("Pendiente", "En preparación", "Listo", "Entregado")
VALID_DELIVERY_MODES = ("Take Away", "Delivery")
VALID_PAYMENT_METHODS = ("Efectivo", "Tarjeta de Débito", "Tarjeta de Crédito")


def _slug_id(prefix: str) -> str:
    return f"{prefix}-{secrets.token_hex(4)}"


def _parse_json_field(raw: str | None, fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except Exception:
        return fallback


def _serialize_product(row: Any) -> dict[str, Any]:
    return {
        "id": row["id"],
        "category_id": row["category_id"],
        "title": row["title"],
        "description": row["description"] or "",
        "ingredients": _parse_json_field(row["ingredients_json"], []),
        "price": int(row["price"]),
        "variants": _parse_json_field(row["variants_json"], []),
        "image_url": row["image_url"] or "",
        "is_illustrative_image": bool(row["is_illustrative_image"]),
        "tags": _parse_json_field(row["tags_json"], []),
        "featured": bool(row["featured"]),
        "customizable": bool(row["customizable"]),
        "is_demo": bool(row["is_demo"]),
        "enabled": bool(row["enabled"]),
        "available": bool(row["available"]),
        "sort_order": int(row["sort_order"]),
    }


def _serialize_order(row: Any) -> dict[str, Any]:
    return {
        "id": row["id"],
        "customer_name": row["customer_name"],
        "customer_phone": row["customer_phone"],
        "delivery_mode": row["delivery_mode"],
        "delivery_address": row["delivery_address"] or "",
        "schedule_type": row["schedule_type"],
        "schedule_time": row["schedule_time"] or "",
        "payment_method": row["payment_method"],
        "observations": row["observations"] or "",
        "items": _parse_json_field(row["items_json"], []),
        "subtotal": int(row["subtotal"]),
        "discount_amount": int(row["discount_amount"]),
        "promo_code": row["promo_code"] or "",
        "delivery_fee": int(row["delivery_fee"]),
        "total": int(row["total"]),
        "status": row["status"],
        "whatsapp_sent": bool(row["whatsapp_sent"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _load_settings_map(conn: Any) -> dict[str, Any]:
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    out: dict[str, Any] = {}
    for row in rows:
        k = row["key"]
        v = row["value"]
        try:
            out[k] = json.loads(v)
        except Exception:
            out[k] = v
    return out


def _compute_is_open(business_info: dict[str, Any]) -> bool:
    override = business_info.get("store_open_override", "auto")
    if override == "open":
        return True
    if override == "closed":
        return False
    # Auto check based on Argentina time (UTC-3)
    try:
        from zoneinfo import ZoneInfo

        now_ar = datetime.now(ZoneInfo("America/Argentina/Buenos_Aires"))
    except Exception:
        now_ar = datetime.now()
    weekday_map = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
    today_name = weekday_map[now_ar.weekday()]
    for h in business_info.get("hours", []):
        if h.get("day") == today_name:
            if not h.get("enabled", True):
                return False
            open_str = h.get("open", "09:30")
            close_str = h.get("close", "00:00")
            oh, om = [int(x) for x in open_str.split(":")]
            ch, cm = [int(x) for x in close_str.split(":")]
            now_mins = now_ar.hour * 60 + now_ar.minute
            open_mins = oh * 60 + om
            close_mins = 24 * 60 if (ch == 0 and cm == 0) else (ch * 60 + cm)
            if close_mins < open_mins:
                return now_mins >= open_mins or now_mins < close_mins
            return open_mins <= now_mins < close_mins
    return True


DEFAULT_HERO_SHOWCASE = [
    {
        "key": "lomos",
        "tab": "Lomos al disco",
        "caption": "Lomo Copado · Vacío al disco desmenuzado con papas fritas",
        "price": 18000,
        "image": "/static/images/lomo-argentino.webp",
    },
    {
        "key": "burgers",
        "tab": "Hamburguesas",
        "caption": "Copada · Doble medallón, panceta, doble cheddar y huevo con papas",
        "price": 13000,
        "image": "/static/images/hero-burger.webp",
    },
    {
        "key": "milanesas",
        "tab": "Milanesas & Chorilomo",
        "caption": "Sándwich de Milanesa completo y Chorilomo gratinado",
        "price": 14000,
        "image": "/static/images/milanesa-sandwich.webp",
    },
    {
        "key": "papas",
        "tab": "Pizzas, Empanadas & Papas",
        "caption": "Pizzas artesanales, empanadas al horno y papas con cheddar y panceta",
        "price": 8000,
        "image": "/static/images/pizzas.webp",
    },
]


def _require_admin(request: Request) -> JSONResponse | None:
    if not get_current_admin(request):
        return JSONResponse({"error": "No autorizado. Iniciá sesión en /admin."}, status_code=401)
    return None


# ---------------- Public Endpoints ----------------


async def api_health(request: Request) -> JSONResponse:
    return JSONResponse({"ok": True, "service": "roti-bombal"})


async def api_bootstrap(request: Request) -> JSONResponse:
    conn = get_connection()
    try:
        settings_map = _load_settings_map(conn)
        business_info = settings_map.get("business_info", {})
        business_info["is_currently_open"] = _compute_is_open(business_info)

        cats = [
            {
                "id": r["id"],
                "title": r["title"],
                "description": r["description"] or "",
                "sort_order": int(r["sort_order"]),
                "enabled": bool(r["enabled"]),
            }
            for r in conn.execute(
                "SELECT * FROM categories WHERE enabled = 1 ORDER BY sort_order ASC, title ASC"
            ).fetchall()
        ]
        prods = [
            _serialize_product(r)
            for r in conn.execute(
                "SELECT * FROM products WHERE enabled = 1 ORDER BY sort_order ASC, title ASC"
            ).fetchall()
        ]
        ingredients = [
            {
                "id": r["id"],
                "group_key": r["group_key"],
                "group_label": r["group_label"],
                "name": r["name"],
                "price": int(r["price"]),
                "layer_key": r["layer_key"],
                "layer_order": int(r["layer_order"]),
                "is_default": bool(r["is_default"]),
                "removable": bool(r["removable"]),
                "max_qty": int(r["max_qty"]),
                "enabled": bool(r["enabled"]),
            }
            for r in conn.execute(
                "SELECT * FROM customizer_ingredients WHERE enabled = 1 ORDER BY sort_order ASC, name ASC"
            ).fetchall()
        ]
        promos = [
            {
                "id": r["id"],
                "title": r["title"],
                "subtitle": r["subtitle"] or "",
                "description": r["description"] or "",
                "badge": r["badge"] or "",
                "discount_type": r["discount_type"],
                "discount_value": int(r["discount_value"]),
                "promo_code": r["promo_code"] or "",
                "featured_product_id": r["featured_product_id"] or "",
                "is_demo": bool(r["is_demo"]),
                "active": bool(r["active"]),
            }
            for r in conn.execute(
                "SELECT * FROM promotions WHERE active = 1 ORDER BY sort_order ASC"
            ).fetchall()
        ]
        wheel_prizes = [
            {
                "id": r["id"],
                "label": r["label"],
                "code": r["code"],
                "discount_type": r["discount_type"],
                "discount_value": int(r["discount_value"]),
                "color": r["color"],
                "weight": int(r["weight"]),
                "active": bool(r["active"]),
            }
            for r in conn.execute("SELECT * FROM wheel_prizes WHERE active = 1").fetchall()
        ]

        return JSONResponse(
            {
                "business": business_info,
                "customizer_config": settings_map.get("customizer_config", {}),
                "wheel_config": settings_map.get("wheel_config", {}),
                "featured_burger_id": settings_map.get("featured_burger_id", "ae1debc6"),
                "hero_showcase": settings_map.get("hero_showcase", DEFAULT_HERO_SHOWCASE),
                "categories": cats,
                "products": prods,
                "customizer_ingredients": ingredients,
                "promotions": promos,
                "wheel_prizes": wheel_prizes,
            }
        )
    finally:
        conn.close()


async def api_validate_promo(request: Request) -> JSONResponse:
    try:
        payload = await request.json()
    except Exception:
        return JSONResponse({"error": "JSON inválido"}, status_code=400)
    code = str(payload.get("code", "")).strip().upper()
    subtotal = max(0, int(payload.get("subtotal", 0) or 0))
    if not code:
        return JSONResponse({"valid": False, "discount_amount": 0, "message": "Ingresá un código."})

    conn = get_connection()
    try:
        promo = conn.execute(
            "SELECT * FROM promotions WHERE UPPER(promo_code) = ? AND active = 1", (code,)
        ).fetchone()
        if promo:
            dtype = promo["discount_type"]
            dval = int(promo["discount_value"])
            discount = int(subtotal * dval / 100) if dtype == "percent" else min(subtotal, dval)
            return JSONResponse(
                {
                    "valid": True,
                    "code": promo["promo_code"],
                    "label": promo["title"],
                    "discount_amount": discount,
                }
            )
        prize = conn.execute(
            "SELECT * FROM wheel_prizes WHERE UPPER(code) = ? AND active = 1", (code,)
        ).fetchone()
        if prize:
            dtype = prize["discount_type"]
            dval = int(prize["discount_value"])
            discount = int(subtotal * dval / 100) if dtype == "percent" else min(subtotal, dval)
            return JSONResponse(
                {
                    "valid": True,
                    "code": prize["code"],
                    "label": prize["label"],
                    "discount_amount": discount,
                }
            )
        return JSONResponse(
            {"valid": False, "discount_amount": 0, "message": "Código promocional no encontrado o inactivo."},
            status_code=404,
        )
    finally:
        conn.close()


async def api_spin_wheel(request: Request) -> JSONResponse:
    try:
        payload = await request.json()
    except Exception:
        payload = {}

    client_token = str(payload.get("client_id", "")).strip()
    if not client_token:
        client_token = request.client.host if request.client else "anon"
    fingerprint = hashlib.sha256(client_token.encode("utf-8")).hexdigest()[:24]
    today = datetime.now().strftime("%Y-%m-%d")

    conn = get_connection()
    try:
        settings_map = _load_settings_map(conn)
        wcfg = settings_map.get("wheel_config", {})
        if not wcfg.get("enabled", True):
            return JSONResponse({"error": "La ruleta promocional está desactivada actualmente."}, status_code=403)

        limit = max(1, int(wcfg.get("daily_limit_per_client", 1)))
        row_cnt = conn.execute(
            "SELECT COUNT(*) AS c FROM wheel_spins WHERE client_fingerprint = ? AND spin_date = ?",
            (fingerprint, today),
        ).fetchone()
        if row_cnt and int(row_cnt["c"]) >= limit:
            last_spin = conn.execute(
                "SELECT prize_label, promo_code FROM wheel_spins WHERE client_fingerprint = ? AND spin_date = ? ORDER BY id DESC LIMIT 1",
                (fingerprint, today),
            ).fetchone()
            return JSONResponse(
                {
                    "error": f"Ya usaste tu límite diario ({limit} por día). ¡Volvé mañana!",
                    "already_spun": True,
                    "last_prize": dict(last_spin) if last_spin else None,
                },
                status_code=429,
            )

        prizes = conn.execute("SELECT * FROM wheel_prizes WHERE active = 1").fetchall()
        if not prizes:
            return JSONResponse({"error": "No hay premios activos en la ruleta."}, status_code=400)

        weights = [max(1, int(p["weight"])) for p in prizes]
        chosen = random.choices(prizes, weights=weights, k=1)[0]
        chosen_idx = next(i for i, p in enumerate(prizes) if p["id"] == chosen["id"])

        conn.execute(
            """
            INSERT INTO wheel_spins (client_fingerprint, spin_date, prize_id, prize_label, promo_code, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (fingerprint, today, chosen["id"], chosen["label"], chosen["code"], utc_now_iso()),
        )
        conn.commit()
        return JSONResponse(
            {
                "ok": True,
                "prize_index": chosen_idx,
                "prize": {
                    "id": chosen["id"],
                    "label": chosen["label"],
                    "code": chosen["code"],
                    "discount_type": chosen["discount_type"],
                    "discount_value": int(chosen["discount_value"]),
                    "color": chosen["color"],
                },
            }
        )
    finally:
        conn.close()


async def api_create_order(request: Request) -> JSONResponse:
    try:
        payload = await request.json()
    except Exception:
        return JSONResponse({"error": "JSON inválido"}, status_code=400)

    customer_name = str(payload.get("customer_name", "")).strip()
    customer_phone = str(payload.get("customer_phone", "")).strip()
    delivery_mode = str(payload.get("delivery_mode", "Take Away")).strip()
    delivery_address = str(payload.get("delivery_address", "")).strip()
    schedule_type = str(payload.get("schedule_type", "Lo Antes Posible")).strip()
    schedule_time = str(payload.get("schedule_time", "")).strip()
    payment_method = str(payload.get("payment_method", "Efectivo")).strip()
    observations = str(payload.get("observations", "")).strip()
    promo_code = str(payload.get("promo_code", "")).strip().upper()
    items = payload.get("items", [])

    if not customer_name or len(customer_name) < 2:
        return JSONResponse({"error": "Ingresá tu nombre completo."}, status_code=400)
    if not customer_phone or len(customer_phone) < 6:
        return JSONResponse({"error": "Ingresá un teléfono de contacto válido."}, status_code=400)
    if delivery_mode not in VALID_DELIVERY_MODES:
        return JSONResponse({"error": "Modalidad de entrega inválida."}, status_code=400)
    if delivery_mode == "Delivery" and len(delivery_address) < 5:
        return JSONResponse({"error": "Ingresá la dirección completa para delivery."}, status_code=400)
    if payment_method not in VALID_PAYMENT_METHODS:
        return JSONResponse({"error": "Método de pago inválido."}, status_code=400)
    if not isinstance(items, list) or len(items) == 0:
        return JSONResponse({"error": "Tu carrito está vacío."}, status_code=400)

    conn = get_connection()
    try:
        settings_map = _load_settings_map(conn)
        business_info = settings_map.get("business_info", {})
        customizer_cfg = settings_map.get("customizer_config", {})

        # Recompute prices authoritatively from SQLite so client cannot tamper totals
        normalized_items = []
        subtotal = 0

        for item in items:
            qty = max(1, min(50, int(item.get("quantity", 1) or 1)))
            if item.get("is_custom_burger"):
                custom_mode = str(item.get("custom_mode", "burger")).lower()
                if custom_mode == "lomo":
                    base_price = int(customizer_cfg.get("lomo_base_price", 17000))
                    if item.get("lomo_size") == "compartir":
                        base_price += int(customizer_cfg.get("lomo_share_extra", 10000))
                else:
                    base_price = int(customizer_cfg.get("base_price", 8000))
                selected_ids = item.get("ingredient_ids", [])
                ing_rows = []
                if selected_ids:
                    placeholders = ",".join("?" for _ in selected_ids)
                    ing_rows = conn.execute(
                        f"SELECT * FROM customizer_ingredients WHERE id IN ({placeholders}) AND enabled = 1",
                        selected_ids,
                    ).fetchall()
                unit_price = base_price
                # Calculate patties & additions server-side
                counts_map = item.get("ingredient_counts", {})
                custom_lines = []
                if custom_mode == "lomo":
                    custom_lines.append("Tamaño: Para compartir (2/3 personas)" if item.get("lomo_size") == "compartir" else "Tamaño: Individual")
                for r in ing_rows:
                    c = max(1, min(int(r["max_qty"]), int(counts_map.get(r["id"], 1) or 1)))
                    if r["group_key"] == "medallon":
                        # First patty included in base_price
                        extra_patties = max(0, c - 1)
                        unit_price += extra_patties * int(r["price"])
                        custom_lines.append(f"{c}x {r['name']}")
                    else:
                        unit_price += c * int(r["price"])
                        custom_lines.append(f"{c}x {r['name']}" if c > 1 else r["name"])
                removed = [str(x) for x in item.get("removed_ingredients", []) if x]
                default_title = (
                    customizer_cfg.get("lomo_base_name", "Lomo Roti Custom")
                    if custom_mode == "lomo"
                    else customizer_cfg.get("base_name", "Roti Custom")
                )
                normalized_items.append(
                    {
                        "product_id": "custom-lomo" if custom_mode == "lomo" else "custom-roti",
                        "title": str(item.get("title") or default_title),
                        "variant_name": str(item.get("variant_name") or "Personalizada"),
                        "quantity": qty,
                        "unit_price": unit_price,
                        "customizations": custom_lines,
                        "removed_ingredients": removed,
                        "notes": str(item.get("notes", ""))[:240],
                    }
                )
                subtotal += unit_price * qty
            else:
                pid = str(item.get("product_id", ""))
                prod = conn.execute(
                    "SELECT * FROM products WHERE id = ? AND enabled = 1 AND available = 1", (pid,)
                ).fetchone()
                if not prod:
                    return JSONResponse({"error": f"Producto no disponible: {pid}"}, status_code=400)
                variants = _parse_json_field(prod["variants_json"], [])
                variant_name = str(item.get("variant_name", "")).strip()
                unit_price = int(prod["price"])
                if variants:
                    matched = next((v for v in variants if v["name"] == variant_name), variants[0])
                    variant_name = matched["name"]
                    unit_price = int(matched["price"])
                normalized_items.append(
                    {
                        "product_id": prod["id"],
                        "title": prod["title"],
                        "variant_name": variant_name,
                        "quantity": qty,
                        "unit_price": unit_price,
                        "customizations": [str(x) for x in item.get("customizations", [])][:20],
                        "removed_ingredients": [str(x) for x in item.get("removed_ingredients", [])][:20],
                        "notes": str(item.get("notes", ""))[:240],
                    }
                )
                subtotal += unit_price * qty

        discount_amount = 0
        applied_code = ""
        if promo_code:
            promo = conn.execute(
                "SELECT * FROM promotions WHERE UPPER(promo_code) = ? AND active = 1", (promo_code,)
            ).fetchone()
            prize = (
                conn.execute("SELECT * FROM wheel_prizes WHERE UPPER(code) = ? AND active = 1", (promo_code,)).fetchone()
                if not promo
                else None
            )
            src = promo or prize
            if src:
                applied_code = promo_code
                dval = int(src["discount_value"])
                discount_amount = int(subtotal * dval / 100) if src["discount_type"] == "percent" else min(subtotal, dval)

        delivery_fee = int(business_info.get("delivery_fee", 0)) if delivery_mode == "Delivery" else 0
        total = max(0, subtotal - discount_amount + delivery_fee)

        order_id = generate_order_id(conn)
        now = utc_now_iso()
        conn.execute(
            """
            INSERT INTO orders (
                id, customer_name, customer_phone, delivery_mode, delivery_address,
                schedule_type, schedule_time, payment_method, observations, items_json,
                subtotal, discount_amount, promo_code, delivery_fee, total, status, whatsapp_sent,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                order_id,
                customer_name,
                customer_phone,
                delivery_mode,
                delivery_address if delivery_mode == "Delivery" else "",
                schedule_type,
                schedule_time,
                payment_method,
                observations,
                json.dumps(normalized_items, ensure_ascii=False),
                subtotal,
                discount_amount,
                applied_code,
                delivery_fee,
                total,
                "Pendiente",
                1,
                now,
                now,
            ),
        )
        conn.commit()
        order_row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
        return JSONResponse({"ok": True, "order": _serialize_order(order_row)}, status_code=201)
    finally:
        conn.close()


async def api_track_order(request: Request) -> JSONResponse:
    order_id = request.path_params["order_id"].strip().upper()
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM orders WHERE UPPER(id) = ?", (order_id,)).fetchone()
        if not row:
            return JSONResponse({"error": "No encontramos un pedido con ese identificador."}, status_code=404)
        order = _serialize_order(row)
        # Mask phone partially in public tracker for privacy
        phone = order["customer_phone"]
        if len(phone) > 4:
            order["customer_phone_masked"] = "•" * (len(phone) - 4) + phone[-4:]
        else:
            order["customer_phone_masked"] = phone
        del order["customer_phone"]
        del order["delivery_address"]
        return JSONResponse({"ok": True, "order": order})
    finally:
        conn.close()


# ---------------- Admin Auth & Endpoints ----------------


async def api_admin_login(request: Request) -> JSONResponse:
    try:
        payload = await request.json()
    except Exception:
        return JSONResponse({"error": "JSON inválido"}, status_code=400)
    password = str(payload.get("password", ""))
    if not verify_admin_password(password):
        return JSONResponse({"error": "Contraseña incorrecta."}, status_code=401)
    token = create_session_token("admin")
    resp = JSONResponse({"ok": True, "authenticated": True})
    resp.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        max_age=SESSION_MAX_AGE_SECONDS,
        httponly=True,
        samesite="lax",
        path="/",
    )
    return resp


async def api_admin_logout(request: Request) -> JSONResponse:
    resp = JSONResponse({"ok": True})
    resp.delete_cookie(SESSION_COOKIE_NAME, path="/")
    return resp


async def api_admin_session(request: Request) -> JSONResponse:
    admin = get_current_admin(request)
    return JSONResponse({"authenticated": bool(admin)})


async def api_admin_dashboard(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    conn = get_connection()
    try:
        settings_map = _load_settings_map(conn)
        settings_map.setdefault("hero_showcase", DEFAULT_HERO_SHOWCASE)
        cats = [dict(r) for r in conn.execute("SELECT * FROM categories ORDER BY sort_order ASC, title ASC").fetchall()]
        prods = [_serialize_product(r) for r in conn.execute("SELECT * FROM products ORDER BY sort_order ASC, title ASC").fetchall()]
        orders = [_serialize_order(r) for r in conn.execute("SELECT * FROM orders ORDER BY created_at DESC").fetchall()]
        promos = [dict(r) for r in conn.execute("SELECT * FROM promotions ORDER BY sort_order ASC").fetchall()]
        ingredients = [dict(r) for r in conn.execute("SELECT * FROM customizer_ingredients ORDER BY sort_order ASC").fetchall()]
        prizes = [dict(r) for r in conn.execute("SELECT * FROM wheel_prizes").fetchall()]
        return JSONResponse(
            {
                "settings": settings_map,
                "categories": cats,
                "products": prods,
                "orders": orders,
                "promotions": promos,
                "customizer_ingredients": ingredients,
                "wheel_prizes": prizes,
            }
        )
    finally:
        conn.close()


async def api_admin_upload_image(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    form = await request.form()
    upload = form.get("file")
    if upload is None or not hasattr(upload, "read"):
        return JSONResponse({"error": "No se adjuntó ninguna imagen."}, status_code=400)
    raw_bytes = await upload.read()
    if len(raw_bytes) > 6 * 1024 * 1024:
        return JSONResponse({"error": "La imagen supera el máximo de 6 MB."}, status_code=400)
    try:
        img = Image.open(io.BytesIO(raw_bytes))
        img = img.convert("RGB")
        img.thumbnail((1200, 1200))
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        fname = f"prod-{secrets.token_hex(6)}.jpg"
        dest = UPLOAD_DIR / fname
        img.save(dest, format="JPEG", quality=86, optimize=True)
        return JSONResponse({"ok": True, "url": f"/static/uploads/{fname}"})
    except Exception:
        return JSONResponse({"error": "Formato de imagen inválido."}, status_code=400)


async def api_admin_upsert_product(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    payload = await request.json()
    pid = str(payload.get("id") or _slug_id("prod")).strip()
    category_id = str(payload.get("category_id", "2d5542e9")).strip()
    title = str(payload.get("title", "")).strip()
    if not title:
        return JSONResponse({"error": "El nombre del producto es obligatorio."}, status_code=400)
    description = str(payload.get("description", "")).strip()
    ingredients = payload.get("ingredients", [])
    if isinstance(ingredients, str):
        ingredients = [x.strip() for x in ingredients.split(",") if x.strip()]
    price = max(0, int(payload.get("price", 0) or 0))
    variants = payload.get("variants", [])
    image_url = str(payload.get("image_url", "")).strip()
    is_illustrative = 1 if payload.get("is_illustrative_image", False) else 0
    tags = payload.get("tags", [])
    if isinstance(tags, str):
        tags = [x.strip() for x in tags.split(",") if x.strip()]
    featured = 1 if payload.get("featured", False) else 0
    customizable = 1 if payload.get("customizable", False) else 0
    is_demo = 1 if payload.get("is_demo", False) else 0
    enabled = 1 if payload.get("enabled", True) else 0
    available = 1 if payload.get("available", True) else 0
    sort_order = int(payload.get("sort_order", 50) or 50)

    conn = get_connection()
    try:
        exists = conn.execute("SELECT 1 FROM products WHERE id = ?", (pid,)).fetchone()
        if exists:
            conn.execute(
                """
                UPDATE products SET
                    category_id=?, title=?, description=?, ingredients_json=?, price=?,
                    variants_json=?, image_url=?, is_illustrative_image=?, tags_json=?,
                    featured=?, customizable=?, is_demo=?, enabled=?, available=?, sort_order=?
                WHERE id=?
                """,
                (
                    category_id,
                    title,
                    description,
                    json.dumps(ingredients, ensure_ascii=False),
                    price,
                    json.dumps(variants, ensure_ascii=False),
                    image_url,
                    is_illustrative,
                    json.dumps(tags, ensure_ascii=False),
                    featured,
                    customizable,
                    is_demo,
                    enabled,
                    available,
                    sort_order,
                    pid,
                ),
            )
        else:
            conn.execute(
                """
                INSERT INTO products (
                    id, category_id, title, description, ingredients_json, price, variants_json,
                    image_url, is_illustrative_image, tags_json, featured, customizable, is_demo,
                    enabled, available, sort_order, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    pid,
                    category_id,
                    title,
                    description,
                    json.dumps(ingredients, ensure_ascii=False),
                    price,
                    json.dumps(variants, ensure_ascii=False),
                    image_url,
                    is_illustrative,
                    json.dumps(tags, ensure_ascii=False),
                    featured,
                    customizable,
                    is_demo,
                    enabled,
                    available,
                    sort_order,
                    utc_now_iso(),
                ),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
        return JSONResponse({"ok": True, "product": _serialize_product(row)})
    finally:
        conn.close()


async def api_admin_delete_product(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    pid = request.path_params["product_id"]
    conn = get_connection()
    try:
        conn.execute("DELETE FROM products WHERE id = ?", (pid,))
        conn.commit()
        return JSONResponse({"ok": True})
    finally:
        conn.close()


async def api_admin_upsert_category(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    payload = await request.json()
    cid = str(payload.get("id") or _slug_id("cat")).strip()
    title = str(payload.get("title", "")).strip()
    if not title:
        return JSONResponse({"error": "El nombre de la sección es obligatorio."}, status_code=400)
    description = str(payload.get("description", "")).strip()
    sort_order = int(payload.get("sort_order", 50) or 50)
    enabled = 1 if payload.get("enabled", True) else 0

    conn = get_connection()
    try:
        exists = conn.execute("SELECT 1 FROM categories WHERE id = ?", (cid,)).fetchone()
        if exists:
            conn.execute(
                "UPDATE categories SET title=?, description=?, sort_order=?, enabled=? WHERE id=?",
                (title, description, sort_order, enabled, cid),
            )
        else:
            conn.execute(
                "INSERT INTO categories (id, title, description, sort_order, enabled) VALUES (?, ?, ?, ?, ?)",
                (cid, title, description, sort_order, enabled),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM categories WHERE id = ?", (cid,)).fetchone()
        return JSONResponse({"ok": True, "category": dict(row)})
    finally:
        conn.close()


async def api_admin_delete_category(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    cid = request.path_params["category_id"]
    conn = get_connection()
    try:
        cnt_row = conn.execute("SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?", (cid,)).fetchone()
        cnt = int(cnt_row["cnt"]) if cnt_row else 0
        if cnt > 0:
            return JSONResponse(
                {"error": f"No podés borrar esta sección porque tiene {cnt} producto(s) asignados. Movelos o borralos primero."},
                status_code=400,
            )
        cur = conn.execute("DELETE FROM categories WHERE id = ?", (cid,))
        if cur.rowcount == 0:
            return JSONResponse({"error": "Sección no encontrada."}, status_code=404)
        conn.commit()
        return JSONResponse({"ok": True})
    finally:
        conn.close()


async def api_admin_update_order_status(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    order_id = request.path_params["order_id"].upper()
    payload = await request.json()
    new_status = str(payload.get("status", "")).strip()
    if new_status not in VALID_ORDER_STATUSES:
        return JSONResponse({"error": "Estado inválido."}, status_code=400)
    conn = get_connection()
    try:
        cur = conn.execute(
            "UPDATE orders SET status = ?, updated_at = ? WHERE UPPER(id) = ?",
            (new_status, utc_now_iso(), order_id),
        )
        if cur.rowcount == 0:
            return JSONResponse({"error": "Pedido no encontrado."}, status_code=404)
        conn.commit()
        row = conn.execute("SELECT * FROM orders WHERE UPPER(id) = ?", (order_id,)).fetchone()
        return JSONResponse({"ok": True, "order": _serialize_order(row)})
    finally:
        conn.close()


async def api_admin_delete_order(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    order_id = request.path_params["order_id"].upper()
    conn = get_connection()
    try:
        cur = conn.execute("DELETE FROM orders WHERE UPPER(id) = ?", (order_id,))
        if cur.rowcount == 0:
            return JSONResponse({"error": "Pedido no encontrado."}, status_code=404)
        conn.commit()
        return JSONResponse({"ok": True})
    finally:
        conn.close()


async def api_admin_upsert_ingredient(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    payload = await request.json()
    iid = str(payload.get("id") or _slug_id("ing")).strip()
    group_key = str(payload.get("group_key", "adicional")).strip()
    group_labels = {
        "pan": "1. Elegí el Pan",
        "medallon": "2. Cantidad de Medallones",
        "queso": "3. Quesos",
        "ingrediente": "4. Ingredientes Frescos",
        "salsa": "5. Salsas de la Casa",
        "adicional": "6. Adicionales Premium",
    }
    group_label = str(payload.get("group_label") or group_labels.get(group_key, "Adicionales"))
    name = str(payload.get("name", "")).strip()
    if not name:
        return JSONResponse({"error": "El nombre del ingrediente es obligatorio."}, status_code=400)
    price = max(0, int(payload.get("price", 0) or 0))
    layer_key = str(payload.get("layer_key") or "adicional-generic")
    layer_order = int(payload.get("layer_order", 5) or 5)
    is_default = 1 if payload.get("is_default", False) else 0
    removable = 1 if payload.get("removable", True) else 0
    max_qty = max(1, min(6, int(payload.get("max_qty", 1) or 1)))
    enabled = 1 if payload.get("enabled", True) else 0
    sort_order = int(payload.get("sort_order", 50) or 50)

    conn = get_connection()
    try:
        exists = conn.execute("SELECT 1 FROM customizer_ingredients WHERE id = ?", (iid,)).fetchone()
        if exists:
            conn.execute(
                """
                UPDATE customizer_ingredients SET
                    group_key=?, group_label=?, name=?, price=?, layer_key=?, layer_order=?,
                    is_default=?, removable=?, max_qty=?, enabled=?, sort_order=?
                WHERE id=?
                """,
                (group_key, group_label, name, price, layer_key, layer_order, is_default, removable, max_qty, enabled, sort_order, iid),
            )
        else:
            conn.execute(
                """
                INSERT INTO customizer_ingredients (
                    id, group_key, group_label, name, price, layer_key, layer_order,
                    is_default, removable, max_qty, enabled, sort_order
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (iid, group_key, group_label, name, price, layer_key, layer_order, is_default, removable, max_qty, enabled, sort_order),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM customizer_ingredients WHERE id = ?", (iid,)).fetchone()
        return JSONResponse({"ok": True, "ingredient": dict(row)})
    finally:
        conn.close()


async def api_admin_upsert_promo(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    payload = await request.json()
    pid = str(payload.get("id") or _slug_id("promo")).strip()
    title = str(payload.get("title", "")).strip()
    if not title:
        return JSONResponse({"error": "El título es obligatorio."}, status_code=400)
    subtitle = str(payload.get("subtitle", "")).strip()
    description = str(payload.get("description", "")).strip()
    badge = str(payload.get("badge", "")).strip()
    discount_type = payload.get("discount_type", "percent")
    if discount_type not in ("percent", "fixed"):
        discount_type = "percent"
    discount_value = max(0, int(payload.get("discount_value", 0) or 0))
    promo_code = re.sub(r"[^A-Z0-9_-]", "", str(payload.get("promo_code", "")).upper())
    featured_product_id = str(payload.get("featured_product_id", "")).strip()
    is_demo = 1 if payload.get("is_demo", False) else 0
    active = 1 if payload.get("active", True) else 0
    sort_order = int(payload.get("sort_order", 10) or 10)

    conn = get_connection()
    try:
        exists = conn.execute("SELECT 1 FROM promotions WHERE id = ?", (pid,)).fetchone()
        if exists:
            conn.execute(
                """
                UPDATE promotions SET
                    title=?, subtitle=?, description=?, badge=?, discount_type=?, discount_value=?,
                    promo_code=?, featured_product_id=?, is_demo=?, active=?, sort_order=?
                WHERE id=?
                """,
                (title, subtitle, description, badge, discount_type, discount_value, promo_code, featured_product_id, is_demo, active, sort_order, pid),
            )
        else:
            conn.execute(
                """
                INSERT INTO promotions (
                    id, title, subtitle, description, badge, discount_type, discount_value,
                    promo_code, featured_product_id, is_demo, active, sort_order
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (pid, title, subtitle, description, badge, discount_type, discount_value, promo_code, featured_product_id, is_demo, active, sort_order),
            )
        conn.commit()
        row = conn.execute("SELECT * FROM promotions WHERE id = ?", (pid,)).fetchone()
        return JSONResponse({"ok": True, "promotion": dict(row)})
    finally:
        conn.close()


async def api_admin_delete_promo(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    pid = request.path_params["promo_id"]
    conn = get_connection()
    try:
        conn.execute("DELETE FROM promotions WHERE id = ?", (pid,))
        conn.commit()
        return JSONResponse({"ok": True})
    finally:
        conn.close()


async def api_admin_update_settings(request: Request) -> JSONResponse:
    denied = _require_admin(request)
    if denied:
        return denied
    payload = await request.json()
    conn = get_connection()
    try:
        for key in ("business_info", "customizer_config", "wheel_config", "featured_burger_id", "hero_showcase"):
            if key in payload:
                val = payload[key]
                encoded = json.dumps(val, ensure_ascii=False) if not isinstance(val, str) else val
                conn.execute(
                    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                    (key, encoded),
                )
        if "wheel_prizes" in payload and isinstance(payload["wheel_prizes"], list):
            for p in payload["wheel_prizes"]:
                pid = str(p.get("id") or _slug_id("prize"))
                exists = conn.execute("SELECT 1 FROM wheel_prizes WHERE id = ?", (pid,)).fetchone()
                if exists:
                    conn.execute(
                        "UPDATE wheel_prizes SET label=?, code=?, discount_type=?, discount_value=?, color=?, weight=?, active=? WHERE id=?",
                        (
                            str(p.get("label", "")),
                            str(p.get("code", "")).upper(),
                            p.get("discount_type", "percent"),
                            max(0, int(p.get("discount_value", 0) or 0)),
                            str(p.get("color", "#0E6B2B")),
                            max(1, int(p.get("weight", 1) or 1)),
                            1 if p.get("active", True) else 0,
                            pid,
                        ),
                    )
                else:
                    conn.execute(
                        "INSERT INTO wheel_prizes (id, label, code, discount_type, discount_value, color, weight, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                        (
                            pid,
                            str(p.get("label", "")),
                            str(p.get("code", "")).upper(),
                            p.get("discount_type", "percent"),
                            max(0, int(p.get("discount_value", 0) or 0)),
                            str(p.get("color", "#0E6B2B")),
                            max(1, int(p.get("weight", 1) or 1)),
                            1 if p.get("active", True) else 0,
                        ),
                    )
        conn.commit()
        return JSONResponse({"ok": True, "settings": _load_settings_map(conn)})
    finally:
        conn.close()


# ---------------- SPA & Static Serving ----------------


async def serve_spa(request: Request) -> Response:
    index_path = FRONTEND_DIR / "index.html"
    if not index_path.exists():
        return Response("Frontend not built yet", status_code=404)
    return FileResponse(index_path, media_type="text/html; charset=utf-8")


init_db()

routes = [
    Route("/api/health", api_health, methods=["GET"]),
    Route("/api/bootstrap", api_bootstrap, methods=["GET"]),
    Route("/api/promo/validate", api_validate_promo, methods=["POST"]),
    Route("/api/wheel/spin", api_spin_wheel, methods=["POST"]),
    Route("/api/orders", api_create_order, methods=["POST"]),
    Route("/api/orders/{order_id}", api_track_order, methods=["GET"]),
    Route("/api/admin/login", api_admin_login, methods=["POST"]),
    Route("/api/admin/logout", api_admin_logout, methods=["POST"]),
    Route("/api/admin/session", api_admin_session, methods=["GET"]),
    Route("/api/admin/dashboard", api_admin_dashboard, methods=["GET"]),
    Route("/api/admin/upload", api_admin_upload_image, methods=["POST"]),
    Route("/api/admin/categories", api_admin_upsert_category, methods=["POST"]),
    Route("/api/admin/categories/{category_id}", api_admin_delete_category, methods=["DELETE"]),
    Route("/api/admin/products", api_admin_upsert_product, methods=["POST"]),
    Route("/api/admin/products/{product_id}", api_admin_delete_product, methods=["DELETE"]),
    Route("/api/admin/orders/{order_id}/status", api_admin_update_order_status, methods=["PATCH"]),
    Route("/api/admin/orders/{order_id}", api_admin_delete_order, methods=["DELETE"]),
    Route("/api/admin/customizer/ingredients", api_admin_upsert_ingredient, methods=["POST"]),
    Route("/api/admin/promotions", api_admin_upsert_promo, methods=["POST"]),
    Route("/api/admin/promotions/{promo_id}", api_admin_delete_promo, methods=["DELETE"]),
    Route("/api/admin/settings", api_admin_update_settings, methods=["PUT"]),
    Mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static"),
    Mount("/assets", StaticFiles(directory=str(FRONTEND_DIR)), name="assets"),
    Route("/", serve_spa, methods=["GET"]),
    Route("/admin", serve_spa, methods=["GET"]),
    Route("/seguimiento", serve_spa, methods=["GET"]),
    Route("/personalizar", serve_spa, methods=["GET"]),
]

class NoCacheAssetsMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        path = request.url.path
        if path.startswith("/assets/") or path in {"/", "/admin", "/seguimiento", "/personalizar"}:
            response.headers["Cache-Control"] = "no-cache, must-revalidate"
        return response


app = Starlette(debug=False, routes=routes)
app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(NoCacheAssetsMiddleware)
