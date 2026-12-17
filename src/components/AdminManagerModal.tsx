import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  Check,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  Lock,
  LogOut,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';
import type { AdminSessionState } from '../hooks/useAdminCatalog';
import type {
  Language,
  PlaybackStatus,
  Station,
  StationCategory,
} from '../types/radio';
import type { PlaybackProgressStore } from '../utils/playbackProgress';
import { DailymotionPlayerBridge } from './DailymotionPlayerBridge';
import { SoundCloudPlayerBridge } from './SoundCloudPlayerBridge';
import {
  applyAdminCatalog,
  moveItemInOrder,
  reorderListByDrag,
  sanitizeAdminCatalog,
  type AdminCatalogConfig,
} from '../utils/adminCatalog';
import { parseStreamInput } from '../utils/streamParser';

type AdminTab = 'manage' | 'add' | 'reorder' | 'broken' | 'hidden';
type SourceFilter = 'all' | 'added' | 'edited' | 'pinned';

const EDITABLE_CATEGORIES: StationCategory[] = [
  'quran',
  'tafsir',
  'adhkar',
  'islamic',
  'translations',
  'custom',
];

interface AdminManagerModalProps {
  t: TranslationDictionary;
  language: Language;
  isOpen: boolean;
  baseStations: Station[];
  catalog: AdminCatalogConfig;
  reportedBrokenIds: Set<string>;
  previewStation: Station | null;
  previewStatus: PlaybackStatus;
  volume: number;
  muted: boolean;
  progressStore: PlaybackProgressStore;
  onPreviewStation: (station: Station) => void;
  onPreviewStatusChange: (status: PlaybackStatus) => void;
  onStopPreview: () => void;
  onCheckSession: () => Promise<AdminSessionState>;
  onLogin: (password: string) => Promise<{ ok: boolean; error?: string }>;
  onLogout: () => Promise<void>;
  onSaveCatalog: (next: AdminCatalogConfig) => Promise<{
    ok: boolean;
    catalog?: AdminCatalogConfig;
    hasPreviousBackup?: boolean;
    error?: string;
  }>;
  onRestorePrevious: () => Promise<{
    ok: boolean;
    catalog?: AdminCatalogConfig;
    hasPreviousBackup?: boolean;
    error?: string;
  }>;
  onToast: (msg: string) => void;
  onClose: () => void;
}

function getStationSourceUrlInput(station: Station): string {
  if (station.streamType === 'dailymotion' && station.dailymotionId) {
    return `https://www.dailymotion.com/video/${station.dailymotionId}`;
  }
  return station.streamUrl || station.masperoUrl || '';
}

