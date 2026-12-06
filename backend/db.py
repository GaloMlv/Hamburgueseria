"""
Roti Bombal — SQLite Database & Domain Seed Layer.
Stores real business data retrieved from https://rotibombal.alacarta.online
and marks any demo/placeholder fields clearly so the owner can edit them
from the protected /admin panel.
"""

from __future__ import annotations

import json
import os
import secrets
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

BASE_DIR = Path(__file__).resolve().parent.parent
_IS_VERCEL = bool(os.environ.get("VERCEL"))
DATA_DIR = Path("/tmp/roti_data") if _IS_VERCEL else (BASE_DIR / "data")
UPLOAD_DIR = Path("/tmp/roti_uploads") if _IS_VERCEL else (BASE_DIR / "static" / "uploads")
DB_PATH = Path(os.environ.get("ROTI_DB_PATH", str(DATA_DIR / "rotibombal.db")))


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS categories (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT DEFAULT '',
                sort_order INTEGER NOT NULL DEFAULT 0,
                enabled INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                category_id TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT DEFAULT '',
                ingredients_json TEXT NOT NULL DEFAULT '[]',
                price INTEGER NOT NULL DEFAULT 0,
                variants_json TEXT NOT NULL DEFAULT '[]',
                image_url TEXT DEFAULT '',
                is_illustrative_image INTEGER NOT NULL DEFAULT 1,
                tags_json TEXT NOT NULL DEFAULT '[]',
                featured INTEGER NOT NULL DEFAULT 0,
                customizable INTEGER NOT NULL DEFAULT 0,
                is_demo INTEGER NOT NULL DEFAULT 0,
                enabled INTEGER NOT NULL DEFAULT 1,
                available INTEGER NOT NULL DEFAULT 1,
                sort_order INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS customizer_ingredients (
                id TEXT PRIMARY KEY,
                group_key TEXT NOT NULL,
                group_label TEXT NOT NULL,
                name TEXT NOT NULL,
                price INTEGER NOT NULL DEFAULT 0,
                layer_key TEXT NOT NULL,
                layer_order INTEGER NOT NULL DEFAULT 10,
                is_default INTEGER NOT NULL DEFAULT 0,
                removable INTEGER NOT NULL DEFAULT 1,
                max_qty INTEGER NOT NULL DEFAULT 1,
                enabled INTEGER NOT NULL DEFAULT 1,
                sort_order INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS promotions (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                subtitle TEXT DEFAULT '',
                description TEXT DEFAULT '',
                badge TEXT DEFAULT '',
                discount_type TEXT NOT NULL DEFAULT 'percent',
                discount_value INTEGER NOT NULL DEFAULT 0,
                promo_code TEXT DEFAULT '',
                featured_product_id TEXT DEFAULT '',
                is_demo INTEGER NOT NULL DEFAULT 1,
                active INTEGER NOT NULL DEFAULT 1,
                sort_order INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS wheel_prizes (
                id TEXT PRIMARY KEY,
                label TEXT NOT NULL,
                code TEXT NOT NULL,
                discount_type TEXT NOT NULL DEFAULT 'percent',
                discount_value INTEGER NOT NULL DEFAULT 10,
                color TEXT NOT NULL DEFAULT '#0E6B2B',
                weight INTEGER NOT NULL DEFAULT 1,
                active INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS wheel_spins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                client_fingerprint TEXT NOT NULL,
                spin_date TEXT NOT NULL,
                prize_id TEXT NOT NULL,
                prize_label TEXT NOT NULL,
                promo_code TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                customer_name TEXT NOT NULL,
                customer_phone TEXT NOT NULL,
                delivery_mode TEXT NOT NULL,
                delivery_address TEXT DEFAULT '',
                schedule_type TEXT NOT NULL DEFAULT 'Lo Antes Posible',
                schedule_time TEXT DEFAULT '',
                payment_method TEXT NOT NULL DEFAULT 'Efectivo',
                observations TEXT DEFAULT '',
                items_json TEXT NOT NULL,
                subtotal INTEGER NOT NULL,
                discount_amount INTEGER NOT NULL DEFAULT 0,
                promo_code TEXT DEFAULT '',
                delivery_fee INTEGER NOT NULL DEFAULT 0,
                total INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pendiente',
                whatsapp_sent INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )
        conn.commit()
        seed_initial_data(conn)
    finally:
        conn.close()


def _has_rows(conn: sqlite3.Connection, table: str) -> bool:
    row = conn.execute(f"SELECT COUNT(*) AS c FROM {table}").fetchone()
    return bool(row and row["c"] > 0)


def seed_initial_data(conn: sqlite3.Connection) -> None:
    now = utc_now_iso()

    if not _has_rows(conn, "settings"):
        default_config = {
            "business_info": json.dumps(
                {
                    "name": "Roti Bombal",
                    "slogan": "¡SE PRENDIERON LAS COCINAS!",
                    "whatsapp": "+5492604099002",
                    "phone": "",
                    "phone_note": "No publicado en la carta online oficial — editable desde Admin",
                    "instagram": "roti.bombal",
                    "instagram_url": "https://www.instagram.com/roti.bombal/",
                    "official_menu_url": "https://rotibombal.alacarta.online",
                    "address": "Zona Av. Domingo Bombal y San Juan, San Rafael, Mendoza",
                    "address_note": "Dirección exacta editable desde Admin (coordenadas oficiales: -34.612576, -68.329232)",
                    "city": "San Rafael, Mendoza, Argentina",
                    "latitude": -34.612576,
                    "longitude": -68.329232,
                    "google_maps_url": "https://www.google.com/maps/dir//-34.612576,-68.329232",
                    "delivery_enabled": True,
                    "pickup_enabled": True,
                    "delivery_fee": 0,
                    "delivery_fee_note": "Configurado en $0 en la carta oficial — editable desde Admin",
                    "delivery_zones": "San Rafael centro y alrededores (consultar radio por WhatsApp)",
                    "payment_methods": ["Efectivo", "Tarjeta de Débito", "Tarjeta de Crédito"],
                    "store_open_override": "auto",
                    "closed_message": "Tomamos tu pedido programado o consultá por WhatsApp disponibilidad de cocina.",
                    "hours": [
                        {"day": "Lunes", "open": "09:30", "close": "00:00", "enabled": True},
                        {"day": "Martes", "open": "09:30", "close": "00:00", "enabled": True},
                        {"day": "Miércoles", "open": "09:30", "close": "00:00", "enabled": True},
                        {"day": "Jueves", "open": "09:30", "close": "00:00", "enabled": True},
                        {"day": "Viernes", "open": "09:30", "close": "00:00", "enabled": True},
                        {"day": "Sábado", "open": "09:30", "close": "00:00", "enabled": True},
                        {"day": "Domingo", "open": "09:30", "close": "00:00", "enabled": True},
                    ],
                },
                ensure_ascii=False,
            ),
            "customizer_config": json.dumps(
                {
                    "base_name": "Roti Custom",
                    "base_price": 8000,
                    "lomo_base_name": "Lomo Roti Custom",
                    "lomo_base_price": 17000,
                    "lomo_share_extra": 10000,
                    "includes_fries": True,
                    "note": "Elegí formato Hamburguesa o Lomo artesanal con papas fritas incluidas. Editable desde Admin.",
                },
                ensure_ascii=False,
            ),
            "wheel_config": json.dumps(
                {
                    "enabled": True,
                    "is_demo": True,
                    "title": "Ruleta de Beneficios Roti",
                    "subtitle": "Beneficios promocionales no acumulables (1 giro por día por cliente). Configurable 100% desde el Panel Admin.",
                    "daily_limit_per_client": 1,
                    "terms": "Promoción de demostración administrable por el local. Un código por pedido y por día.",
                },
                ensure_ascii=False,
            ),
            "featured_burger_id": "ae1debc6",
        }
        for k, v in default_config.items():
            conn.execute("INSERT INTO settings (key, value) VALUES (?, ?)", (k, v))

    if not _has_rows(conn, "categories"):
        # Exact categories from rotibombal.alacarta.online + clearly marked Demo Bebidas category
        categories = [
            ("46250083", "Lomos", "Todos vienen con papas fritas.", 1, 1),
            ("2d5542e9", "Hamburguesas", "Todas vienen con papas fritas.", 2, 1),
            ("8d4d9f82", "Sándwich de Milanesa", "Clásico al estilo Roti Bombal.", 3, 1),
            ("6c6a9a4a", "Milanesas al Plato", "Todas vienen con papas fritas.", 4, 1),
            ("chorilomo-cat", "Chorilomo", "Con queso gratinado, salsas de la casa y vegetales frescos.", 5, 1),
            ("papas-cat", "Papas Fritas", "Porciones de ½ kg y 1 kg para acompañar o compartir.", 6, 1),
            ("empanadas-cat", "Empanadas", "Docena e individuales.", 7, 1),
            ("2448eb11", "Pizzas", "Muzzarella, Especial y Cuatro quesos.", 8, 1),
            ("ef23caf3", "Viandas diarias", "Platos del día.", 9, 1),
            ("bebidas-demo", "Bebidas (Demo Editable)", "Categoría de demostración: la carta online oficial aún no lista bebidas. Editable desde Admin.", 10, 1),
        ]
        conn.executemany(
            "INSERT INTO categories (id, title, description, sort_order, enabled) VALUES (?, ?, ?, ?, ?)",
            categories,
        )

    if not _has_rows(conn, "products"):
        products = [
            # Hamburguesas (Todas vienen con papas fritas.)
            (
                "ce7de649",
                "2d5542e9",
                "Simple",
                "Medallón de carne, jamón, queso, lechuga, tomate, huevo, lactonesa y barbacoa de la casa. Incluye papas fritas.",
                ["Medallón de carne", "Jamón", "Queso", "Lechuga", "Tomate", "Huevo", "Lactonesa de la casa", "Barbacoa de la casa", "Papas fritas"],
                9000,
                [],
                "/static/images/burger-clasica.webp",
                1,
                ["Clásica", "Con papas fritas"],
                1,
                1,
                0,
                1,
                1,
                1,
            ),
            (
                "fb157ce9",
                "2d5542e9",
                "Tranqui",
                "Dos medallones de carne, jamón, queso, lechuga, tomate, huevo y barbacoa de la casa. Incluye papas fritas.",
                ["2 medallones de carne", "Jamón", "Queso", "Lechuga", "Tomate", "Huevo", "Barbacoa de la casa", "Papas fritas"],
                13000,
                [],
                "/static/images/burger-clasica.webp",
                1,
                ["Doble carne", "Con papas fritas"],
                1,
                1,
                0,
                1,
                1,
                2,
            ),
            (
                "ae1debc6",
                "2d5542e9",
                "Copada",
                "Dos medallones de carne, panceta, doble cheddar, huevo y barbacoa de la casa. Incluye papas fritas.",
                ["2 medallones de carne", "Panceta", "Doble cheddar", "Huevo", "Barbacoa de la casa", "Papas fritas"],
                13000,
                [],
                "/static/images/burger-copada.webp",
                1,
                ["Más elegida", "Cheddar & Panceta", "Con papas fritas"],
                1,
                1,
                0,
                1,
                1,
                3,
            ),
            (
                "cba6b0f0",
                "2d5542e9",
                "Verdadera",
                "Tres medallones de carne, triple cheddar, cebolla caramelizada, cebolla cruda y doble huevo. Sin panceta. Incluye papas fritas.",
                ["3 medallones de carne", "Triple cheddar", "Cebolla caramelizada", "Cebolla cruda", "Doble huevo", "Papas fritas"],
                16000,
                [],
                "/static/images/burger-verdadera.webp",
                1,
                ["Triple carne", "Sin panceta", "Con papas fritas"],
                1,
                1,
                0,
                1,
                1,
                4,
            ),
            # Lomos (Todos vienen con papas fritas.)
            (
                "fdfa7315",
                "46250083",
                "Lomo Tranqui",
                "Vacío al disco desmenuzado, lactonesa de la casa, barbacoa de la casa, jamón, queso, lechuga, tomate y huevo. Viene con papas fritas.",
                ["Vacío al disco desmenuzado", "Lactonesa de la casa", "Barbacoa de la casa", "Jamón", "Queso", "Lechuga", "Tomate", "Huevo", "Papas fritas"],
                18000,
                [{"id": "021ee520", "name": "Individual", "price": 18000}, {"id": "6e5a2eb8", "name": "Para compartir (2/3 personas)", "price": 28000}],
                "/static/images/lomo-argentino.webp",
                1,
                ["Vacío al disco", "Con papas fritas"],
                1,
                1,
                0,
                1,
                1,
                5,
            ),
            (
                "772492bf",
                "46250083",
                "Lomo Copado",
                "Vacío al disco desmenuzado, lactonesa de la casa, barbacoa de la casa, doble cheddar, panceta, lechuga, tomate y huevo. Viene con papas fritas.",
                ["Vacío al disco desmenuzado", "Lactonesa de la casa", "Barbacoa de la casa", "Doble cheddar", "Panceta", "Lechuga", "Tomate", "Huevo", "Papas fritas"],
                18000,
                [{"id": "2fb39e6f", "name": "Individual", "price": 18000}, {"id": "cb21fd44", "name": "Para compartir (2/3 personas)", "price": 28000}],
                "/static/images/lomo-argentino.webp",
                1,
                ["Recomendado", "Cheddar & Panceta", "Con papas fritas"],
                1,
                1,
                0,
                1,
                1,
                6,
            ),
            (
                "3f7359be",
                "46250083",
                "Lomo Crunch",
                "Vacío al disco desmenuzado, lactonesa de la casa, barbacoa de la casa, cebolla caramelizada, queso Tivo gratinado, lechuga, tomate y huevo. Viene con papas fritas.",
                ["Vacío al disco desmenuzado", "Lactonesa de la casa", "Barbacoa de la casa", "Cebolla caramelizada", "Queso Tivo gratinado", "Lechuga", "Tomate", "Huevo", "Papas fritas"],
                18000,
                [{"id": "437b972b", "name": "Individual", "price": 18000}, {"id": "4baa118b", "name": "Para compartir (2/3 personas)", "price": 28000}],
                "/static/images/lomo-argentino.webp",
                1,
                ["Queso gratinado", "Con papas fritas"],
                0,
                1,
                0,
                1,
                1,
                7,
            ),
            (
                "0eecfbfd",
                "46250083",
                "Lomo Bestia Tradicional",
                "400 g de bife, lactonesa de la casa, barbacoa de la casa, jamón, queso, lechuga, tomate y huevo. Viene con papas fritas.",
                ["400 g de bife", "Lactonesa de la casa", "Barbacoa de la casa", "Jamón", "Queso", "Lechuga", "Tomate", "Huevo", "Papas fritas"],
                18000,
                [{"id": "420b98a6", "name": "Individual", "price": 18000}, {"id": "f3c34f5d", "name": "Para compartir (2/3 personas)", "price": 28000}],
                "/static/images/lomo-argentino.webp",
                1,
                ["400 g de bife", "Con papas fritas"],
                0,
                1,
                0,
                1,
                1,
                8,
            ),
            # Sándwich de Milanesa
            (
                "03fd01fb",
                "8d4d9f82",
                "Sándwich de Milanesa",
                "Milanesa, jamón, queso, huevo, lechuga, tomate, barbacoa y lactonesa de la casa.",
                ["Milanesa", "Jamón", "Queso", "Huevo", "Lechuga", "Tomate", "Barbacoa", "Lactonesa de la casa"],
                14000,
                [{"id": "cc2c38da", "name": "Individual", "price": 14000}, {"id": "c1f30876", "name": "Para compartir", "price": 23000}],
                "/static/images/milanesa-sandwich.webp",
                1,
                ["Clásico"],
                0,
                0,
                0,
                1,
                1,
                9,
            ),
            # Milanesas al Plato
            (
                "7ab4d355",
                "6c6a9a4a",
                "Milanesa sola",
                "Milanesa al plato con guarnición de papas fritas.",
                ["Milanesa", "Papas fritas"],
                15000,
                [{"id": "03838a57", "name": "Individual", "price": 15000}, {"id": "3100dfda", "name": "Para dos", "price": 29000}],
                "/static/images/milanesa-sandwich.webp",
                1,
                ["Con papas fritas"],
                0,
                0,
                0,
                1,
                1,
                10,
            ),
            (
                "a192a2d8",
                "6c6a9a4a",
                "Milanesa a caballo",
                "Milanesa al plato con huevos fritos a caballo y papas fritas.",
                ["Milanesa", "Huevos fritos", "Papas fritas"],
                17000,
                [{"id": "345eeef1", "name": "Individual", "price": 17000}, {"id": "8f83cf2f", "name": "Para dos", "price": 33000}],
                "/static/images/milanesa-sandwich.webp",
                1,
                ["Con papas fritas"],
                0,
                0,
                0,
                1,
                1,
                11,
            ),
            (
                "aa984860",
                "6c6a9a4a",
                "Milanesa especial",
                "Milanesa especial al plato con papas fritas.",
                ["Milanesa", "Cobertura especial", "Papas fritas"],
                17000,
                [{"id": "d4a577bc", "name": "Individual", "price": 17000}, {"id": "dc129a87", "name": "Para dos", "price": 33000}],
                "/static/images/milanesa-sandwich.webp",
                1,
                ["Con papas fritas"],
                0,
                0,
                0,
                1,
                1,
                12,
            ),
            (
                "6a278313",
                "6c6a9a4a",
                "Milanesa napolitana",
                "Milanesa napolitana al plato con salsa, queso fundido y papas fritas.",
                ["Milanesa", "Salsa de tomate", "Queso", "Papas fritas"],
                17000,
                [{"id": "napo-ind", "name": "Individual", "price": 17000}, {"id": "napo-dos", "name": "Para dos", "price": 33000}],
                "/static/images/milanesa-sandwich.webp",
                1,
                ["Con papas fritas"],
                0,
                0,
                0,
                1,
                1,
                13,
            ),
            # Chorilomo
            (
                "chorilomo-item",
                "chorilomo-cat",
                "Chorilomo",
                "Chorizo, queso gratinado, barbacoa, lactonesa, lechuga, tomate y salsas.",
                ["Chorizo", "Queso gratinado", "Barbacoa", "Lactonesa", "Lechuga", "Tomate", "Salsas"],
                7000,
                [{"id": "chori-ind", "name": "Individual", "price": 7000}, {"id": "chori-comp", "name": "Para compartir", "price": 14000}],
                "/static/images/milanesa-sandwich.webp",
                1,
                ["Económico"],
                0,
                0,
                0,
                1,
                1,
                14,
            ),
            # Papas Fritas
            (
                "papas-clasicas",
                "papas-cat",
                "Papas clásicas",
                "Papas fritas doradas y crocantes.",
                ["Papas fritas"],
                8000,
                [{"id": "papas-half", "name": "½ kg", "price": 8000}, {"id": "papas-1kg", "name": "1 kg", "price": 15000}],
                "/static/images/papas-clasicas.webp",
                1,
                ["Acompañamiento"],
                0,
                0,
                0,
                1,
                1,
                15,
            ),
            (
                "papas-cheddar",
                "papas-cat",
                "Papas con cheddar y panceta",
                "Papas fritas bañadas en cheddar fundido y panceta crocante.",
                ["Papas fritas", "Cheddar fundido", "Panceta"],
                14000,
                [{"id": "papas-ch-half", "name": "½ kg", "price": 14000}, {"id": "papas-ch-1kg", "name": "1 kg", "price": 20000}],
                "/static/images/papas-cheddar.webp",
                1,
                ["Más pedida", "Para compartir"],
                1,
                0,
                0,
                1,
                1,
                16,
            ),
            # Empanadas
            (
                "emp-ind",
                "empanadas-cat",
                "Empanadas Individual",
                "Empanada individual (precio pendiente de carga en carta oficial — editable desde Admin).",
                ["Variedad a consultar en notas"],
                0,
                [],
                "/static/images/empanadas.webp",
                1,
                ["Precio a confirmar"],
                0,
                0,
                0,
                1,
                1,
                17,
            ),
            (
                "emp-doc",
                "empanadas-cat",
                "Empanadas Docena",
                "Docena de empanadas artesanales.",
                ["12 empanadas"],
                18000,
                [],
                "/static/images/empanadas.webp",
                1,
                ["Docena"],
                0,
                0,
                0,
                1,
                1,
                18,
            ),
            # Pizzas
            (
                "e4ff621a",
                "2448eb11",
                "Muzzarella",
                "Pizza clásica de muzzarella.",
                ["Salsa de tomate", "Muzzarella"],
                15000,
                [],
                "/static/images/pizzas.webp",
                1,
                [],
                0,
                0,
                0,
                1,
                1,
                19,
            ),
            (
                "73ca2f84",
                "2448eb11",
                "Especial",
                "Pizza especial de la casa.",
                ["Salsa de tomate", "Muzzarella", "Jamón", "Morrón"],
                16000,
                [],
                "/static/images/pizzas.webp",
                1,
                [],
                0,
                0,
                0,
                1,
                1,
                20,
            ),
            (
                "b3a3a6e1",
                "2448eb11",
                "Cuatro quesos",
                "Pizza cuatro quesos.",
                ["Salsa de tomate", "Blend cuatro quesos"],
                17000,
                [],
                "/static/images/pizzas.webp",
                1,
                [],
                0,
                0,
                0,
                1,
                1,
                21,
            ),
            # Viandas diarias
            (
                "5eb3e62e",
                "ef23caf3",
                "Vianda del Día (Opción $6.000)",
                "Listado como 'Nuevo Plato' en carta oficial. Consultá el menú del día en observaciones o WhatsApp.",
                ["Menú diario"],
                6000,
                [],
                "/static/images/cocina-grill.webp",
                1,
                ["Vianda diaria"],
                0,
                0,
                0,
                1,
                1,
                22,
            ),
            (
                "6707d5a5",
                "ef23caf3",
                "Vianda del Día (Opción $9.000)",
                "Listado como 'Nuevo Plato' en carta oficial. Consultá el menú del día en observaciones o WhatsApp.",
                ["Menú diario completo"],
                9000,
                [],
                "/static/images/cocina-grill.webp",
                1,
                ["Vianda diaria"],
                0,
                0,
                0,
                1,
                1,
                23,
            ),
            # Demo Beverages (clearly flagged is_demo = 1)
            (
                "demo-cola-500",
                "bebidas-demo",
                "Gaseosa 500 ml (Demo)",
                "Producto de demostración editable desde Admin hasta confirmar stock y precios oficiales de bebidas.",
                ["Bebida fría 500 ml"],
                2500,
                [],
                "/static/images/bebida-gaseosa.webp",
                1,
                ["Demo editable"],
                0,
                0,
                1,
                1,
                1,
                24,
            ),
            (
                "demo-cerveza-lata",
                "bebidas-demo",
                "Cerveza Rubia Lata 473 ml (Demo)",
                "Producto de demostración editable desde Admin. Solo mayores de 18 años.",
                ["Cerveza 473 ml"],
                3500,
                [],
                "/static/images/bebida-cerveza.webp",
                1,
                ["Demo editable"],
                0,
                0,
                1,
                1,
                1,
                25,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO products (
                id, category_id, title, description, ingredients_json, price, variants_json,
                image_url, is_illustrative_image, tags_json, featured, customizable, is_demo,
                enabled, available, sort_order, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    pid,
                    cid,
                    title,
                    desc,
                    json.dumps(ings, ensure_ascii=False),
                    price,
                    json.dumps(variants, ensure_ascii=False),
                    img,
                    is_illus,
                    json.dumps(tags, ensure_ascii=False),
                    feat,
                    cust,
                    demo,
                    enabled,
                    avail,
                    sort,
                    now,
                )
                for (
                    pid,
                    cid,
                    title,
                    desc,
                    ings,
                    price,
                    variants,
                    img,
                    is_illus,
                    tags,
                    feat,
                    cust,
                    demo,
                    enabled,
                    avail,
                    sort,
                ) in products
            ],
        )

    if not _has_rows(conn, "customizer_ingredients"):
        ingredients = [
            # 1. Panes (bun)
            ("bun-brioche", "pan", "1. Elegí el Pan", "Pan Brioche Artesanal", 0, "bun-brioche", 1, 1, 0, 1, 1, 1),
            ("bun-papa", "pan", "1. Elegí el Pan", "Pan de Papa Dorado", 500, "bun-papa", 1, 0, 0, 1, 1, 2),
            ("bun-sesamo", "pan", "1. Elegí el Pan", "Pan Clásico con Sésamo", 0, "bun-sesamo", 1, 0, 0, 1, 1, 3),
            # 2. Medallones / Carnes (patty & lomo meats)
            ("patty-carne", "medallon", "2. Cantidad de Medallones", "Medallón de carne a la plancha", 2500, "patty", 3, 1, 0, 4, 1, 4),
            ("lomo-pan-artesanal", "lomo_pan", "1. Pan de Lomo", "Pan artesanal de Lomo", 0, "lomo-bun-top", 1, 1, 0, 1, 1, 41),
            ("lomo-carne-vacio", "lomo_carne", "2. Carne de Lomo", "Vacío al disco desmenuzado", 0, "lomo-vacio", 3, 1, 0, 1, 1, 42),
            ("lomo-carne-bife", "lomo_carne", "2. Carne de Lomo", "400 g de Bife a la plancha", 1500, "lomo-bife", 3, 0, 0, 1, 1, 43),
            # 3. Quesos (cheese)
            ("cheese-cheddar", "queso", "3. Quesos", "Cheddar fundido", 1000, "cheddar", 4, 1, 1, 3, 1, 5),
            ("cheese-tivo", "queso", "3. Quesos", "Queso Tivo gratinado", 1100, "cheese-tivo", 4, 0, 1, 2, 1, 6),
            ("cheese-clasico", "queso", "3. Quesos", "Queso Barra clásico", 900, "cheese-barra", 4, 0, 1, 2, 1, 7),
            # 4. Ingredientes frescos & base
            ("ing-lechuga", "ingrediente", "4. Ingredientes Frescos", "Lechuga fresca", 0, "lettuce", 6, 1, 1, 1, 1, 8),
            ("ing-tomate", "ingrediente", "4. Ingredientes Frescos", "Tomate en rodajas", 0, "tomato", 7, 1, 1, 1, 1, 9),
            ("ing-cebolla-cruda", "ingrediente", "4. Ingredientes Frescos", "Cebolla morada cruda", 0, "onion-raw", 8, 0, 1, 1, 1, 10),
            ("ing-cebolla-caram", "ingrediente", "4. Ingredientes Frescos", "Cebolla caramelizada", 600, "onion-caramelized", 8, 0, 1, 1, 1, 11),
            ("ing-pepinillos", "ingrediente", "4. Ingredientes Frescos", "Pepinillos encurtidos", 500, "pickles", 8, 0, 1, 1, 1, 12),
            # 5. Salsas
            ("sauce-lactonesa", "salsa", "5. Salsas de la Casa", "Lactonesa de la casa", 0, "sauce-lactonesa", 9, 1, 1, 1, 1, 13),
            ("sauce-bbq", "salsa", "5. Salsas de la Casa", "Barbacoa de la casa", 0, "sauce-bbq", 9, 1, 1, 1, 1, 14),
            ("sauce-picante", "salsa", "5. Salsas de la Casa", "Salsa picante ahumada", 400, "sauce-spicy", 9, 0, 1, 1, 1, 15),
            ("sauce-mostaza", "salsa", "5. Salsas de la Casa", "Mostaza y miel", 400, "sauce-mustard", 9, 0, 1, 1, 1, 16),
            # 6. Adicionales
            ("add-panceta", "adicional", "6. Adicionales Premium", "Panceta crocante", 1500, "bacon", 5, 0, 1, 2, 1, 17),
            ("add-huevo", "adicional", "6. Adicionales Premium", "Huevo a la plancha", 1000, "egg", 5, 0, 1, 2, 1, 18),
            ("add-jamon", "adicional", "6. Adicionales Premium", "Jamón cocido", 900, "ham", 5, 0, 1, 2, 1, 19),
            ("add-papas-cheddar", "adicional", "6. Adicionales Premium", "Baño de cheddar en tus papas", 1600, "extra-fries-cheddar", 10, 0, 1, 1, 1, 20),
        ]
        conn.executemany(
            """
            INSERT INTO customizer_ingredients (
                id, group_key, group_label, name, price, layer_key, layer_order,
                is_default, removable, max_qty, enabled, sort_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            ingredients,
        )

    if not _has_rows(conn, "promotions"):
        promos = [
            (
                "promo-demo-1",
                "Combo Noche Copada (Demo Editable)",
                "2x Hamburguesas Copadas + Papas con cheddar ½ kg",
                "Promoción de demostración editable desde el Panel Admin. Ideal para compartir con papas con cheddar y panceta.",
                "DEMO ADMIN · 12% OFF",
                "percent",
                12,
                "ROTI12",
                "ae1debc6",
                1,
                1,
                1,
            ),
            (
                "promo-demo-2",
                "Especial Verdadera de la Semana (Demo)",
                "Triple carne, triple cheddar y doble huevo con papas fritas",
                "Espacio reservado para destacar la hamburguesa especial o combo temporal configurado por Roti Bombal.",
                "DESTACADA · DEMO",
                "fixed",
                1500,
                "VERDADERA1500",
                "cba6b0f0",
                1,
                1,
                2,
            ),
            (
                "promo-demo-3",
                "Take Away Express (Demo Editable)",
                "10% OFF retirando en Av. Bombal y San Juan",
                "Descuento configurable desde el Panel Administrativo para incentivar pedidos con retiro en local.",
                "RETIRO · DEMO",
                "percent",
                10,
                "RETIRO10",
                "ce7de649",
                1,
                1,
                3,
            ),
        ]
        conn.executemany(
            """
            INSERT INTO promotions (
                id, title, subtitle, description, badge, discount_type, discount_value,
                promo_code, featured_product_id, is_demo, active, sort_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            promos,
        )

    if not _has_rows(conn, "wheel_prizes"):
        prizes = [
            ("prize-1", "10% OFF en tu pedido", "RULETA10", "percent", 10, "#0E6B2B", 3, 1),
            ("prize-2", "$1.500 de descuento", "ROTI1500", "fixed", 1500, "#D97706", 2, 1),
            ("prize-3", "5% OFF inmediato", "ROTI5", "percent", 5, "#260F07", 4, 1),
            ("prize-4", "$2.000 OFF en Lomos o Burgers", "BOMBAL2000", "fixed", 2000, "#DA532C", 1, 1),
            ("prize-5", "15% OFF hoy (Cupón Limitado)", "COCINA15", "percent", 15, "#15803D", 1, 1),
            ("prize-6", "Adicional sin cargo (hasta $900)", "EXTRA900", "fixed", 900, "#92400E", 2, 1),
        ]
        conn.executemany(
            """
            INSERT INTO wheel_prizes (id, label, code, discount_type, discount_value, color, weight, active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            prizes,
        )

    if not _has_rows(conn, "orders"):
        # One clearly tagged sample order so order tracking & admin orders can be tested immediately
        sample_items = [
            {
                "product_id": "ae1debc6",
                "title": "Copada",
                "variant_name": "",
                "quantity": 1,
                "unit_price": 13000,
                "customizations": ["Incluye papas fritas"],
                "removed_ingredients": [],
                "notes": "Pedido de demostración",
            }
        ]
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
                "RB-DEMO1",
                "Cliente Demo",
                "+54 9 260 400-0000",
                "Take Away",
                "",
                "Lo Antes Posible",
                "",
                "Efectivo",
                "Ejemplo de seguimiento en vivo (editable desde Admin)",
                json.dumps(sample_items, ensure_ascii=False),
                13000,
                0,
                "",
                0,
                13000,
                "En preparación",
                1,
                now,
                now,
            ),
        )

    conn.commit()


def generate_order_id(conn: sqlite3.Connection) -> str:
    for _ in range(10):
        code = f"RB-{secrets.token_hex(2).upper()}"
        exists = conn.execute("SELECT 1 FROM orders WHERE id = ?", (code,)).fetchone()
        if not exists:
            return code
    return f"RB-{secrets.token_hex(3).upper()}"
