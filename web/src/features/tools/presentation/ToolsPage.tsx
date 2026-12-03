import { useEffect, useMemo, useState } from 'react';
import type { ToolCategoryDto, ToolResourceDto, ToolsGateway } from '../application/tools.types';
import { TOOL_KIND_LABELS } from '../application/tools.types';
import { normalizeForSearch, resourceIconPath } from './toolsPresentation';

function ToolGlyph({ path }: { path: string }) {
  return (
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

function ResourceButton({ resource }: { resource: ToolResourceDto }) {
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      data-tools-resource
      className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:border-[var(--storefront-primary,#2563eb)] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--storefront-primary,#2563eb)]"
    >
      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 group-hover:bg-[var(--storefront-primary,#2563eb)] group-hover:text-white">
        <ToolGlyph path={resourceIconPath(resource.kind)} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-slate-900">{resource.name}</span>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
            {TOOL_KIND_LABELS[resource.kind]}
          </span>
        </span>
        {resource.description ? (
          <span className="mt-0.5 block text-xs leading-4 text-slate-500">{resource.description}</span>
        ) : null}
      </span>
      <svg aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-slate-300 group-hover:text-[var(--storefront-primary,#2563eb)]"
        viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 17 17 7M8 7h9v9" />
      </svg>
    </a>
  );
}

export function ToolsPage({ gateway }: { gateway: ToolsGateway }) {
  const [categories, setCategories] = useState<ToolCategoryDto[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    gateway
      .fetchPublicCatalog()
      .then((catalog) => { if (active) { setCategories(catalog.categories); setStatus('ready'); } })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [gateway]);

  const filtered = useMemo(() => {
    const needle = normalizeForSearch(query.trim());
    if (needle === '') return categories;
    return categories
      .map((category) => ({
        ...category,
        resources: (category.resources ?? []).filter((resource) =>
          normalizeForSearch(`${resource.name} ${resource.description ?? ''} ${category.name}`).includes(needle)),
      }))
      .filter((category) => (category.resources ?? []).length > 0);
  }, [categories, query]);

  const totalResources = useMemo(
    () => categories.reduce((sum, category) => sum + (category.resources?.length ?? 0), 0),
    [categories],
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:py-8" data-tools-page>
      <header className="mb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--storefront-primary,#2563eb)]">
          Soporte técnico
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          Herramientas y recursos técnicos
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Aplicaciones oficiales, drivers, documentación y guías de diagnóstico y recuperación autorizada para
          servicio técnico de dispositivos. Enlaces a fuentes oficiales: no alojamos ejecutables de origen desconocido.
        </p>
      </header>

      <div className="sticky top-0 z-10 -mx-4 mb-5 bg-white/90 px-4 py-2 backdrop-blur sm:static sm:mx-0 sm:px-0 sm:py-0">
        <label className="relative block">
          <span className="sr-only">Buscar herramientas y recursos</span>
          <svg aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
          </svg>
          <input
            type="search"
            inputMode="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nombre, marca o recurso…"
            data-tools-search
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 shadow-sm focus:border-[var(--storefront-primary,#2563eb)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--storefront-primary,#2563eb)]"
          />
        </label>
      </div>

      {status === 'loading' ? (
        <p className="py-10 text-center text-sm text-slate-400">Cargando recursos…</p>
      ) : status === 'error' ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700" data-tools-error>
          No se pudieron cargar los recursos. Intentá nuevamente más tarde.
        </p>
      ) : totalResources === 0 ? (
        <p className="py-10 text-center text-sm text-slate-400" data-tools-empty>
          Todavía no hay recursos publicados.
        </p>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-500" data-tools-no-results>
          Sin resultados para «{query}».
        </p>
      ) : (
        <div className="space-y-6">
          {filtered.map((category) => (
            <section key={category.id} data-tools-category>
              <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-700">
                <span className="h-4 w-1 rounded-full bg-[var(--storefront-primary,#2563eb)]" />
                {category.name}
                <span className="font-normal normal-case text-slate-400">({category.resources?.length ?? 0})</span>
              </h2>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(category.resources ?? []).map((resource) => (
                  <ResourceButton key={resource.id} resource={resource} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
