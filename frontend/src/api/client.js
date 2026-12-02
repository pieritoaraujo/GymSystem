import {
  getTokenCookie,
  setTokenCookie,
  getRefreshTokenCookie,
  setRefreshTokenCookie,
  removeRefreshTokenCookie,
} from '../utils/cookies';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const SESSION_REJECTED = 'gymstark:session-rejected';

let refreshPromise = null;

async function tryRefreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = getRefreshTokenCookie();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!res.ok) {
        removeRefreshTokenCookie();
        return null;
      }

      const data = await res.json().catch(() => ({}));
      if (data?.access_token) {
        setTokenCookie(data.access_token);
        if (data.refresh_token) {
          setRefreshTokenCookie(data.refresh_token);
        }
        return data.access_token;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

function notifySessionRejection(response, data, requestToken) {
  // Una respuesta atrasada no debe cerrar una sesión que se inició después.
  if (response.status === 401 && data?.code === 'AUTH_REQUIRED' && requestToken === getTokenCookie()) {
    window.dispatchEvent(new Event(SESSION_REJECTED));
  }
}

async function request(endpoint, options = {}, hasRetried = false) {
  const url = `${BASE_URL}${endpoint}`;
  const token = getTokenCookie();

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(url, config);

    if (response.status === 204) {
      return null;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (
        response.status === 401 &&
        data?.code === 'AUTH_REQUIRED' &&
        !hasRetried &&
        endpoint !== '/auth/login' &&
        endpoint !== '/auth/refresh'
      ) {
        const refreshedToken = await tryRefreshAccessToken();
        if (refreshedToken) {
          return request(endpoint, options, true);
        }
      }
      notifySessionRejection(response, data, token);
      throw new Error(data.error || data.message || `Error del servidor (${response.status})`);
    }

    return data;
  } catch (error) {
    throw new Error(error.message || 'Error de conexión con el servidor', { cause: error });
  }
}

export const apiClient = {
  get: (endpoint, options = {}) => request(endpoint, { method: 'GET', ...options }),
  post: (endpoint, body, options = {}) => request(endpoint, { method: 'POST', body: JSON.stringify(body), ...options }),
  put: (endpoint, body, options = {}) => request(endpoint, { method: 'PUT', body: JSON.stringify(body), ...options }),
  patch: (endpoint, body, options = {}) => request(endpoint, { method: 'PATCH', body: JSON.stringify(body), ...options }),
  delete: (endpoint, options = {}) => request(endpoint, { method: 'DELETE', ...options }),
  downloadBlob: async (endpoint, filename, hasRetried = false) => {
    const url = `${BASE_URL}${endpoint}`;
    const token = getTokenCookie();
    const res = await fetch(url, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (res.status === 401 && err?.code === 'AUTH_REQUIRED' && !hasRetried) {
        const refreshedToken = await tryRefreshAccessToken();
        if (refreshedToken) {
          return apiClient.downloadBlob(endpoint, filename, true);
        }
      }
      notifySessionRejection(res, err, token);
      throw new Error(err.error || 'Error al descargar el archivo');
    }
    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename || 'comprobante.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(blobUrl);
  },
};
