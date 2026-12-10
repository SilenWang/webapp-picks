'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Grid,
  List,
  Sun,
  Moon,
  Monitor,
  Menu,
  X,
  ArrowUpRight,
  Inbox,
  Newspaper,
  Image as ImageIcon,
  Code2,
  MonitorPlay,
  Sparkles,
  FileText,
  Wrench,
  ChevronDown,
  ExternalLink,
  Server,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { WebApp, Locale, Dictionary } from '@/lib/types';

export interface CategoryItem {
  value: string;
  label: { en: string; zh: string };
  icon: string;
}

interface StoreShellProps {
  apps: WebApp[];
  categories: CategoryItem[];
  locale: Locale;
  dict: Dictionary;
}

type ThemePref = 'light' | 'dark' | 'auto';
type ViewMode = 'grid' | 'list';
type Flag = 'all' | 'pwa' | 'self';
type SortKey = 'featured' | 'name' | 'updated';

const CAT_ICONS: Record<string, LucideIcon> = {
  Newspaper,
  Image: ImageIcon,
  Code2,
  MonitorPlay,
  Sparkles,
  FileText,
  Wrench,
};

const UI = {
  zh: {
    brandSub: '精选网页应用',
    search: '搜索应用、标签…',
    searchAria: '搜索应用',
    catalog: '目录',
    sideCredit: '为浏览器与 FydeOS 精选的网页应用集合。',
    about: '关于本站',
    kicker: 'CURATED WEB APPS · FYDEOS',
    heroTitle: '精选网页应用',
    heroDesc:
      '为浏览器与 FydeOS 精选的实用网页应用。无需安装，打开即用，同时标注 PWA 与自托管支持，让每次选择都更简单。',
    statApps: '应用',
    statCats: '分类',
    statPwa: '支持 PWA',
    statSelf: '可自托管',
    all: '全部应用',
    filterAll: '全部',
    filterPwa: 'PWA',
    filterSelf: '自托管',
    filterGroup: '筛选',
    sort: '排序',
    sortFeatured: '精选',
    sortName: '名称',
    sortUpdated: '最近更新',
    resultSuffix: '个应用',
    emptyTitle: '没有找到应用',
    emptyDesc: '换个关键词，或清除筛选条件再试试。',
    emptyClear: '清除筛选',
    footerNote: '精选网页应用集合',
    footerBuilt: '构建于',
    footerPrior: '前期',
    detailNote: '作者点评',
    detailDetails: '详情',
    detailOpen: '打开应用',
    detailSelf: '自托管',
    dDeveloper: '开发者',
    dCategory: '分类',
    dTags: '标签',
    dUpdated: '更新日期',
    dLicense: '许可证',
    dSelfUrl: '自托管地址',
    dDocker: 'Docker 镜像',
    dPwa: 'PWA 支持',
    dSelf: '可自托管',
    yes: '是',
    no: '否',
    themeBtn: '主题',
    themeLight: '浅色',
    themeDark: '深色',
    themeAuto: '跟随系统',
    viewGrid: '切换为网格视图',
    viewList: '切换为列表视图',
    langBtn: 'EN',
    langAria: 'Switch to English',
    menuOpen: '打开分类菜单',
    menuClose: '关闭菜单',
    close: '关闭',
  },
  en: {
    brandSub: 'Curated web apps',
    search: 'Search apps, tags…',
    searchAria: 'Search apps',
    catalog: 'Catalog',
    sideCredit: 'A curated collection of web applications for browsers and FydeOS.',
    about: 'About',
    kicker: 'CURATED WEB APPS · FYDEOS',
    heroTitle: 'Curated web apps',
    heroDesc:
      'Hand-picked web apps for your browser and FydeOS. Nothing to install — open and go. PWA and self-hosting support are marked so every pick is easier.',
    statApps: 'Apps',
    statCats: 'Categories',
    statPwa: 'PWA ready',
    statSelf: 'Self-hostable',
    all: 'All apps',
    filterAll: 'All',
    filterPwa: 'PWA',
    filterSelf: 'Self-hosted',
    filterGroup: 'Filter',
    sort: 'Sort',
    sortFeatured: 'Featured',
    sortName: 'Name',
    sortUpdated: 'Recently updated',
    resultSuffix: 'apps',
    emptyTitle: 'No apps found',
    emptyDesc: 'Try another keyword, or clear the filters.',
    emptyClear: 'Clear filters',
    footerNote: 'A curated collection of web apps',
    footerBuilt: 'Built with',
    footerPrior: 'previously',
    detailNote: "Editor's note",
    detailDetails: 'Details',
    detailOpen: 'Open app',
    detailSelf: 'Self-host',
    dDeveloper: 'Developer',
    dCategory: 'Category',
    dTags: 'Tags',
    dUpdated: 'Updated',
    dLicense: 'License',
    dSelfUrl: 'Self-host URL',
    dDocker: 'Docker image',
    dPwa: 'PWA support',
    dSelf: 'Self-hostable',
    yes: 'Yes',
    no: 'No',
    themeBtn: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeAuto: 'System',
    viewGrid: 'Switch to grid view',
    viewList: 'Switch to list view',
    langBtn: '中',
    langAria: '切换为中文',
    menuOpen: 'Open category menu',
    menuClose: 'Close menu',
    close: 'Close',
  },
} as const;

