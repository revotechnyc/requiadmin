const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const env = {
  apiUrl,
  apiV1Base: apiUrl ? `${apiUrl}/api/v1` : '/api/v1',
} as const;

if (import.meta.env.DEV && !apiUrl) {
  console.warn('[Requi Admin] VITE_API_URL is not set. Use .env with VITE_API_URL=http://localhost:8000');
}
