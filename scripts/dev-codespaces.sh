#!/usr/bin/env bash
#
# Reproducible FixPhone dev bootstrap for GitHub Codespaces.
#
# Builds a single-origin preview (Laravel serves the built React SPA, so the
# page and the /api endpoints share one origin and one forwarded port). This is
# what makes the API reachable from the external HTTPS Codespaces URL.
#
# Isolated dev database only (SQLite). Never points at production.
# Does NOT change any application security control: Sanctum + RBAC + tools.manage
# remain enforced, and only https links are accepted by the tools catalog.
#
# Usage:  bash scripts/dev-codespaces.sh [port]
set -euo pipefail

cd "$(dirname "$0")/.."
ROOT="$(pwd)"
PORT="${1:-8099}"
DB_FILE="$ROOT/storage/dev/fixphone_dev.sqlite"

export DB_CONNECTION=sqlite
export DB_DATABASE="$DB_FILE"
export APP_DEMO_SEEDER_ENABLED=true
export APP_DEMO_SEEDER_ALLOWED_DATABASES="$DB_FILE"

echo "==> Preparing isolated dev SQLite database"
mkdir -p "$ROOT/storage/dev"
[ -f "$DB_FILE" ] || touch "$DB_FILE"

echo "==> Ensuring .env + app key"
[ -f .env ] || cp .env.example .env
grep -q '^APP_KEY=base64' .env 2>/dev/null || php artisan key:generate --ansi

echo "==> Running migrations"
php artisan migrate --force

echo "==> Seeding demo data + tools catalog (idempotent)"
php artisan db:seed --class='Database\Seeders\DemoSeeder' --force
php artisan db:seed --class='Database\Seeders\ToolsCatalogSeeder' --force

echo "==> Ensuring a development administrator (owner)"
php -r '
  require "vendor/autoload.php";
  $app = require "bootstrap/app.php";
  $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
  $u = App\Infrastructure\Identity\User::query()->firstOrNew(["email" => "admin@fixphone.dev"]);
  $u->id = $u->id ?: (string) Illuminate\Support\Str::ulid();
  $u->name = "Admin Demo";
  $u->password = Illuminate\Support\Facades\Hash::make("fixphone123");
  $u->active = true;
  $u->save();
  Illuminate\Support\Facades\DB::table("user_roles")->updateOrInsert(["user_id" => $u->id, "role_slug" => "owner"]);
  echo "admin ready: admin@fixphone.dev / fixphone123".PHP_EOL;
'

echo "==> Building the React SPA and publishing it into Laravel's public/"
( cd web && (npm ci || npm install) >/dev/null 2>&1 && npm run build )
cp -r web/dist/* public/

echo "==> Serving on 0.0.0.0:${PORT} (single origin: page + /api)"
echo "    Public catalog : /tools"
echo "    Admin catalog  : /admin/tools  (admin@fixphone.dev / fixphone123)"
echo
echo "NOTE: For the EXTERNAL Codespaces URL, set port ${PORT} visibility to"
echo "      'Public' in the Ports panel so same-origin API (XHR) calls are not"
echo "      redirected to the GitHub sign-in page. This exposes only the dev"
echo "      preview; the app's own auth (Sanctum/RBAC) stays fully enforced."
exec php artisan serve --host=0.0.0.0 --port="${PORT}"