/**
 * Preferences that only exist in the browser: persisted theme/view plus the
 * filter deep-links carried in the URL. They are read through an external
 * store so the shell can pick them up after hydration without setting state
 * from inside an effect. The server renders the defaults, and React swaps in
 * the client snapshot once mounted.
 */
interface InitialPrefs {
  theme: ThemePref;
  view: ViewMode;
  category: string | null;
  flag: Flag | null;
  query: string | null;
}

const SERVER_PREFS: InitialPrefs = {
  theme: 'auto',
  view: 'grid',
  category: null,
  flag: null,
  query: null,
};

let prefsSnapshot: InitialPrefs | null = null;
/** `location.search` the cached snapshot was read from; a different URL means
 *  the deep-links are stale (soft navigation), so the snapshot is re-read. */
let prefsSnapshotSearch: string | null = null;
const prefsListeners = new Set<() => void>();

function readPrefs(): InitialPrefs {
  let theme: ThemePref = 'auto';
  let view: ViewMode = 'grid';
  try {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'auto') theme = savedTheme;
    const savedView = localStorage.getItem('wp_view');
    if (savedView === 'grid' || savedView === 'list') view = savedView;
  } catch {
    /* storage unavailable */
  }

  const params = new URLSearchParams(window.location.search);
  /* Truthiness, not nullish: `?category=` is an empty deep-link, which the
     previous implementation ignored. */
  const category = params.get('category') || null;
  const flag: Flag | null =
    params.get('pwa') === 'true' ? 'pwa' : params.get('selfhosted') === 'true' ? 'self' : null;
  const query = params.get('search') || null;

  return { theme, view, category, flag, query };
}

function getPrefsSnapshot(): InitialPrefs {
  const search = window.location.search;
  if (!prefsSnapshot || prefsSnapshotSearch !== search) {
    prefsSnapshot = readPrefs();
    prefsSnapshotSearch = search;
  }
  return prefsSnapshot;
}

function getServerPrefsSnapshot(): InitialPrefs {
  return SERVER_PREFS;
}

