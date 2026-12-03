<?php

namespace Tests\Feature;

use App\Infrastructure\Identity\User;
use App\Infrastructure\Tools\ToolCategory;
use App\Infrastructure\Tools\ToolResource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

final class ToolsCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_catalog_is_open_and_exposes_only_active_entries_in_order(): void
    {
        $visible = ToolCategory::query()->create([
            'name' => 'Drivers', 'slug' => 'drivers', 'icon' => 'cpu', 'sort_order' => 10, 'active' => true,
        ]);
        $hidden = ToolCategory::query()->create([
            'name' => 'Oculta', 'slug' => 'oculta', 'icon' => 'apps', 'sort_order' => 5, 'active' => false,
        ]);

        ToolResource::query()->create([
            'category_id' => $visible->id, 'name' => 'Segundo', 'url' => 'https://developer.android.com/b',
            'kind' => 'driver', 'sort_order' => 20, 'active' => true,
        ]);
        ToolResource::query()->create([
            'category_id' => $visible->id, 'name' => 'Primero', 'url' => 'https://developer.android.com/a',
            'kind' => 'driver', 'sort_order' => 10, 'active' => true,
        ]);
        ToolResource::query()->create([
            'category_id' => $visible->id, 'name' => 'Inactivo', 'url' => 'https://developer.android.com/c',
            'kind' => 'driver', 'sort_order' => 30, 'active' => false,
        ]);
        ToolResource::query()->create([
            'category_id' => $hidden->id, 'name' => 'NoDebeAparecer', 'url' => 'https://developer.android.com/d',
            'kind' => 'driver', 'sort_order' => 10, 'active' => true,
        ]);

        $response = $this->getJson('/api/v1/tools')->assertOk();

        $categories = $response->json('data.categories');
        $this->assertCount(1, $categories);
        $this->assertSame('drivers', $categories[0]['slug']);
        $this->assertSame(['Primero', 'Segundo'], array_column($categories[0]['resources'], 'name'));
        // Public payload never leaks the active flag.
        $this->assertArrayNotHasKey('active', $categories[0]['resources'][0]);
        $this->assertContains('recovery', $response->json('data.kinds'));
    }

    public function test_admin_endpoints_require_the_tools_manage_permission(): void
    {
        $this->getJson('/api/v1/admin/tools')->assertUnauthorized();

        Sanctum::actingAs($this->userWithRole('sales_operator'));
        $this->getJson('/api/v1/admin/tools')->assertForbidden();
        $this->postJson('/api/v1/admin/tools/categories', ['name' => 'X'])->assertForbidden();
    }

    public function test_manager_can_crud_order_and_deactivate_resources(): void
    {
        Sanctum::actingAs($this->userWithRole('owner'));

        $categoryId = $this->postJson('/api/v1/admin/tools/categories', [
            'name' => 'Diagnóstico', 'icon' => 'check-circle', 'sort_order' => 10,
        ])->assertCreated()->json('data.id');

        $resourceId = $this->postJson('/api/v1/admin/tools/resources', [
            'category_id' => $categoryId,
            'name' => 'Manual oficial',
            'url' => 'https://developer.android.com/docs',
            'kind' => 'documentation',
            'sort_order' => 10,
        ])->assertCreated()->json('data.id');

        // Edit + reorder + deactivate.
        $this->patchJson("/api/v1/admin/tools/resources/{$resourceId}", [
            'name' => 'Manual actualizado', 'sort_order' => 99, 'active' => false,
        ])->assertOk()->assertJsonPath('data.active', false);

        // Deactivated resource disappears from the public catalog.
        $this->getJson('/api/v1/tools')->assertOk()->assertJsonMissing(['name' => 'Manual actualizado']);

        $this->deleteJson("/api/v1/admin/tools/resources/{$resourceId}")->assertOk();
        $this->assertDatabaseMissing('tool_resources', ['id' => $resourceId]);

        // Admin listing includes inactive entries and the active flag.
        Sanctum::actingAs($this->userWithRole('administrator'));
        $this->getJson('/api/v1/admin/tools')->assertOk()->assertJsonPath('data.categories.0.active', true);
    }

    public function test_only_https_links_are_accepted(): void
    {
        Sanctum::actingAs($this->userWithRole('owner'));

        $this->postJson('/api/v1/admin/tools/resources', [
            'name' => 'Ejecutable dudoso', 'url' => 'http://unknown.example/tool.exe', 'kind' => 'app',
        ])->assertStatus(422)->assertJsonValidationErrorFor('url');

        $this->postJson('/api/v1/admin/tools/resources', [
            'name' => 'Sin protocolo', 'url' => 'ftp://files.example/x', 'kind' => 'driver',
        ])->assertStatus(422)->assertJsonValidationErrorFor('url');

        $this->postJson('/api/v1/admin/tools/resources', [
            'name' => 'Tipo inválido', 'url' => 'https://ok.example/a', 'kind' => 'malware',
        ])->assertStatus(422)->assertJsonValidationErrorFor('kind');
    }

    private function userWithRole(string $role): User
    {
        $user = User::query()->create([
            'id' => (string) Str::ulid(),
            'name' => 'Tools Test',
            'email' => $role.'-'.Str::lower((string) Str::ulid()).'@example.test',
            'password' => Hash::make('secret-password'),
            'active' => true,
        ]);
        DB::table('user_roles')->insert(['user_id' => (string) $user->getKey(), 'role_slug' => $role]);

        return $user;
    }
}
