const SERVER_URL_KEY = 'katran_server_url_v1';
const buildTimeBase = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '')
  .trim()
  .replace(/\/+$/, '');

export function normalizeServerUrl(raw: string): string {
  let cleaned = raw.trim();
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = `https://${cleaned}`;
  }
  cleaned = cleaned.replace(/\/api(\/.*)?$/i, '');
  cleaned = cleaned.replace(/\/+$/, '');
  return cleaned;
}

export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean };
  };
  if (typeof win.Capacitor?.isNativePlatform === 'function') {
    return win.Capacitor.isNativePlatform();
  }
  return (
    window.location.protocol === 'capacitor:' ||
    (window.location.hostname === 'localhost' && window.location.port === '')
  );
}

export function getSavedServerUrl(): string {
  try {
    return normalizeServerUrl(window.localStorage.getItem(SERVER_URL_KEY) || '');
  } catch {
    return '';
  }
}

export function saveServerUrl(url: string): string {
  const cleaned = normalizeServerUrl(url);
  try {
    if (cleaned) {
      window.localStorage.setItem(SERVER_URL_KEY, cleaned);
    } else {
      window.localStorage.removeItem(SERVER_URL_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

export function getApiBaseUrl(): string {
  const saved = typeof window !== 'undefined' ? getSavedServerUrl() : '';
  return saved || buildTimeBase;
}

export function apiUrl(path: string): string {
  return `${getApiBaseUrl()}${path}`;
}

export async function readApiJson<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('SERVER_NOT_CONNECTED');
  }
  return (await response.json()) as T;
}
