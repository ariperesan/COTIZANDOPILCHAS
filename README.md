# Cotizando Pilchas | E-Commerce & Inventory Management Platform 🏀🛹

Plataforma e-commerce web de alto rendimiento para **Cotizando Pilchas**, con estética retro básquetbol de los 90s, cultura skater underground, catálogo de prendas únicas (1 de 1) 100% bordadas sin estampas, carrito sólido con checkout argentino/WhatsApp y panel de gestión de inventario para el equipo de ventas.

---

## 🎨 Identidad Visual & Paleta Oficial del Dragón

La paleta y estilo se extrajeron directamente de los archivos oficiales de marca (`LOGOTIPO.jpeg`, `ISOTIPO.jpeg`, `IMAGOTIPO.jpeg`, `LOGOGRAFFITY.jpg`, `FLYERGENAI.jpeg` y `BOLSA.jpeg`):

| Color | Hex | Uso en la Aplicación |
|---|---|---|
| **Court Royal Blue** | `#032677` / `#021a54` | Fondo de cancha, barras de navegación y tarjetas de drop |
| **Dragon Electric Blue** | `#1944ac` / `#255ff4` | Acentos de energía, halos y estados activos |
| **Mascot Amber Gold** | `#e88c09` / `#f5a623` | Tipografías principales, badges "1 of 1" y botones primarios |
| **Flame Tangerine** | `#d45b0a` / `#ff5500` | Sombra y contorno de fuego del dragón, alertas y sellos |
| **Vintage Cream** | `#f6dbaf` / `#fef8ee` | Contornos retro, ribetes de camiseta y tipografía secundaria |
| **Midnight Shadow** | `#070b19` / `#0d1428` | Fondo asfalto streetwear oscuro de alto contraste |

### Tipografías
- **Títulos y precios**: *Sofia Sans Extra Condensed* (itálica, 900).
- **Textos**: *Sofia Sans*.

---

## 💎 Características Principales

### 1. Storefront de Prendas Únicas (1 of 1)
- **Cero Estampas, Todo Bordado**: Filtros e insignias dedicadas para prendas de primera línea y estado inmaculado.
- **Musculosa Jordan UNC Real**: Pre-cargada con las 12 fotos reales en alta resolución WebP tomadas en el local/taller, ficha técnica con medidas exactas (55cm de sisa x 74cm de largo) y Jumpman bordado.
- **Categorías por carpetas**:
  - 🎽 **MUSCULOSAS** (Tanks vintage de básquet)
  - 🏀 **CAMISETAS** (NBA, fútbol retro y béisbol)
  - 🛹 **BUZOS** (Crewnecks y hoodies bordados pesados)
  - 🧥 **CAMPERAS** (Varsity y satén Starter vintage)
  - 👕 **REMERAS** (Heavyweight pre-lavadas con mini swoosh/bordados)
  - 🧢 **VICERAS** (Snapbacks retro de lana con bordado 3D)
  - 👟 **ZAPATILLAS** (Nike Dunk, Jordan Retro, calzado skate)
- **Detalle de prenda**: fotos, medidas y visor 3D. Cada prenda tiene enlace propio: `/?prenda=SKU`.

### 2. Carrito Sólido con Regla de Unidad Única
- Cada prenda es única: el carrito no permite agregar duplicados.
- **Checkout Multi-canal para Argentina**:
  - Coordinación y pedido instantáneo por **WhatsApp Oficial (+54 9 2284 220135)** con texto autogenerado hiper-estructurado.
  - Transferencia Bancaria con botón para copiar **Alias (`COTIZANDO.PILCHAS`)** y CBU.
  - Opción de **Reserva 24hs con Seña del 50%**.
  - Opciones de envío: Retiro sin cargo en Olavarría, Correo Argentino o Andreani.
  - Al completar la orden, se activa la lluvia de confetti callejero y la prenda se marca automáticamente como reservada.

### 3. Secciones y escenas
- **Básquet** (entrada), **Béisbol** (`/#beisbol`), **Hockey** (`/#hockey`), **Skate** (`/#skate`) y **Perfumes** (`/#perfumes`). Cada producto va a su sección solo; también se puede elegir a mano en el panel.
- Las animaciones (el jugador que la vuelca, el jonrón, el gol de hockey, la patineta y los dos toques de perfume) son escenas 3D realistas propias, en `src/three/real/`. Los frascos están en `src/three/bottles.ts`. El jugador 3D es de Microsoft Rocketbox (licencia MIT, en `public/assets/modelos/jugador/`) y sus movimientos están en `src/three/real/player.ts`. Se ven completas la primera vez de cada visita y después en versión corta. Se pueden saltar, y no se reproducen si el dispositivo pide menos movimiento.
- Un producto **sin precio** se muestra como "Consultá el precio" y se pide por WhatsApp; no entra al carrito.

