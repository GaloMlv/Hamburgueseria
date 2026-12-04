# Roti Bombal — Rediseño Web Comercial

Sitio web comercial completo para **Roti Bombal** (San Rafael, Mendoza, Argentina), desarrollado con arquitectura moderna dark-gourmet, personalizador visual de hamburguesas por capas, recomendador interactivo, carrito con integración WhatsApp, seguimiento en vivo de pedidos y panel administrativo protegido.

## Datos reales relevados vs. campos configurables

Los siguientes datos provienen directamente de la carta online oficial (`https://rotibombal.alacarta.online/` y su API pública):
- **Marca y slogan:** Roti Bombal — *¡SE PRENDIERON LAS COCINAS!*
- **Identidad visual:** Isologotipo circular oscuro con espátula blanca, divisor vertical y monograma verde **RB**, acompañado de acentos ámbar/cheddar (`#F5A623`) y verde esmeralda (`#128A3B`).
- **Categorías y precios reales en ARS:** Lomos, Hamburguesas (*Simple*, *Tranqui*, *Copada*, *Verdadera*), Sándwich de Milanesa, Milanesas al Plato, Chorilomo, Papas Fritas, Empanadas, Pizzas y Viandas diarias.
- **Contacto y horarios oficiales:** WhatsApp `+54 9 260 409-9002`, Instagram `@roti.bombal`, lunes a domingo de `09:30` a `00:00`, coordenadas GPS `-34.612576, -68.329232` (zona Av. Domingo Bombal y San Juan, San Rafael), modalidades **Take Away** y **Delivery**, pagos en **Efectivo**, **Tarjeta de Débito** y **Tarjeta de Crédito**.

**Campos marcados como demostración / editables desde `/admin`** (porque no figuraban cargados en la carta online oficial o Instagram requería inicio de sesión):
- Fotografías gastronómicas ilustrativas (reemplazables por fotos reales subiéndolas desde `/admin`).
- Categoría *Bebidas (Demo Editable)* y tarjetas de *Promociones / Ruleta de Beneficios Roti*.
- Precio de *Empanadas Individual* (`$0` en carta oficial, editable desde `/admin`).
- Dirección escrita exacta, teléfono alternativo y costo de envío (`$0` por defecto en carta oficial).

## Stack tecnológico

- **Backend:** Python (`Starlette` + `Uvicorn`) con API REST segura y cálculo autoritativo de totales en servidor.
- **Base de datos:** `SQLite3` persistente (`data/rotibombal.db`) para catálogo, ingredientes del personalizador, pedidos, promociones, ruleta y configuración.
- **Seguridad Admin:** Autenticación por contraseña verificada con PBKDF2-HMAC-SHA256 (`hmac.compare_digest`) y cookies HTTP-only firmadas con `itsdangerous`.
- **Frontend:** `React 18`, `HTM`, `Tailwind CSS` (vendored localmente en `frontend/vendor/` para carga rápida y sin fallos externos) + capas SVG transparentes para el personalizador visual.
- **Optimización:** Imágenes `WebP` optimizadas con `Pillow`, compresión `GZip`, carga diferida (`loading="lazy"`), metadatos SEO, Open Graph y JSON-LD `Restaurant`.

## Ejecución local

```bash
pip install -r requirements.txt
python run.py
```

Abrí `http://127.0.0.1:8000` en el navegador.

### Acceso al Panel Administrativo (`/admin`)

- URL: `http://127.0.0.1:8000/admin`
- Contraseña por defecto de demostración: `RotiBombal2026!`
- En producción definí las variables de entorno:
  - `ROTI_ADMIN_PASSWORD`: clave privada del propietario.
  - `ROTI_SECRET_KEY`: clave secreta aleatoria para firmar sesiones.

## Infraestructura recomendada para despliegue productivo

1. **Almacenamiento persistente / Base de datos:** Para escalar en la nube (Render, Railway, Fly.io o VPS), montar volumen persistente para `data/rotibombal.db` y `static/uploads/`, o migrar `backend/db.py` a PostgreSQL gestionado.
2. **Notificaciones en tiempo real opcionales:** La web registra los pedidos en base de datos y abre WhatsApp con el mensaje formateado; si en el futuro se desea confirmación automática sin intervención manual, integrar la API oficial de WhatsApp Business Cloud.
3. **HTTPS:** Servir detrás de Nginx/Caddy o plataforma PaaS con TLS habilitado y flag `secure=True` en la cookie de sesión.