function subscribePrefs(onChange: () => void): () => void {
  const onStorage = () => {
    prefsSnapshot = null;
    onChange();
  };
  prefsListeners.add(onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    prefsListeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

function updatePrefs(patch: Partial<Pick<InitialPrefs, 'theme' | 'view'>>) {
  prefsSnapshot = { ...getPrefsSnapshot(), ...patch };
  prefsListeners.forEach((listener) => listener());
}

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

function AppIcon({ app, size }: { app: WebApp; size: number }) {
  const [failed, setFailed] = useState(false);
  const initial = (app.name.en.match(/[A-Za-z0-9]/) || ['#'])[0].toUpperCase();
  const hue = hash(app.id) % 360;

  if (failed) {
    return (
      <span
        className="app-icon app-icon-fallback"
        style={{
          width: size,
          height: size,
          background: `hsl(${hue} 46% 92%)`,
          color: `hsl(${hue} 44% 33%)`,
          fontSize: Math.round(size * 0.45),
        }}
        aria-hidden="true"
      >
        {initial}
      </span>
    );
  }

  return (
    <span className="app-icon" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={app.icon}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </span>
  );
}

export function StoreShell({ apps, categories, locale, dict }: StoreShellProps) {
  const router = useRouter();
  const ui = UI[locale];

  /* Persisted theme/view and URL deep-links live in an external store, so the
     server render and the hydrated client agree without a setState effect. */
  const prefs = useSyncExternalStore(subscribePrefs, getPrefsSnapshot, getServerPrefsSnapshot);

  const [categoryOverride, setCategory] = useState<string | null>(null);
  const [flagOverride, setFlag] = useState<Flag | null>(null);
  const [queryOverride, setQuery] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>('featured');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);

  const category = categoryOverride ?? prefs.category ?? 'all';
  const flag = flagOverride ?? prefs.flag ?? 'all';
  const query = queryOverride ?? prefs.query ?? '';
  const view = prefs.view;
  const theme = prefs.theme;

  const detailRef = useRef<HTMLDialogElement | null>(null);
  const aboutRef = useRef<HTMLDialogElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  /* Apply theme to the document root. */
  useEffect(() => {
    const apply = () => {
      const resolved =
        theme === 'auto'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark'
            : 'light'
          : theme;
      document.documentElement.setAttribute('data-theme', resolved);
      document.documentElement.style.colorScheme = resolved;
    };
    apply();
    if (theme !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => apply();
    if (mq.addEventListener) mq.addEventListener('change', handler);
    else if (mq.addListener) mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', handler);
      else if (mq.removeListener) mq.removeListener(handler);
    };
  }, [theme]);

  /* Native dialog open / close. */
  useEffect(() => {
    const d = detailRef.current;
    if (!d) return;
    if (selectedId) {
      if (!d.open) d.showModal();
    } else if (d.open) {
      d.close();
    }
  }, [selectedId]);

  useEffect(() => {
    const d = aboutRef.current;
    if (!d) return;
    if (aboutOpen) {
      if (!d.open) d.showModal();
    } else if (d.open) {
      d.close();
    }
  }, [aboutOpen]);

  /* Keyboard: "/" focuses search, Esc closes the mobile drawer. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/') {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          searchRef.current?.focus();
        }
      }
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = apps.filter((a) => {
      if (category !== 'all' && !a.categories.includes(category)) return false;
      if (flag === 'pwa' && !a.pwaSupported) return false;
      if (flag === 'self' && !a.selfhosted) return false;
      if (q) {
        const hay = `${a.name[locale]} ${a.description[locale]} ${a.tags.join(' ')} ${a.developer}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sort === 'name') {
      list.sort((a, b) => a.name[locale].localeCompare(b.name[locale], locale === 'zh' ? 'zh-Hans-CN' : 'en'));
    } else if (sort === 'updated') {
      list.sort((a, b) => String(b.lastUpdated).localeCompare(String(a.lastUpdated)));
    }
    return list;
  }, [apps, category, flag, query, sort, locale]);

  const pwaCount = useMemo(() => apps.filter((a) => a.pwaSupported).length, [apps]);
  const selfCount = useMemo(() => apps.filter((a) => a.selfhosted).length, [apps]);

  const selectedApp = selectedId ? apps.find((a) => a.id === selectedId) ?? null : null;

  const categoryLabel = (value: string): string => {
    if (value === 'all') return ui.all;
    const c = categories.find((x) => x.value === value);
    return c ? c.label[locale] : value;
  };

  const categoryList = [
    { value: 'all', label: ui.all, icon: 'Grid', count: apps.length },
    ...categories.map((c) => ({
      value: c.value,
      label: c.label[locale],
      icon: c.icon,
      count: apps.filter((a) => a.categories.includes(c.value)).length,
    })),
  ];

  const selectedCatLabels = selectedApp
    ? selectedApp.categories
        .map((cid) => categories.find((c) => c.value === cid)?.label[locale] || cid)
        .join(' · ')
    : '';

  const selectedReview =
    selectedApp && selectedApp.review ? selectedApp.review[locale] : '';

  const handleDetailClose = () => {
    setSelectedId(null);
    const trigger = lastTriggerRef.current;
    if (trigger && document.contains(trigger)) trigger.focus();
  };

  const openDetail = (app: WebApp, el: HTMLElement) => {
    lastTriggerRef.current = el;
    setSelectedId(app.id);
  };

  const cycleTheme = () => {
    const next: ThemePref = theme === 'light' ? 'dark' : theme === 'dark' ? 'auto' : 'light';
    updatePrefs({ theme: next });
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* ignore */
    }
  };

  const toggleView = () => {
    const next: ViewMode = view === 'grid' ? 'list' : 'grid';
    updatePrefs({ view: next });
    try {
      localStorage.setItem('wp_view', next);
    } catch {
      /* ignore */
    }
  };

  const switchLang = () => {
    router.push(`/${locale === 'zh' ? 'en' : 'zh'}`);
  };

  const clearFilters = () => {
    setCategory('all');
    setFlag('all');
    setQuery('');
    setSort('featured');
  };

  const themeIcon =
    theme === 'light' ? <Sun size={18} strokeWidth={1.8} /> : theme === 'dark' ? <Moon size={18} strokeWidth={1.8} /> : <Monitor size={18} strokeWidth={1.8} />;
  const themeLabel = `${ui.themeBtn}: ${theme === 'light' ? ui.themeLight : theme === 'dark' ? ui.themeDark : ui.themeAuto}`;

  const metaRows: Array<{ key: string; label: string; value: ReactNode }> = [];
  if (selectedApp) {
    metaRows.push({ key: 'dev', label: ui.dDeveloper, value: selectedApp.developer });
    metaRows.push({ key: 'cat', label: ui.dCategory, value: selectedCatLabels });
    if (selectedApp.tags.length) {
      metaRows.push({
        key: 'tags',
        label: ui.dTags,
        value: selectedApp.tags.map((tag) => (
          <span className="tagchip" key={tag}>
            {tag}
          </span>
        )),
      });
    }
    if (selectedApp.lastUpdated) metaRows.push({ key: 'updated', label: ui.dUpdated, value: selectedApp.lastUpdated });
    if (selectedApp.license) metaRows.push({ key: 'license', label: ui.dLicense, value: selectedApp.license });
    metaRows.push({ key: 'pwa', label: ui.dPwa, value: selectedApp.pwaSupported ? ui.yes : ui.no });
    metaRows.push({ key: 'self', label: ui.dSelf, value: selectedApp.selfhosted ? ui.yes : ui.no });
    if (selectedApp.selfhostUrl) {
      metaRows.push({
        key: 'selfurl',
        label: ui.dSelfUrl,
        value: (
          <a href={selectedApp.selfhostUrl} target="_blank" rel="noopener noreferrer">
            {selectedApp.selfhostUrl}
          </a>
        ),
      });
    }
    if (selectedApp.dockerImage) {
      metaRows.push({
        key: 'docker',
        label: ui.dDocker,
        value: <span className="mono">{selectedApp.dockerImage}</span>,
      });
    }
  }

  return (
    <>
      <a className="skip" href="#main">
        {locale === 'zh' ? '跳到主要内容' : 'Skip to main content'}
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <Link className="brand" href={`/${locale}`} aria-label="Webapp Picks">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="brand-logo" src="/icons/icon.svg" alt="" width={30} height={30} />
            <span className="brand-text">
              <span className="brand-name">Webapp Picks</span>
              <span className="brand-sub">{ui.brandSub}</span>
            </span>
          </Link>

          <div className="search">
            <span className="search-icon" aria-hidden="true">
              <Search size={16} strokeWidth={1.8} />
            </span>
            <label className="sr-only" htmlFor="search">
              {ui.searchAria}
            </label>
            <input
              id="search"
              ref={searchRef}
              type="search"
              autoComplete="off"
              spellCheck={false}
              placeholder={ui.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <span className="search-kbd" aria-hidden="true">
              /
            </span>
          </div>

          <div className="actions">
            <button
              type="button"
              className="icon-btn view-btn"
              onClick={toggleView}
              aria-label={view === 'grid' ? ui.viewList : ui.viewGrid}
              title={view === 'grid' ? ui.viewList : ui.viewGrid}
            >
              {view === 'grid' ? <List size={18} strokeWidth={1.8} /> : <Grid size={18} strokeWidth={1.8} />}
            </button>
            <button type="button" className="icon-btn" onClick={cycleTheme} aria-label={themeLabel} title={themeLabel}>
              {themeIcon}
            </button>
            <button
              type="button"
              className="icon-btn lang-btn"
              onClick={switchLang}
              aria-label={ui.langAria}
              title={locale === 'zh' ? 'English' : '中文'}
            >
              {ui.langBtn}
            </button>
            <button
              type="button"
              className="icon-btn menu-btn"
              onClick={() => setSidebarOpen((o) => !o)}
              aria-expanded={sidebarOpen}
              aria-controls="sidebar"
              aria-label={sidebarOpen ? ui.menuClose : ui.menuOpen}
            >
              {sidebarOpen ? <X size={18} strokeWidth={1.9} /> : <Menu size={18} strokeWidth={1.9} />}
            </button>
          </div>
        </div>
      </header>

      <div className="layout">
        <aside id="sidebar" className={sidebarOpen ? 'sidebar open' : 'sidebar'} aria-label={ui.catalog}>
          <div className="side-head">
            <span className="mono-label">{ui.catalog}</span>
            <button type="button" className="side-close" onClick={() => setSidebarOpen(false)} aria-label={ui.close}>
              <X size={16} strokeWidth={2} />
            </button>
          </div>
          <nav className="cats">
            {categoryList.map((item) => {
              const Icon = item.value === 'all' ? Grid : CAT_ICONS[item.icon] || Wrench;
              return (
                <button
                  key={item.value}
                  type="button"
                  className="cat"
                  aria-pressed={category === item.value}
                  onClick={() => {
                    setCategory(item.value);
                    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
                      setSidebarOpen(false);
                    }
                  }}
                >
                  <span className="cat-icon">
                    <Icon size={17} strokeWidth={1.7} />
                  </span>
                  <span className="cat-label">{item.label}</span>
                  <span className="cat-count">{item.count}</span>
                </button>
              );
            })}
          </nav>
          <div className="side-foot">
            <div className="side-credit">{ui.sideCredit}</div>
            <p style={{ margin: '10px 0 0' }}>
              <button type="button" className="side-about" onClick={() => setAboutOpen(true)}>
                {ui.about}
              </button>
            </p>
          </div>
        </aside>
        <div
          className={sidebarOpen ? 'scrim show' : 'scrim'}
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />

        <main className="main" id="main">
          <section className="hero">
            <span className="mono-label">{ui.kicker}</span>
            <h1 className="hero-title">{ui.heroTitle}</h1>
            <p className="hero-desc">{ui.heroDesc}</p>
            <div className="stats">
              <div className="stat">
                <b>{apps.length}</b>
                <span>{ui.statApps}</span>
              </div>
              <div className="stat">
                <b>{categories.length}</b>
                <span>{ui.statCats}</span>
              </div>
              <div className="stat">
                <b>{pwaCount}</b>
                <span>{ui.statPwa}</span>
              </div>
              <div className="stat">
                <b>{selfCount}</b>
                <span>{ui.statSelf}</span>
              </div>
            </div>
          </section>

          <div className="toolbar">
            <div className="toolbar-left">
              <h2 className="result-title">{categoryLabel(category)}</h2>
              <span className="result-count">
                {filtered.length} {ui.resultSuffix}
              </span>
            </div>
            <div className="toolbar-right">
              <div className="segmented" role="group" aria-label={ui.filterGroup}>
                {(['all', 'pwa', 'self'] as const).map((f) => (
                  <button key={f} type="button" aria-pressed={flag === f} onClick={() => setFlag(f)}>
                    {f === 'all' ? ui.filterAll : f === 'pwa' ? ui.filterPwa : ui.filterSelf}
                  </button>
                ))}
              </div>
              <span className="sortwrap">
                <label className="sr-only" htmlFor="sort">
                  {ui.sort}
                </label>
                <select
                  id="sort"
                  className="sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                >
                  <option value="featured">{ui.sortFeatured}</option>
                  <option value="name">{ui.sortName}</option>
                  <option value="updated">{ui.sortUpdated}</option>
                </select>
                <span className="sortwrap-chevron" aria-hidden="true">
                  <ChevronDown size={14} strokeWidth={1.9} />
                </span>
              </span>
            </div>
          </div>

          <div className={`apps ${view}`}>
            {filtered.map((app) => {
              const cats = app.categories
                .map((cid) => categories.find((c) => c.value === cid)?.label[locale] || cid)
                .join(' · ');
              return (
                <button
                  key={app.id}
                  type="button"
                  className="card"
                  onClick={(e) => openDetail(app, e.currentTarget)}
                >
                  <span className="c-main">
                    <AppIcon app={app} size={44} />
                    <span className="c-body">
                      <span className="c-title">
                        <span className="app-name" title={app.name[locale]}>
                          {app.name[locale]}
                        </span>
                        <span className="app-cat">{cats}</span>
                      </span>
                      <span className="app-desc">{app.description[locale]}</span>
                    </span>
                  </span>
                  <span className="c-meta">
                    <span className="badges">
                      {app.pwaSupported && (
                        <span className="badge badge-pwa">
                          <span className="dot" />
                          {ui.filterPwa}
                        </span>
                      )}
                      {app.selfhosted && (
                        <span className="badge badge-self">
                          <span className="dot" />
                          {ui.filterSelf}
                        </span>
                      )}
                    </span>
                    <span className="app-dev" title={app.developer}>
                      {app.developer}
                    </span>
                    <span className="c-arrow" aria-hidden="true">
                      <ArrowUpRight size={16} strokeWidth={1.9} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="empty">
              <span className="empty-icon">
                <Inbox size={34} strokeWidth={1.5} />
              </span>
              <h3>{ui.emptyTitle}</h3>
              <p>{ui.emptyDesc}</p>
              <button type="button" className="btn btn-ghost" onClick={clearFilters}>
                {ui.emptyClear}
              </button>
            </div>
          )}

          <footer className="footer">
            <span className="f-left">
              <span className="f-dot" aria-hidden="true" />
              <span>{ui.footerNote}</span>
            </span>
            <span className="f-stack">
              {ui.footerBuilt} <span>opendesign + ds</span>
              {' · '}
              <span>
                {ui.footerPrior}{' '}
                <a href="https://opencode.ai/" target="_blank" rel="noopener noreferrer">
                  opencode
                </a>
                {' + '}
                <a href="https://www.minimaxi.com/" target="_blank" rel="noopener noreferrer">
                  minimax
                </a>
              </span>
            </span>
          </footer>
        </main>
      </div>

      <dialog
        ref={detailRef}
        className="detail"
        aria-labelledby="dName"
        onClose={handleDetailClose}
        onClick={(e) => {
          if (e.target === e.currentTarget) detailRef.current?.close();
        }}
      >
        {selectedApp && (
          <div className="dialog-scroll">
            <button type="button" className="dialog-close" onClick={() => setSelectedId(null)} aria-label={ui.close}>
              <X size={18} strokeWidth={1.9} />
            </button>
            <div className="detail-head">
              <AppIcon app={selectedApp} size={66} />
              <div className="detail-title">
                <span className="mono-label">{selectedCatLabels}</span>
                <h2 id="dName">{selectedApp.name[locale]}</h2>
                <p>{selectedApp.description[locale]}</p>
                <div className="detail-badges">
                  {selectedApp.pwaSupported && (
                    <span className="badge badge-pwa">
                      <span className="dot" />
                      {ui.filterPwa}
                    </span>
                  )}
                  {selectedApp.selfhosted && (
                    <span className="badge badge-self">
                      <span className="dot" />
                      {ui.filterSelf}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="detail-actions">
              <a className="btn btn-primary" href={selectedApp.url} target="_blank" rel="noopener noreferrer">
                {ui.detailOpen}
                <ExternalLink size={15} strokeWidth={1.9} />
              </a>
              {selectedApp.selfhosted && selectedApp.selfhostUrl && (
                <a className="btn btn-ghost" href={selectedApp.selfhostUrl} target="_blank" rel="noopener noreferrer">
                  <Server size={15} strokeWidth={1.9} />
                  {ui.detailSelf}
                </a>
              )}
            </div>

            {selectedReview && (
              <section className="detail-review">
                <span className="mono-label">{ui.detailNote}</span>
                <p>{selectedReview}</p>
              </section>
            )}

            <section className="detail-details">
              <h3 className="mono-label">{ui.detailDetails}</h3>
              <dl style={{ margin: '8px 0 0' }}>
                {metaRows.map((row) => (
                  <div className="mrow" key={row.key}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        )}
      </dialog>

      <dialog
        ref={aboutRef}
        className="about"
        aria-labelledby="aboutTitle"
        onClose={() => setAboutOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) aboutRef.current?.close();
        }}
      >
        <div className="dialog-scroll about-body">
          <button type="button" className="dialog-close" onClick={() => setAboutOpen(false)} aria-label={ui.close}>
            <X size={18} strokeWidth={1.9} />
          </button>
          <h2 id="aboutTitle" className="mono-label" style={{ marginTop: 6 }}>
            {dict.about?.title ?? ui.about}
          </h2>
          <h2 className="mono-label">{dict.about?.origin}</h2>
          <p>{dict.about?.originContent}</p>
          <h2 className="mono-label">{dict.about?.criteria}</h2>
          <p>{dict.about?.criteriaContent}</p>
        </div>
      </dialog>
    </>
  );
}
