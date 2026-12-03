import { useCallback, useEffect, useState } from 'react';
import { PageShell } from '@/shell/PageShell';
import type {
  ToolCategoryDto,
  ToolKind,
  ToolResourceDto,
  ToolsAdminCatalog,
  ToolsGateway,
} from '../application/tools.types';
import { TOOL_KIND_LABELS } from '../application/tools.types';

const EMPTY_CATEGORY = { name: '', icon: '', sort_order: 0, active: true };
const EMPTY_RESOURCE = { category_id: '', name: '', url: '', kind: 'link' as ToolKind, description: '', sort_order: 0, active: true };

const input = 'w-full rounded-md border border-slate-300 px-2 py-1.5 text-[13px] focus:border-[var(--theme-primary)] focus:outline-none';
const btn = 'rounded-md px-2.5 py-1.5 text-[12px] font-medium transition';

export function ToolsAdminPage({ gateway }: { gateway: ToolsGateway }) {
  const [catalog, setCatalog] = useState<ToolsAdminCatalog | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [newCategory, setNewCategory] = useState({ ...EMPTY_CATEGORY });
  const [newResource, setNewResource] = useState({ ...EMPTY_RESOURCE });

  const reload = useCallback(async () => {
    try { setCatalog(await gateway.fetchAdminCatalog()); } catch (e) { setError((e as Error).message); }
  }, [gateway]);

  useEffect(() => { void reload(); }, [reload]);

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setBusy(true); setError('');
    try { await action(); await reload(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }, [reload]);

  const kinds = catalog?.kinds ?? (Object.keys(TOOL_KIND_LABELS) as ToolKind[]);
  const categoryName = (id: string | null) => catalog?.categories.find((c) => c.id === id)?.name ?? 'Sin categoría';

  return (
    <PageShell
      title="Herramientas técnicas"
      description="Catálogo público de recursos técnicos (/tools): aplicaciones, drivers, documentación, diagnóstico y recuperación autorizada."
      breadcrumbs={[{ label: 'Administración' }, { label: 'Herramientas' }]}
    >
      {error ? <p className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700" data-tools-admin-error>{error}</p> : null}

      {/* Categorías */}
      <section className="mb-6 rounded-lg border border-slate-200 bg-white p-3">
        <h2 className="mb-2 text-[13px] font-semibold text-slate-800">Categorías</h2>
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_120px_90px_auto]">
          <input className={input} placeholder="Nombre de la categoría" value={newCategory.name}
            onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })} data-tools-new-category-name />
          <input className={input} placeholder="Icono" value={newCategory.icon}
            onChange={(e) => setNewCategory({ ...newCategory, icon: e.target.value })} />
          <input className={input} type="number" placeholder="Orden" value={newCategory.sort_order}
            onChange={(e) => setNewCategory({ ...newCategory, sort_order: Number(e.target.value) })} />
          <button className={`${btn} bg-[var(--theme-primary)] text-white disabled:opacity-50`} disabled={busy || newCategory.name.trim() === ''}
            onClick={() => run(async () => { await gateway.createCategory(newCategory); setNewCategory({ ...EMPTY_CATEGORY }); })}
            data-tools-add-category>Agregar</button>
        </div>
        <ul className="divide-y divide-slate-100">
          {(catalog?.categories ?? []).map((category) => (
            <CategoryRow key={category.id} category={category} busy={busy}
              onSave={(payload) => run(() => gateway.updateCategory(category.id, payload))}
              onDelete={() => run(() => gateway.deleteCategory(category.id))} />
          ))}
          {catalog && catalog.categories.length === 0 ? <li className="py-2 text-[12px] text-slate-400">Sin categorías todavía.</li> : null}
        </ul>
      </section>

      {/* Recursos */}
      <section className="rounded-lg border border-slate-200 bg-white p-3">
        <h2 className="mb-2 text-[13px] font-semibold text-slate-800">Recursos</h2>
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input className={input} placeholder="Nombre" value={newResource.name}
            onChange={(e) => setNewResource({ ...newResource, name: e.target.value })} data-tools-new-resource-name />
          <input className={input} placeholder="https://…" value={newResource.url}
            onChange={(e) => setNewResource({ ...newResource, url: e.target.value })} data-tools-new-resource-url />
          <select className={input} value={newResource.category_id}
            onChange={(e) => setNewResource({ ...newResource, category_id: e.target.value })}>
            <option value="">Sin categoría</option>
            {(catalog?.categories ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className={input} value={newResource.kind}
            onChange={(e) => setNewResource({ ...newResource, kind: e.target.value as ToolKind })}>
            {kinds.map((k) => <option key={k} value={k}>{TOOL_KIND_LABELS[k]}</option>)}
          </select>
          <input className={`${input} sm:col-span-2`} placeholder="Descripción (opcional)" value={newResource.description}
            onChange={(e) => setNewResource({ ...newResource, description: e.target.value })} />
          <button className={`${btn} bg-[var(--theme-primary)] text-white disabled:opacity-50 sm:col-span-2`}
            disabled={busy || newResource.name.trim() === '' || newResource.url.trim() === ''}
            onClick={() => run(async () => {
              await gateway.createResource({ ...newResource, category_id: newResource.category_id || null });
              setNewResource({ ...EMPTY_RESOURCE });
            })} data-tools-add-resource>Agregar recurso</button>
        </div>
        <ul className="divide-y divide-slate-100">
          {(catalog?.resources ?? []).map((resource) => (
            <ResourceRow key={resource.id} resource={resource} kinds={kinds} categories={catalog?.categories ?? []}
              categoryName={categoryName(resource.category_id)} busy={busy}
              onSave={(payload) => run(() => gateway.updateResource(resource.id, payload))}
              onDelete={() => run(() => gateway.deleteResource(resource.id))} />
          ))}
          {catalog && catalog.resources.length === 0 ? <li className="py-2 text-[12px] text-slate-400">Sin recursos todavía.</li> : null}
        </ul>
      </section>
    </PageShell>
  );
}

