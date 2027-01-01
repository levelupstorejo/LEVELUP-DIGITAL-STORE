const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  'https://level-up-store-6yya.onrender.com'
).replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function resolveMediaUrl(path: string): string {
  if (!path) return path;
  if (/^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  return path.startsWith('/api/')
    ? apiUrl(path)
    : path;
}
