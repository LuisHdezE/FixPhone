import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('tools search helper is accent-insensitive and icons cover every kind', async () => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
  try {
    const { normalizeForSearch, resourceIconPath, TOOL_KIND_ICONS } =
      await server.ssrLoadModule('/src/features/tools/presentation/toolsPresentation.ts');
    const { TOOL_KIND_LABELS } =
      await server.ssrLoadModule('/src/features/tools/application/tools.types.ts');

    assert.equal(normalizeForSearch('Diagnóstico'), 'diagnostico');
    assert.equal(normalizeForSearch('  RECUPERACIÓN  '.trim()), 'recuperacion');

    for (const kind of Object.keys(TOOL_KIND_LABELS)) {
      assert.ok(TOOL_KIND_ICONS[kind], `missing icon for ${kind}`);
      assert.ok(resourceIconPath(kind).length > 0);
    }
  } finally {
    await server.close();
  }
});

test('public tools page is a mobile-first, public, searchable catalog with safe external links', () => {
  const page = read('../src/features/tools/presentation/ToolsPage.tsx');

  // Search box
  assert.match(page, /data-tools-search/);
  assert.match(page, /type="search"/);
  // External links open safely in a new tab (no opener leakage)
  assert.match(page, /target="_blank"/);
  assert.match(page, /rel="noopener noreferrer nofollow"/);
  // Mobile-first: single column by default, two on small+ breakpoint
  assert.match(page, /grid-cols-1[^"]*sm:grid-cols-2/);
  // States are handled
  assert.match(page, /data-tools-error/);
  assert.match(page, /data-tools-no-results/);
  // Honest copy: FixPhone links to official sources, never hosts unknown binaries
  assert.match(page, /no alojamos ejecutables de origen desconocido/i);
});

test('tools gateway keeps the public catalog unauthenticated and guards admin writes', () => {
  const gateway = read('../src/features/tools/infrastructure/ApiToolsGateway.ts');

  // Public read uses plain fetch (no admin token), admin uses adminFetch.
  assert.match(gateway, /fetchPublicCatalog[\s\S]*?await fetch\('\/api\/v1\/tools'/);
  assert.match(gateway, /fetchAdminCatalog[\s\S]*?adminFetch\('\/api\/v1\/admin\/tools'/);
  for (const method of ['createCategory', 'updateCategory', 'deleteCategory', 'createResource', 'updateResource', 'deleteResource']) {
    assert.match(gateway, new RegExp(method));
  }
});

test('tools admin page supports add, edit, delete, reorder and deactivate', () => {
  const admin = read('../src/features/tools/presentation/ToolsAdminPage.tsx');

  assert.match(admin, /data-tools-add-category/);
  assert.match(admin, /data-tools-add-resource/);
  assert.match(admin, /data-tools-toggle/);
  // Reordering via sort_order field
  assert.match(admin, /sort_order/);
  // Delete confirmation guards destructive actions
  assert.match(admin, /confirm\(/);
  assert.match(admin, /Eliminar/);
});
