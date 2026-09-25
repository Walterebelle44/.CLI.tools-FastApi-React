const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';

export interface Item {
  id: number;
  name: string;
  description: string;
  done: boolean;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API error ${res.status}: ${body}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string; app: string }>('/api/health'),
  listItems: () => request<Item[]>('/api/items'),
  createItem: (name: string) =>
    request<Item>('/api/items', { method: 'POST', body: JSON.stringify({ name }) }),
  toggleItem: (id: number, done: boolean) =>
    request<Item>(`/api/items/${id}`, { method: 'PATCH', body: JSON.stringify({ done }) }),
  deleteItem: (id: number) => request<void>(`/api/items/${id}`, { method: 'DELETE' }),
};
