export type ToolKind = 'app' | 'driver' | 'documentation' | 'diagnostic' | 'recovery' | 'link';

export interface ToolResourceDto {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  url: string;
  icon: string | null;
  kind: ToolKind;
  sort_order: number;
  active?: boolean;
}

export interface ToolCategoryDto {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  sort_order: number;
  active?: boolean;
  resources?: ToolResourceDto[];
}

export interface ToolsCatalog {
  categories: ToolCategoryDto[];
  kinds: ToolKind[];
}

export interface ToolsAdminCatalog {
  categories: ToolCategoryDto[];
  resources: ToolResourceDto[];
  kinds: ToolKind[];
}

export interface ToolsGateway {
  fetchPublicCatalog(): Promise<ToolsCatalog>;
  fetchAdminCatalog(): Promise<ToolsAdminCatalog>;
  createCategory(payload: Partial<ToolCategoryDto>): Promise<ToolCategoryDto>;
  updateCategory(id: string, payload: Partial<ToolCategoryDto>): Promise<ToolCategoryDto>;
  deleteCategory(id: string): Promise<void>;
  createResource(payload: Partial<ToolResourceDto>): Promise<ToolResourceDto>;
  updateResource(id: string, payload: Partial<ToolResourceDto>): Promise<ToolResourceDto>;
  deleteResource(id: string): Promise<void>;
}

export const TOOL_KIND_LABELS: Record<ToolKind, string> = {
  app: 'Aplicación',
  driver: 'Driver',
  documentation: 'Documentación',
  diagnostic: 'Diagnóstico',
  recovery: 'Recuperación',
  link: 'Enlace',
};
