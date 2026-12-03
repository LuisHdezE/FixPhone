# FP-TOOLS-002 · FixPhone Service Tools — página pública de recursos técnicos

**Rama:** `feature/fp-tools-002-tools-page` · **Base:** `main@9f8258d`
**Estado:** implementado y verificado. **No desplegado** (pendiente de aprobación visual del usuario).

## Qué se implementó

Una única página pública `/tools` + su administración desde el panel existente, reutilizando
la arquitectura, los componentes y la infraestructura de FixPhone (Clean Architecture,
RBAC por permisos, SPA shells, gateways por feature).

### Backend (Laravel · Clean Architecture)
- Migración `tool_categories` + `tool_resources` (ULID, `nullOnDelete`, índices por `active`/`sort_order`). Portable SQLite/MySQL.
- Migración de permiso `tools.manage` (otorgado a `owner` y `administrator`).
- Modelos `App\Infrastructure\Tools\{ToolCategory,ToolResource}`.
- `ToolsController`:
  - **Público** `GET /api/v1/tools` — sin autenticación; solo categorías/recursos activos, ordenados; no expone el flag `active`.
  - **Admin** (`auth:sanctum` + `permission:tools.manage`): `GET /admin/tools`, CRUD de categorías y recursos.
  - Validación: solo enlaces `https://`; `kind` restringido a `app|driver|documentation|diagnostic|recovery|link`. **FixPhone no aloja ejecutables de origen desconocido: solo enlaza a fuentes oficiales.**
- `ToolsCatalogSeeder` idempotente (match por slug/URL) con recursos oficiales de ejemplo.

### Frontend (React + TS · feature `tools` con capas application/infrastructure/presentation)
- `ToolsPage` pública: mobile-first, buscador acento-insensitivo en cliente, agrupación por categoría, botones con icono + nombre + descripción + badge de tipo, enlaces `target="_blank" rel="noopener noreferrer nofollow"`. Estados loading/error/sin-resultados.
- `ToolsAdminPage`: alta/edición/eliminación, **orden** (`sort_order`) y **activar/desactivar** de categorías y recursos, con confirmación en borrados.
- `ApiToolsGateway`: lectura pública con `fetch`; escrituras con `adminFetch` (token admin).
- Rutas: `/tools` (bajo `StorefrontShell`, público) y `/admin/tools` (bajo `AuthenticatedAdminShell`).
- Navegación: enlace "Herramientas" en la tienda y "Herramientas técnicas" en el panel.

## Corrección incluida
- `DemoSeederValidationTest` (fallo preexistente sensible a fecha): se congela el tiempo con `Carbon::setTestNow` para que la venta sembrada (`now()-5d`) y el reporte (mes actual) queden en el mismo mes. Ahora pasa cualquier día del mes.

## Verificación [VERIFICADO]
- **Backend:** `php artisan test` → **410 passed / 2 skipped / 0 failed** (incluye `ToolsCatalogTest` y el DemoSeeder corregido).
- **Frontend:** `npm run check` (typecheck + build + tests) → **48/48**, build OK.
- **MySQL:** `migrate:fresh` del esquema completo + `ToolsCatalogSeeder` + `ToolsCatalogTest` ejecutados contra **MySQL 8.0** (Docker) → verdes. SQLite se mantiene en desarrollo.
- **Navegador (Chromium, Playwright):** `/tools` y `/admin/tools` capturados en móvil (390×844) y escritorio (1280×900) con datos reales y sesión admin. Evidencias en `.blueprint/evidence/fp-tools-002/`.

## CI/CD — preparado para publicación posterior
- `ci.yml` ya ejecuta las pruebas backend y el `npm run check`: cubre el módulo sin cambios.
- `deploy-cpanel.yml` corre migraciones post-deploy vía endpoint: las dos migraciones nuevas se aplican automáticamente al publicar. Compatibilidad MySQL verificada.
- El catálogo en producción se administra desde `/admin/tools`; el seeder es para desarrollo/demo (no se ejecuta en producción).
- **No se ejecuta deploy en esta OT.** Publicar tras la aprobación visual (push a `main` dispara el workflow).

## Revisión visual (Codespaces)
Puerto 8099 reenviado (privado):
- Público: `/tools`
- Admin: `/admin/tools` (`admin@fixphone.dev` / `fixphone123`, entorno demo)
