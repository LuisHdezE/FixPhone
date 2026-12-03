# FP-TOOLS-001 · Informe de recuperación de antecedentes y preparación del entorno

**Orden de trabajo:** FP-TOOLS-001 — FixPhone Service Tools: recuperación de antecedentes y preparación del entorno cloud
**Fecha de ejecución:** 2026-12-03
**Entorno:** GitHub Codespaces · `/workspaces/FixPhone`
**Rama de trabajo:** `feature/fp-tools-001-service-tools-discovery` (NO se hace merge ni despliegue en esta OT)
**Naturaleza de la OT:** Discovery + preparación de entorno + propuesta. **No** implementa el módulo `/tools`.

> Convención de verificación: cada afirmación marcada **[VERIFICADO]** fue ejecutada y observada en esta sesión.
> Lo marcado **[SIN VERIFICAR]** no pudo ejecutarse/confirmarse y se declara explícitamente como tal.

---

## 1. Estado real del repositorio y SHA analizado

- **Repositorio:** `LuisHdezE/FixPhone`
- **Rama base:** `main`
- **SHA base analizado:** `9f8258d813cdce725e51e05e93bf578396530727` **[VERIFICADO]**
  (HEAD de `main` == `origin/main`; último commit: *"Merge PR #195: Mercado Pago Checkout Pro integration"*).
- **Rama creada para la OT:** `feature/fp-tools-001-service-tools-discovery`, partiendo del SHA base. `main` no fue modificada. **[VERIFICADO]**
- **Working tree inicial:** limpio. **[VERIFICADO]**

### Stack real (verificado en el repo)

| Capa | Tecnología | Evidencia |
|------|------------|-----------|
| Backend | Laravel Framework 13.35.0 (require `^13.17`), PHP `^8.3`, Sanctum `^4.0`, Mercado Pago `dx-php 3.16.0` | `composer.json`, `php artisan --version` **[VERIFICADO]** |
| Arquitectura backend | Clean Architecture: `app/Domain`, `app/Application`, `app/Infrastructure`, `app/Presentation` | árbol de `app/` **[VERIFICADO]** |
| Frontend | React 19.3 + TypeScript + Vite 8 + React Router 8 + Tailwind 4; Clean Architecture por *feature* (`application`/`infrastructure`/`presentation`) | `web/package.json`, árbol `web/src/features` **[VERIFICADO]** |
| BD producción | MySQL (cPanel). BD de test/CI: SQLite | `.env.example`, `phpunit.xml`, workflows **[VERIFICADO]** |
| Gobierno | Blueprint Factory v0.5.4, protocolo de agentes opt-in (`.blueprint/`) | `.blueprint/project.yaml`, `.blueprint/agents/` **[VERIFICADO]** |

### Estado del Blueprint (`.blueprint/status.yaml`) **[VERIFICADO]**