function CategoryRow({ category, busy, onSave, onDelete }: {
  category: ToolCategoryDto; busy: boolean;
  onSave: (payload: Partial<ToolCategoryDto>) => void; onDelete: () => void;
}) {
  const [draft, setDraft] = useState({ name: category.name, icon: category.icon ?? '', sort_order: category.sort_order });
  useEffect(() => { setDraft({ name: category.name, icon: category.icon ?? '', sort_order: category.sort_order }); }, [category]);
  return (
    <li className="grid grid-cols-1 items-center gap-2 py-2 sm:grid-cols-[1fr_110px_80px_auto_auto]" data-tools-category-row>
      <input className={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
      <input className={input} value={draft.icon} placeholder="icono" onChange={(e) => setDraft({ ...draft, icon: e.target.value })} />
      <input className={input} type="number" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} />
      <div className="flex gap-1">
        <button className={`${btn} border border-slate-300 text-slate-700 disabled:opacity-50`} disabled={busy}
          onClick={() => onSave(draft)}>Guardar</button>
        <button className={`${btn} ${category.active ? 'border border-amber-300 text-amber-700' : 'border border-emerald-300 text-emerald-700'} disabled:opacity-50`} disabled={busy}
          onClick={() => onSave({ active: !category.active })} data-tools-toggle>
          {category.active ? 'Desactivar' : 'Activar'}
        </button>
      </div>
      <button className={`${btn} border border-red-200 text-red-600 disabled:opacity-50`} disabled={busy}
        onClick={() => { if (confirm(`¿Eliminar la categoría «${category.name}»?`)) onDelete(); }}>Eliminar</button>
    </li>
  );
}

function ResourceRow({ resource, kinds, categories, categoryName, busy, onSave, onDelete }: {
  resource: ToolResourceDto; kinds: ToolKind[]; categories: ToolCategoryDto[]; categoryName: string; busy: boolean;
  onSave: (payload: Partial<ToolResourceDto>) => void; onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({
    name: resource.name, url: resource.url, kind: resource.kind,
    description: resource.description ?? '', sort_order: resource.sort_order,
    category_id: resource.category_id ?? '',
  });
  useEffect(() => {
    setDraft({
      name: resource.name, url: resource.url, kind: resource.kind,
      description: resource.description ?? '', sort_order: resource.sort_order,
      category_id: resource.category_id ?? '',
    });
  }, [resource]);
  return (
    <li className="py-2" data-tools-resource-row>
      <div className="flex items-center gap-2">
        <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${resource.active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-slate-800">{resource.name}</span>
        <span className="hidden shrink-0 text-[11px] text-slate-400 sm:inline">{categoryName} · {TOOL_KIND_LABELS[resource.kind]}</span>
        <button className={`${btn} border border-slate-300 text-slate-700`} onClick={() => setOpen((v) => !v)}>{open ? 'Cerrar' : 'Editar'}</button>
      </div>
      {open ? (
        <div className="mt-2 grid grid-cols-1 gap-2 rounded-md bg-slate-50 p-2 sm:grid-cols-2">
          <input className={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <input className={input} value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
          <select className={input} value={draft.category_id} onChange={(e) => setDraft({ ...draft, category_id: e.target.value })}>
            <option value="">Sin categoría</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className={input} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as ToolKind })}>
            {kinds.map((k) => <option key={k} value={k}>{TOOL_KIND_LABELS[k]}</option>)}
          </select>
          <input className={input} type="number" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} />
          <input className={input} placeholder="Descripción" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          <div className="flex flex-wrap gap-1 sm:col-span-2">
            <button className={`${btn} bg-[var(--theme-primary)] text-white disabled:opacity-50`} disabled={busy}
              onClick={() => onSave({ ...draft, category_id: draft.category_id || null })}>Guardar</button>
            <button className={`${btn} ${resource.active ? 'border border-amber-300 text-amber-700' : 'border border-emerald-300 text-emerald-700'}`} disabled={busy}
              onClick={() => onSave({ active: !resource.active })} data-tools-toggle>
              {resource.active ? 'Desactivar' : 'Activar'}
            </button>
            <button className={`${btn} border border-red-200 text-red-600`} disabled={busy}
              onClick={() => { if (confirm(`¿Eliminar «${resource.name}»?`)) onDelete(); }}>Eliminar</button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
