import { useCallback, useEffect, useState } from 'react';
import {
  ADMIN_CATALOG_CACHE_KEY,
  EMPTY_ADMIN_CATALOG,
  sanitizeAdminCatalog,
  type AdminCatalogConfig,
} from '../utils/adminCatalog';

export interface AdminSessionState {
  configured: boolean;
  authConfigured: boolean;
  authenticated: boolean;
  hasPreviousBackup: boolean;
}

function loadCachedAdminCatalog(): AdminCatalogConfig {
  if (typeof window === 'undefined') return EMPTY_ADMIN_CATALOG;
  try {
    const raw = window.localStorage.getItem(ADMIN_CATALOG_CACHE_KEY);
    if (!raw) return EMPTY_ADMIN_CATALOG;
    return sanitizeAdminCatalog(JSON.parse(raw));
  } catch {
    return EMPTY_ADMIN_CATALOG;
  }
}

function persistCachedAdminCatalog(config: AdminCatalogConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADMIN_CATALOG_CACHE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function useAdminCatalog() {
  const [catalog, setCatalog] = useState<AdminCatalogConfig>(
    loadCachedAdminCatalog
  );
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);

  const applySavedCatalog = useCallback((next: AdminCatalogConfig) => {
    const clean = sanitizeAdminCatalog(next);
    setCatalog(clean);
    persistCachedAdminCatalog(clean);
  }, []);

  const refreshCatalog = useCallback(async (fresh = false) => {
    if (typeof window === 'undefined') return;
    setIsLoadingCatalog(true);
    try {
      const url = fresh
        ? '/api/admin-catalog?fresh=1'
        : '/api/admin-catalog';
      const res = await fetch(url, {
        credentials: 'same-origin',
        cache: fresh ? 'no-store' : 'default',
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        configured?: boolean;
        catalog?: unknown;
      };
      if (json.configured && json.catalog) {
        const clean = sanitizeAdminCatalog(json.catalog);
        setCatalog(clean);
        persistCachedAdminCatalog(clean);
      }
    } catch {
      // Offline / network failure silently uses local cached catalog
    } finally {
      setIsLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog(false);
  }, [refreshCatalog]);

  const checkSession = useCallback(async (): Promise<AdminSessionState> => {
    try {
      const res = await fetch('/api/admin-catalog?action=session', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) {
        return {
          configured: false,
          authConfigured: false,
          authenticated: false,
          hasPreviousBackup: false,
        };
      }
      const data = (await res.json()) as Partial<AdminSessionState>;
      return {
        configured: Boolean(data.configured),
        authConfigured: Boolean(data.authConfigured),
        authenticated: Boolean(data.authenticated),
        hasPreviousBackup: Boolean(data.hasPreviousBackup),
      };
    } catch {
      return {
        configured: false,
        authConfigured: false,
        authenticated: false,
        hasPreviousBackup: false,
      };
    }
  }, []);

  const login = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin-catalog?action=login', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'INVALID_PASSWORD' };
        }
        return { ok: true };
      } catch {
        return { ok: false, error: 'NETWORK_ERROR' };
      }
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await fetch('/api/admin-catalog?action=logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } catch {
      // Ignore network errors on logout
    }
  }, []);

  const saveCatalog = useCallback(
    async (
      next: AdminCatalogConfig
    ): Promise<{
      ok: boolean;
      catalog?: AdminCatalogConfig;
      hasPreviousBackup?: boolean;
      error?: string;
    }> => {
      try {
        const cleanPayload = sanitizeAdminCatalog(next);
        const res = await fetch('/api/admin-catalog', {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(cleanPayload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          catalog?: unknown;
          hasPreviousBackup?: boolean;
          error?: string;
        };
        if (!res.ok || !data.ok || !data.catalog) {
          return { ok: false, error: data.error || 'SAVE_FAILED' };
        }
        const saved = sanitizeAdminCatalog(data.catalog);
        setCatalog(saved);
        persistCachedAdminCatalog(saved);
        return {
          ok: true,
          catalog: saved,
          hasPreviousBackup: Boolean(data.hasPreviousBackup),
        };
      } catch {
        return { ok: false, error: 'NETWORK_ERROR' };
      }
    },
    []
  );

  const restorePreviousCatalog = useCallback(async (): Promise<{
    ok: boolean;
    catalog?: AdminCatalogConfig;
    hasPreviousBackup?: boolean;
    error?: string;
  }> => {
    try {
      const res = await fetch('/api/admin-catalog?action=restore-previous', {
        method: 'POST',
        credentials: 'same-origin',
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        catalog?: unknown;
        hasPreviousBackup?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.catalog) {
        return { ok: false, error: data.error || 'RESTORE_FAILED' };
      }
      const restored = sanitizeAdminCatalog(data.catalog);
      setCatalog(restored);
      persistCachedAdminCatalog(restored);
      return {
        ok: true,
        catalog: restored,
        hasPreviousBackup: Boolean(data.hasPreviousBackup),
      };
    } catch {
      return { ok: false, error: 'NETWORK_ERROR' };
    }
  }, []);

  return {
    catalog,
    isLoadingCatalog,
    refreshCatalog,
    applySavedCatalog,
    checkSession,
    login,
    logout,
    saveCatalog,
    restorePreviousCatalog,
  };
}
