/**
 * Browser half of dsh-browser — a bookmark strip with a large inline browser.
 *
 * Layout (mirrors the reference plugin):
 *   ┌──────────────────────────────────────────────┐
 *   │ [G] GitHub  [B] 哔哩哔哩  …            + ⚙ ✕ │  44px bookmark strip
 *   ├──────────────────────────────────────────────┤
 *   │ ‹ › ⟳ [address]  桌面  ×                     │  34px page controls
 *   ├──────────────────────────────────────────────┤
 *   │                                              │
 *   │                <webview>                     │  the rest of the panel
 *   │                                              │
 *   └──────────────────────────────────────────────┘
 *
 * Each bookmark carries its own device mode; the guest applies a desktop or a
 * mobile user agent for it, and the toolbar can flip the mode live.
 *
 * The guest is one Electron <webview> acquired from the official
 * `dshDesktop.browser` bridge. It does not live inside the panel: a module-level
 * lane appends it to a fixed layer that tracks the panel's placeholder box, so
 * selecting another panel only hides the layer. The page keeps its scroll
 * position, form state and playback instead of being destroyed and reloaded.
 */
window.__ModuleLoader__.load({
  id: '@wagq/dsh-browser',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const PANEL_ID = 'dsh-bookmark-bar';
    const STORAGE_KEY = 'dsh-bookmark-bar:v1';
    const NS = 'dshBookmarkBar';
    const GUEST_ACCOUNT = 'dsh-bookmark-bar';
    const STYLE_KEY = 'dsh-bookmark-bar/css';
    const DOCK_ID = 'dsh-bookmark-dock';
    const DOCK_STATE_KEY = 'dsh-bookmark-bar:dock';
    const DOCK_COLLAPSED_KEY = 'dsh-bookmark-bar:dock-collapsed';
    const DOCK_SIZE_KEY = 'dsh-bookmark-bar:dock-size';
    const DOCK_MIN_SIZE = 24;
    const DOCK_COMPACT_THRESHOLD = 72;
    const DOCK_MAX_HEIGHT = 720;
    const ZOOM_LEVELS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
    const SHORTCUTS_KEY = 'dsh-bookmark-bar:shortcuts';
    const SHORTCUT_ACTIONS = ['zoomOut', 'zoomIn', 'zoomReset', 'collapse'];
    const DEFAULT_SHORTCUTS = {
      zoomOut: { code: 'Minus', mod: true, alt: false, shift: false },
      zoomIn: { code: 'Equal', mod: true, alt: false, shift: false },
      zoomReset: { code: 'Digit0', mod: true, alt: false, shift: false },
      collapse: { code: 'KeyB', mod: true, alt: false, shift: true },
    };

    const DESKTOP_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
    const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

    const DICTIONARY = {
      zh: {
        panel: '书签导航',
        idleTitle: '从上方挑一个书签',
        idleHint: '点书签会在这个面板里打开网页；每个书签可以单独选桌面或移动端 UA。',
        open: '打开',
        settings: '设置',
        bookmarksTab: '书签',
        shortcutsTab: '快捷键',
        shortcutEntry: '快捷键设置',
        shortcutsIntro: '点击右侧的组合键即可重新录制。',
        shortcutsHint: '至少包含 Ctrl、⌘ 或 Alt 中的一个修饰键（Ctrl 与 ⌘ 视为同一主修饰键），Shift 可搭配使用；录制时按 Esc 取消。',
        shortcutRecording: '请按下组合键…',
        shortcutRecordingFor: '正在设置「{action}」的快捷键，按下新的组合键，按 Esc 取消。',
        shortcutNeedsModifier: '快捷键至少需要包含 Ctrl、⌘ 或 Alt。',
        shortcutConflict: '该组合键已用于「{action}」，请换一个。',
        shortcutEdit: '修改「{label}」的快捷键，当前为 {shortcut}',
        zoomOutDesc: '缩小内嵌网页',
        zoomInDesc: '放大内嵌网页',
        zoomResetDesc: '将网页缩放恢复为 100%',
        collapseDesc: '将书签窗口收起为侧边栏一行',
        withShortcut: '{label}（{shortcut}）',
        minimize: '缩小到工作台',
        dockTitle: '书签导航',
        dockIdle: '还没有打开网页，点击左侧「书签导航」返回完整面板。',
        collapse: '收起',
        activate: '激活',
        dockResize: '拖动边缘调整大小',
        closePanel: '关闭书签导航',
        back: '后退',
        forward: '前进',
        reload: '刷新',
        closePage: '关闭网页',
        device: '设备',
        desktop: '桌面',
        mobile: '移动',
        switchDevice: '切换桌面/移动 UA',
        zoom: '页面缩放',
        zoomIn: '放大',
        zoomOut: '缩小',
        zoomReset: '重置',
        addressPlaceholder: '输入网址后回车',
        namePlaceholder: '站点名称',
        urlPlaceholder: 'https://example.com',
        bookmarkName: '名称',
        bookmarkUrl: '网址',
        cancel: '取消',
        add: '添加',
        delete: '删除',
        resetDefaults: '恢复默认',
        applyClose: '应用并关闭',
        close: '关闭',
        emptyBookmarks: '还没有书签，在下面添加一个。',
        emptyHint: '标签只用来给书签上色，不改动分组顺序。',
        requiredName: '请填写名称',
        requiredUrl: '请填写网址',
        invalidUrl: '第 {n} 条书签的网址需以 http:// 或 https:// 开头',
        missingField: '第 {n} 条书签缺少名称或网址',
        storageError: '保存失败，浏览器存储可能不可用。',
        browserUnavailable: '当前客户端不支持内嵌浏览器（需要 DSH 桌面端）。',
        webviewError: '页面加载失败：{error}',
        webviewTimeout: '内嵌浏览器没有响应，请重试。',
        webviewCrashed: '内嵌网页进程已退出，请重试。',
        retry: '重试',
        saved: '已保存',
      },
      en: {
        panel: 'Bookmarks',
        idleTitle: 'Pick a bookmark above',
        idleHint: 'A bookmark opens in this panel. Each one keeps its own desktop or mobile user agent.',
        open: 'Open',
        settings: 'Settings',
        bookmarksTab: 'Bookmarks',
        shortcutsTab: 'Shortcuts',
        shortcutEntry: 'Keyboard shortcuts',
        shortcutsIntro: 'Click a shortcut on the right to record a new one.',
        shortcutsHint: 'Use Ctrl, ⌘ or Alt as the main modifier (Ctrl and ⌘ are treated as the same primary modifier), optionally with Shift. Press Esc while recording to cancel.',
        shortcutRecording: 'Press keys…',
        shortcutRecordingFor: 'Recording “{action}”. Press the new key combination, or Esc to cancel.',
        shortcutNeedsModifier: 'A shortcut needs Ctrl, ⌘ or Alt.',
        shortcutConflict: 'That shortcut is already used by “{action}”. Try another.',
        shortcutEdit: 'Change the shortcut for {label}. Current shortcut: {shortcut}',
        zoomOutDesc: 'Make the embedded page smaller',
        zoomInDesc: 'Make the embedded page larger',
        zoomResetDesc: 'Return the page zoom to 100%',
        collapseDesc: 'Collapse the bookmark window into a single sidebar row',
        withShortcut: '{label} ({shortcut})',
        minimize: 'Minimize to workbench',
        dockTitle: 'Bookmarks',
        dockIdle: 'No page is open yet. Click Bookmarks in the sidebar to reopen the full panel.',
        collapse: 'Collapse',
        activate: 'Activate',
        dockResize: 'Drag an edge to resize',
        closePanel: 'Close bookmarks',
        back: 'Back',
        forward: 'Forward',
        reload: 'Reload',
        closePage: 'Close page',
        device: 'Device',
        desktop: 'Desktop',
        mobile: 'Mobile',
        switchDevice: 'Switch desktop/mobile UA',
        zoom: 'Page zoom',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        zoomReset: 'Reset',
        addressPlaceholder: 'Type a URL and press Enter',
        namePlaceholder: 'Site name',
        urlPlaceholder: 'https://example.com',
        bookmarkName: 'Name',
        bookmarkUrl: 'URL',
        cancel: 'Cancel',
        add: 'Add',
        delete: 'Delete',
        resetDefaults: 'Restore defaults',
        applyClose: 'Apply and close',
        close: 'Close',
        emptyBookmarks: 'No bookmarks yet. Add one below.',
        emptyHint: 'Tags only tint the glyph; they no longer group the strip.',
        requiredName: 'Enter a name',
        requiredUrl: 'Enter a URL',
        invalidUrl: 'Row {n} needs a URL starting with http:// or https://',
        missingField: 'Row {n} is missing a name or URL',
        storageError: 'Saving failed. Browser storage may be unavailable.',
        browserUnavailable: 'Inline browsing needs the DSH desktop client.',
        webviewError: 'Page failed to load: {error}',
        webviewTimeout: 'The inline browser did not respond. Try again.',
        webviewCrashed: 'The page process exited. Try again.',
        retry: 'Retry',
        saved: 'Saved',
      },
    };

    const localeIsZh = value => /^zh/i.test(String(value || ''));
    let dictionaryLocale = localeIsZh(typeof navigator !== 'undefined' && navigator.language) ? 'zh' : 'en';
    let boundTranslate = null;
    const t = (key, vars = {}) => {
      let template;
      if (boundTranslate) template = boundTranslate(key);
      else template = (DICTIONARY[dictionaryLocale] || DICTIONARY.en)[key] ?? DICTIONARY.en[key] ?? key;
      return String(template ?? key).replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
    };

    const MODIFIER_CODES = new Set([
      'ControlLeft', 'ControlRight', 'ShiftLeft', 'ShiftRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight',
      'OSLeft', 'OSRight', 'CapsLock', 'NumLock', 'ScrollLock', 'Fn', 'FnLock',
    ]);
    const KEY_LABELS = {
      Minus: '-', Equal: '+', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
      Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backquote: '`',
      Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert',
      Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown',
      ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
      NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDivide: 'Num /', NumpadDecimal: 'Num .',
      NumpadEnter: 'Num Enter', NumpadEqual: 'Num =',
    };
    const isMacPlatform = () => {
      try { return /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || ''); }
      catch (error) { return false; }
    };
    const cloneShortcuts = source => {
      const result = {};
      for (const action of SHORTCUT_ACTIONS) result[action] = { ...(source?.[action] || DEFAULT_SHORTCUTS[action]) };
      return result;
    };
    const KEY_ALIASES = { NumpadAdd: 'Equal', NumpadSubtract: 'Minus', Numpad0: 'Digit0' };
    const normalizeShortcut = value => {
      if (!value || typeof value !== 'object' || typeof value.code !== 'string' || !value.code) return null;
      if (MODIFIER_CODES.has(value.code) || value.code === 'Escape') return null;
      const code = KEY_ALIASES[value.code] || value.code;
      const mod = value.mod === true;
      const alt = value.alt === true;
      if (!mod && !alt) return null;
      return {
        code,
        mod,
        alt,
        shift: (code === 'Equal' || code === 'Minus') && mod && !alt ? false : value.shift === true,
      };
    };
    const sameShortcut = (one, other) => !!one && !!other
      && one.code === other.code && one.mod === other.mod && one.alt === other.alt && one.shift === other.shift;
    const shortcutFromKeyboard = event => {
      if (!event || MODIFIER_CODES.has(event.code)) return null;
      const candidate = normalizeShortcut({
        code: event.code,
        mod: !!(event.ctrlKey || event.metaKey),
        alt: !!event.altKey,
        shift: !!event.shiftKey,
      });
      return candidate;
    };
    const shortcutFromInput = input => {
      if (!input || input.type !== 'keyDown' || !input.code) return null;
      return normalizeShortcut({
        code: input.code,
        mod: !!(input.control || input.meta),
        alt: !!input.alt,
        shift: !!input.shift,
      });
    };
    const shortcutFor = (shortcuts, candidate) => {
      if (!candidate) return '';
      return SHORTCUT_ACTIONS.find(action => sameShortcut(shortcuts[action], candidate)) || '';
    };
    const keyLabel = code => {
      if (KEY_LABELS[code]) return KEY_LABELS[code];
      if (/^Key[A-Z]$/.test(code)) return code.slice(3);
      if (/^Digit[0-9]$/.test(code)) return code.slice(5);
      if (/^Numpad[0-9]$/.test(code)) return `Num ${code.slice(6)}`;
      return code;
    };
    const formatShortcut = shortcut => {
      if (!shortcut) return '';
      const mac = isMacPlatform();
      const parts = [];
      if (shortcut.mod) parts.push(mac ? '⌘' : 'Ctrl');
      if (shortcut.alt) parts.push(mac ? '⌥' : 'Alt');
      if (shortcut.shift) parts.push(mac ? '⇧' : 'Shift');
      parts.push(keyLabel(shortcut.code));
      return parts.join(' + ');
    };
    const loadShortcuts = () => {
      const loaded = cloneShortcuts(DEFAULT_SHORTCUTS);
      try {
        const raw = window.localStorage?.getItem(SHORTCUTS_KEY);
        if (!raw) return loaded;
        const stored = JSON.parse(raw);
        if (!stored || typeof stored !== 'object') return loaded;
        for (const action of SHORTCUT_ACTIONS) {
          const normalized = normalizeShortcut(stored[action]);
          if (normalized) loaded[action] = normalized;
        }
      } catch (error) { console.warn('[dsh-bookmark-bar] shortcut load failed', error); }
      return loaded;
    };
    let shortcutsData = loadShortcuts();
    const shortcutListeners = new Set();
    const shortcutStore = {
      subscribe(listener) { shortcutListeners.add(listener); return () => shortcutListeners.delete(listener); },
      getSnapshot() { return shortcutsData; },
      replace(next) {
        const normalized = {};
        for (const action of SHORTCUT_ACTIONS) normalized[action] = normalizeShortcut(next?.[action]) || { ...DEFAULT_SHORTCUTS[action] };
        shortcutsData = normalized;
        let saved = true;
        try { window.localStorage?.setItem(SHORTCUTS_KEY, JSON.stringify(shortcutsData)); }
        catch (error) { saved = false; console.warn('[dsh-bookmark-bar] shortcut persist failed', error); }
        for (const listener of [...shortcutListeners]) { try { listener(); } catch (error) { console.error(error); } }
        return saved;
      },
    };
    function useShortcuts() { return React.useSyncExternalStore(shortcutStore.subscribe, shortcutStore.getSnapshot, shortcutStore.getSnapshot); }
    const applyZoomShortcut = (lane, action) => {
      if (action === 'zoomIn') lane.zoomIn();
      else if (action === 'zoomOut') lane.zoomOut();
      else if (action === 'zoomReset') lane.resetZoom();
    };
    const currentShortcuts = () => shortcutStore.getSnapshot();
    const shortcutLabel = action => t(action);
    const withShortcut = (action, shortcuts = currentShortcuts(), label = shortcutLabel(action)) => t('withShortcut', {
      label,
      shortcut: formatShortcut(shortcuts[action]),
    });
    const matchesShortcutEvent = (shortcuts, event) => {
      if (!shortcuts || !event) return '';
      const candidate = normalizeShortcut({
        code: event.code,
        mod: !!(event.ctrlKey || event.metaKey),
        alt: !!event.altKey,
        shift: !!event.shiftKey,
      });
      return shortcutFor(shortcuts, candidate);
    };
    const runShortcut = (lane, dock, action) => {
      if (!action) return false;
      if (action === 'collapse') return !!dock?.collapseShortcut?.();
      if (!lane.getEntry?.()) return false;
      applyZoomShortcut(lane, action);
      return true;
    };

    const normalizeUrl = value => {
      const text = String(value || '').trim();
      if (!text) return '';
      return /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
    };
    const isHttpUrl = value => /^https?:\/\/\S+$/i.test(String(value || '').trim());
    const normalizeDevice = value => (value === 'mobile' ? 'mobile' : 'desktop');

    // ---------- data ----------
    const DEFAULT_TAGS = [
      { id: 'work', name: '工作', color: '#4f8cff' },
      { id: 'dev', name: '开发', color: '#29a37a' },
      { id: 'study', name: '学习', color: '#c07a2d' },
    ];
    const DEFAULT_BOOKMARKS = [
      { id: 'bm-github', name: 'GitHub', url: 'https://github.com/', device: 'desktop', tags: ['dev'] },
      { id: 'bm-bilibili', name: '哔哩哔哩', url: 'https://m.bilibili.com/', device: 'mobile', tags: [] },
    ];

    function normalizeData(value) {
      const tags = [];
      const bookmarks = [];
      if (value && Array.isArray(value.tags)) {
        for (const item of value.tags) {
          if (!item || typeof item !== 'object') continue;
          const id = typeof item.id === 'string' && item.id ? item.id : null;
          const name = typeof item.name === 'string' ? item.name.trim() : '';
          if (!id || !name) continue;
          tags.push({ id, name, color: typeof item.color === 'string' && /^#[0-9a-f]{6}$/i.test(item.color) ? item.color : '#6b7280' });
        }
      }
      if (value && Array.isArray(value.bookmarks)) {
        const known = new Set(tags.map(tag => tag.id));
        for (const item of value.bookmarks) {
          if (!item || typeof item !== 'object') continue;
          const id = typeof item.id === 'string' && item.id ? item.id : null;
          const name = typeof item.name === 'string' ? item.name.trim() : '';
          const url = normalizeUrl(item.url);
          if (!id || !name || !isHttpUrl(url)) continue;
          bookmarks.push({
            id, name, url,
            device: normalizeDevice(item.device),
            tags: Array.isArray(item.tags) ? [...new Set(item.tags.filter(x => known.has(x)))] : [],
          });
        }
      }
      return { tags, bookmarks };
    }
    function loadData() {
      try {
        const raw = window.localStorage?.getItem(STORAGE_KEY);
        return raw ? normalizeData(JSON.parse(raw)) : normalizeData({
          tags: DEFAULT_TAGS,
          bookmarks: DEFAULT_BOOKMARKS,
        });
      } catch (error) {
        console.warn('[dsh-bookmark-bar] load failed', error);
        return normalizeData({ tags: DEFAULT_TAGS, bookmarks: DEFAULT_BOOKMARKS });
      }
    }
    let data = loadData();
    const listeners = new Set();
    let notice = '';
    function persist() {
      try { window.localStorage?.setItem(STORAGE_KEY, JSON.stringify({ version: 2, tags: data.tags, bookmarks: data.bookmarks })); return true; }
      catch (error) { console.warn('[dsh-bookmark-bar] persist failed', error); notice = t('storageError'); return false; }
    }
    function notify() { for (const listener of listeners) { try { listener(); } catch (error) { console.error(error); } } }
    const newId = prefix => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const store = {
      subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
      getSnapshot() { return data; },
      getNotice() { return notice; },
      clearNotice() { notice = ''; notify(); },
      replaceBookmarks(bookmarks) {
        data = { ...data, bookmarks: bookmarks.map(item => ({
          id: item.id || newId('bm'),
          name: String(item.name || '').trim(),
          url: normalizeUrl(item.url),
          device: normalizeDevice(item.device),
          tags: Array.isArray(item.tags) ? item.tags.filter(id => data.tags.some(tag => tag.id === id)) : [],
        })) };
        persist(); notify();
      },
      updateDevice(id, device) {
        if (!id) return;
        data = { ...data, bookmarks: data.bookmarks.map(item => item.id === id ? { ...item, device: normalizeDevice(device) } : item) };
        persist(); notify();
      },
    };
    function useData() { return React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot); }
    function defaults() { return normalizeData({ tags: DEFAULT_TAGS, bookmarks: DEFAULT_BOOKMARKS }); }

    // The panel is a `main` slot occupant: selecting another panel unmounts it
    // and Electron destroys the guest with it. Remember the page that was open
    // so switching panels (or refreshing) brings it back instead of closing it.
    const SESSION_KEY = 'dsh-bookmark-bar:last';
    function readSession() {
      try {
        const raw = window.sessionStorage?.getItem(SESSION_KEY);
        if (!raw) return null;
        const value = JSON.parse(raw);
        const url = normalizeUrl(value?.url);
        if (!isHttpUrl(url)) return null;
        return {
          id: typeof value.id === 'string' ? value.id : '',
          name: String(value.name || ''),
          url,
          device: normalizeDevice(value.device),
          tags: [],
        };
      } catch (error) {
        return null;
      }
    }
    function writeSession(value) {
      try {
        if (!value) { window.sessionStorage?.removeItem(SESSION_KEY); return; }
        const url = normalizeUrl(value.url);
        if (!isHttpUrl(url)) return;
        window.sessionStorage?.setItem(SESSION_KEY, JSON.stringify({
          id: value.id || '',
          name: value.name || '',
          url,
          device: normalizeDevice(value.device),
        }));
      } catch (error) {}
    }
    const FALLBACK_COLORS = ['#4f8cff', '#29a37a', '#c07a2d', '#b45c9a', '#7c6cf0', '#3a8fb7'];
    function glyphColor(bookmark, tagById) {
      const tag = bookmark.tags.map(id => tagById.get(id)).find(Boolean);
      if (tag) return tag.color;
      const host = (() => { try { return new URL(bookmark.url).hostname; } catch (e) { return bookmark.name; } })();
      let sum = 0;
      for (let i = 0; i < host.length; i += 1) sum = (sum + host.charCodeAt(i) * (i + 1)) % 997;
      return FALLBACK_COLORS[sum % FALLBACK_COLORS.length];
    }

    // ---------- desktop browser bridge ----------
    function desktopBridge() {
      const carrier = typeof globalThis !== 'undefined' ? globalThis.dshDesktop : void 0;
      if (carrier === void 0 || carrier.protocolVersion !== 1) return void 0;
      return carrier.browser;
    }
    // A superseded navigation rejects with ERR_ABORTED (-3) even though the page
    // paints; sites that redirect or hand off to a service worker do this.
    const ABORT_TEXT = /ERR_ABORTED|\(-3\)|error\s*-3/i;
    function isAbortLike(error) {
      if (!error) return false;
      const code = Number(error.errno ?? error.errorCode ?? error.code ?? NaN);
      if (code === -3) return true;
      return ABORT_TEXT.test(String(error.message ?? error));
    }
    function describeError(error) {
      return String(error?.message ?? error ?? '')
        .replace(/^Error invoking remote method '[^']*':\s*/i, '')
        .replace(/^Error:\s*/i, '')
        .trim();
    }
    // DSH disables native dialogs for guests and injects no context menu, so the
    // guest page gets a small menu of its own.
    const GUEST_MENU_SCRIPT = `(() => {
  if (window.__dshBookmarkMenu) return;
  window.__dshBookmarkMenu = true;
  let menu = null;
  const close = () => { if (menu) { menu.remove(); menu = null; } };
  const onDocDown = event => { if (menu && !menu.contains(event.target)) close(); };
  const onKey = event => { if (event.key === 'Escape') close(); };
  const item = (label, run) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.style.display = 'block';
    button.style.width = '100%';
    button.style.padding = '7px 14px';
    button.style.border = '0';
    button.style.borderRadius = '5px';
    button.style.background = 'transparent';
    button.style.color = '#e8e9ea';
    button.style.font = '12px system-ui, -apple-system, sans-serif';
    button.style.textAlign = 'left';
    button.style.cursor = 'pointer';
    button.addEventListener('mouseenter', () => { button.style.background = 'rgba(128,128,128,.22)'; });
    button.addEventListener('mouseleave', () => { button.style.background = 'transparent'; });
    button.addEventListener('click', () => { close(); try { run(); } catch (error) {} });
    return button;
  };
  const show = (x, y) => {
    close();
    menu = document.createElement('div');
    menu.setAttribute('role', 'menu');
    menu.style.position = 'fixed';
    menu.style.left = Math.max(4, Math.min(x, window.innerWidth - 176)) + 'px';
    menu.style.top = Math.max(4, Math.min(y, window.innerHeight - 214)) + 'px';
    menu.style.zIndex = '2147483647';
    menu.style.minWidth = '168px';
    menu.style.padding = '4px';
    menu.style.borderRadius = '8px';
    menu.style.background = 'rgba(30,32,38,.98)';
    menu.style.border = '1px solid rgba(128,128,128,.35)';
    menu.style.boxShadow = '0 12px 32px rgba(0,0,0,.45)';
    menu.appendChild(item('后退', () => history.back()));
    menu.appendChild(item('前进', () => history.forward()));
    menu.appendChild(item('刷新', () => location.reload()));
    menu.appendChild(item('复制', () => document.execCommand('copy')));
    menu.appendChild(item('全选', () => document.execCommand('selectAll')));
    document.documentElement.appendChild(menu);
    setTimeout(() => {
      document.addEventListener('mousedown', onDocDown, true);
      document.addEventListener('keydown', onKey, true);
    }, 0);
  };
  document.addEventListener('contextmenu', event => { event.preventDefault(); show(event.clientX, event.clientY); }, true);
  window.addEventListener('blur', close);
})();`;

    // ---------- icons ----------
    function BookmarkIcon({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M6 3.5h12a1 1 0 0 1 1 1v16l-7-4-7 4v-16a1 1 0 0 1 1-1z' }));
    }
    function PlusIcon({ size = 14 }) { return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', 'aria-hidden': true }, h('path', { d: 'M12 5v14M5 12h14' })); }
    function GearIcon({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('circle', { cx: 12, cy: 12, r: 3.2 }),
        h('path', { d: 'M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z' }));
    }
    function TrashIcon({ size = 13 }) { return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3' })); }
    function BackIcon() { return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M15 5l-7 7 7 7' })); }
    function ForwardIcon() { return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M9 5l7 7-7 7' })); }
    function ReloadIcon() { return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: 'M20 12a8 8 0 1 1-2.34-5.66' }), h('path', { d: 'M20 4v4.68h-4.68' })); }
    function CloseIcon({ size = 13 }) { return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', 'aria-hidden': true }, h('path', { d: 'M6 6l12 12M18 6L6 18' })); }
    function DesktopIcon({ size = 13 }) { return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('rect', { x: 3, y: 4, width: 18, height: 12, rx: 1.6 }), h('path', { d: 'M9 20h6M12 16v4' })); }
    function MobileIcon({ size = 13 }) { return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('rect', { x: 7, y: 2.5, width: 10, height: 19, rx: 2.2 }), h('path', { d: 'M11 18.5h2' })); }
    const MinimizeIcon = ({ size = 14 }) =>
      h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M13 4h6a1 1 0 0 1 1 1v6' }),
        h('path', { d: 'M20 4l-7 7' }),
        h('path', { d: 'M11 20H5a1 1 0 0 1-1-1v-6' }),
        h('path', { d: 'M4 20l7-7' }));
    const MinusIcon = ({ size = 14 }) =>
      h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M5 12h14' }));
    const ResizeGripIcon = ({ size = 11 }) =>
      h('svg', { width: size, height: size, viewBox: '0 0 12 12', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M10.5 5.5 5.5 10.5' }),
        h('path', { d: 'M10.5 8.5 8.5 10.5' }),
        h('path', { d: 'M10.5 2.5 2.5 10.5' }));
    function ZoomControls({ page, lane, className, shortcuts }) {
      const zoomInTitle = withShortcut('zoomIn', shortcuts);
      const zoomOutTitle = withShortcut('zoomOut', shortcuts);
      const zoomResetTitle = withShortcut('zoomReset', shortcuts);
      return h('div', { className: className ? `bb-zoom ${className}` : 'bb-zoom', role: 'group', 'aria-label': t('zoom') },
        h('button', {
          type: 'button', className: 'bb-zoom__btn', title: zoomOutTitle, 'aria-label': zoomOutTitle,
          disabled: page.zoom <= ZOOM_LEVELS[0] + 0.001, onClick: () => lane.zoomOut(),
        }, h(MinusIcon, { size: 12 })),
        h('span', { className: 'bb-zoom__value', 'aria-live': 'polite' }, `${Math.round(page.zoom * 100)}%`),
        h('button', {
          type: 'button', className: 'bb-zoom__btn', title: zoomInTitle, 'aria-label': zoomInTitle,
          disabled: page.zoom >= ZOOM_LEVELS[ZOOM_LEVELS.length - 1] - 0.001, onClick: () => lane.zoomIn(),
        }, h(PlusIcon, { size: 12 })),
        h('button', {
          type: 'button', className: 'bb-zoom__reset', title: zoomResetTitle, 'aria-label': zoomResetTitle,
          disabled: Math.abs(page.zoom - 1) < 0.001, onClick: () => lane.resetZoom(),
        }, t('zoomReset')));
    }

    // ---------- styles ----------
    const CSS = `
.bb-root{display:flex;flex-direction:column;height:100%;min-height:0;position:relative;font:inherit;color:var(--dsw-alias-label-primary,#e8e9ea);background:var(--dsw-alias-bg-base,#111318)}
.bb-strip{flex:none;display:flex;align-items:center;gap:6px;padding:6px 10px;border-bottom:.5px solid var(--dsw-alias-border-l3,rgba(128,128,128,.2));background:var(--dsw-alias-bg-layer-1,#1c1f26)}
.bb-strip-scroll{flex:1;min-width:0;display:flex;align-items:center;gap:6px;overflow-x:auto;overflow-y:hidden;padding-bottom:1px}
.bb-strip-scroll::-webkit-scrollbar{height:5px}
.bb-item{flex:none;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px 0 4px;border:0;border-radius:9px;background:transparent;color:var(--dsw-alias-label-secondary,#a8adb5);font:inherit;font-size:12px;cursor:pointer;max-width:200px;line-height:1}
.bb-item:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.16));color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-item[data-active=true]{background:var(--dsw-alias-interactive-bg-selected,rgba(65,118,230,.16));color:var(--dsw-alias-label-primary,#e8e9ea);font-weight:600}
.bb-item:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4176e6);outline-offset:1px}
.bb-item-glyph{width:22px;height:22px;flex:none;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;user-select:none}
.bb-item-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bb-item-dev{flex:none;display:inline-flex;opacity:.6}
.bb-strip-tools{flex:none;display:flex;align-items:center;gap:2px;margin-left:2px;padding-left:8px;border-left:.5px solid var(--dsw-alias-border-l3,rgba(128,128,128,.2))}
.bb-iconbtn{width:26px;height:26px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#a8adb5);cursor:pointer;padding:0;line-height:1}
.bb-iconbtn svg{display:block}
.bb-iconbtn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.16));color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-iconbtn:disabled{opacity:.35;cursor:default}
.bb-iconbtn:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4176e6);outline-offset:1px}
.bb-nav{flex:none;display:flex;align-items:center;gap:6px;height:36px;padding:0 10px;border-bottom:.5px solid var(--dsw-alias-border-l3,rgba(128,128,128,.2));background:var(--dsw-alias-bg-layer-1,#1c1f26)}
.bb-addr{box-sizing:border-box;flex:1;min-width:80px;height:26px;padding:0 9px;font:inherit;font-size:12px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));border-radius:7px;background:var(--dsw-alias-bg-base,#111318);color:var(--dsw-alias-label-primary,#e8e9ea);outline:none}
.bb-addr:focus{border-color:var(--dsw-alias-state-business-primary,#4176e6)}
.bb-nav-title{flex:0 1 auto;max-width:30%;font-size:11px;color:var(--dsw-alias-label-tertiary,#8b94a3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bb-devchip{flex:none;display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));border-radius:999px;background:var(--dsw-alias-bg-layer-2,#23262d);color:var(--dsw-alias-label-secondary,#a8adb5);font:inherit;font-size:11px;cursor:pointer;line-height:1;white-space:nowrap}
.bb-devchip:hover{color:var(--dsw-alias-label-primary,#e8e9ea);border-color:var(--dsw-alias-state-business-primary,#4176e6)}
.bb-devchip:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4176e6);outline-offset:1px}
.bb-zoom{flex:none;display:inline-flex;align-items:center;height:24px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));border-radius:999px;background:var(--dsw-alias-bg-layer-2,#23262d);color:var(--dsw-alias-label-secondary,#a8adb5);overflow:hidden}
.bb-zoom__btn,.bb-zoom__reset{display:inline-flex;align-items:center;justify-content:center;height:100%;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;line-height:1}
.bb-zoom__btn{width:24px;padding:0}
.bb-zoom__value{min-width:38px;text-align:center;font-size:11px;line-height:1;font-variant-numeric:tabular-nums}
.bb-zoom__reset{padding:0 8px;border-left:.5px solid var(--dsw-alias-border-l3,rgba(128,128,128,.2));font-size:11px;white-space:nowrap}
.bb-zoom__btn:hover:not(:disabled),.bb-zoom__reset:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.16));color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-zoom__btn:disabled,.bb-zoom__reset:disabled{opacity:.35;cursor:default}
.bb-zoom__btn:focus-visible,.bb-zoom__reset:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4176e6);outline-offset:-2px}
.bb-stage{flex:1;min-height:0;position:relative;background:var(--dsw-alias-bg-base,#111318);overflow:hidden}
.bb-webview-host{position:absolute;inset:0;display:flex}
.bb-webview-host[data-hidden=true]{display:none}
.bb-webview{display:flex;flex:1;width:100%;height:100%;border:0}
/* The guest lives outside the panel, in a fixed layer that tracks the panel's
   placeholder box: unmounting the panel hides the layer instead of destroying
   the webview. */
.bb-lane{position:fixed;left:0;top:0;width:0;height:0;z-index:4;display:flex;overflow:hidden;background:var(--dsw-alias-bg-base,#111318)}
.bb-lane[data-visible=false]{visibility:hidden;pointer-events:none}
.bb-lane[data-mini=true]{z-index:19;border-radius:8px}
.bb-lane>webview{display:flex;flex:1;width:100%;height:100%;border:0}
.bb-loadbar{position:absolute;top:0;left:0;height:2px;width:35%;border-radius:2px;background:var(--dsw-alias-state-business-primary,#4176e6);animation:bb-indeterminate 1.15s ease-in-out infinite;z-index:6}
@keyframes bb-indeterminate{0%{transform:translateX(-100%)}100%{transform:translateX(320%)}}
.bb-idle{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:30px;text-align:center;color:var(--dsw-alias-label-tertiary,#8b94a3);background:var(--dsw-alias-bg-base,#111318)}
.bb-idle-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-secondary,#a8adb5)}
.bb-idle-hint{font-size:11.5px;line-height:1.7;max-width:420px}
.bb-idle-form{display:flex;gap:6px;width:min(440px,100%);margin-top:2px}
.bb-idle-input{flex:1;min-width:0}
.bb-errpane{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary,#a8adb5);background:var(--dsw-alias-bg-base,#111318);word-break:break-word}
.bb-errtext{max-width:560px}
.bb-btn{border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));background:var(--dsw-alias-bg-layer-2,#23262d);color:var(--dsw-alias-label-primary,#e8e9ea);border-radius:7px;height:26px;padding:0 10px;font:inherit;font-size:11.5px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;line-height:1;white-space:nowrap}
.bb-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.16))}
.bb-btn:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4176e6);outline-offset:1px}
.bb-btn-primary{border-color:transparent;background:var(--dsw-alias-state-business-primary,#4176e6);color:var(--dsw-alias-label-on-color,#fff)}
.bb-btn-primary:hover{filter:brightness(1.06);background:var(--dsw-alias-state-business-primary,#4176e6)}
.bb-dialog-mask{position:absolute;inset:0;z-index:8;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.4)}
.bb-dialog{width:min(620px,100%);max-height:100%;display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:12px;background:var(--dsw-alias-bg-layer-1,#1c1f26);border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));box-shadow:0 24px 60px rgba(0,0,0,.45);color:var(--dsw-alias-label-primary,#e8e9ea);font-size:12px}
.bb-dialog:focus{outline:none}
.bb-dialog-head{font-size:13px;font-weight:600;display:flex;align-items:center;gap:8px}
.bb-dialog-title{flex:1;min-width:0}
.bb-dialog-close{color:var(--dsw-alias-label-tertiary,#8b94a3)}
.bb-tabs{flex:none;display:flex;align-items:center;gap:2px;padding:2px;border-radius:8px;background:var(--dsw-alias-bg-base,#111318);border:.5px solid var(--dsw-alias-border-l3,rgba(128,128,128,.2))}
.bb-tabs__tab{flex:0 0 auto;height:24px;padding:0 12px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary,#a8adb5);font:inherit;font-size:11.5px;line-height:1;cursor:pointer}
.bb-tabs__tab:hover{color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-tabs__tab[aria-selected=true]{background:var(--dsw-alias-interactive-bg-selected,rgba(65,118,230,.16));color:var(--dsw-alias-label-primary,#e8e9ea);font-weight:600}
.bb-tabs__tab:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4176e6);outline-offset:-2px}
.bb-shortcuts{flex:1;min-height:228px;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:2px}
.bb-shortcuts__list{display:flex;flex-direction:column;gap:2px}
.bb-shortcut{display:flex;align-items:center;gap:12px;min-height:46px;padding:5px 10px;border-radius:8px}
.bb-shortcut:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.1))}
.bb-shortcut__text{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.bb-shortcut__name{font-size:12px;font-weight:600;line-height:16px;color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-shortcut__desc{font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary,#8b94a3)}
.bb-shortcut__recorder{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:94px;height:28px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));border-radius:7px;background:var(--dsw-alias-bg-layer-2,#23262d);color:var(--dsw-alias-label-primary,#e8e9ea);font:inherit;font-size:11px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer}
.bb-shortcut__recorder:hover{border-color:var(--dsw-alias-state-business-primary,#4176e6);color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-shortcut__recorder:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4176e6);outline-offset:1px}
.bb-shortcut__recorder--active{border-color:var(--dsw-alias-state-business-primary,#4176e6);box-shadow:0 0 0 2px var(--dsw-alias-interactive-bg-selected,rgba(65,118,230,.16));color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-shortcut__capture{font-weight:500}
.bb-shortcuts__hint{color:var(--dsw-alias-label-secondary,#a8adb5);font-size:11px;line-height:1.5}
.bb-shortcuts__error{color:var(--dsw-alias-label-primary,#e8e9ea);font-size:11.5px;font-weight:500;line-height:1.5;padding-left:8px;border-left:2px solid var(--dsw-alias-state-error-primary,#e5484d)}
.bb-bookmarks-panel{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px}
.bb-dialog-list{flex:1;min-height:60px;overflow:auto;display:flex;flex-direction:column;gap:6px;padding:2px}
.bb-dialog-row{display:flex;align-items:center;gap:6px}
.bb-dialog-row .bb-input-name{flex:0 0 120px}
.bb-dialog-row .bb-input-url{flex:1;min-width:90px}
.bb-input{box-sizing:border-box;height:28px;padding:0 8px;font:inherit;font-size:12px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));border-radius:7px;background:var(--dsw-alias-bg-base,#111318);color:var(--dsw-alias-label-primary,#e8e9ea);outline:none;min-width:0}
.bb-input:focus{border-color:var(--dsw-alias-state-business-primary,#4176e6)}
.bb-select{box-sizing:border-box;height:28px;padding:0 6px;font:inherit;font-size:11.5px;border:.5px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));border-radius:7px;background:var(--dsw-alias-bg-layer-2,#23262d);color:var(--dsw-alias-label-primary,#e8e9ea);outline:none;flex:none}
.bb-addrow{flex:none;display:flex;align-items:center;gap:6px;padding-top:8px;border-top:.5px solid var(--dsw-alias-border-l3,rgba(128,128,128,.2))}
.bb-dialog-foot{flex:none;display:flex;align-items:center;gap:8px;padding-top:4px}
.bb-dialog-foot .bb-spacer{flex:1}
.bb-dialog-error{color:var(--dsw-alias-state-error-primary,#e5484d);font-size:11px;line-height:1.5}
.bb-dialog-empty{color:var(--dsw-alias-label-tertiary,#8b94a3);font-size:11px;padding:6px 2px}
.bb-hint{color:var(--dsw-alias-label-tertiary,#8b94a3);font-size:10.5px;line-height:1.6}
.bb-toast{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);padding:6px 12px;border-radius:8px;background:var(--dsw-alias-bg-overlay,#2b2f37);color:var(--dsw-alias-label-primary,#e8e9ea);box-shadow:0 6px 22px rgba(0,0,0,.24);font-size:11px;pointer-events:none;z-index:9;max-width:calc(100% - 24px)}
[class*="_footArea"] [class*="_footerActions"]{flex-direction:column}
.bb-dock{position:relative;z-index:20;box-sizing:border-box;flex:0 0 auto;display:flex;flex-direction:column;gap:6px;width:100%;max-width:100%;height:clamp(186px,calc(20vh + 46px),266px);max-height:calc(100vh - 120px);min-width:0;margin:0 0 4px;padding:8px;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.35));border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary,#e8e9ea);font:inherit;pointer-events:none}
.bb-dock--row{height:auto}
.bb-dock[data-resizing=true]{user-select:none}
.bb-dock-head{display:flex;align-items:center;gap:6px;min-width:0;height:24px;pointer-events:auto}
.bb-dock-head--end{justify-content:flex-end}
.bb-dock-title{flex:1;display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden}
.bb-dock-mark{display:inline-flex;flex:none;color:var(--dsw-alias-brand-primary,#4176e6)}
.bb-dock-name{flex:none;font-size:12px;font-weight:600;line-height:16px;color:var(--dsw-alias-label-primary,#e8e9ea);white-space:nowrap}
.bb-dock-page{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10.5px;line-height:14px;color:var(--dsw-alias-label-tertiary,#8b94a3)}
.bb-dock-toggle{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary,#a8adb5);cursor:pointer;line-height:1}
.bb-dock-toggle:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.16));color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-dock-toggle:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4176e6);outline-offset:1px}
.bb-dock-body{position:relative;flex:1;min-height:0;border-radius:8px;overflow:hidden;background:transparent}
.bb-dock-host{position:absolute;inset:0}
.bb-dock-host[data-hidden=true]{display:none}
.bb-dock-idle{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary,#a8adb5);background:var(--dsw-alias-bg-base,#111318);pointer-events:none}
.bb-dock-plus{box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;margin:0 0 4px;padding:0;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--dsw-alias-label-secondary,#a8adb5);cursor:pointer;line-height:1}
.bb-dock-plus:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(128,128,128,.16));color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-dock-plus:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4176e6);outline-offset:1px}
.bb-dock-resize{position:absolute;z-index:2;pointer-events:auto;touch-action:none}
.bb-dock-resize[data-axis=right]{top:32px;right:0;bottom:16px;width:5px;cursor:ew-resize}
.bb-dock-resize[data-axis=left]{top:32px;left:0;bottom:16px;width:5px;cursor:ew-resize}
.bb-dock-resize[data-axis=bottom]{left:0;right:16px;bottom:0;height:5px;cursor:ns-resize}
.bb-dock-resize[data-axis=top]{left:0;right:0;top:0;height:5px;cursor:ns-resize}
.bb-dock-resize[data-axis=corner]{right:0;bottom:0;width:16px;height:16px;display:flex;align-items:flex-end;justify-content:flex-end;padding:0 2px 2px 0;box-sizing:border-box;cursor:nwse-resize;color:var(--dsw-alias-label-tertiary,#8b94a3)}
.bb-dock-resize[data-axis=corner]:hover{color:var(--dsw-alias-label-primary,#e8e9ea)}
.bb-dock-resize-glyph{display:block;pointer-events:none}
.bb-dock[data-narrow=true]{padding:4px;gap:4px}
.bb-dock[data-narrow=true] .bb-dock-body{border-radius:6px}
.bb-dock[data-tiny=true]{padding:0;border:0;gap:0}
.bb-dock[data-tiny=true] .bb-dock-body{border-radius:6px}
.bb-dock[data-tiny=true] .bb-dock-resize[data-axis=right]{top:24px;bottom:12px;width:4px}
.bb-dock[data-tiny=true] .bb-dock-resize[data-axis=left]{top:24px;bottom:12px;width:4px}
.bb-dock[data-tiny=true] .bb-dock-resize[data-axis=bottom]{left:0;right:12px;height:4px}
.bb-dock[data-tiny=true] .bb-dock-resize[data-axis=top]{right:0;height:4px}
.bb-dock[data-tiny=true] .bb-dock-resize[data-axis=corner]{width:12px;height:12px}
.bb-dock[data-short=true]{padding:0;border:0;gap:0;background:transparent}
.bb-dock[data-short=true] .bb-dock-head{height:100%}
.bb-dock[data-short=true] .bb-dock-head--end{justify-content:flex-end}
.bb-dock[data-short=true] .bb-dock-resize[data-axis=right]{top:0;bottom:10px;width:4px}
.bb-dock[data-short=true] .bb-dock-resize[data-axis=left]{top:0;bottom:10px;width:4px}
.bb-dock[data-short=true] .bb-dock-resize[data-axis=bottom]{right:10px}
.bb-dock[data-short=true] .bb-dock-resize[data-axis=top]{right:0;height:4px}
.bb-dock[data-short=true] .bb-dock-resize[data-axis=corner]{width:10px;height:10px}
.bb-dock[data-dock-compact=true] .bb-zoom--dock .bb-zoom__reset{display:none}
.bb-dock[data-dock-compact=true] .bb-zoom--dock .bb-zoom__value{min-width:30px}
@media (prefers-reduced-motion:reduce){.bb-loadbar{animation:none;width:100%;opacity:.6}}
`;
    function installStyles() {
      if (typeof document === 'undefined') return () => {};
      const existing = document.querySelector(`style[data-plugin-css="${STYLE_KEY}"]`);
      if (existing) return () => {};
      const style = document.createElement('style');
      style.setAttribute('data-plugin', 'dsh-bookmark-bar');
      style.setAttribute('data-plugin-css', STYLE_KEY);
      style.textContent = CSS;
      document.head.appendChild(style);
      return () => { try { style.remove(); } catch (error) {} }
    }

    // ---------- bookmark dialog ----------
    function ShortcutRecorder({ action, shortcuts, recording, onRecord, onCancel }) {
      const current = shortcuts[action];
      const active = recording === action;
      return h('button', {
        type: 'button', className: active ? 'bb-shortcut__recorder bb-shortcut__recorder--active' : 'bb-shortcut__recorder',
        'data-action': action, 'aria-label': active ? t('shortcutRecordingFor', { action: t(action) }) : t('shortcutEdit', { label: t(action), shortcut: formatShortcut(current) }),
        'aria-pressed': active,
        onClick: event => { event.stopPropagation(); if (active) onCancel(); else onRecord(action); },
      }, active ? h('span', { className: 'bb-shortcut__capture' }, t('shortcutRecording')) : formatShortcut(current));
    }

    function BookmarkDialog({ bookmarks, onCancel, onApply }) {
      const [rows, setRows] = React.useState(() => bookmarks.map(item => ({ ...item })));
      const [name, setName] = React.useState('');
      const [url, setUrl] = React.useState('');
      const [device, setDevice] = React.useState('desktop');
      const [error, setError] = React.useState('');
      const shortcuts = useShortcuts();
      const dialogRef = React.useRef(null);
      const [tab, setTab] = React.useState('bookmarks');
      const [draftShortcuts, setDraftShortcuts] = React.useState(() => cloneShortcuts(shortcuts));
      const [recording, setRecording] = React.useState('');
      const [shortcutError, setShortcutError] = React.useState('');
      const draftRef = React.useRef(draftShortcuts);
      draftRef.current = draftShortcuts;
      const stopRecording = () => {
        setRecording('');
        setShortcutError('');
      };
      const record = action => {
        setRecording(action);
        setShortcutError('');
      };
      const finishRecording = (action, candidate) => {
        const current = draftRef.current;
        if (!action || !candidate) return;
        const conflict = SHORTCUT_ACTIONS.find(other => other !== action && sameShortcut(current[other], candidate));
        if (conflict) {
          setShortcutError(t('shortcutConflict', { action: shortcutLabel(conflict) }));
          return;
        }
        const next = { ...current, [action]: candidate };
        draftRef.current = next;
        setDraftShortcuts(next);
        stopRecording();
      };
      const resetDraft = () => {
        const restored = cloneShortcuts(DEFAULT_SHORTCUTS);
        draftRef.current = restored;
        setDraftShortcuts(restored);
      };
      const switchTab = next => {
        stopRecording();
        setTab(next);
        requestAnimationFrame(() => { try { document.getElementById(`bb-tab-${next}`)?.focus(); } catch (error) {} });
      };
      const onTabKeyDown = event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        switchTab(tab === 'bookmarks' ? 'shortcuts' : 'bookmarks');
      };
      const trapFocus = event => {
        if (event.key !== 'Tab') return;
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusable = Array.from(dialog.querySelectorAll('button, input, select, textarea, [href], [tabindex]'))
          .filter(node => !node.disabled && node.tabIndex >= 0 && node.offsetParent !== null);
        if (focusable.length === 0) { event.preventDefault(); return; }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || active === dialog || !dialog.contains(active)) { event.preventDefault(); last.focus(); }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      };
      React.useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        const previous = document.activeElement;
        try { dialog.focus(); } catch (error) {}
        return () => {
          if (previous && previous.isConnected && typeof previous.focus === 'function') {
            try { previous.focus(); } catch (error) {}
          }
        };
      }, []);
      React.useEffect(() => {
        if (!recording) return undefined;
        const action = recording;
        const onKeyDown = event => {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          if (event.repeat) return;
          if (event.key === 'Escape' || event.code === 'Escape') { stopRecording(); return; }
          const candidate = shortcutFromKeyboard(event);
          if (!candidate) {
            if (!MODIFIER_CODES.has(event.code)) setShortcutError(t('shortcutNeedsModifier'));
            return;
          }
          finishRecording(action, candidate);
        };
        const onKeyUp = event => { event.preventDefault(); event.stopPropagation(); };
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('keyup', onKeyUp, true);
        const onBlur = () => stopRecording();
        window.addEventListener('blur', onBlur);
        return () => {
          window.removeEventListener('keydown', onKeyDown, true);
          window.removeEventListener('keyup', onKeyUp, true);
          window.removeEventListener('blur', onBlur);
        };
      }, [recording]);
      const patch = (id, next) => setRows(list => list.map(row => row.id === id ? { ...row, ...next } : row));
      const add = () => {
        const cleanName = name.trim();
        const cleanUrl = normalizeUrl(url);
        if (!cleanName) { setError(t('requiredName')); return; }
        if (!cleanUrl) { setError(t('requiredUrl')); return; }
        if (!isHttpUrl(cleanUrl)) { setError(t('invalidUrl', { n: rows.length + 1 })); return; }
        setRows(list => [...list, { id: newId('bm'), name: cleanName, url: cleanUrl, device, tags: [] }]);
        setName(''); setUrl(''); setError('');
      };
      const apply = () => {
        stopRecording();
        const cleaned = [];
        for (let index = 0; index < rows.length; index += 1) {
          const row = rows[index];
          const cleanName = String(row.name || '').trim();
          const cleanUrl = normalizeUrl(row.url);
          if (!cleanName || !cleanUrl) { setTab('bookmarks'); setError(t('missingField', { n: index + 1 })); return; }
          if (!isHttpUrl(cleanUrl)) { setTab('bookmarks'); setError(t('invalidUrl', { n: index + 1 })); return; }
          cleaned.push({ ...row, name: cleanName, url: cleanUrl });
        }
        onApply(cleaned, draftRef.current);
      };
      return h('div', {
        className: 'bb-dialog-mask',
        onClick: event => {
          if (event.target !== event.currentTarget) return;
          if (recording) { stopRecording(); return; }
          onCancel();
        },
      },
        h('div', { ref: dialogRef, tabIndex: -1, className: 'bb-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('settings'), onKeyDown: trapFocus },
          h('div', { className: 'bb-dialog-head' },
            h(GearIcon, { size: 14 }), h('span', { className: 'bb-dialog-title' }, t('settings')),
            h('button', { type: 'button', className: 'bb-iconbtn bb-dialog-close', title: t('close'), 'aria-label': t('close'), onClick: onCancel }, h(CloseIcon))),
          h('div', { className: 'bb-tabs', role: 'tablist', 'aria-label': t('settings'), onKeyDown: onTabKeyDown },
            h('button', { id: 'bb-tab-bookmarks', type: 'button', role: 'tab', className: 'bb-tabs__tab', 'aria-selected': tab === 'bookmarks', 'aria-controls': 'bb-panel-bookmarks', tabIndex: tab === 'bookmarks' ? 0 : -1, onClick: () => switchTab('bookmarks') }, t('bookmarksTab')),
            h('button', { id: 'bb-tab-shortcuts', type: 'button', role: 'tab', className: 'bb-tabs__tab', 'aria-selected': tab === 'shortcuts', 'aria-controls': 'bb-panel-shortcuts', tabIndex: tab === 'shortcuts' ? 0 : -1, onClick: () => switchTab('shortcuts') }, t('shortcutsTab'))),
          tab === 'shortcuts' ? h('div', { id: 'bb-panel-shortcuts', role: 'tabpanel', 'aria-labelledby': 'bb-tab-shortcuts', className: 'bb-shortcuts' },
            h('div', { className: 'bb-hint' }, t('shortcutsIntro')),
            h('div', { className: 'bb-shortcuts__list', role: 'list', 'aria-label': t('shortcutEntry') },
              SHORTCUT_ACTIONS.map(action => h('div', { key: action, className: 'bb-shortcut', role: 'listitem' },
                h('div', { className: 'bb-shortcut__text' },
                  h('span', { className: 'bb-shortcut__name' }, t(action)),
                  h('span', { className: 'bb-shortcut__desc' }, t(`${action}Desc`))),
                h(ShortcutRecorder, { action, shortcuts: draftShortcuts, recording, onRecord: record, onCancel: stopRecording })))),
            recording ? h('div', { className: 'bb-shortcuts__hint', role: 'status' }, t('shortcutRecordingFor', { action: shortcutLabel(recording) })) : null,
            shortcutError ? h('div', { className: 'bb-shortcuts__error', role: 'alert' }, shortcutError) : null,
            h('div', { className: 'bb-hint' }, t('shortcutsHint')),
            h('div', { className: 'bb-dialog-foot' },
              h('button', { type: 'button', className: 'bb-btn', onClick: () => { stopRecording(); resetDraft(); } }, t('resetDefaults')),
              h('span', { className: 'bb-spacer' }),
              h('button', { type: 'button', className: 'bb-btn', onClick: onCancel }, t('cancel')),
              h('button', { type: 'button', className: 'bb-btn bb-btn-primary', onClick: apply }, t('applyClose')))) : h('div', { id: 'bb-panel-bookmarks', role: 'tabpanel', 'aria-labelledby': 'bb-tab-bookmarks', className: 'bb-bookmarks-panel' },
          h('div', { className: 'bb-dialog-list' },
            rows.length === 0 ? h('div', { className: 'bb-dialog-empty' }, t('emptyBookmarks')) : null,
            rows.map(row => h('div', { key: row.id, className: 'bb-dialog-row' },
              h('input', {
                className: 'bb-input bb-input-name', value: row.name, placeholder: t('bookmarkName'),
                'aria-label': t('bookmarkName'),
                onChange: event => patch(row.id, { name: event.target.value }),
              }),
              h('input', {
                className: 'bb-input bb-input-url', value: row.url, placeholder: t('urlPlaceholder'),
                spellCheck: false, 'aria-label': t('bookmarkUrl'),
                onChange: event => patch(row.id, { url: event.target.value }),
              }),
              h('select', {
                className: 'bb-select', value: row.device, 'aria-label': t('device'),
                onChange: event => patch(row.id, { device: normalizeDevice(event.target.value) }),
              }, h('option', { value: 'desktop' }, t('desktop')), h('option', { value: 'mobile' }, t('mobile'))),
              h('button', {
                type: 'button', className: 'bb-iconbtn', title: t('delete'), 'aria-label': t('delete'),
                onClick: () => setRows(list => list.filter(item => item.id !== row.id)),
              }, h(TrashIcon))))),
          h('div', { className: 'bb-addrow' },
            h('input', {
              className: 'bb-input bb-input-name', value: name, placeholder: t('namePlaceholder'),
              'aria-label': t('bookmarkName'),
              onChange: event => { setName(event.target.value); setError(''); },
            }),
            h('input', {
              className: 'bb-input bb-input-url', value: url, placeholder: t('urlPlaceholder'), spellCheck: false,
              'aria-label': t('bookmarkUrl'),
              onChange: event => { setUrl(event.target.value); setError(''); },
              onKeyDown: event => { if (event.key === 'Enter') { event.preventDefault(); add(); } },
            }),
            h('select', {
              className: 'bb-select', value: device, 'aria-label': t('device'),
              onChange: event => setDevice(normalizeDevice(event.target.value)),
            }, h('option', { value: 'desktop' }, t('desktop')), h('option', { value: 'mobile' }, t('mobile'))),
            h('button', { type: 'button', className: 'bb-btn', onClick: add }, h(PlusIcon, { size: 12 }), h('span', null, t('add')))),
          h('div', { className: 'bb-hint' }, t('emptyHint')),
          error ? h('div', { className: 'bb-dialog-error', role: 'alert' }, error) : null,
          h('div', { className: 'bb-dialog-foot' },
            h('button', {
              type: 'button', className: 'bb-btn',
              onClick: () => { setError(''); setRows(defaults().bookmarks.map(item => ({ ...item }))); },
            }, t('resetDefaults')),
            h('span', { className: 'bb-spacer' }),
            h('button', { type: 'button', className: 'bb-btn', onClick: onCancel }, t('cancel')),
            h('button', { type: 'button', className: 'bb-btn bb-btn-primary', onClick: apply }, t('applyClose'))))));
    }

    // ---------- guest lane ----------
    // The panel occupies the `main` slot, so DSH unmounts it the moment another
    // panel is selected — and Electron destroys a <webview> as soon as it leaves
    // the document. A lane keeps one guest alive for the whole renderer: the
    // element is appended to a fixed layer whose box tracks the panel's
    // placeholder, so leaving the panel hides the layer instead of tearing down
    // a loaded page (scroll position, form state and playback survive).
    let laneSingleton = null;
    let currentDock = null;
    function browserLane() {
      laneSingleton ??= createLane();
      return laneSingleton;
    }
    function disposeBrowserLane() {
      const lane = laneSingleton;
      laneSingleton = null;
      try { lane?.dispose(); } catch (error) { console.warn('[dsh-bookmark-bar] lane dispose failed', error); }
    }

    function createLane() {
      const state = { address: '', title: '', loading: false, canBack: false, canForward: false, error: '', zoom: 1 };
      const listeners = new Set();
      let container = null;
      let mainHost = null;
      let miniHost = null;
      let miniEnabled = false;
      let bridge = null;
      let element = null;
      let entry = null;
      let lease = null;
      let ready = false;
      let pending = null;
      let desiredDevice = 'desktop';
      let appliedDevice = 'desktop';
      let generation = 0;
      let creating = false;
      let disposed = false;
      let suspended = false;
      let readyTimer = null;
      let offOpen = null;
      let firstDocument = true;
      let frame = 0;
      let poll = 0;
      let observer = null;
      let lastBox = '';

      const emit = () => { for (const listener of [...listeners]) { try { listener(); } catch (error) { console.error(error); } } };
      const setState = patch => {
        let changed = false;
        for (const key of Object.keys(patch)) {
          if (!Object.is(state[key], patch[key])) { state[key] = patch[key]; changed = true; }
        }
        if (changed) emit();
      };
      const setError = message => setState({ loading: false, error: message });

      // ---- placement ----
      function layer() {
        if (container) return container;
        if (typeof document === 'undefined' || !document.body) return null;
        container = document.createElement('div');
        container.className = 'bb-lane';
        container.setAttribute('data-visible', 'false');
        document.body.appendChild(container);
        return container;
      }
      function place() {
        frame = 0;
        const box = layer();
        if (!box) return;
        const target = miniEnabled ? miniHost : mainHost;
        const hidden = suspended || !target || !target.isConnected || !element || !entry;
        if (hidden) {
          if (lastBox !== 'hidden') { box.setAttribute('data-visible', 'false'); lastBox = 'hidden'; }
          return;
        }
        const rect = target.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) {
          if (lastBox !== 'hidden') { box.setAttribute('data-visible', 'false'); lastBox = 'hidden'; }
          return;
        }
        const next = `${rect.left}|${rect.top}|${rect.width}|${rect.height}`;
        if (next !== lastBox) {
          lastBox = next;
          box.style.left = `${rect.left}px`;
          box.style.top = `${rect.top}px`;
          box.style.width = `${rect.width}px`;
          box.style.height = `${rect.height}px`;
        }
        box.setAttribute('data-mini', miniEnabled ? 'true' : 'false');
        if (box.getAttribute('data-visible') !== 'true') box.setAttribute('data-visible', 'true');
      }
      function schedule() {
        if (disposed || typeof window === 'undefined') return;
        if (frame !== 0) return;
        if (typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(place);
        else place();
      }
      function startWatching() {
        if (typeof window === 'undefined') return;
        if (!observer && typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(schedule);
        }
        if (observer) {
          for (const node of [mainHost, miniHost]) {
            if (!node) continue;
            try { observer.observe(node); } catch (error) {}
          }
        }
        window.addEventListener('resize', schedule);
        window.addEventListener('scroll', schedule, true);
        document.addEventListener('visibilitychange', schedule);
        if (poll === 0) poll = setInterval(schedule, 500);
      }
      function stopWatching() {
        if (typeof window !== 'undefined') {
          window.removeEventListener('resize', schedule);
          window.removeEventListener('scroll', schedule, true);
          document.removeEventListener('visibilitychange', schedule);
        }
        if (poll) { clearInterval(poll); poll = 0; }
        if (observer) { try { observer.disconnect(); } catch (error) {} observer = null; }
      }

      // ---- guest ----
      const currentUrl = () => {
        try { return element?.getURL?.() || ''; } catch (error) { return ''; }
      };
      const applyZoom = node => {
        if (!node || element !== node) return;
        try { node.setZoomFactor?.(state.zoom); } catch (error) { console.warn('[dsh-bookmark-bar] zoom failed', error); }
      };
      function syncNav(node) {
        if (!node || element !== node) return;
        try {
          applyZoom(node);
          const address = node.getURL?.() || '';
          const title = node.getTitle?.() || '';
          if (address && !/^about:/.test(address)) {
            writeSession({
              ...(entry || {}),
              url: address,
              name: title || entry?.name || '',
              device: desiredDevice,
            });
          }
          setState({
            address: address && !/^about:/.test(address) ? address : state.address,
            title: title && !/^about:/.test(title) ? title : state.title,
            canBack: !!node.canGoBack?.(),
            canForward: !!node.canGoForward?.(),
          });
        } catch (error) { console.warn('[dsh-bookmark-bar] nav sync failed', error); }
      }
      function load(target, attempt = 0) {
        const node = element;
        if (!node) return;
        const userAgent = desiredDevice === 'mobile' ? MOBILE_UA : DESKTOP_UA;
        let request;
        try { request = node.loadURL(target, { userAgent }); }
        catch (error) { setError(describeError(error)); return; }
        setState({ address: target, loading: true, error: '', canBack: false, canForward: false });
        Promise.resolve(request).catch(error => {
          if (element !== node) return;
          if (isAbortLike(error)) {
            // Loading straight off the guest's first `dom-ready` can race the
            // about:blank navigation and abort. Retry a couple of times.
            if (attempt < 3) {
              setTimeout(() => {
                if (element !== node) return;
                const reached = currentUrl();
                if (reached && !/^about:/.test(reached)) return;
                load(target, attempt + 1);
              }, 220);
              return;
            }
            const reached = currentUrl();
            if (reached && !/^about:/.test(reached)) { setState({ loading: false }); return; }
            setError(t('webviewTimeout'));
            return;
          }
          setError(describeError(error));
        });
      }
      function injectMenu(node) {
        try { Promise.resolve(node?.executeJavaScript?.(GUEST_MENU_SCRIPT, true)).catch(() => {}); } catch (error) {}
      }
      function destroyGuest() {
        generation += 1;
        if (readyTimer) { clearTimeout(readyTimer); readyTimer = null; }
        if (offOpen) { try { offOpen(); } catch (error) {} offOpen = null; }
        const node = element;
        element = null;
        ready = false;
        if (node) { try { node.remove(); } catch (error) {} }
        const held = lease;
        lease = null;
        if (held && bridge) {
          try { Promise.resolve(bridge.release(held)).catch(error => console.warn('[dsh-bookmark-bar] release failed', error)); } catch (error) {}
        }
        schedule();
      }
      function attach(node, reservation) {
        element = node;
        appliedDevice = desiredDevice;
        firstDocument = true;
        node.className = 'bb-webview';
        node.setAttribute('data-sidebar-browser-frame', 'webview');
        node.setAttribute('name', reservation.lease);
        node.setAttribute('partition', reservation.partition);
        node.setAttribute('allowpopups', '');
        node.setAttribute('useragent', desiredDevice === 'mobile' ? MOBILE_UA : DESKTOP_UA);
        node.setAttribute('src', 'about:blank#' + reservation.lease);
        readyTimer = setTimeout(() => {
          if (element !== node || ready) return;
          setError(t('webviewTimeout'));
        }, 15000);
        node.addEventListener('dom-ready', () => {
          if (element !== node) return;
          if (readyTimer) { clearTimeout(readyTimer); readyTimer = null; }
          ready = true;
          applyZoom(node);
          // Only the very first document starts the guest history: clearing it
          // on every dom-ready is what made Back/Forward appear dead.
          if (firstDocument) {
            firstDocument = false;
            try { node.clearHistory?.(); } catch (error) {}
          }
          injectMenu(node);
          const target = pending;
          if (!target) return;
          if (target.device !== appliedDevice) { rebuild(); return; }
          pending = null;
          // Let the initial about:blank commit before replacing it.
          setTimeout(() => { if (element === node) load(target.url); }, 60);
        });
        node.addEventListener('did-navigate', () => syncNav(node));
        node.addEventListener('did-navigate-in-page', event => { if (event.isMainFrame !== false) syncNav(node); });
        node.addEventListener('page-title-updated', () => syncNav(node));
        node.addEventListener('before-input-event', event => {
          if (element !== node) return;
          const input = event.input;
          if (!input || input.type !== 'keyDown') return;
          const shortcuts = currentShortcuts();
          const candidate = shortcutFromInput(input);
          const action = shortcutFor(shortcuts, candidate);
          if (!runShortcut(lane, currentDock, action)) return;
          event.preventDefault();
        });
        node.addEventListener('did-start-loading', () => { if (element === node) setState({ loading: true, error: '' }); });
        node.addEventListener('did-stop-loading', () => {
          if (element !== node) return;
          setState({ loading: false });
          syncNav(node);
        });
        node.addEventListener('did-fail-load', event => {
          if (element !== node || event.isMainFrame === false) return;
          const code = Number(event.errorCode);
          if (code === -3 || code === 0) return;
          setError(describeError(event.errorDescription || `ERR_${code}`));
        });
        const gone = () => {
          if (element !== node) return;
          destroyGuest();
          setError(t('webviewCrashed'));
        };
        node.addEventListener('render-process-gone', gone);
        node.addEventListener('crashed', gone);
        node.addEventListener('destroyed', gone);
        if (typeof bridge.onOpenRequested === 'function') {
          offOpen = bridge.onOpenRequested(reservation.lease, openedUrl => {
            if (element === node && openedUrl) load(openedUrl);
          });
        }
        layer()?.appendChild(node);
        schedule();
      }
      async function createGuest() {
        if (creating || disposed) return;
        bridge ??= desktopBridge();
        const api = bridge;
        if (!api) { setError(t('browserUnavailable')); return; }
        creating = true;
        const gen = ++generation;
        try {
          const reservation = await api.acquire(GUEST_ACCOUNT);
          if (disposed || gen !== generation) {
            try { await api.release(reservation.lease); } catch (error) {}
            return;
          }
          lease = reservation.lease;
          const node = document.createElement('webview');
          attach(node, reservation);
        } catch (error) {
          setError(describeError(error));
        } finally {
          creating = false;
        }
      }
      function ensure() {
        if (disposed) return;
        if (element || creating) return;
        void createGuest();
      }
      function rebuild() {
        const target = pending;
        destroyGuest();
        pending = target;
        ensure();
      }

      // ---- public surface ----
      const lane = {
        snapshot: () => ({ ...state }),
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        getEntry: () => entry,
        setEntry(value) { entry = value || null; schedule(); },
        hasGuest: () => !!element,
        navigate(url, device) {
          const target = normalizeUrl(url);
          if (!target || !isHttpUrl(target)) return;
          const wanted = normalizeDevice(device);
          pending = { url: target, device: wanted };
          desiredDevice = wanted;
          if (!element || !ready) { ensure(); return; }
          if (wanted !== appliedDevice) { rebuild(); return; }
          pending = null;
          load(target);
        },
        goBack() { try { element?.goBack?.(); } catch (error) {} },
        goForward() { try { element?.goForward?.(); } catch (error) {} },
        setZoom(next) {
          if (!Number.isFinite(next)) return;
          const zoom = Math.min(ZOOM_LEVELS[ZOOM_LEVELS.length - 1], Math.max(ZOOM_LEVELS[0], next));
          if (zoom === state.zoom) return;
          setState({ zoom });
          applyZoom(element);
        },
        zoomIn() {
          const next = ZOOM_LEVELS.find(level => level > state.zoom + 0.001);
          if (next !== undefined) lane.setZoom(next);
        },
        zoomOut() {
          const prev = ZOOM_LEVELS.slice().reverse().find(level => level < state.zoom - 0.001);
          if (prev !== undefined) lane.setZoom(prev);
        },
        resetZoom() { lane.setZoom(1); },
        reload() {
          if (ready) { try { element?.reload?.(); } catch (error) {} return; }
          lane.retry();
        },
        retry() {
          if (disposed) return;
          setState({ error: '', loading: true });
          if (!element || !ready) {
            pending ??= state.address ? { url: state.address, device: desiredDevice } : null;
            if (!element) ensure();
            return;
          }
          try { element.reload(); } catch (error) { setError(describeError(error)); }
        },
        close() {
          entry = null;
          pending = null;
          desiredDevice = 'desktop';
          setState({ address: '', title: '', loading: false, canBack: false, canForward: false, error: '', zoom: 1 });
          // An explicit close is the one idempotent way to hand the guest back:
          // a panel switch only hides it, this really releases the lease.
          if (element) destroyGuest();
          schedule();
        },
        attachHost(node) {
          if (disposed) return;
          mainHost = node || null;
          layer();
          if (mainHost) startWatching();
          schedule();
        },
        detachHost(node) {
          if (node && mainHost !== node) return;
          mainHost = null;
          lastBox = '';
          if (!miniHost) stopWatching();
          schedule();
        },
        attachMiniHost(node) {
          if (disposed) return;
          miniHost = node || null;
          layer();
          if (miniHost) startWatching();
          schedule();
        },
        detachMiniHost(node) {
          if (node && miniHost !== node) return;
          miniHost = null;
          lastBox = '';
          if (!mainHost) stopWatching();
          schedule();
        },
        setMini(flag) {
          if (disposed) return;
          miniEnabled = !!flag;
          lastBox = '';
          schedule();
        },
        setSuspended(flag) {
          suspended = !!flag;
          schedule();
        },
        dispose() {
          if (disposed) return;
          disposed = true;
          stopWatching();
          destroyGuest();
          if (readyTimer) { clearTimeout(readyTimer); readyTimer = null; }
          if (container) { try { container.remove(); } catch (error) {} container = null; }
          mainHost = null;
          miniHost = null;
          listeners.clear();
        },
      };
      return lane;
    }

    // ---------- the panel ----------
    function BookmarkBrowser({ ctx, dock, onClose }) {
      const lane = browserLane();
      const data = useData();
      const shortcuts = useShortcuts();
      const minimized = useDock(dock);
      const restored = React.useMemo(() => readSession(), []);
      const rootRef = React.useRef(null);
      const hostRef = React.useRef(null);
      const addrRef = React.useRef(null);
      const [opened, setOpened] = React.useState(() => lane.getEntry() || restored);
      const [page, setPage] = React.useState(() => {
        const live = lane.snapshot();
        if (live.address) return live;
        const start = lane.getEntry() || restored;
        return {
          address: start?.url || '', title: start?.name || '', loading: false,
          canBack: live.canBack, canForward: live.canForward, error: live.error, zoom: live.zoom,
        };
      });
      const [draft, setDraft] = React.useState(() => lane.snapshot().address || (lane.getEntry() || restored)?.url || '');
      const [dialog, setDialog] = React.useState(false);
      const [toast, setToast] = React.useState('');

      const tagById = React.useMemo(() => new Map(data.tags.map(tag => [tag.id, tag])), [data.tags]);
      const openedRef = React.useRef(opened);

      React.useEffect(() => { const current = store.getNotice(); if (current) { setToast(current); store.clearNotice(); } }, [data]);
      React.useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 2000); return () => clearTimeout(timer); }, [toast]);
      React.useEffect(() => { if (document.activeElement === addrRef.current) return; setDraft(page.address); }, [page.address]);

      // The guest belongs to the lane, not to this panel: mounting only points
      // the lane at this panel's placeholder box and mirrors the guest's state,
      // so selecting another panel no longer tears down a loaded page.
      React.useEffect(() => {
        const host = hostRef.current;
        if (!host) return undefined;
        lane.attachHost(host);
        return () => lane.detachHost(host);
      }, [lane]);
      React.useEffect(() => {
        const sync = () => setPage(lane.snapshot());
        sync();
        return lane.subscribe(sync);
      }, [lane]);
      React.useEffect(() => { openedRef.current = opened; lane.setEntry(opened); }, [lane, opened]);
      React.useEffect(() => { lane.setSuspended(dialog); }, [lane, dialog]);
      React.useEffect(() => {
        if (!restored) return;
        if (minimized) return;
        if (lane.hasGuest() && lane.snapshot().address) return;
        lane.navigate(restored.url, restored.device);
      }, [lane, minimized, restored]);

      const openBookmark = bookmark => {
        setOpened(bookmark);
        openedRef.current = bookmark;
        lane.setEntry(bookmark);
        writeSession(bookmark);
        setPage(s => ({ ...s, address: bookmark.url, title: bookmark.name, error: '' }));
        lane.navigate(bookmark.url, bookmark.device);
      };
      const closePage = () => {
        setOpened(null);
        writeSession(null);
        lane.setEntry(null);
        setPage({ address: '', title: '', loading: false, canBack: false, canForward: false, error: '', zoom: 1 });
        lane.close();
      };
      const toggleDevice = () => {
        if (!opened) return;
        const next = opened.device === 'mobile' ? 'desktop' : 'mobile';
        const nextOpened = { ...opened, device: next };
        setOpened(nextOpened);
        openedRef.current = nextOpened;
        if (opened.id) store.updateDevice(opened.id, next);
        const target = page.address || opened.url;
        writeSession({ ...nextOpened, url: target });
        lane.navigate(target, next);
      };
      const submitAddress = event => {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        openFromAddress();
      };
      const openFromAddress = () => {
        const target = normalizeUrl(draft);
        if (!isHttpUrl(target)) return;
        if (!opened) {
          const created = { id: '', name: displayHost(target), url: target, device: 'desktop', tags: [] };
          setOpened(created);
          openedRef.current = created;
          lane.setEntry(created);
          setPage(s => ({ ...s, title: created.name, error: '' }));
        }
        writeSession({ ...(openedRef.current || {}), url: target, device: openedRef.current?.device || 'desktop' });
        lane.navigate(target, openedRef.current ? openedRef.current.device : 'desktop');
      };
      const retry = () => {
        setPage(s => ({ ...s, error: '', loading: true }));
        lane.retry();
      };
      React.useEffect(() => {
        if (minimized) return undefined;
        const onKeyDown = event => {
          if (event.key === 'Escape') {
            if (dialog) { setDialog(false); return; }
            if (opened) { closePage(); return; }
            onClose();
            return;
          }
          if (dialog) return;
          const active = document.activeElement;
          const root = rootRef.current;
          if (!root?.contains(active) && !active?.classList?.contains('bb-webview')) return;
          const action = matchesShortcutEvent(shortcuts, event);
          if (!action || (action !== 'collapse' && !opened)) return;
          if (!runShortcut(lane, dock, action)) return;
          event.preventDefault();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
      }, [dialog, minimized, opened, onClose, shortcuts]);

      const applyBookmarks = (rows, nextShortcuts) => {
        const shortcutsSaved = shortcutStore.replace(nextShortcuts);
        store.replaceBookmarks(rows);
        setDialog(false);
        setToast(t(shortcutsSaved ? 'saved' : 'storageError'));
        if (opened && opened.id && !rows.some(row => row.id === opened.id)) closePage();
      };

      const idle = !opened;

      return h('div', { ref: rootRef, className: 'bb-root' },
        h('div', { className: 'bb-strip' },
          h('div', { className: 'bb-strip-scroll' },
            data.bookmarks.length === 0
              ? h('span', { className: 'bb-hint' }, t('emptyBookmarks'))
              : data.bookmarks.map(bookmark => h('button', {
                key: bookmark.id, type: 'button', className: 'bb-item',
                'data-active': opened?.id === bookmark.id,
                title: `${bookmark.name} · ${displayHost(bookmark.url)} · ${bookmark.device === 'mobile' ? t('mobile') : t('desktop')}`,
                onClick: () => openBookmark(bookmark),
              },
                h('span', { className: 'bb-item-glyph', style: { backgroundColor: glyphColor(bookmark, tagById) } }, glyphLetter(bookmark)),
                h('span', { className: 'bb-item-name' }, bookmark.name),
                bookmark.device === 'mobile' ? h('span', { className: 'bb-item-dev' }, h(MobileIcon, { size: 12 })) : null))),
          h('div', { className: 'bb-strip-tools' },
            h('button', {
              type: 'button', className: 'bb-iconbtn', title: t('minimize'), 'aria-label': t('minimize'),
              onClick: () => dock.minimize(),
            }, h(MinimizeIcon)),
            h('button', { type: 'button', className: 'bb-iconbtn', title: t('settings'), 'aria-label': t('settings'), onClick: () => setDialog(true) }, h(GearIcon)),
            h('button', { type: 'button', className: 'bb-iconbtn', title: t('closePanel'), 'aria-label': t('closePanel'), onClick: onClose }, h(CloseIcon)))),
        opened ? h('div', { className: 'bb-nav' },
          h('button', { type: 'button', className: 'bb-iconbtn', title: t('back'), 'aria-label': t('back'), disabled: !page.canBack, onClick: () => lane.goBack() }, h(BackIcon)),
          h('button', { type: 'button', className: 'bb-iconbtn', title: t('forward'), 'aria-label': t('forward'), disabled: !page.canForward, onClick: () => lane.goForward() }, h(ForwardIcon)),
          h('button', { type: 'button', className: 'bb-iconbtn', title: t('reload'), 'aria-label': t('reload'), onClick: () => lane.reload() }, h(ReloadIcon)),
          h('input', {
            ref: addrRef, className: 'bb-addr', value: draft, 'aria-label': t('bookmarkUrl'),
            spellCheck: false, placeholder: t('addressPlaceholder'),
            onChange: event => setDraft(event.target.value),
            onBlur: () => setDraft(page.address),
            onKeyDown: submitAddress,
          }),
          page.title ? h('span', { className: 'bb-nav-title', title: page.title }, page.title) : null,
          h(ZoomControls, { page, lane, shortcuts }),
          h('button', {
            type: 'button', className: 'bb-devchip', title: t('switchDevice'),
            'aria-label': t('switchDevice'), 'aria-pressed': opened.device === 'mobile',
            onClick: toggleDevice,
          }, opened.device === 'mobile' ? h(MobileIcon, { size: 12 }) : h(DesktopIcon, { size: 12 }), h('span', null, opened.device === 'mobile' ? t('mobile') : t('desktop'))),
          h('button', { type: 'button', className: 'bb-iconbtn', title: t('closePage'), 'aria-label': t('closePage'), onClick: closePage }, h(CloseIcon))) : null,
        h('div', { className: 'bb-stage', 'data-idle': idle ? 'true' : 'false' },
          h('div', { className: 'bb-webview-host', ref: hostRef, 'data-hidden': page.error ? 'true' : 'false' }),
          page.loading && !page.error && !idle ? h('div', { className: 'bb-loadbar' }) : null,
          idle ? h('div', { className: 'bb-idle' },
            h(BookmarkIcon, { size: 26 }),
            h('div', { className: 'bb-idle-title' }, t('idleTitle')),
            h('div', { className: 'bb-idle-hint' }, t('idleHint')),
            h('form', {
              className: 'bb-idle-form',
              onSubmit: event => { event.preventDefault(); openFromAddress(); },
            },
              h('input', {
                className: 'bb-input bb-idle-input', value: draft, spellCheck: false,
                placeholder: t('addressPlaceholder'), 'aria-label': t('addressPlaceholder'),
                onChange: event => setDraft(event.target.value),
              }),
              h('button', { type: 'submit', className: 'bb-btn bb-btn-primary' }, t('open')))) : null,
          page.error ? h('div', { className: 'bb-errpane', role: 'alert' },
            h('div', { className: 'bb-errtext' }, t('webviewError', { error: page.error })),
            h('button', { type: 'button', className: 'bb-btn', onClick: retry }, t('retry'))) : null),
        dialog ? h(BookmarkDialog, {
          bookmarks: data.bookmarks,
          onCancel: () => setDialog(false),
          onApply: applyBookmarks,
        }) : null,
        toast ? h('div', { className: 'bb-toast', role: 'status' }, toast) : null);
    }

    function displayHost(url) {
      try { return new URL(url).hostname.replace(/^www\./, ''); } catch (error) { return String(url || '').replace(/^https?:\/\//, '').split('/')[0]; }
    }
    function glyphLetter(bookmark) {
      try {
        const host = new URL(bookmark.url).hostname.replace(/^www\./, '');
        return (host.charAt(0) || bookmark.name.charAt(0) || '?').toUpperCase();
      } catch (error) { return (String(bookmark.name || '?').charAt(0) || '?').toUpperCase(); }
    }

    function BookmarkPanelIcon({ size = 16 }) { return h(BookmarkIcon, { size }); }

    function createDock(ctx) {
      let minimized = readDockState();
      let collapsed = readDockCollapsed();
      let wide = true;
      const listeners = new Set();
      const notify = () => { for (const listener of listeners) { try { listener(); } catch (error) { console.error(error); } } };
      const activePanel = () => ctx.layout?.panelInfo?.getSnapshot?.().activePanelId ?? null;
      const leavePanel = () => {
        if (activePanel() !== PANEL_ID) return;
        try { ctx.layout?.selectPanel?.(null); }
        catch (error) { console.warn('[dsh-bookmark-bar] leave panel failed', error); }
      };
      const setCollapsed = next => {
        if (collapsed === next) return;
        collapsed = next;
        writeDockCollapsed(next);
        notify();
      };
      const dock = {
        isMinimized: () => minimized,
        isCollapsed: () => collapsed,
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        notifyLocale: notify,
        setMinimized(next) {
          if (minimized === next) return;
          minimized = next;
          collapsed = false;
          writeDockState(next);
          writeDockCollapsed(false);
          notify();
          if (next) {
            leavePanel();
            return;
          }
          if (activePanel() === PANEL_ID) return;
          try { ctx.layout?.selectPanel?.(PANEL_ID); }
          catch (error) {
            minimized = true;
            writeDockState(true);
            notify();
          }
        },
        minimize() { dock.setMinimized(true); },
        restore() { dock.setMinimized(false); },
        setWide(next) { wide = next; },
        collapse() { if (minimized) setCollapsed(true); },
        collapseShortcut() {
          if (collapsed) return false;
          if (!minimized) {
            dock.minimize();
            if (wide) setCollapsed(true);
            return true;
          }
          if (!wide) return false;
          setCollapsed(true);
          return true;
        },
        activate() { if (minimized) setCollapsed(false); },
      };
      if (typeof ctx.layout?.panelInfo?.subscribe === 'function') {
        ctx.effect(() => ctx.layout.panelInfo.subscribe(() => {
          if (!dock.isMinimized()) return;
          if (activePanel() !== PANEL_ID) return;
          queueMicrotask(() => dock.restore());
        }), `${NS}:dock-guard`);
      }
      ctx.effect(() => { if (dock.isMinimized()) leavePanel(); }, `${NS}:dock-leave-panel`);
      return dock;
    }
    function readDockState() {
      try { return window.sessionStorage?.getItem(DOCK_STATE_KEY) === 'true'; }
      catch (error) { return false; }
    }
    function writeDockState(value) {
      try {
        if (value) window.sessionStorage?.setItem(DOCK_STATE_KEY, 'true');
        else window.sessionStorage?.removeItem(DOCK_STATE_KEY);
      } catch (error) {}
    }
    function readDockCollapsed() {
      try { return window.sessionStorage?.getItem(DOCK_COLLAPSED_KEY) === 'true'; }
      catch (error) { return false; }
    }
    function writeDockCollapsed(value) {
      try {
        if (value) window.sessionStorage?.setItem(DOCK_COLLAPSED_KEY, 'true');
        else window.sessionStorage?.removeItem(DOCK_COLLAPSED_KEY);
      } catch (error) {}
    }
    function useDock(dock) { return React.useSyncExternalStore(dock.subscribe, dock.isMinimized, dock.isMinimized); }
    function useDockCollapsed(dock) { return React.useSyncExternalStore(dock.subscribe, dock.isCollapsed, dock.isCollapsed); }
    function readDockSize() {
      try {
        const raw = window.localStorage?.getItem(DOCK_SIZE_KEY);
        if (!raw) return null;
        const value = JSON.parse(raw);
        if (!value || !Number.isFinite(value.width) || !Number.isFinite(value.height)) return null;
        return {
          width: Math.max(DOCK_MIN_SIZE, Math.round(value.width)),
          height: Math.max(DOCK_MIN_SIZE, Math.round(value.height)),
          offsetX: Number.isFinite(value.offsetX) ? Math.max(0, Math.round(value.offsetX)) : 0,
        };
      } catch (error) { return null; }
    }
    function writeDockSize(size) {
      try {
        if (!size) window.localStorage?.removeItem(DOCK_SIZE_KEY);
        else window.localStorage?.setItem(DOCK_SIZE_KEY, JSON.stringify({ width: Math.round(size.width), height: Math.round(size.height), offsetX: Math.round(size.offsetX || 0) }));
      } catch (error) {}
    }
    function BookmarkDock({ ctx, dock, lane, wide }) {
      const minimized = useDock(dock);
      const collapsed = useDockCollapsed(dock);
      const shortcuts = useShortcuts();
      const cardRef = React.useRef(null);
      const hostRef = React.useRef(null);
      const [page, setPage] = React.useState(() => lane.snapshot());
      const [size, setSize] = React.useState(() => readDockSize());
      const [resizing, setResizing] = React.useState(false);
      const sizeRef = React.useRef(size);
      sizeRef.current = size;
      const resizeRef = React.useRef(null);
      const narrow = !!size && size.width < 120;
      const tiny = !!size && size.width <= DOCK_COMPACT_THRESHOLD;
      const short = !!size && size.height <= DOCK_COMPACT_THRESHOLD;
      const expanded = minimized && !collapsed && wide && !short;
      React.useEffect(() => {
        dock.setWide?.(wide);
        return () => dock.setWide?.(false);
      }, [dock, wide]);
      React.useEffect(() => {
        if (!minimized || !wide || collapsed) return undefined;
        const onKeyDown = event => {
          const active = document.activeElement;
          const card = cardRef.current;
          if (!card?.contains(active) && !active?.classList?.contains('bb-webview')) return;
          const action = matchesShortcutEvent(currentShortcuts(), event);
          if (!runShortcut(lane, dock, action)) return;
          event.preventDefault();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
      }, [dock, lane, minimized, wide, collapsed]);
      React.useEffect(() => {
        if (!expanded) return undefined;
        const host = hostRef.current;
        if (!host) return undefined;
        lane.attachMiniHost(host);
        return () => lane.detachMiniHost(host);
      }, [lane, expanded]);
      React.useEffect(() => {
        if (!expanded) return undefined;
        lane.setMini(true);
        if (!lane.getEntry()) {
          const restored = readSession();
          if (restored) {
            lane.setEntry(restored);
            lane.navigate(restored.url, restored.device);
          }
        }
        const sync = () => setPage(lane.snapshot());
        sync();
        const unsubscribe = lane.subscribe(sync);
        return () => { unsubscribe(); lane.setMini(false); };
      }, [lane, expanded]);
      React.useEffect(() => {
        if (!minimized) return;
        const current = sizeRef.current;
        if (!current) return;
        if (current.width > DOCK_COMPACT_THRESHOLD && current.height > DOCK_COMPACT_THRESHOLD) return;
        setSize(null);
        writeDockSize(null);
      }, [minimized]);
      React.useEffect(() => () => {
        const active = resizeRef.current;
        if (active) active.finish();
      }, []);
      const resetCompactSize = () => {
        const current = sizeRef.current;
        if (!current) return;
        if (current.width > DOCK_COMPACT_THRESHOLD && current.height > DOCK_COMPACT_THRESHOLD) return;
        setSize(null);
        writeDockSize(null);
      };
      const beginResize = (event, axis) => {
        if (event.button !== undefined && event.button !== 0) return;
        if (event.target?.closest?.('button')) return;
        if (resizeRef.current) return;
        const card = cardRef.current;
        if (!card) return;
        event.preventDefault();
        event.stopPropagation();
        const rect = card.getBoundingClientRect();
        let container = card.parentElement;
        let availableWidth = rect.width;
        while (container && container !== document.body) {
          const width = container.getBoundingClientRect().width;
          if (width > 0) { availableWidth = width; break; }
          container = container.parentElement;
        }
        const maxWidth = Math.max(DOCK_MIN_SIZE, availableWidth);
        const maxHeight = Math.max(DOCK_MIN_SIZE, Math.min(window.innerHeight - 120, DOCK_MAX_HEIGHT));
        const start = { width: rect.width, height: rect.height, offsetX: sizeRef.current?.offsetX || 0 };
        const startX = event.clientX;
        const startY = event.clientY;
        const pointerId = event.pointerId;
        const pointerType = event.pointerType || 'mouse';
        const horizontal = axis.includes('left') ? -1 : axis.includes('right') ? 1 : 0;
        const vertical = axis.includes('top') ? -1 : axis.includes('bottom') ? 1 : 0;
        let moved = false;
        let next = { width: Math.round(start.width), height: Math.round(start.height), offsetX: Math.round(start.offsetX) };
        const target = event.currentTarget;
        const move = moveEvent => {
          if (moveEvent.pointerId !== undefined && pointerId !== undefined && moveEvent.pointerId !== pointerId) return;
          if (moveEvent.buttons === 0 && pointerType === 'mouse') return;
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;
          if (!moved && Math.abs(dx) + Math.abs(dy) < 2) return;
          moved = true;
          let width = start.width;
          let height = start.height;
          let offsetX = start.offsetX;
          if (horizontal === 1) width = Math.min(maxWidth - offsetX, Math.max(DOCK_MIN_SIZE, start.width + dx));
          else if (horizontal === -1) {
            const right = start.offsetX + start.width;
            width = Math.min(right, Math.max(DOCK_MIN_SIZE, start.width - dx));
            offsetX = right - width;
          }
          if (vertical === 1) height = Math.min(maxHeight, Math.max(DOCK_MIN_SIZE, start.height + dy));
          else if (vertical === -1) height = Math.min(maxHeight, Math.max(DOCK_MIN_SIZE, start.height - dy));
          const roundedWidth = Math.round(width);
          next = {
            width: roundedWidth,
            height: Math.round(height),
            offsetX: horizontal === -1 ? Math.round(start.offsetX + start.width - roundedWidth) : Math.round(offsetX),
          };
          sizeRef.current = next;
          setSize(next);
        };
        const finish = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', finish);
          window.removeEventListener('pointercancel', finish);
          window.removeEventListener('blur', finish);
          document.removeEventListener('mouseup', finish);
          document.removeEventListener('mousemove', move);
          document.removeEventListener('pointermove', move);
          if (resizeRef.current?.finish !== finish) return;
          resizeRef.current = null;
          try { target.releasePointerCapture?.(pointerId); } catch (error) {}
          setResizing(false);
          if (moved) writeDockSize(sizeRef.current);
        };
        resizeRef.current = { finish };
        try { target.setPointerCapture?.(pointerId); } catch (error) {}
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', finish);
        window.addEventListener('pointercancel', finish);
        window.addEventListener('blur', finish);
        document.addEventListener('mouseup', finish);
        if (pointerType === 'mouse') {
          document.addEventListener('mousemove', move);
          document.addEventListener('pointermove', move);
        }
        setResizing(true);
      };
      if (!minimized) return null;
      if (!wide) {
        return h('button', {
          type: 'button', className: 'bb-dock-plus', title: t('activate'), 'aria-label': t('activate'),
          onClick: () => {
            resetCompactSize();
            dock.activate();
            try { ctx.layout?.toggleSidebar?.(); } catch (error) {}
          },
        }, h(PlusIcon, { size: 16 }));
      }
      if (collapsed) {
        return h('section', { className: 'bb-dock bb-dock--row', 'aria-label': t('dockTitle') },
          h('div', { className: 'bb-dock-head' },
            h('span', { className: 'bb-dock-title' },
              h('span', { className: 'bb-dock-mark' }, h(BookmarkIcon, { size: 14 })),
              h('span', { className: 'bb-dock-name' }, t('dockTitle'))),
            h('button', {
              type: 'button', className: 'bb-dock-toggle', title: t('activate'), 'aria-label': t('activate'),
              onClick: () => {
                resetCompactSize();
                dock.activate();
              },
            }, h(PlusIcon, { size: 16 }))));
      }
      const offsetX = size?.offsetX || 0;
      const sizeStyle = size ? {
        width: `${size.width}px`, height: `${size.height}px`,
        marginLeft: offsetX ? `${offsetX}px` : undefined,
        maxWidth: offsetX ? `calc(100% - ${offsetX}px)` : undefined,
      } : undefined;
      const showTitle = !size || size.width >= 120;
      const showDockZoom = !size || size.width >= 200;
      const compactDockZoom = !!size && size.width < 240;
      const resizeHandles = [
        h('div', { key: 'top', className: 'bb-dock-resize', 'data-axis': 'top', title: t('dockResize'), onPointerDown: event => beginResize(event, 'top') }),
        h('div', { key: 'left', className: 'bb-dock-resize', 'data-axis': 'left', title: t('dockResize'), onPointerDown: event => beginResize(event, 'left') }),
        h('div', { key: 'right', className: 'bb-dock-resize', 'data-axis': 'right', title: t('dockResize'), onPointerDown: event => beginResize(event, 'right') }),
        h('div', { key: 'bottom', className: 'bb-dock-resize', 'data-axis': 'bottom', title: t('dockResize'), onPointerDown: event => beginResize(event, 'bottom') }),
        h('div', { key: 'corner', className: 'bb-dock-resize', 'data-axis': 'corner', title: t('dockResize'), onPointerDown: event => beginResize(event, 'bottom-right') },
          h('span', { className: 'bb-dock-resize-glyph' }, h(ResizeGripIcon))),
      ];
      const idle = !page.address;
      const collapseTitle = withShortcut('collapse', shortcuts);
      return h('section', {
        ref: cardRef, className: 'bb-dock', 'data-resizing': resizing ? 'true' : undefined,
        'data-narrow': narrow ? 'true' : undefined, 'data-tiny': tiny ? 'true' : undefined, 'data-short': short ? 'true' : undefined,
        'data-dock-compact': compactDockZoom ? 'true' : undefined,
        'aria-label': t('dockTitle'), style: sizeStyle,
      },
        h('div', { className: showTitle ? 'bb-dock-head' : 'bb-dock-head bb-dock-head--end' },
          showTitle ? h('span', { className: 'bb-dock-title' },
            h('span', { className: 'bb-dock-mark' }, h(BookmarkIcon, { size: 14 })),
            h('span', { className: 'bb-dock-name' }, t('dockTitle')),
            page.title ? h('span', { className: 'bb-dock-page', title: page.title }, page.title) : null) : null,
          showTitle && showDockZoom ? h(ZoomControls, { page, lane, className: 'bb-zoom--dock', shortcuts }) : null,
          h('button', {
            type: 'button', className: 'bb-dock-toggle', title: collapseTitle, 'aria-label': collapseTitle,
            onClick: () => dock.collapse(),
          }, h(MinusIcon, { size: 14 }))),
        short ? null : h('div', { className: 'bb-dock-body' },
          h('div', { className: 'bb-dock-host', ref: hostRef, 'data-hidden': idle ? 'true' : 'false' }),
          idle ? h('div', { className: 'bb-dock-idle' }, narrow ? h(BookmarkIcon, { size: 14 }) : t('dockIdle')) : null),
        resizeHandles);
    }

    let dockLocaleNotify = null;
    function apply(ctx) {
      ctx.effect(() => installStyles(), `${NS}:styles`);
      ctx.effect(() => ctx.locale.register(NS, DICTIONARY), `${NS}:dictionary`);
      try {
        if (typeof ctx.locale?.bind === 'function') boundTranslate = ctx.locale.bind(NS);
      } catch (error) { console.warn('[dsh-bookmark-bar] locale bind failed', error); }
      const syncLocale = () => {
        try {
          const snapshot = typeof ctx.locale?.getSnapshot === 'function' ? ctx.locale.getSnapshot() : null;
          const next = localeIsZh(snapshot?.active) ? 'zh' : 'en';
          if (next === dictionaryLocale) return;
          dictionaryLocale = next;
          notify();
          dockLocaleNotify?.();
        } catch (error) { console.warn('[dsh-bookmark-bar] locale sync failed', error); }
      };
      syncLocale();
      ctx.effect(() => ctx.locale.subscribe(syncLocale), `${NS}:locale-subscription`);
      const dock = createDock(ctx);
      currentDock = dock;
      dockLocaleNotify = dock.notifyLocale;
      ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist', id: PANEL_ID, order: 6, locale: NS,
        label: () => t('panel'),
      }, BookmarkPanelIcon)), `${NS}:sidebar-entry`);
      ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main', key: PANEL_ID, locale: NS,
      }, () => h(BookmarkBrowser, { ctx, dock, onClose: () => { try { ctx.layout?.selectPanel(null); } catch (error) {} } }))), `${NS}:main-panel`);
      ctx.effect(() => ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
        name: 'sidebar.footer.action', id: DOCK_ID, order: 2, locale: NS,
      }, props => h(BookmarkDock, { ctx, dock, lane: browserLane(), wide: props.wide !== false }))), `${NS}:workbench-dock`);
      // The lane outlives every panel mount; only the plugin itself retires it.
      ctx.effect(() => () => { if (currentDock === dock) currentDock = null; dockLocaleNotify = null; disposeBrowserLane(); }, `${NS}:lane`);
    }

    return { apply, inject: ['slots', 'locale', 'layout'] };
  },
});
