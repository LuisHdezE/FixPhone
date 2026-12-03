import { adminFetch } from '@/auth/adminApiSession';
import type {
  ToolCategoryDto,
  ToolResourceDto,
  ToolsAdminCatalog,
  ToolsCatalog,
  ToolsGateway,
} from '../application/tools.types';

async function parse<T>(response: Response): Promise<T> {
  const bodyText = await response.text();
  if (!response.ok) {
    let message = `Solicitud de herramientas fallida (${response.status}).`;
    try {
      const parsed = JSON.parse(bodyText) as { errors?: Record<string, string[]>; message?: string };
      const errors = parsed.errors ? Object.values(parsed.errors).flat() : [];
      message = errors.length > 0 ? errors.join(' ') : parsed.message ?? message;
    } catch {
      if (bodyText) message = bodyText;
    }
    throw new Error(message);
  }
  return JSON.parse(bodyText) as T;
}

export class ApiToolsGateway implements ToolsGateway {
  async fetchPublicCatalog(): Promise<ToolsCatalog> {
    const response = await fetch('/api/v1/tools', { headers: { Accept: 'application/json' } });
    return (await parse<{ data: ToolsCatalog }>(response)).data;
  }

  async fetchAdminCatalog(): Promise<ToolsAdminCatalog> {
    const response = await adminFetch('/api/v1/admin/tools', { headers: { Accept: 'application/json' } });
    return (await parse<{ data: ToolsAdminCatalog }>(response)).data;
  }

  async createCategory(payload: Partial<ToolCategoryDto>): Promise<ToolCategoryDto> {
    return (await parse<{ data: ToolCategoryDto }>(await this.write('POST', '/api/v1/admin/tools/categories', payload))).data;
  }

  async updateCategory(id: string, payload: Partial<ToolCategoryDto>): Promise<ToolCategoryDto> {
    return (await parse<{ data: ToolCategoryDto }>(await this.write('PATCH', `/api/v1/admin/tools/categories/${encodeURIComponent(id)}`, payload))).data;
  }

  async deleteCategory(id: string): Promise<void> {
    await parse<unknown>(await adminFetch(`/api/v1/admin/tools/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE', headers: { Accept: 'application/json' },
    }));
  }

  async createResource(payload: Partial<ToolResourceDto>): Promise<ToolResourceDto> {
    return (await parse<{ data: ToolResourceDto }>(await this.write('POST', '/api/v1/admin/tools/resources', payload))).data;
  }

  async updateResource(id: string, payload: Partial<ToolResourceDto>): Promise<ToolResourceDto> {
    return (await parse<{ data: ToolResourceDto }>(await this.write('PATCH', `/api/v1/admin/tools/resources/${encodeURIComponent(id)}`, payload))).data;
  }

  async deleteResource(id: string): Promise<void> {
    await parse<unknown>(await adminFetch(`/api/v1/admin/tools/resources/${encodeURIComponent(id)}`, {
      method: 'DELETE', headers: { Accept: 'application/json' },
    }));
  }

  private write(method: 'POST' | 'PATCH', url: string, payload: object): Promise<Response> {
    return adminFetch(url, {
      method,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }
}
