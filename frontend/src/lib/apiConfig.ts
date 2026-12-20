/**
 * Single source of truth for the FastAPI backend base URL.
 * Set VITE_API_BASE_URL in frontend/.env.local (dev) or Vercel Environment Variables (prod).
 * Never put any secret API key in frontend environment variables.
 */
export const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') ||
  'http://localhost:8000';
