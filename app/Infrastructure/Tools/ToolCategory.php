<?php

namespace App\Infrastructure\Tools;

use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class ToolCategory extends Model
{
    use HasUlids;

    protected $table = 'tool_categories';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'name',
        'slug',
        'icon',
        'sort_order',
        'active',
    ];

    protected $casts = [
        'sort_order' => 'integer',
        'active' => 'boolean',
    ];

    public function resources(): HasMany
    {
        return $this->hasMany(ToolResource::class, 'category_id');
    }
}
