export const API_BASE_URL = import.meta.env.VITE_API_URL || '';

let isRefreshing = false;
let refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
  refreshSubscribers.push(cb);
}

function onRefreshed(newAccessToken) {
  refreshSubscribers.forEach((cb) => cb(newAccessToken));
  refreshSubscribers = [];
}

export async function refreshAccessToken() {
  const refreshToken = localStorage.getItem('refreshToken');
  try {
    const url = `${API_BASE_URL}/api/auth/refresh-token`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(refreshToken ? { 'x-refresh-token': refreshToken } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({ refreshToken: refreshToken || undefined }),
    });

    if (!response.ok) {
      throw new Error('Refresh token invalid or expired');
    }

    const data = await response.json();
    if (data.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
    }
    if (data.refreshToken) {
      localStorage.setItem('refreshToken', data.refreshToken);
    }
    return data.accessToken;
  } catch (err) {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('session-revoked'));
    }
    return null;
  }
}

export function apiUrl(endpoint) {
  const clean = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${clean}`;
}

// Automatically patch window.fetch so all calls to /api/... target the backend,
// include authorization headers, credentials, and transparently handle token refreshes.
if (typeof window !== 'undefined') {
  const originalFetch = window.fetch;

  window.fetch = async function (resource, init) {
    let url = typeof resource === 'string' ? resource : resource?.url;

    if (url && (url.startsWith('/api') || (API_BASE_URL && url.startsWith(API_BASE_URL)))) {
      const targetUrl = url.startsWith('/api') && API_BASE_URL ? `${API_BASE_URL}${url}` : url;
      const token = localStorage.getItem('accessToken');
      const refreshToken = localStorage.getItem('refreshToken');

      const headers = new Headers(init?.headers || (resource instanceof Request ? resource.headers : {}));
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (refreshToken && !headers.has('x-refresh-token')) {
        headers.set('x-refresh-token', refreshToken);
      }

      init = {
        ...init,
        headers,
        credentials: init?.credentials || 'include',
      };

      let response = await originalFetch.call(this, targetUrl, init);

      // If unauthorized and request wasn't the refresh or login endpoint, attempt auto-refresh
      if (
        (response.status === 401 || response.status === 403) &&
        !targetUrl.includes('/api/auth/refresh-token') &&
        !targetUrl.includes('/api/auth/login') &&
        !targetUrl.includes('/api/auth/register') &&
        refreshToken
      ) {
        let newToken = null;
        if (!isRefreshing) {
          isRefreshing = true;
          newToken = await refreshAccessToken();
          isRefreshing = false;
          onRefreshed(newToken);
        } else {
          newToken = await new Promise((resolve) => subscribeTokenRefresh(resolve));
        }

        if (newToken) {
          const retryHeaders = new Headers(init.headers);
          retryHeaders.set('Authorization', `Bearer ${newToken}`);
          return originalFetch.call(this, targetUrl, {
            ...init,
            headers: retryHeaders,
          });
        }
      }

      return response;
    }

    return originalFetch.call(this, resource, init);
  };
}
