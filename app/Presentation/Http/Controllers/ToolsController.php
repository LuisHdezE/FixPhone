<?php

namespace App\Presentation\Http\Controllers;

use App\Infrastructure\Tools\ToolCategory;
use App\Infrastructure\Tools\ToolResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class ToolsController extends Controller
{
    /**
     * Resource kinds. Only links are stored: FixPhone never hosts executables
     * of unknown origin, it only points to official documentation and apps.
     */
    private const KINDS = ['app', 'driver', 'documentation', 'diagnostic', 'recovery', 'link'];

    /**
     * Public catalog: active categories with their active resources, ordered.
     * No authentication required.
     */
    public function catalog(): JsonResponse
    {
        $categories = ToolCategory::query()
            ->where('active', true)
            ->with(['resources' => function ($query): void {
                $query->where('active', true)
                    ->orderBy('sort_order')
                    ->orderBy('name');
            }])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (ToolCategory $category) => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'icon' => $category->icon,
                'sort_order' => $category->sort_order,
                'resources' => $category->resources
                    ->map(fn (ToolResource $resource) => $this->resourcePayload($resource))
                    ->values()
                    ->all(),
            ])
            ->values()
            ->all();

        return response()->json([
            'data' => [
                'categories' => $categories,
                'kinds' => self::KINDS,
            ],
        ]);
    }

    /**
     * Admin listing: every category and resource, including inactive ones.
     */
    public function adminIndex(): JsonResponse
    {
        $categories = ToolCategory::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (ToolCategory $category) => [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'icon' => $category->icon,
                'sort_order' => $category->sort_order,
                'active' => $category->active,
            ])
            ->values()
            ->all();

        $resources = ToolResource::query()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (ToolResource $resource) => $this->resourcePayload($resource, true))
            ->values()
            ->all();

        return response()->json([
            'data' => [
                'categories' => $categories,
                'resources' => $resources,
                'kinds' => self::KINDS,
            ],
        ]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:60'],
            'sort_order' => ['sometimes', 'integer', 'min:-100000', 'max:100000'],
            'active' => ['sometimes', 'boolean'],
        ]);

        $category = ToolCategory::query()->create([
            'name' => $data['name'],
            'slug' => $this->uniqueCategorySlug($data['name']),
            'icon' => $data['icon'] ?? null,
            'sort_order' => $data['sort_order'] ?? 0,
            'active' => $data['active'] ?? true,
        ]);

        return response()->json(['data' => $this->categoryPayload($category)], 201);
    }

    public function updateCategory(Request $request, string $id): JsonResponse
    {
        $category = ToolCategory::query()->findOrFail($id);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:160'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:60'],
            'sort_order' => ['sometimes', 'integer', 'min:-100000', 'max:100000'],
            'active' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('name', $data) && $data['name'] !== $category->name) {
            $category->slug = $this->uniqueCategorySlug($data['name'], $category->id);
        }

        $category->fill($data)->save();

        return response()->json(['data' => $this->categoryPayload($category->fresh())]);
    }

    public function destroyCategory(string $id): JsonResponse
    {
        $category = ToolCategory::query()->findOrFail($id);
        // Resources keep existing but are detached (category_id set null) by the
        // nullOnDelete foreign key, so no public link is silently lost.
        $category->delete();

        return response()->json(['data' => ['deleted' => true, 'id' => $id]]);
    }

    public function storeResource(Request $request): JsonResponse
    {
        $data = $this->validatedResource($request, true);

        $resource = ToolResource::query()->create([
            'category_id' => $data['category_id'] ?? null,
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'url' => $data['url'],
            'icon' => $data['icon'] ?? null,
            'kind' => $data['kind'] ?? 'link',
            'sort_order' => $data['sort_order'] ?? 0,
            'active' => $data['active'] ?? true,
        ]);

        return response()->json(['data' => $this->resourcePayload($resource, true)], 201);
    }

    public function updateResource(Request $request, string $id): JsonResponse
    {
        $resource = ToolResource::query()->findOrFail($id);
        $data = $this->validatedResource($request, false);

        $resource->fill($data)->save();

        return response()->json(['data' => $this->resourcePayload($resource->fresh(), true)]);
    }

    public function destroyResource(string $id): JsonResponse
    {
        $resource = ToolResource::query()->findOrFail($id);
        $resource->delete();

        return response()->json(['data' => ['deleted' => true, 'id' => $id]]);
    }

    private function validatedResource(Request $request, bool $creating): array
    {
        return $request->validate([
            'category_id' => ['sometimes', 'nullable', 'string', 'exists:tool_categories,id'],
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:180'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            // Only https links; FixPhone never hosts binaries of unknown origin.
            'url' => [$creating ? 'required' : 'sometimes', 'string', 'url', 'starts_with:https://', 'max:2000'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:60'],
            'kind' => ['sometimes', 'string', Rule::in(self::KINDS)],
            'sort_order' => ['sometimes', 'integer', 'min:-100000', 'max:100000'],
            'active' => ['sometimes', 'boolean'],
        ]);
    }

    private function uniqueCategorySlug(string $name, ?string $ignoreId = null): string
    {
        $base = Str::slug($name);
        if ($base === '') {
            $base = 'categoria';
        }

        $slug = $base;
        $suffix = 2;
        while (ToolCategory::query()
            ->where('slug', $slug)
            ->when($ignoreId !== null, fn ($query) => $query->whereKeyNot($ignoreId))
            ->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }

    private function categoryPayload(ToolCategory $category): array
    {
        return [
            'id' => $category->id,
            'name' => $category->name,
            'slug' => $category->slug,
            'icon' => $category->icon,
            'sort_order' => $category->sort_order,
            'active' => $category->active,
        ];
    }

    private function resourcePayload(ToolResource $resource, bool $includeAdminFields = false): array
    {
        $payload = [
            'id' => $resource->id,
            'category_id' => $resource->category_id,
            'name' => $resource->name,
            'description' => $resource->description,
            'url' => $resource->url,
            'icon' => $resource->icon,
            'kind' => $resource->kind,
            'sort_order' => $resource->sort_order,
        ];

        if ($includeAdminFields) {
            $payload['active'] = $resource->active;
        }

        return $payload;
    }
}
