"""
End-to-end HTTP integration tests for Roti Bombal API, Security, Orders, and Tracking.
Spins up the real Starlette/Uvicorn ASGI server on localhost and tests via requests.Session.
"""

import os
import tempfile
import threading
import time
import unittest
from pathlib import Path

import requests
import uvicorn

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["ROTI_DB_PATH"] = _tmp_db.name
os.environ["ROTI_ADMIN_PASSWORD"] = "TestSecret2026!"

from backend.server import app  # noqa: E402

TEST_PORT = 18089
BASE_URL = f"http://127.0.0.1:{TEST_PORT}"


class RotiBombalTests(unittest.TestCase):
    server: uvicorn.Server
    thread: threading.Thread

    @classmethod
    def setUpClass(cls) -> None:
        config = uvicorn.Config(app, host="127.0.0.1", port=TEST_PORT, log_level="warning")
        cls.server = uvicorn.Server(config)
        cls.thread = threading.Thread(target=cls.server.run, daemon=True)
        cls.thread.start()
        for _ in range(40):
            try:
                r = requests.get(f"{BASE_URL}/api/health", timeout=0.5)
                if r.status_code == 200:
                    return
            except Exception:
                time.sleep(0.1)
        raise RuntimeError("Uvicorn test server failed to start")

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.should_exit = True
        cls.thread.join(timeout=3)
        try:
            Path(_tmp_db.name).unlink(missing_ok=True)
        except Exception:
            pass

    def test_bootstrap_contains_real_menu_and_business(self) -> None:
        res = requests.get(f"{BASE_URL}/api/bootstrap", timeout=5)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["business"]["name"], "Roti Bombal")
        self.assertEqual(data["business"]["whatsapp"], "+5492604099002")
        titles = {p["title"] for p in data["products"]}
        for expected in (
            "Simple",
            "Tranqui",
            "Copada",
            "Verdadera",
            "Lomo Copado",
            "Chorilomo",
            "Papas con cheddar y panceta",
        ):
            self.assertIn(expected, titles)
        self.assertGreaterEqual(len(data["customizer_ingredients"]), 15)

    def test_admin_requires_authentication(self) -> None:
        res = requests.get(f"{BASE_URL}/api/admin/dashboard", timeout=5)
        self.assertEqual(res.status_code, 401)
        bad = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "wrong"}, timeout=5)
        self.assertEqual(bad.status_code, 401)

    def test_order_creation_tracking_and_admin_status_flow(self) -> None:
        session = requests.Session()
        order_res = session.post(
            f"{BASE_URL}/api/orders",
            json={
                "customer_name": "Juan Pérez",
                "customer_phone": "2604551234",
                "delivery_mode": "Delivery",
                "delivery_address": "Av. Bombal 350, San Rafael",
                "schedule_type": "Lo Antes Posible",
                "payment_method": "Efectivo",
                "observations": "Sin sal en las papas",
                "items": [
                    {"product_id": "ae1debc6", "quantity": 1},
                    {
                        "is_custom_burger": True,
                        "title": "Roti Custom",
                        "quantity": 1,
                        "ingredient_ids": ["bun-brioche", "patty-carne", "cheese-cheddar", "add-panceta"],
                        "ingredient_counts": {"patty-carne": 2, "cheese-cheddar": 2, "add-panceta": 1},
                        "removed_ingredients": ["Lechuga"],
                    },
                ],
            },
            timeout=5,
        )
        self.assertEqual(order_res.status_code, 201)
        order = order_res.json()["order"]
        order_id = order["id"]
        # Copada (13000) + Custom(8000 + 2500 extra patty + 2*1000 cheddar + 1500 bacon = 14000) = 27000
        self.assertEqual(order["subtotal"], 27000)
        self.assertEqual(order["status"], "Pendiente")

        track_res = session.get(f"{BASE_URL}/api/orders/{order_id}", timeout=5)
        self.assertEqual(track_res.status_code, 200)
        tracked = track_res.json()["order"]
        self.assertNotIn("delivery_address", tracked)
        self.assertNotIn("customer_phone", tracked)
        self.assertEqual(tracked["status"], "Pendiente")

        login_res = session.post(f"{BASE_URL}/api/admin/login", json={"password": "TestSecret2026!"}, timeout=5)
        self.assertEqual(login_res.status_code, 200)
        patch_res = session.patch(
            f"{BASE_URL}/api/admin/orders/{order_id}/status",
            json={"status": "Listo"},
            timeout=5,
        )
        self.assertEqual(patch_res.status_code, 200)

        track_res2 = requests.get(f"{BASE_URL}/api/orders/{order_id}", timeout=5)
        self.assertEqual(track_res2.json()["order"]["status"], "Listo")

        unauth_del = requests.delete(f"{BASE_URL}/api/admin/orders/{order_id}", timeout=5)
        self.assertEqual(unauth_del.status_code, 401)

        del_res = session.delete(f"{BASE_URL}/api/admin/orders/{order_id}", timeout=5)
        self.assertEqual(del_res.status_code, 200)

        track_res3 = requests.get(f"{BASE_URL}/api/orders/{order_id}", timeout=5)
        self.assertEqual(track_res3.status_code, 404)

    def test_custom_lomo_order_calculation(self) -> None:
        session = requests.Session()
        res = session.post(
            f"{BASE_URL}/api/orders",
            json={
                "customer_name": "Lucía Gómez",
                "customer_phone": "2604998877",
                "delivery_mode": "Take Away",
                "schedule_type": "Lo Antes Posible",
                "payment_method": "Efectivo",
                "items": [
                    {
                        "is_custom_burger": True,
                        "custom_mode": "lomo",
                        "lomo_size": "compartir",
                        "title": "Lomo Roti Custom",
                        "quantity": 1,
                        "ingredient_ids": ["lomo-pan-artesanal", "lomo-carne-bife", "cheese-cheddar"],
                        "ingredient_counts": {"lomo-carne-bife": 1, "cheese-cheddar": 1},
                    }
                ],
            },
            timeout=5,
        )
        self.assertEqual(res.status_code, 201)
        order = res.json()["order"]
        # 17000 (lomo base) + 10000 (compartir) + 1500 (400g Bife) + 1000 (cheddar) = 29500
        self.assertEqual(order["subtotal"], 29500)

    def test_hero_showcase_settings_update(self) -> None:
        boot = requests.get(f"{BASE_URL}/api/bootstrap", timeout=5)
        self.assertEqual(boot.status_code, 200)
        slides = boot.json().get("hero_showcase", [])
        self.assertEqual(len(slides), 4)

        session = requests.Session()
        login_res = session.post(f"{BASE_URL}/api/admin/login", json={"password": "TestSecret2026!"}, timeout=5)
        self.assertEqual(login_res.status_code, 200)

        updated = [dict(s) for s in slides]
        updated[0]["caption"] = "Lomo Copado Actualizado"
        put_res = session.put(f"{BASE_URL}/api/admin/settings", json={"hero_showcase": updated}, timeout=5)
        self.assertEqual(put_res.status_code, 200)

        boot2 = requests.get(f"{BASE_URL}/api/bootstrap", timeout=5)
        self.assertEqual(boot2.json()["hero_showcase"][0]["caption"], "Lomo Copado Actualizado")

    def test_admin_categories_crud(self) -> None:
        unauth = requests.post(
            f"{BASE_URL}/api/admin/categories",
            json={"title": "Bebidas"},
            timeout=5,
        )
        self.assertEqual(unauth.status_code, 401)

        session = requests.Session()
        login_res = session.post(f"{BASE_URL}/api/admin/login", json={"password": "TestSecret2026!"}, timeout=5)
        self.assertEqual(login_res.status_code, 200)

        create_res = session.post(
            f"{BASE_URL}/api/admin/categories",
            json={"title": "Bebidas Artesanales", "description": "Cervezas y gaseosas", "sort_order": 99, "enabled": True},
            timeout=5,
        )
        self.assertEqual(create_res.status_code, 200)
        cat = create_res.json()["category"]
        cid = cat["id"]

        boot = requests.get(f"{BASE_URL}/api/bootstrap", timeout=5)
        self.assertTrue(any(c["id"] == cid and c["title"] == "Bebidas Artesanales" for c in boot.json()["categories"]))

        upd_res = session.post(
            f"{BASE_URL}/api/admin/categories",
            json={"id": cid, "title": "Bebidas y Postres", "description": "Actualizado", "sort_order": 99, "enabled": True},
            timeout=5,
        )
        self.assertEqual(upd_res.status_code, 200)
        self.assertEqual(upd_res.json()["category"]["title"], "Bebidas y Postres")

        # Cannot delete a category that has products
        non_empty_cid = boot.json()["categories"][0]["id"]
        blocked_del = session.delete(f"{BASE_URL}/api/admin/categories/{non_empty_cid}", timeout=5)
        self.assertEqual(blocked_del.status_code, 400)

        del_res = session.delete(f"{BASE_URL}/api/admin/categories/{cid}", timeout=5)
        self.assertEqual(del_res.status_code, 200)

    def test_wheel_daily_limit(self) -> None:
        cid = "test-client-abc"
        r1 = requests.post(f"{BASE_URL}/api/wheel/spin", json={"client_id": cid}, timeout=5)
        self.assertEqual(r1.status_code, 200)
        self.assertTrue(r1.json()["ok"])
        r2 = requests.post(f"{BASE_URL}/api/wheel/spin", json={"client_id": cid}, timeout=5)
        self.assertEqual(r2.status_code, 429)

    def test_spa_and_static_assets_served(self) -> None:
        self.assertEqual(requests.get(f"{BASE_URL}/", timeout=5).status_code, 200)
        self.assertEqual(requests.get(f"{BASE_URL}/admin", timeout=5).status_code, 200)
        self.assertEqual(requests.get(f"{BASE_URL}/static/images/logo-rb.svg", timeout=5).status_code, 200)
        self.assertEqual(requests.get(f"{BASE_URL}/static/images/logo-wordmark.png", timeout=5).status_code, 200)
        self.assertEqual(requests.get(f"{BASE_URL}/static/images/hero-burger.webp", timeout=5).status_code, 200)
        for asset in (
            "/static/images/empanadas.webp",
            "/static/images/pizzas.webp",
            "/static/images/papas-clasicas.webp",
            "/static/images/bebida-gaseosa.webp",
            "/static/images/lomo-bife-studio.webp",
            "/static/images/layers/cheddar.png",
            "/static/images/layers/lomo-bun-top.png",
            "/static/images/layers/lomo-vacio.png",
        ):
            self.assertEqual(requests.get(f"{BASE_URL}{asset}", timeout=5).status_code, 200, asset)


if __name__ == "__main__":
    unittest.main()
