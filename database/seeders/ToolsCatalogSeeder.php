<?php

namespace Database\Seeders;

use App\Infrastructure\Tools\ToolCategory;
use App\Infrastructure\Tools\ToolResource;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Seeds the public technical tools & resources catalog (/tools).
 *
 * Safe to rerun: categories are matched by slug and resources by
 * (category slug + url), so an administrator's later edits to names,
 * ordering or active state are never overwritten and nothing is duplicated.
 *
 * Only links to official documentation, apps and diagnostic/recovery guides
 * are stored. FixPhone never hosts executables of unknown origin.
 */
final class ToolsCatalogSeeder extends Seeder
{
    /**
     * @return array<int, array{name:string, icon:string, resources:array<int, array{name:string, url:string, kind:string, icon?:string, description?:string}>}>
     */
    private function catalog(): array
    {
        return [
            [
                'name' => 'Aplicaciones y utilidades',
                'icon' => 'apps',
                'resources' => [
                    ['name' => 'Samsung Smart Switch', 'url' => 'https://www.samsung.com/us/support/owners/app/smart-switch', 'kind' => 'app', 'description' => 'Transferencia de datos y copias de seguridad en equipos Samsung.'],
                    ['name' => 'Mi PC Suite (Xiaomi)', 'url' => 'https://www.mi.com/global/pcsuite/', 'kind' => 'app', 'description' => 'Gestión y respaldo de dispositivos Xiaomi desde PC.'],
                    ['name' => 'Google Find Hub', 'url' => 'https://www.google.com/android/find', 'kind' => 'app', 'description' => 'Ubicar, bloquear o borrar un dispositivo Android con la cuenta propia.'],
                ],
            ],
            [
                'name' => 'Drivers y conectividad',
                'icon' => 'cpu',
                'resources' => [
                    ['name' => 'Google USB Driver (ADB/Fastboot)', 'url' => 'https://developer.android.com/studio/run/win-usb', 'kind' => 'driver', 'description' => 'Driver USB oficial de Google para ADB y Fastboot en Windows.'],
                    ['name' => 'Android SDK Platform Tools', 'url' => 'https://developer.android.com/tools/releases/platform-tools', 'kind' => 'driver', 'description' => 'ADB y Fastboot oficiales de Google.'],
                    ['name' => 'Samsung USB Driver', 'url' => 'https://developer.samsung.com/mobile/android-usb-driver.html', 'kind' => 'driver', 'description' => 'Driver USB oficial de Samsung para conexión con PC.'],
                ],
            ],
            [
                'name' => 'Documentación y manuales',
                'icon' => 'book',
                'resources' => [
                    ['name' => 'Documentación oficial de Android', 'url' => 'https://developer.android.com/docs', 'kind' => 'documentation', 'description' => 'Referencia técnica oficial de la plataforma Android.'],
                    ['name' => 'Soporte de Samsung', 'url' => 'https://www.samsung.com/latin/support/', 'kind' => 'documentation', 'description' => 'Manuales y guías de soporte por modelo.'],
                    ['name' => 'Soporte de Xiaomi', 'url' => 'https://www.mi.com/global/support/', 'kind' => 'documentation', 'description' => 'Centro de ayuda y manuales de dispositivos Xiaomi.'],
                ],
            ],
            [
                'name' => 'Diagnóstico no destructivo',
                'icon' => 'check-circle',
                'resources' => [
                    ['name' => 'Samsung Members (autodiagnóstico)', 'url' => 'https://www.samsung.com/latin/apps/samsung-members/', 'kind' => 'diagnostic', 'description' => 'Pruebas de hardware integradas, sin alterar los datos del equipo.'],
                    ['name' => 'Phone Doctor Plus', 'url' => 'https://play.google.com/store/apps/details?id=com.inpocketsoftware.andTest', 'kind' => 'diagnostic', 'description' => 'Verificación de sensores, pantalla y componentes.'],
                ],
            ],
            [
                'name' => 'Recuperación autorizada de cuentas',
                'icon' => 'lock',
                'resources' => [
                    ['name' => 'Recuperación de cuenta Google', 'url' => 'https://accounts.google.com/signin/recovery', 'kind' => 'recovery', 'description' => 'Recuperación oficial de la cuenta por su titular. Respetar siempre las protecciones antirrobo del dispositivo.'],
                    ['name' => 'Recuperar ID de Apple', 'url' => 'https://iforgot.apple.com/', 'kind' => 'recovery', 'description' => 'Restablecimiento oficial de Apple ID por su titular.'],
                    ['name' => 'Samsung: desbloquear cuenta', 'url' => 'https://account.samsung.com/membership/intro', 'kind' => 'recovery', 'description' => 'Gestión oficial de la cuenta Samsung del titular.'],
                ],
            ],
        ];
    }

    public function run(): void
    {
        foreach ($this->catalog() as $index => $group) {
            $slug = Str::slug($group['name']);

            $category = ToolCategory::query()->firstOrCreate(
                ['slug' => $slug],
                [
                    'name' => $group['name'],
                    'icon' => $group['icon'],
                    'sort_order' => ($index + 1) * 10,
                    'active' => true,
                ],
            );

            foreach ($group['resources'] as $position => $resource) {
                ToolResource::query()->firstOrCreate(
                    ['category_id' => $category->id, 'url' => $resource['url']],
                    [
                        'name' => $resource['name'],
                        'description' => $resource['description'] ?? null,
                        'icon' => $resource['icon'] ?? $group['icon'],
                        'kind' => $resource['kind'],
                        'sort_order' => ($position + 1) * 10,
                        'active' => true,
                    ],
                );
            }
        }
    }
}
