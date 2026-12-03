import type { ToolKind } from '../application/tools.types';

/** Inline SVG paths (24x24, stroke=currentColor) keyed by resource kind. */
export const TOOL_KIND_ICONS: Record<ToolKind, string> = {
  app: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  driver: 'M9 3v4M15 3v4M5 7h14v4a7 7 0 0 1-14 0zM12 15v6',
  documentation: 'M6 2h9l5 5v15H6zM15 2v5h5M9 13h6M9 17h6',
  diagnostic: 'M3 12h4l2 6 4-14 2 8h6',
  recovery: 'M7 11V8a5 5 0 0 1 10 0M5 11h14v10H5zM12 15v3',
  link: 'M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1',
};

/** Normalises text for accent-insensitive search. */
export function normalizeForSearch(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function resourceIconPath(kind: ToolKind): string {
  return TOOL_KIND_ICONS[kind] ?? TOOL_KIND_ICONS.link;
}