- Fases COMPLETAS: discovery, target_definition, requirements_domain, interface_scope_baseline, architecture_security_data, api_contract_design.
- `api_implementation`: **IN_PROGRESS (22%)** — F7A (foundation) y F7B (auth) mergeados; F7C (RBAC/IAM) en revisión (PR #10, estado `READY_FOR_HUMAN_DECISION`).
- Gate `api_implemented`: **PENDING**. Familias de endpoints restantes registradas como *deuda de implementación* explícita.
- Nota de secuenciación del propio Blueprint: tras F7C, el trabajo se desplaza a "WebBlueprint audit / template / MVP integration" por decisión de producto.

---

## 2. Antecedentes recuperados

### 2.1 Proyecto "Android Tools" (v2/v3/v4, 06-nov-2026)

- **GitHub:** No existe repositorio accesible llamado *Android Tools* bajo `LuisHdezE` con el token actual. `gh repo list` sólo expone `Mi-Ecosystem` y `App_calcAgri` como relacionados con Android. **[VERIFICADO — no encontrado]**
- **En el repo FixPhone:** no hay código ni ramas con "android tools"/"frp"/"service tools". Lo más cercano son funcionalidades de *diagnóstico de reparación* ya mergeadas (PR #84 evaluaciones técnicas, #129 diagnóstico de compatibilidad de repuestos, #131 historial de instalación). **[VERIFICADO]**
- **Conclusión:** El antecedente "Android Tools v2/v3/v4" **no es recuperable como código** desde las fuentes accesibles en esta sesión. **[SIN VERIFICAR]** su contenido exacto.

### 2.2 Proyecto `LuisHdezE/PhoneDiag` (PR #14, #15, ramas FRP)

- `gh api repos/LuisHdezE/PhoneDiag` → **HTTP 404**; `git ls-remote` → **403 (Write access not granted)**. El token de Codespaces (`GITHUB_TOKEN`, cuenta `LuisHdezE`) **no tiene acceso** a ese repositorio (privado o inexistente para este token). **[VERIFICADO — inaccesible]**
- **No fue posible** inspeccionar PR #14, PR #15, ni las ramas `feature/frp-recovery-evidence-catalog` / `feature/protocol-capability-matrix`. **[SIN VERIFICAR]** su contenido.
- Se respeta la regla "no modificar PhoneDiag": no se intentó ninguna escritura.

### 2.3 Antecedentes legítimos recuperados desde Google Drive (del propio usuario) **[VERIFICADO]**

Fuentes documentales reutilizables, propiedad de `luisitohe@gmail.com`:

| Documento | Tipo | Contenido relevante |
|-----------|------|---------------------|
| **"FRP de telefonos"** | Google Sheet | Matriz `marca, modelo, forma/app, proceso, procedimiento` (Xiaomi, Samsung, Huawei, iPhone, Motorola…): herramienta usada (unlocktool), método (BROM/ODIN/Test Point/DFU), pasos y notas. |
| **"Guia frp"** | Google Sheet | `Marca, Modelo, App, Menu, Opcion, Video`: procedimientos con enlaces a video. |
| **Carpeta "FRP"** | Carpeta Drive | Recursos agrupados de FRP. |
| "Guía de Desarrollo de Aplicaciones Android All-in-One" | Doc | Referencia técnica Android (arquitectura, HAL, ART) — contexto, no reutilizable como catálogo. |

Estas hojas constituyen el **modelo de datos semilla natural** para el futuro catálogo técnico (fabricante → modelo → procedimiento/herramienta/recurso). Son documentación de procedimientos de servicio técnico sobre dispositivos del propio taller.

---

## 3. Funcionalidades reutilizables (ya existentes en FixPhone)

El módulo `/tools` **no debe reinventar** infraestructura. Componentes reutilizables verificados:

| Componente existente | Reutilización para Service Tools |
|----------------------|----------------------------------|
| **Catálogo maestro** (`master_data_entries`: brands, deviceModels, categories, variants, specs) + `MasterDataController` + UI `features/master-data` | Clasificación por **fabricante y modelo**. Las herramientas/recursos referencian marcas y modelos existentes; no se duplica la taxonomía. |
| **Autorización por permisos** (`RequirePermission` middleware, `AuthorizationGateway`, tablas RBAC, `users.manage`/`inventory.view`/`diagnosis.manage`…) | Nuevos permisos `tools.view`, `tools.manage`, `tools.recovery.log`. Separación público vs. privado se apoya en este gate server-side. |
| **Auditoría** (`audit_events`, catálogo `.blueprint/architecture/audit-event-catalog.yaml`) | **Registro privado de intervenciones** y trazabilidad de recuperaciones autorizadas (append-only, `correlation_id`). |
| **Idempotencia** (`idempotency_records`, `Idempotency-Key`) | Mutaciones sensibles (registrar intervención) idempotentes. |
| **Media/almacenamiento** (R2, `media_storage_profiles`, presign) | Adjuntos de herramientas/recursos (drivers, manuales, capturas). |
| **Shell SPA + navegación** (`FixPhoneAdminShell`, `fixphoneNavigation.ts`, `StorefrontShell`) | Entrada de menú "Herramientas"; patrón público (storefront) vs. admin ya resuelto. |
| **Patrón Clean Architecture por feature** (web) y por bounded context (backend) | Se replica para `tools` sin desviarse del estándar del proyecto. |
| **DemoSeeder** (datos sintéticos aislados, idempotente, nunca en producción) | Datos de prueba del módulo en dev/staging. |

> La navegación ya contempla ítems `planned: true` ("Diagnósticos", "Deshuesado", "Integraciones") — el módulo encaja en la estructura existente sin romperla.

---

## 4. Estado del entorno Codespaces **[VERIFICADO]**

| Componente | Estado | Detalle |
|------------|--------|---------|
| PHP | ✅ | 8.5.1 (default) y **8.3.6 instalado** (= versión de CI) con `pdo_mysql`, `pdo_sqlite`, `mbstring`, `dom`. |
| Composer | ✅ | 2.10.3; dependencias ya presentes en `vendor/`. |
| Node / npm | ✅ | Node v24.22.2 / npm 12.2.3; `npm install` OK (no hay `package-lock.json`; CI usa `npm ci || npm install`). |
| MySQL | ⚠️ | No hay servidor MySQL ni cliente en Codespaces. Docker **sí** disponible para levantar MySQL si se requiere. Para esta OT se usó **SQLite dev aislada** (igual que CI), cumpliendo "no usar la BD de producción". |
| Variables de entorno | ✅ | `.env` creado desde `.env.example`, `APP_KEY` generada. Sin secretos reales. |
| Chromium / Playwright | ✅ | Instalados en scratchpad: Playwright + `chromium`, `install-deps` (libatk etc.). |
| Puertos | ✅ | App servida y verificada en `127.0.0.1:8099`. |
| Dev Container | ❌ | No existe `.devcontainer/`. **Decisión pendiente** (ver §11): se recomienda añadir uno reproducible. |

**App levantada correctamente antes de cualquier cambio funcional** (ver §6).

---

## 5. Resultado de las pruebas iniciales **[VERIFICADO]**

### Backend (`php artisan test`, SQLite `:memory:` según `phpunit.xml`)

```
Tests: 1 failed, 2 skipped, 405 passed (3023 assertions)
```

- **405/408 verdes.** Único fallo: `Tests\Feature\DemoSeederValidationTest` (misma falla en PHP 8.5 y en PHP 8.3 de CI).
- **Causa raíz VERIFICADA (bug preexistente sensible a fecha):**
  - El seeder crea la venta "iPhone 11 (Demostración Financiera A)" con `sold_at = Carbon::now()->subDays(5)` (`DemoSeeder.php:98`).
  - El reporte `direct-sales-settlements` filtra por el **mes actual** por defecto: `year_month = now()->format('Y-m')` con `whereBetween('sold_at', [startOfMonth, endOfMonth])` (`FinancialReportsController.php`).
  - Hoy es **2026-12-03**; `now()-5d` = **2026-11-28** → la venta cae en noviembre y queda fuera del filtro de diciembre → la aserción `assertNotNull($itemSettlement)` falla (`DemoSeederValidationTest.php:106`).
  - El CI de `main` está **verde** porque sus corridas (19–21 oct 2026) ejecutaban `now()` y `now()-5d` dentro del mismo mes.
- **Impacto:** fallo intermitente que sólo aparece en los primeros ~5 días de cada mes. **No introducido por esta OT.** No se corrige aquí (fuera de alcance; cambio funcional). Registrado como riesgo (§12).

### Frontend (`web`, `npm run check` = typecheck + build + tests) **[VERIFICADO]**

```
typecheck ✅  ·  build ✅  ·  tests 44 pass / 0 fail
```

Ambas suites corren con la misma configuración que los workflows de CI.

---

## 6. Evidencias de funcionamiento en navegador **[VERIFICADO]**

App servida por `php artisan serve` (SQLite dev + `DemoSeeder`: 201 equipos, 84 ventas, 30 consignatarios). SPA compilada (`npm run build`) y servida por Laravel.

- `GET /store/products` → **HTTP 200** (HTML y API `/api/v1/store/products` → 200 con datos reales).
- `GET /authentication/sign-in` → **HTTP 200**.

Capturas (Playwright/Chromium headless, viewport mobile 390×844 y desktop 1280×900) en
`.blueprint/evidence/fp-tools-001/` + `_screenshot-manifest.json`:

| Archivo | Vista |
|---------|-------|
| `01-storefront-home-{mobile,desktop}.png` | Home tienda |
| `02-storefront-products-{mobile,desktop}.png` | Catálogo (27 productos, filtros, precios, WhatsApp) |
| `03-admin-sign-in-{mobile,desktop}.png` | Acceso administrativo (mobile-first) |

La vista de catálogo renderiza datos sembrados reales (marcas, precios en UYU, filtros por categoría/condición/precio), confirmando backend+frontend+BD operativos end-to-end.

---

## 7. Propuesta detallada de arquitectura (FixPhone Service Tools)

Respeta Clean Architecture y los patrones del proyecto. **Un solo monorepo FixPhone**, nuevo *bounded context* `Tools`.

### Backend — nuevo contexto `Tools`
```
app/Domain/Tools/            → Entidades y reglas (Tool, ToolCategory, Resource,
                               DiagnosticCode, RecoveryProcedure, Intervention)
app/Application/Tools/        → Casos de uso + Contracts (ToolsRepository, InterventionLog)
app/Infrastructure/Tools/     → Eloquent models + repositorios
app/Presentation/Http/Controllers/Tools/ → Controladores REST v1
```

### Frontend — nueva feature `tools`
```
web/src/features/tools/{application,infrastructure,presentation}
```

### Principios
- **Público vs. privado por permiso, server-side.** El catálogo público (`tools.view` / anónimo) nunca expone el registro de intervenciones (`tools.recovery.log` / `tools.manage`). La UI no sustituye el gate.
- **Reutilización** de master data (marca/modelo), auditoría, idempotencia y media (§3).
- **Recuperación autorizada respeta antirrobo:** el módulo documenta y **registra** procedimientos legítimos de servicio técnico (FRP/cuentas) sobre equipos del taller/clientes con autorización; **no** elude protecciones de dispositivos de terceros. Toda intervención exige actor autenticado, consentimiento/propiedad registrada y queda auditada (append-only). → **Decisión de política requiere aprobación (§11).**
- **Mobile-first** (coherente con storefront y login ya verificados).

---

## 8. Inventario de vistas necesarias

| Vista | Ruta propuesta | Acceso |
|-------|----------------|--------|
| Centro de herramientas (home `/tools`) | `/tools` | Público |
| Catálogo de herramientas + buscador | `/tools/catalog` | Público |
| Detalle de herramienta/recurso | `/tools/catalog/:slug` | Público |
| Filtro por fabricante/modelo | query params sobre catálogo | Público |
| Apps y recursos oficiales | `/tools/resources` | Público |
| Drivers y utilidades de diagnóstico | `/tools/drivers` | Público |
| Códigos de diagnóstico no destructivos | `/tools/diagnostics` | Público |
| Base de conocimiento | `/tools/kb`, `/tools/kb/:slug` | Público |
| Recuperación autorizada (procedimientos) | `/tools/recovery` | Público (consulta) |
| **Registro privado de intervenciones** | `/admin/tools/interventions` | `tools.recovery.log` |
| Admin categorías / herramientas / recursos | `/admin/tools/manage` | `tools.manage` |

Entrada de menú "Herramientas" en `fixphoneNavigation.ts` (hoy marcada `planned` en ítems afines).

---

## 9. Modelo preliminar de datos

Tablas nuevas (migraciones propias; sin tocar las existentes). PK ULID/string, `metadata JSON`, `timestamps` — siguiendo el patrón del repo.

- `tool_categories` (id, slug, name, parent_id?, sort, metadata)
- `tools` (id, category_id, name, slug, vendor, type[app|driver|utility|firmware], official_url?, media_ref?, description, is_public, metadata)
- `tool_resources` (id, tool_id, kind[driver|manual|video|link], url/media_ref, checksum?, metadata)
- `tool_brand_model_links` (tool_id, master_data brand_id/model_id) — **reutiliza** `master_data_entries`.
- `diagnostic_codes` (id, brand_id?, model_id?, code, purpose, is_non_destructive=true, notes)
- `recovery_procedures` (id, brand_id, model_id?, method[BROM|ODIN|TestPoint|DFU|…], tool_ref?, steps JSON, video_url?, requires_authorization=true) — **semilla:** hojas Drive "FRP de telefonos" / "Guia frp".
- `tool_interventions` (**privada**) (id ULID, user_id, device_ref?, customer_ref?, procedure_id?, authorization_basis, outcome, occurred_at) + eventos en `audit_events`.

---

## 10. Plan de implementación por órdenes de trabajo

| OT | Alcance | Gate |
|----|---------|------|
| **FP-TOOLS-001** (ésta) | Discovery, entorno, evidencias, propuesta. **Sin merge.** | ✅ Entregado |
| FP-TOOLS-002 | ADR + diseño de datos y contrato API (operaciones `tools.*`), permisos, eventos de auditoría. Aprobación de política de recuperación. | api_contract |
| FP-TOOLS-003 | Backend: migraciones, modelos, repos, casos de uso, controladores públicos (catálogo/búsqueda/recursos/diagnósticos), tests. | backend QA |
| FP-TOOLS-004 | Backend privado: registro de intervenciones + auditoría + idempotencia; permisos server-side; tests. | backend QA |
| FP-TOOLS-005 | Frontend `features/tools`: vistas públicas mobile-first + admin; tests nodo; evidencias navegador. | frontend QA |
| FP-TOOLS-006 | Seed desde hojas Drive (importador); E2E; smoke; integración CI; preparación de despliegue (sin producción). | release gate |

---

## 11. Decisiones que requieren aprobación

1. **Política de recuperación autorizada (FRP/cuentas).** Confirmar el marco: sólo equipos propios/clientes con autorización registrada; registro auditable; alcance de los procedimientos publicables. *(Bloquea FP-TOOLS-002.)*
2. **Entorno de BD en Codespaces:** ¿Dev Container reproducible con **MySQL** (vía Docker, para paridad con producción) o se mantiene **SQLite dev** como hoy? Recomendación: añadir `.devcontainer/` con MySQL de servicio.
3. **Ubicación pública de `/tools`:** ¿bajo el shell storefront (público) o shell admin? Propuesta: catálogo público en storefront, gestión e intervenciones en admin.
4. **Secuenciación vs. Blueprint:** el `status.yaml` prioriza "WebBlueprint/MVP" antes de nuevas familias de endpoints. Confirmar que Service Tools se inserta como nuevo contexto sin bloquear el gate `api_implemented` (que permanece PENDING).
5. **Origen de datos semilla:** autorizar el uso de las hojas Drive del usuario como fuente del catálogo inicial.

---

## 12. Riesgos y bloqueos

| # | Riesgo / Bloqueo | Severidad | Mitigación |
|---|------------------|-----------|------------|
| R1 | **PhoneDiag inaccesible** (404/403) y **Android Tools no localizable**: antecedentes de código no recuperables. | Media | Usar hojas Drive como fuente legítima; pedir acceso/export si se requiere el código. |
| R2 | **Test `DemoSeederValidationTest` falla por fecha** (preexistente; rompe CI los primeros días de cada mes). | Media | Fix futuro: en el test fijar `year_month` o usar `Carbon::setTestNow`; o `sold_at` anclado a inicio de mes. *(Fuera de alcance de esta OT.)* |
| R3 | **Sin MySQL en Codespaces**; paridad dev/prod incompleta. | Media | Dev Container con MySQL (Docker disponible). |
| R4 | **Sensibilidad legal/ética de recuperación FRP.** El módulo debe limitarse a servicio técnico autorizado y respetar antirrobo. | Alta | Gate de autorización + auditoría obligatorios; decisión #1 antes de implementar. |
| R5 | **Sin `package-lock.json`** en `web/`: builds no deterministas. | Baja | Commitear lockfile en FP-TOOLS-005. |
| R6 | **Deploy a producción corre migraciones vía endpoint** (`/_deploy/run-migrations`) en push a `main`. | Info | No tocar `main` en esta OT (cumplido). |

---

## Resumen ejecutivo

Entorno Codespaces preparado y **FixPhone verificado funcionando end-to-end** (405/408 tests backend verdes con un fallo preexistente diagnosticado; 44/44 frontend; evidencias de navegador en mobile y desktop). Antecedentes de **Android Tools** y **PhoneDiag** **no accesibles** con las credenciales actuales (declarado SIN VERIFICAR), pero se recuperaron **fuentes legítimas en Google Drive** que sirven de semilla para el catálogo. Se entrega propuesta completa de arquitectura, vistas, datos y plan por OTs, con decisiones de aprobación y riesgos. **No se hizo merge ni despliegue.**
