const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  'https://level-up-store-6yya.onrender.com'
).replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