### 4. Panel del equipo
- **Acceso con cuenta propia**: cada persona entra con su email y su clave. No hay claves en el código.
- **Stock**: buscar, filtrar, cambiar precio y estado desde la lista, cargar y editar productos con fotos.
- **Pedidos**: estado del pago, etiqueta de envío para imprimir y contacto por WhatsApp.
- **Promos**: crear, editar, prender y apagar.
- **Redes**: reels verticales de los perfumes y videos de las prendas en 3D, listos para Instagram.
- **Respaldo**: bajar y cargar una copia. Cargar una copia reemplaza los datos en todos los dispositivos.

---

## 🗄️ Base de datos (Supabase)

El stock, las promos y los pedidos viven en una base en línea, compartida por todos los dispositivos. Al hacer un pedido, la base reserva todas las prendas en un solo paso: si alguien se adelantó, no se reserva ninguna. Los pedidos solo los ve el equipo.

1. Crear un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, correr el archivo de `supabase/migrations/` y después `supabase/seed.sql`.
3. En **Authentication > Users**, crear un usuario por persona del equipo.
4. Darle permiso a cada uno en **SQL Editor**:
   ```sql
   insert into public.staff (user_id) select id from auth.users where email = 'EMAIL_DE_LA_PERSONA';
   ```
5. Copiar `.env.example` como `.env` y completar la URL y la clave **publicable** (`sb_publishable_...`). Son datos públicos y se suben al repo. La clave **secreta** no se usa ni se pega en ningún lado.

Sin `.env`, la tienda muestra el catálogo de ejemplo y no toma pedidos.

Para quitarle el acceso a alguien, borrar su fila de `public.staff`.

---

## 🧊 Prendas en 3D

El modelo se arma con dos fotos reales de la prenda, frente y espalda, apoyada en plano.

1. Copiar `scripts/prenda3d/jordan-unc.json` y completar las fotos y los puntos de la prenda nueva.
2. Correr `python scripts/prenda3d/prenda3d.py scripts/prenda3d/<prenda>.json`. Las texturas salen en `public/assets/3d/`.
3. Sumar el SKU en `src/three/models.ts`.

Con la sesión del equipo iniciada, el detalle de una prenda en 3D permite bajar una foto o un video de 8 segundos (9:16 o 4:5) para redes.

---

## 🚀 Despliegue en Vercel con Dominio Propio

El proyecto ya cuenta con el archivo `vercel.json` configurado para SPA (Single Page Application) y cacheo inmutable de assets.

### Pasos para desplegar:

1. **Subir a GitHub**:
   ```bash
   git init
   git add .
   git commit -m "feat: Cotizando Pilchas web app con catálogo, carrito y panel de inventario"
   git remote add origin <tu-repositorio-en-github>
   git push -u origin main
   ```

2. **Conectar en Vercel**:
   - Ingresá a [vercel.com](https://vercel.com) e iniciá sesión.
   - Hacé click en **"Add New..."** -> **"Project"**.
   - Seleccioná tu repositorio de GitHub `COTIZANDOPILCHAS APP`.
   - Vercel detectará automáticamente **Vite**.
   - Comando de Build: `npm run build`
   - Directorio de salida: `dist`
   - Hacé click en **Deploy**.

3. **Vincular el Dominio Propio**:
   - Una vez desplegado, andá a **Settings** -> **Domains**.
   - Escribí tu dominio propio (ej. `cotizandopilchas.com` o `cotizandopilchas.com.ar`).
   - Configura los registros DNS (CNAME o A record) provistos por Vercel en tu registrador (NIC Argentina, DonWeb, GoDaddy, Cloudflare, etc.).
   - ¡Listo! En minutos tendrás SSL automático y tu tienda online funcionando a nivel mundial.

---

## 💻 Desarrollo Local

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo en http://localhost:3000
npm run dev

# Compilar para producción
npm run build

# Previsualizar build de producción
npm run preview
```

---

© Cotizando Pilchas. Olavarría, Buenos Aires, Argentina.
