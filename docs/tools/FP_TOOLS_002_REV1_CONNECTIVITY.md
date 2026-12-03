# FP-TOOLS-002-REV1 · Corrección de acceso al backend desde Codespaces

**Rama:** `feature/fp-tools-002-tools-page` (actualiza PR #199) · **Base:** `main@9f8258d`
**Estado:** corregido y verificado end-to-end. **No merge, no deploy.**

## Síntomas reportados

1. `/tools`: «No se pudieron cargar los recursos. Intentá nuevamente más tarde».
2. Login admin: «No se pudo completar el acceso en este momento. Inténtalo nuevamente».

Las páginas (SPA estática) renderizaban, pero toda operación contra el backend fallaba.

## Reproducción (Chromium + curl)

Evidencias en `.blueprint/evidence/fp-tools-002-rev1/`.

- **Contra la URL externa HTTPS del puerto 8099 (sin sesión):** `GET /tools` y `GET /api/v1/tools` → **HTTP 302** a `https://github.dev/pf-signin…`. Un cliente no autenticado del túnel nunca llega a Laravel. (Esto afecta a `curl`/Playwright, no al navegador del propietario, que sí está autenticado al túnel.)
- **Contra el backend (single-origin):** `GET /api/v1/tools` devolvía **HTTP 500** con `problem+json` (`http_500`), no un 302. El `fetch` del navegador autenticado del usuario sí alcanzaba Laravel, y recibía ese 500 → de ahí los mensajes genéricos del front.

## Causa raíz

**El backend respondía 500 porque la base de datos SQLite de desarrollo había sido eliminada mientras el servidor seguía en ejecución.** En la limpieza previa al commit de FP-TOOLS-002 se borró `storage/dev/` (donde vivía `fixphone_dev.sqlite`) sin detener `php artisan serve`, que conservaba esa ruta en sus variables de entorno. Resultado: cada consulta Eloquent fallaba (base inexistente) → 500 en **todos** los endpoints, incluidos el catálogo público y el login.

No era un fallo de código de la aplicación (la lógica es correcta: verificada en localhost con BD presente), ni de CORS/Sanctum/Vite/URL base (las llamadas son relativas al mismo origen). Era un problema del **entorno de ejecución efímero**.

> Nota secundaria (no era el bloqueo del usuario): el redirect 302 del puerto **privado** solo afecta a clientes no autenticados del túnel. El propietario, autenticado en Codespaces, envía la cookie del túnel también en las XHR del mismo origen, por lo que —una vez corregido el 500— su navegador alcanza el backend. Para **compartir** la vista con terceros, poner el puerto 8099 en visibilidad **Public** (un clic en el panel *Ports*); eso expone solo el preview de desarrollo y no altera la seguridad de la app (Sanctum/RBAC/`tools.manage` siguen vigentes).

## Corrección (sin tocar código de la app ni la seguridad)

- **`scripts/dev-codespaces.sh`**: arranque reproducible e idempotente. Crea/persiste la BD SQLite aislada, migra, siembra (Demo + `ToolsCatalogSeeder`), asegura el administrador de desarrollo, construye la SPA y sirve **single-origin** en `0.0.0.0:8099` (página y `/api` en el mismo origen y puerto, que es lo que hace alcanzable el API desde la URL externa). Nunca apunta a producción.
- **`.gitignore`**: se ignora `storage/dev/` para que la BD de desarrollo no se versione ni se borre por error en limpiezas futuras.
- No se modificó Clean Architecture, ni el diseño, ni controladores, ni middleware, ni se añadieron funcionalidades.

## Pruebas de aceptación [VERIFICADO contra el backend vivo]

| # | Criterio | Resultado |
|---|----------|-----------|
| 1 | Acceder a `/tools` | `GET /api/v1/tools` → 200 |
| 2 | Categorías y recursos reales | 5 categorías · 14 recursos |
| 3 | Buscador | Filtra «driver» → 3 resultados (captura `02-tools-search-*`) |
| 4 | Login administrador dev | `POST /auth/login` → 200 + token |
| 5 | Acceder a `/admin/tools` | 200, render correcto |
| 6 | Crear/editar/ordenar/desactivar/eliminar | 201 / 200 (name+order+active) / 200 delete |
| 7 | Reflejo en la página pública | Recurso desactivado NO aparece en `/tools` |
| 8 | Móvil y escritorio | Capturas 390×844 y 1280×900 |
| 9 | Sin errores HTTP/JS inesperados | Con `Accept: application/json` (como envía la SPA): sin sesión → **401**; público → **200**; sin errores de consola |
| 10 | Pruebas automatizadas | Backend **410 passed / 2 skipped / 0 failed**; Frontend **48/48** + build |

## Revisión visual (Codespaces, puerto 8099, single-origin)

- Público: `/tools`
- Admin: `/admin/tools` — `admin@fixphone.dev` / `fixphone123` (entorno demo)

Para abrir desde fuera del propio navegador del propietario, poner el puerto 8099 en **Public** (panel *Ports*).