export function AdminManagerModal({
  t,
  language,
  isOpen,
  baseStations,
  catalog,
  reportedBrokenIds,
  previewStation,
  previewStatus,
  volume,
  muted,
  progressStore,
  onPreviewStation,
  onPreviewStatusChange,
  onStopPreview,
  onCheckSession,
  onLogin,
  onLogout,
  onSaveCatalog,
  onRestorePrevious,
  onToast,
  onClose,
}: AdminManagerModalProps) {
  const [sessionState, setSessionState] = useState<AdminSessionState | null>(
    null
  );
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [draft, setDraft] = useState<AdminCatalogConfig>(catalog);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('manage');

  // Manage tab filters & pagination
  const [manageSearch, setManageSearch] = useState('');
  const [manageCategory, setManageCategory] = useState<'all' | StationCategory>(
    'all'
  );
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [visibleLimit, setVisibleLimit] = useState(40);

  // Editing station state
  const [editingStationId, setEditingStationId] = useState<string | null>(null);
  const [editNameAr, setEditNameAr] = useState('');
  const [editNameEn, setEditNameEn] = useState('');
  const [editDescAr, setEditDescAr] = useState('');
  const [editDescEn, setEditDescEn] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editCategory, setEditCategory] = useState<StationCategory>('quran');
  const [editLogoUrl, setEditLogoUrl] = useState('');
  const [editBitrate, setEditBitrate] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // Add station tab state
  const [addNameAr, setAddNameAr] = useState('');
  const [addNameEn, setAddNameEn] = useState('');
  const [addDescAr, setAddDescAr] = useState('');
  const [addDescEn, setAddDescEn] = useState('');
  const [addUrl, setAddUrl] = useState('');
  const [addCategory, setAddCategory] = useState<StationCategory>('quran');
  const [addLogoUrl, setAddLogoUrl] = useState('');
  const [addBitrate, setAddBitrate] = useState('128');
  const [addPinOnAdd, setAddPinOnAdd] = useState(true);
  const [addError, setAddError] = useState<string | null>(null);

  // Reorder tab state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [pinPickerQuery, setPinPickerQuery] = useState('');

  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setIsCheckingSession(true);
    setLoginError(null);
    onCheckSession()
      .then((state) => {
        if (!cancelled) {
          setSessionState(state);
        }
      })
      .finally(() => {
        if (!cancelled) setIsCheckingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, onCheckSession]);

  useEffect(() => {
    if (!isDirty) {
      setDraft(catalog);
    }
  }, [catalog, isDirty]);

  useEffect(() => {
    setVisibleLimit(40);
  }, [manageSearch, manageCategory, sourceFilter]);

  const updateDraft = useCallback(
    (updater: (prev: AdminCatalogConfig) => AdminCatalogConfig) => {
      setDraft((prev) => updater(prev));
      setIsDirty(true);
      setSaveError(null);
    },
    []
  );

  const addedIds = useMemo(
    () => new Set(draft.addedStations.map((s) => s.id)),
    [draft.addedStations]
  );
  const editedIds = useMemo(
    () => new Set(Object.keys(draft.editedStations)),
    [draft.editedStations]
  );
  const pinnedSet = useMemo(
    () => new Set(draft.pinnedOrder),
    [draft.pinnedOrder]
  );

  const activeStations = useMemo(
    () => applyAdminCatalog(baseStations, draft),
    [baseStations, draft]
  );

  const activeById = useMemo(() => {
    const map = new Map<string, Station>();
    for (const st of activeStations) map.set(st.id, st);
    return map;
  }, [activeStations]);

  const baseById = useMemo(() => {
    const map = new Map<string, Station>();
    for (const st of baseStations) map.set(st.id, st);
    return map;
  }, [baseStations]);

  const filteredManageStations = useMemo(() => {
    const q = manageSearch.trim().toLowerCase();
    return activeStations.filter((st) => {
      if (manageCategory !== 'all' && st.category !== manageCategory) {
        return false;
      }
      if (sourceFilter === 'added' && !addedIds.has(st.id)) return false;
      if (sourceFilter === 'edited' && !editedIds.has(st.id)) return false;
      if (sourceFilter === 'pinned' && !pinnedSet.has(st.id)) return false;
      if (!q) return true;
      const hay = `${st.id} ${st.nameAr} ${st.nameEn} ${st.streamUrl ?? ''} ${
        st.dailymotionId ?? ''
      }`.toLowerCase();
      return hay.includes(q);
    });
  }, [
    activeStations,
    addedIds,
    editedIds,
    manageCategory,
    manageSearch,
    pinnedSet,
    sourceFilter,
  ]);

  const pinnedStations = useMemo(
    () =>
      draft.pinnedOrder
        .map((id) => activeById.get(id))
        .filter((s): s is Station => Boolean(s)),
    [activeById, draft.pinnedOrder]
  );

  const pinPickerCandidates = useMemo(() => {
    const q = pinPickerQuery.trim().toLowerCase();
    if (!q) return [];
    return activeStations
      .filter((st) => {
        if (pinnedSet.has(st.id)) return false;
        const hay = `${st.nameAr} ${st.nameEn} ${st.id}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 8);
  }, [activeStations, pinPickerQuery, pinnedSet]);

  const brokenActiveStations = useMemo(
    () => activeStations.filter((st) => reportedBrokenIds.has(st.id)),
    [activeStations, reportedBrokenIds]
  );

  const hiddenStationsList = useMemo(
    () =>
      draft.hiddenIds.map((id) => {
        const found = baseById.get(id);
        return (
          found ?? {
            id,
            nameAr: id,
            nameEn: id,
            descriptionAr: id,
            descriptionEn: id,
            category: 'islamic' as StationCategory,
            streamType: 'audio' as const,
            streamUrl: '',
          }
        );
      }),
    [baseById, draft.hiddenIds]
  );

  const parsedAddUrl = useMemo(() => parseStreamInput(addUrl), [addUrl]);

  if (!isOpen) return null;

  const mapLoginError = (code?: string): string => {
    if (code === 'RATE_LIMITED') return t.admin.rateLimitedError;
    if (
      code === 'ADMIN_PASSWORD_NOT_CONFIGURED' ||
      code === 'REDIS_NOT_CONFIGURED'
    ) {
      return t.admin.notConfiguredNotice;
    }
    if (code === 'NETWORK_ERROR') return t.admin.networkError;
    return t.admin.invalidPasswordError;
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim() || isLoggingIn) return;
    setIsLoggingIn(true);
    setLoginError(null);
    const res = await onLogin(passwordInput);
    if (res.ok) {
      setPasswordInput('');
      const refreshed = await onCheckSession();
      setSessionState(refreshed);
    } else {
      setLoginError(mapLoginError(res.error));
    }
    setIsLoggingIn(false);
  };

  const handleLogoutClick = async () => {
    await onLogout();
    setSessionState((prev) =>
      prev
        ? { ...prev, authenticated: false }
        : {
            configured: true,
            authConfigured: true,
            authenticated: false,
            hasPreviousBackup: false,
          }
    );
  };

  const handleSavePublish = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    const res = await onSaveCatalog(draft);
    if (res.ok && res.catalog) {
      setDraft(res.catalog);
      setIsDirty(false);
      setSessionState((prev) =>
        prev
          ? {
              ...prev,
              hasPreviousBackup: Boolean(res.hasPreviousBackup),
            }
          : prev
      );
      onToast(t.admin.publishedToast);
    } else if (res.error === 'UNAUTHORIZED') {
      setSessionState((prev) =>
        prev ? { ...prev, authenticated: false } : prev
      );
      setLoginError(t.admin.sessionExpiredError);
    } else {
      setSaveError(t.admin.networkError);
    }
    setIsSaving(false);
  };

  const handleUndoPublish = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    const res = await onRestorePrevious();
    if (res.ok && res.catalog) {
      setDraft(res.catalog);
      setIsDirty(false);
      onToast(t.admin.restoredPreviousToast);
    } else if (res.error === 'UNAUTHORIZED') {
      setSessionState((prev) =>
        prev ? { ...prev, authenticated: false } : prev
      );
      setLoginError(t.admin.sessionExpiredError);
    } else {
      setSaveError(t.admin.networkError);
    }
    setIsSaving(false);
  };

  const handleDiscardDraft = () => {
    setDraft(catalog);
    setIsDirty(false);
    setEditingStationId(null);
    setSaveError(null);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `quran-radio-admin-catalog-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        !('version' in parsed)
      ) {
        onToast(t.admin.invalidImportToast);
        return;
      }
      const clean = sanitizeAdminCatalog(parsed);
      setDraft(clean);
      setIsDirty(true);
      onToast(t.admin.importedDraftToast);
    } catch {
      onToast(t.admin.invalidImportToast);
    }
  };

  const togglePinStation = (stationId: string) => {
    updateDraft((prev) => {
      const exists = prev.pinnedOrder.includes(stationId);
      return {
        ...prev,
        pinnedOrder: exists
          ? prev.pinnedOrder.filter((id) => id !== stationId)
          : [stationId, ...prev.pinnedOrder],
      };
    });
  };

  const handleHideOrDeleteStation = (station: Station) => {
    updateDraft((prev) => {
      if (prev.addedStations.some((s) => s.id === station.id)) {
        const nextEdits = { ...prev.editedStations };
        delete nextEdits[station.id];
        return {
          ...prev,
          addedStations: prev.addedStations.filter((s) => s.id !== station.id),
          editedStations: nextEdits,
          pinnedOrder: prev.pinnedOrder.filter((id) => id !== station.id),
        };
      }
      return {
        ...prev,
        hiddenIds: prev.hiddenIds.includes(station.id)
          ? prev.hiddenIds
          : [...prev.hiddenIds, station.id],
        pinnedOrder: prev.pinnedOrder.filter((id) => id !== station.id),
      };
    });
    if (editingStationId === station.id) {
      setEditingStationId(null);
    }
  };

  const startEditingStation = (station: Station) => {
    setEditingStationId(station.id);
    setEditNameAr(station.nameAr);
    setEditNameEn(station.nameEn);
    setEditDescAr(station.descriptionAr);
    setEditDescEn(station.descriptionEn);
    setEditUrl(getStationSourceUrlInput(station));
    setEditCategory(station.category);
    setEditLogoUrl(station.logoUrl || '');
    setEditBitrate(station.bitrate ? String(station.bitrate) : '');
    setEditError(null);
  };

  const handleSaveStationEdit = (station: Station) => {
    const cleanAr = editNameAr.trim() || editNameEn.trim();
    const cleanEn = editNameEn.trim() || editNameAr.trim();
    if (!cleanAr) {
      setEditError(t.errors.nameRequired);
      return;
    }

    const parsed = parseStreamInput(editUrl);
    if (!parsed.valid || !parsed.streamType) {
      setEditError(t.errors[parsed.errorKey ?? 'invalidUrl']);
      return;
    }

    const parsedBitrate = Number.parseInt(editBitrate.trim(), 10);
    const bitrate =
      Number.isFinite(parsedBitrate) && parsedBitrate > 0
        ? Math.min(1024, parsedBitrate)
        : undefined;
    const cleanLogo = editLogoUrl.trim() || undefined;
    const cleanDescAr =
      editDescAr.trim() || parsed.streamUrl || parsed.dailymotionId || '';
    const cleanDescEn =
      editDescEn.trim() || parsed.streamUrl || parsed.dailymotionId || '';

    const keepPortal =
      station.streamType === 'maspero-portal' &&
      editUrl.trim() === (station.masperoUrl || '');

    updateDraft((prev) => {
      const isAdded = prev.addedStations.some((s) => s.id === station.id);
      if (isAdded) {
        return {
          ...prev,
          addedStations: prev.addedStations.map((s) =>
            s.id === station.id
              ? {
                  ...s,
                  nameAr: cleanAr,
                  nameEn: cleanEn,
                  descriptionAr: cleanDescAr,
                  descriptionEn: cleanDescEn,
                  category: editCategory,
                  streamType: parsed.streamType!,
                  streamUrl: parsed.streamUrl,
                  dailymotionId: parsed.dailymotionId,
                  logoUrl: cleanLogo,
                  bitrate,
                }
              : s
          ),
        };
      }

      return {
        ...prev,
        editedStations: {
          ...prev.editedStations,
          [station.id]: {
            nameAr: cleanAr,
            nameEn: cleanEn,
            descriptionAr: cleanDescAr,
            descriptionEn: cleanDescEn,
            category: editCategory,
            ...(keepPortal
              ? {}
              : {
                  streamType: parsed.streamType!,
                  streamUrl: parsed.streamUrl,
                  dailymotionId: parsed.dailymotionId,
                }),
            ...(cleanLogo ? { logoUrl: cleanLogo } : {}),
            ...(bitrate !== undefined ? { bitrate } : {}),
          },
        },
      };
    });

    setEditingStationId(null);
    setEditError(null);
  };

  const buildCandidateFromAddForm = (requireName: boolean): Station | null => {
    const parsed = parseStreamInput(addUrl);
    if (!parsed.valid || !parsed.streamType) {
      setAddError(t.errors[parsed.errorKey ?? 'invalidUrl']);
      return null;
    }

    const fallbackName = language === 'ar' ? 'بث تجريبي' : 'Test Stream';
    const rawAr = addNameAr.trim() || addNameEn.trim();
    const rawEn = addNameEn.trim() || addNameAr.trim();
    if (requireName && !rawAr) {
      setAddError(t.errors.nameRequired);
      return null;
    }

    const nameAr = rawAr || fallbackName;
    const nameEn = rawEn || fallbackName;

    const parsedBitrate = Number.parseInt(addBitrate.trim(), 10);
    const bitrate =
      Number.isFinite(parsedBitrate) && parsedBitrate > 0
        ? Math.min(1024, parsedBitrate)
        : undefined;

    return {
      id: `admin-${Date.now()}`,
      nameAr,
      nameEn,
      descriptionAr:
        addDescAr.trim() ||
        parsed.streamUrl ||
        `Dailymotion (${parsed.dailymotionId})`,
      descriptionEn:
        addDescEn.trim() ||
        parsed.streamUrl ||
        `Dailymotion (${parsed.dailymotionId})`,
      category: addCategory,
      streamType: parsed.streamType,
      streamUrl: parsed.streamUrl,
      dailymotionId: parsed.dailymotionId,
      logoUrl: addLogoUrl.trim() || undefined,
      bitrate,
      isCustom: false,
    };
  };

  const handleTestAddStation = () => {
    setAddError(null);
    const candidate = buildCandidateFromAddForm(false);
    if (!candidate) return;
    onPreviewStation(candidate);
  };

  const handleSubmitAddStation = (e: FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const candidate = buildCandidateFromAddForm(true);
    if (!candidate) return;

    updateDraft((prev) => ({
      ...prev,
      addedStations: [...prev.addedStations, candidate],
      pinnedOrder: addPinOnAdd
        ? [candidate.id, ...prev.pinnedOrder]
        : prev.pinnedOrder,
    }));

    setAddNameAr('');
    setAddNameEn('');
    setAddDescAr('');
    setAddDescEn('');
    setAddUrl('');
    setAddLogoUrl('');
    setAddBitrate('128');
    onToast(t.admin.addedStationToast);
    setActiveTab('manage');
  };

  const handlePinTop10Starter = () => {
    const starterIds = activeStations.slice(0, 10).map((s) => s.id);
    updateDraft((prev) => ({
      ...prev,
      pinnedOrder: starterIds,
    }));
  };

  const isAuthenticated = Boolean(sessionState?.authenticated);

  return (
    <div
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-manager-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden my-auto"
      >
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center shrink-0">
              {isAuthenticated ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="admin-manager-title"
                className="text-base sm:text-lg font-extrabold text-[var(--text-primary)] truncate"
              >
                {isAuthenticated ? t.admin.panelTitle : t.admin.loginTitle}
              </h2>
              <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                {isAuthenticated ? t.admin.panelSubtitle : t.admin.loginSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void handleLogoutClick()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-rose-400 hover:border-rose-400/40 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.admin.logoutButton}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.dismiss}
              className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {isCheckingSession ? (
          <div className="p-10 flex items-center justify-center text-sm text-[var(--text-muted)]">
            {t.admin.loggingIn}
          </div>
        ) : !isAuthenticated ? (
          <form
            onSubmit={handleLoginSubmit}
            className="p-6 sm:p-8 max-w-md w-full mx-auto space-y-4"
          >
            {sessionState && (!sessionState.authConfigured || !sessionState.configured) && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300 leading-relaxed">
                {t.admin.notConfiguredNotice}
              </div>
            )}

            <div>
              <label
                htmlFor="admin-password-input"
                className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5"
              >
                {t.admin.passwordLabel}
              </label>
              <div className="relative">
                <input
                  id="admin-password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={t.admin.passwordPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 end-2 px-2 flex items-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn || !passwordInput.trim()}
              className="w-full py-2.5 rounded-xl bg-[var(--accent-gold)] text-[#090d16] font-bold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
            >
              {isLoggingIn ? t.admin.loggingIn : t.admin.loginButton}
            </button>
          </form>
        ) : (
          <>
            {/* Summary Metrics + Publish Controls */}
            <div className="px-4 sm:px-6 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/60 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                  <span className="px-2.5 py-1 rounded-full bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                    {activeStations.length} {t.admin.statsActive}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/30 text-[var(--accent-gold)]">
                    {pinnedStations.length} {t.admin.statsPinned}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                    {draft.addedStations.length} {t.admin.statsAdded}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-400">
                    {Object.keys(draft.editedStations).length} {t.admin.statsEdited}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400">
                    {draft.hiddenIds.length} {t.admin.statsHidden}
                  </span>
                  {brokenActiveStations.length > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300">
                      {brokenActiveStations.length} {t.admin.statsBroken}
                    </span>
                  )}
                </div>

                <span className="text-[11px] text-[var(--text-muted)]">
                  {t.admin.lastPublished}:{' '}
                  {catalog.updatedAt
                    ? new Date(catalog.updatedAt).toLocaleString(
                        language === 'ar' ? 'ar-EG' : 'en-US'
                      )
                    : t.admin.neverPublished}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleSavePublish()}
                  disabled={isSaving || !isDirty}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-gold)] text-[#090d16] font-extrabold text-xs hover:opacity-95 disabled:opacity-45 transition-opacity cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? t.admin.savingBtn : t.admin.savePublishBtn}</span>
                </button>

                {isDirty && (
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.admin.discardBtn}</span>
                  </button>
                )}

                {sessionState?.hasPreviousBackup && (
                  <button
                    type="button"
                    onClick={() => void handleUndoPublish()}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-500/35 bg-amber-500/10 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.admin.undoPublishBtn}</span>
                  </button>
                )}

                <div className="ms-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t.admin.exportBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.admin.importBtn}</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleImportJson(e)}
                    className="hidden"
                  />
                </div>
              </div>

              {isDirty && (
                <div className="rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-gold)]">
                  {t.admin.unsavedBanner}
                </div>
              )}

              {saveError && (
                <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-400">
                  {saveError}
                </div>
              )}

              {previewStation && (
                <div className="rounded-xl border border-[var(--accent-gold)]/40 bg-[var(--bg-surface-elevated)] p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                        <Play className="w-3 h-3 fill-current" />
                        <span>{t.admin.testPlay}</span>
                      </span>
                      <span className="text-xs font-extrabold text-[var(--text-primary)] truncate">
                        {language === 'ar'
                          ? previewStation.nameAr
                          : previewStation.nameEn}
                      </span>
                      <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                        {t.streamTypes[previewStation.streamType]}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          previewStatus === 'playing'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : previewStatus === 'error'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {t.status[previewStatus]}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={onStopPreview}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-500/30 bg-rose-500/10 text-[11px] font-bold text-rose-400 hover:bg-rose-500/20 cursor-pointer shrink-0"
                    >
                      <Square className="w-3 h-3 fill-current" />
                      <span>{t.admin.cancelEdit}</span>
                    </button>
                  </div>

                  {previewStation.streamType === 'soundcloud' &&
                    previewStation.streamUrl && (
                      <div className="w-full h-[152px] rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[#111622]">
                        <SoundCloudPlayerBridge
                          key={`preview-${previewStation.id}-${previewStation.streamUrl}`}
                          trackUrl={previewStation.streamUrl}
                          title={
                            language === 'ar'
                              ? previewStation.nameAr
                              : previewStation.nameEn
                          }
                          shouldPlay={true}
                          volume={volume}
                          muted={muted}
                          progressStore={progressStore}
                          onStatusChange={onPreviewStatusChange}
                          fallbackHint={t.monitorFallbackHint}
                        />
                      </div>
                    )}

                  {previewStation.streamType === 'dailymotion' &&
                    previewStation.dailymotionId && (
                      <div className="w-full max-w-md h-[180px] rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-black">
                        <DailymotionPlayerBridge
                          key={`preview-${previewStation.id}-${previewStation.dailymotionId}`}
                          videoId={previewStation.dailymotionId}
                          shouldPlay={true}
                          volume={volume}
                          muted={muted}
                          onStatusChange={onPreviewStatusChange}
                          onVolumeSync={() => {}}
                          fallbackHint={t.monitorFallbackHint}
                        />
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b border-[var(--border-subtle)] overflow-x-auto shrink-0">
              {(
                [
                  { id: 'manage', label: t.admin.tabs.manage },
                  { id: 'add', label: t.admin.tabs.add },
                  {
                    id: 'reorder',
                    label: `${t.admin.tabs.reorder} (${pinnedStations.length})`,
                  },
                  {
                    id: 'broken',
                    label: `${t.admin.tabs.broken} (${brokenActiveStations.length})`,
                  },
                  {
                    id: 'hidden',
                    label: `${t.admin.tabs.hidden} (${hiddenStationsList.length})`,
                  },
                ] as Array<{ id: AdminTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[var(--accent-gold)] text-[#090d16]'
                      : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Content Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {/* TAB 1: MANAGE STATIONS */}
              {activeTab === 'manage' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-6 relative">
                      <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                      <input
                        type="text"
                        value={manageSearch}
                        onChange={(e) => setManageSearch(e.target.value)}
                        placeholder={t.admin.searchPlaceholder}
                        className="w-full ps-9 pe-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
                      />
                    </div>
                    <select
                      value={manageCategory}
                      onChange={(e) =>
                        setManageCategory(
                          e.target.value as 'all' | StationCategory
                        )
                      }
                      className="sm:col-span-3 px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                    >
                      <option value="all">{t.admin.allCategories}</option>
                      {EDITABLE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {t.categories[cat]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={sourceFilter}
                      onChange={(e) =>
                        setSourceFilter(e.target.value as SourceFilter)
                      }
                      className="sm:col-span-3 px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                    >
                      <option value="all">{t.admin.sourceFilters.all}</option>
                      <option value="pinned">
                        {t.admin.sourceFilters.pinned}
                      </option>
                      <option value="added">
                        {t.admin.sourceFilters.added}
                      </option>
                      <option value="edited">
                        {t.admin.sourceFilters.edited}
                      </option>
                    </select>
                  </div>

                  {filteredManageStations.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-xs text-[var(--text-muted)]">
                      {t.admin.noMatches}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {filteredManageStations
                        .slice(0, visibleLimit)
                        .map((st) => {
                          const isAdded = addedIds.has(st.id);
                          const isEdited = editedIds.has(st.id);
                          const isPinned = pinnedSet.has(st.id);
                          const isEditingThis = editingStationId === st.id;

                          return (
                            <div
                              key={st.id}
                              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-sm font-bold text-[var(--text-primary)]">
                                      {language === 'ar'
                                        ? st.nameAr
                                        : st.nameEn}
                                    </span>
                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                                      {t.categories[st.category]}
                                    </span>
                                    <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                                      {t.streamTypes[st.streamType]}
                                    </span>
                                    {isPinned && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                                        {t.admin.badgePinned}
                                      </span>
                                    )}
                                    {isAdded && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                        {t.admin.badgeAdded}
                                      </span>
                                    )}
                                    {isEdited && (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                                        {t.admin.badgeEdited}
                                      </span>
                                    )}
                                  </div>
                                  <p
                                    dir="ltr"
                                    className="text-[11px] font-mono-tech text-[var(--text-muted)] truncate mt-0.5"
                                  >
                                    {getStationSourceUrlInput(st)}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onPreviewStation(st)}
                                    title={t.admin.testPlay}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] text-[11px] font-bold hover:opacity-90 cursor-pointer"
                                  >
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>{t.admin.testPlay}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => togglePinStation(st.id)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                      isPinned
                                        ? 'border-[var(--accent-gold)]/45 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {isPinned ? (
                                      <>
                                        <PinOff className="w-3 h-3" />
                                        <span>{t.admin.unpinBtn}</span>
                                      </>
                                    ) : (
                                      <>
                                        <Pin className="w-3 h-3" />
                                        <span>{t.admin.pinBtn}</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      isEditingThis
                                        ? setEditingStationId(null)
                                        : startEditingStation(st)
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>{t.admin.editBtn}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleHideOrDeleteStation(st)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>
                                      {isAdded
                                        ? t.admin.deleteBtn
                                        : t.admin.hideBtn}
                                    </span>
                                  </button>
                                </div>
                              </div>

                              {isEditingThis && (
                                <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                      {t.admin.nameArLabel}
                                    </label>
                                    <input
                                      type="text"
                                      value={editNameAr}
                                      onChange={(e) =>
                                        setEditNameAr(e.target.value)
                                      }
                                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                      {t.admin.nameEnLabel}
                                    </label>
                                    <input
                                      type="text"
                                      dir="ltr"
                                      value={editNameEn}
                                      onChange={(e) =>
                                        setEditNameEn(e.target.value)
                                      }
                                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                      {t.admin.streamUrlLabel}
                                    </label>
                                    <input
                                      type="url"
                                      dir="ltr"
                                      value={editUrl}
                                      onChange={(e) =>
                                        setEditUrl(e.target.value)
                                      }
                                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs font-mono-tech text-[var(--text-primary)]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                      {t.admin.descArLabel}
                                    </label>
                                    <input
                                      type="text"
                                      value={editDescAr}
                                      onChange={(e) =>
                                        setEditDescAr(e.target.value)
                                      }
                                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                      {t.admin.descEnLabel}
                                    </label>
                                    <input
                                      type="text"
                                      dir="ltr"
                                      value={editDescEn}
                                      onChange={(e) =>
                                        setEditDescEn(e.target.value)
                                      }
                                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                      {t.admin.categoryLabel}
                                    </label>
                                    <select
                                      value={editCategory}
                                      onChange={(e) =>
                                        setEditCategory(
                                          e.target.value as StationCategory
                                        )
                                      }
                                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                                    >
                                      {EDITABLE_CATEGORIES.map((cat) => (
                                        <option key={cat} value={cat}>
                                          {t.categories[cat]}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div className="grid grid-cols-3 gap-2">
                                    <div className="col-span-2">
                                      <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                        {t.admin.logoUrlLabel}
                                      </label>
                                      <input
                                        type="url"
                                        dir="ltr"
                                        value={editLogoUrl}
                                        onChange={(e) =>
                                          setEditLogoUrl(e.target.value)
                                        }
                                        className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                        kbps
                                      </label>
                                      <input
                                        type="number"
                                        min={16}
                                        max={1024}
                                        value={editBitrate}
                                        onChange={(e) =>
                                          setEditBitrate(e.target.value)
                                        }
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                                      />
                                    </div>
                                  </div>

                                  {editError && (
                                    <p className="sm:col-span-2 text-xs text-rose-400">
                                      {editError}
                                    </p>
                                  )}

                                  <div className="sm:col-span-2 flex flex-wrap items-center justify-end gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const parsed = parseStreamInput(editUrl);
                                        if (!parsed.valid || !parsed.streamType) {
                                          setEditError(
                                            t.errors[parsed.errorKey ?? 'invalidUrl']
                                          );
                                          return;
                                        }
                                        setEditError(null);
                                        onPreviewStation({
                                          ...st,
                                          nameAr: editNameAr.trim() || st.nameAr,
                                          nameEn: editNameEn.trim() || st.nameEn,
                                          streamType: parsed.streamType,
                                          streamUrl: parsed.streamUrl,
                                          dailymotionId: parsed.dailymotionId,
                                        });
                                      }}
                                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--accent-gold)] cursor-pointer me-auto"
                                    >
                                      <Play className="w-3.5 h-3.5 fill-current" />
                                      <span>{t.admin.testPlay}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingStationId(null)}
                                      className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                                    >
                                      {t.admin.cancelEdit}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveStationEdit(st)}
                                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[var(--accent-gold)] text-[#090d16] text-xs font-bold cursor-pointer"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>{t.admin.saveStationEdit}</span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}

                      {filteredManageStations.length > visibleLimit && (
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleLimit((prev) => prev + 40)
                          }
                          className="w-full py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          {t.admin.loadMoreBtn(
                            filteredManageStations.length - visibleLimit
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: ADD GLOBAL STATION */}
              {activeTab === 'add' && (
                <form
                  onSubmit={handleSubmitAddStation}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 sm:p-5 space-y-4"
                >
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                      {t.admin.addTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      {t.admin.addSubtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                        {t.admin.nameArLabel}
                      </label>
                      <input
                        type="text"
                        value={addNameAr}
                        onChange={(e) => setAddNameAr(e.target.value)}
                        placeholder="مثال: إذاعة القرآن الكريم - القارئ ..."
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                        {t.admin.nameEnLabel}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={addNameEn}
                        onChange={(e) => setAddNameEn(e.target.value)}
                        placeholder="e.g. Quran Radio - Sheikh ..."
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                        {t.admin.streamUrlLabel}
                      </label>
                      <input
                        type="url"
                        dir="ltr"
                        value={addUrl}
                        onChange={(e) => setAddUrl(e.target.value)}
                        placeholder="https://... (MP3, .m3u8, SoundCloud, or Dailymotion)"
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs font-mono-tech text-[var(--text-primary)]"
                      />
                      {addUrl.trim() && (
                        <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                          <span className="text-[var(--text-muted)]">
                            {t.admin.detectedTypeLabel}:
                          </span>
                          {parsedAddUrl.valid && parsedAddUrl.streamType ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                              {t.streamTypes[parsedAddUrl.streamType]}
                            </span>
                          ) : (
                            <span className="text-rose-400">
                              {t.errors[parsedAddUrl.errorKey ?? 'invalidUrl']}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                        {t.admin.descArLabel}
                      </label>
                      <input
                        type="text"
                        value={addDescAr}
                        onChange={(e) => setAddDescAr(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                        {t.admin.descEnLabel}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={addDescEn}
                        onChange={(e) => setAddDescEn(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                        {t.admin.categoryLabel}
                      </label>
                      <select
                        value={addCategory}
                        onChange={(e) =>
                          setAddCategory(e.target.value as StationCategory)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                      >
                        {EDITABLE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {t.categories[cat]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                          {t.admin.logoUrlLabel}
                        </label>
                        <input
                          type="url"
                          dir="ltr"
                          value={addLogoUrl}
                          onChange={(e) => setAddLogoUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                          {t.admin.bitrateLabel}
                        </label>
                        <input
                          type="number"
                          min={16}
                          max={1024}
                          value={addBitrate}
                          onChange={(e) => setAddBitrate(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                        />
                      </div>
                    </div>
                  </div>

                  {addLogoUrl.trim() && (
                    <div className="flex items-center gap-3">
                      <img
                        src={addLogoUrl.trim()}
                        alt="Logo preview"
                        className="w-12 h-12 rounded-xl object-cover border border-[var(--border-subtle)] bg-[var(--bg-app)]"
                      />
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {addLogoUrl.trim()}
                      </span>
                    </div>
                  )}

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addPinOnAdd}
                      onChange={(e) => setAddPinOnAdd(e.target.checked)}
                      className="rounded border-[var(--border-subtle)] accent-[var(--accent-gold)]"
                    />
                    <span>{t.admin.pinOnAddLabel}</span>
                  </label>

                  {addError && (
                    <p className="text-xs font-medium text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                      {addError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleTestAddStation}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent-gold)] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{t.admin.testPlay}</span>
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-gold)] text-[#090d16] text-xs font-extrabold hover:opacity-95 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t.admin.addSubmitBtn}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* TAB 3: REARRANGE & PIN */}
              {activeTab === 'reorder' && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5 space-y-2.5">
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {t.admin.reorderHint}
                    </p>

                    <div className="relative">
                      <Search className="w-4 h-4 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                      <input
                        type="text"
                        value={pinPickerQuery}
                        onChange={(e) => setPinPickerQuery(e.target.value)}
                        placeholder={t.admin.addStationToPinPlaceholder}
                        className="w-full ps-9 pe-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
                      />
                    </div>

                    {pinPickerCandidates.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                        {pinPickerCandidates.map((cand) => (
                          <button
                            key={cand.id}
                            type="button"
                            onClick={() => {
                              updateDraft((prev) => ({
                                ...prev,
                                pinnedOrder: [...prev.pinnedOrder, cand.id],
                              }));
                              setPinPickerQuery('');
                            }}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)]/50 text-xs text-start cursor-pointer"
                          >
                            <span className="truncate font-semibold text-[var(--text-primary)]">
                              {language === 'ar' ? cand.nameAr : cand.nameEn}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-gold)] shrink-0">
                              <Plus className="w-3 h-3" />
                              {t.admin.pinBtn}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {pinnedStations.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center space-y-3">
                      <p className="text-xs text-[var(--text-muted)]">
                        {t.admin.noPinnedEmpty}
                      </p>
                      <button
                        type="button"
                        onClick={handlePinTop10Starter}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-gold-soft)] border border-[var(--accent-gold)]/40 text-xs font-bold text-[var(--accent-gold)] cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" />
                        <span>{t.admin.pinTop10StarterBtn}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {pinnedStations.map((st, idx) => (
                        <div
                          key={st.id}
                          draggable
                          onDragStart={() => setDraggedId(st.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (draggedId && draggedId !== st.id) {
                              updateDraft((prev) => ({
                                ...prev,
                                pinnedOrder: reorderListByDrag(
                                  prev.pinnedOrder,
                                  draggedId,
                                  st.id
                                ),
                              }));
                            }
                            setDraggedId(null);
                          }}
                          onDragEnd={() => setDraggedId(null)}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 transition-colors ${
                            draggedId === st.id
                              ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <GripVertical className="w-4 h-4 text-[var(--text-muted)] shrink-0 cursor-grab" />
                            <span
                              dir="ltr"
                              className="w-8 h-7 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-xs font-mono-tech font-bold text-[var(--accent-gold)] shrink-0"
                            >
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                                {language === 'ar' ? st.nameAr : st.nameEn}
                              </div>
                              <div className="text-[11px] text-[var(--text-muted)]">
                                {t.categories[st.category]} •{' '}
                                {t.streamTypes[st.streamType]}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onPreviewStation(st)}
                              title={t.admin.testPlay}
                              className="p-1.5 rounded-lg bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  pinnedOrder: moveItemInOrder(
                                    prev.pinnedOrder,
                                    st.id,
                                    'top'
                                  ),
                                }))
                              }
                              title={t.admin.moveTop}
                              className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUpToLine className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  pinnedOrder: moveItemInOrder(
                                    prev.pinnedOrder,
                                    st.id,
                                    'up'
                                  ),
                                }))
                              }
                              title={t.admin.moveUp}
                              className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === pinnedStations.length - 1}
                              onClick={() =>
                                updateDraft((prev) => ({
                                  ...prev,
                                  pinnedOrder: moveItemInOrder(
                                    prev.pinnedOrder,
                                    st.id,
                                    'down'
                                  ),
                                }))
                              }
                              title={t.admin.moveDown}
                              className="p-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => togglePinStation(st.id)}
                              title={t.admin.unpinBtn}
                              className="p-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 cursor-pointer"
                            >
                              <PinOff className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: REPORTED BROKEN */}
              {activeTab === 'broken' && (
                <div className="space-y-2">
                  {brokenActiveStations.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-xs text-[var(--text-muted)]">
                      {t.admin.noBrokenEmpty}
                    </div>
                  ) : (
                    brokenActiveStations.map((st) => (
                      <div
                        key={st.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                            <span className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {language === 'ar' ? st.nameAr : st.nameEn}
                            </span>
                          </div>
                          <p
                            dir="ltr"
                            className="text-[11px] font-mono-tech text-[var(--text-muted)] truncate mt-0.5"
                          >
                            {getStationSourceUrlInput(st)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onPreviewStation(st)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--accent-gold-soft)] text-[var(--accent-gold)] text-[11px] font-bold cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>{t.admin.testPlay}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('manage');
                              setManageSearch(st.id);
                              startEditingStation(st);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-semibold text-[var(--text-secondary)] cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{t.admin.editBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleHideOrDeleteStation(st)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-[11px] font-semibold text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>{t.admin.hideBtn}</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB 5: HIDDEN STATIONS */}
              {activeTab === 'hidden' && (
                <div className="space-y-2.5">
                  {hiddenStationsList.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--border-subtle)] p-8 text-center text-xs text-[var(--text-muted)]">
                      {t.admin.noHiddenEmpty}
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((prev) => ({ ...prev, hiddenIds: [] }))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-xs font-bold text-emerald-300 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{t.admin.restoreAllBtn}</span>
                        </button>
                      </div>
                      {hiddenStationsList.map((st) => (
                        <div
                          key={st.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {language === 'ar' ? st.nameAr : st.nameEn}
                            </div>
                            <div className="text-[11px] font-mono-tech text-[var(--text-muted)] truncate">
                              {st.id}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((prev) => ({
                                ...prev,
                                hiddenIds: prev.hiddenIds.filter(
                                  (id) => id !== st.id
                                ),
                              }))
                            }
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-xs font-bold text-emerald-300 cursor-pointer shrink-0"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t.admin.restoreBtn}</span>
                          </button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
