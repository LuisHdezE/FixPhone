<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('permissions')->insertOrIgnore([
            'slug' => 'tools.manage',
            'name' => 'Manage the public technical tools & resources catalog',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        foreach (['owner', 'administrator'] as $role) {
            DB::table('role_permissions')->insertOrIgnore([
                'role_slug' => $role,
                'permission_slug' => 'tools.manage',
            ]);
        }
    }

    public function down(): void
    {
        DB::table('role_permissions')->where('permission_slug', 'tools.manage')->delete();
        DB::table('permissions')->where('slug', 'tools.manage')->delete();
    }
};
