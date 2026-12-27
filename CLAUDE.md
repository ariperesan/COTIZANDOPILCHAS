# Cotizando Pilchas

Tienda web de ropa única y perfumes. React + TypeScript + Vite + Tailwind, escenas en three.js y base en Supabase. Más detalle en `README.md`.

En este repositorio trabajan dos personas, cada una desde su computadora y con su propio Claude. Responder en español simple.

## Comandos

- `npm install`: la primera vez, y cuando cambie `package.json`.
- `npm run dev`: ver la tienda en la computadora.
- `npm run build`: revisa los tipos y compila. Tiene que pasar antes de subir.

## Cómo trabajamos

- **`main` se publica sola en Vercel.** No subir directo ahí: pasa a `main` solo lo que ya se probó y se aprobó.
- La versión nueva está en la rama `fotorrealista`. No va a `main` hasta que la base de Supabase esté creada y conectada: sin ella no funcionan los pedidos ni el panel.
- Antes de empezar, `git pull` en `fotorrealista` y crear desde ahí una rama por tarea, por ejemplo `perfumes-nuevos`.
- Al terminar, subir la rama y abrir un pull request hacia `fotorrealista`.
- No usar `git push --force` en ramas compartidas. Si hay un conflicto, mirar los dos cambios antes de elegir.

## Dónde está cada cosa

- `src/lib/worlds.ts`: secciones (básquet, béisbol, hockey, skate, perfumes).
- `src/components/`: tienda, carrito y panel del equipo.
- `src/db/`: lectura y escritura de la base, y catálogo de ejemplo.
- `src/three/`: prendas, frascos y animaciones 3D. Las escenas están en `src/three/real/`.
- `supabase/`: tablas, permisos y datos iniciales.

## Cuidados

- El repositorio es público. Nunca subir contraseñas, la clave secreta de Supabase ni datos de clientes. En `.env` van solo la URL y la clave publicable.
- Una migración ya aplicada no se edita: se agrega una nueva.
- No inventar prendas, precios ni stock: los carga el equipo desde el panel.
