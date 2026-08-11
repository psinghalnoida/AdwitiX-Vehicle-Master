const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();

export const apiBaseUrl = rawApiBaseUrl.replace(/\/+$/, '');
export const isApiBaseUrlConfigured = apiBaseUrl.length > 0;

export const getApiUrl = (path: string): string => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return isApiBaseUrlConfigured ? `${apiBaseUrl}${normalizedPath}` : normalizedPath;
};

export const fetchApi = (path: string, init?: RequestInit) => fetch(getApiUrl(path), init);

export const getApiTargetLabel = (): string => (
  isApiBaseUrlConfigured ? apiBaseUrl : 'same-origin /api backend'
);

export const getApiSetupHelp = (): string => (
  isApiBaseUrlConfigured
    ? `Verify the backend deployment at ${apiBaseUrl} is reachable from the browser and allows this frontend origin.`
    : 'Set VITE_API_BASE_URL in the frontend environment to the deployed backend origin for Vercel or any separate frontend deployment.'
);

export const safeFetchApiJson = async <T = any>(
  path: string,
  init?: RequestInit
): Promise<{ data: T | null; error: string | null; status: number | null }> => {
  try {
    const response = await fetchApi(path, init);
    if (!response.ok) {
      return {
        data: null,
        error: `Request failed with ${response.status} ${response.statusText}`.trim(),
        status: response.status,
      };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        data: null,
        error: 'Server returned a non-JSON response.',
        status: response.status,
      };
    }

    return {
      data: await response.json(),
      error: null,
      status: response.status,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : 'Network error',
      status: null,
    };
  }
};
