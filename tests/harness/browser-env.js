/**
 * tests/harness/browser-env.js
 * 
 * Lightweight, zero-dependency browser environment sandbox for Node.js 24+.
 * Simulates DOM, Window, LocalStorage, and standard browser primitives using
 * Node.js native `node:vm`, `node:fs`, and `node:path`.
 * 
 * Zero external dependencies (no JSDOM, no Puppeteer, no external packages).
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..');

/**
 * In-memory MockStorage implementing the Web Storage API (localStorage/sessionStorage).
 */
class MockStorage {
  constructor() {
    this._store = new Map();
  }

  getItem(key) {
    const k = String(key);
    return this._store.has(k) ? this._store.get(k) : null;
  }

  setItem(key, value) {
    this._store.set(String(key), String(value));
  }

  removeItem(key) {
    this._store.delete(String(key));
  }

  clear() {
    this._store.clear();
  }

  get length() {
    return this._store.size;
  }

  key(index) {
    return Array.from(this._store.keys())[index] || null;
  }
}

function createMockStyle() {
  const store = {};
  return new Proxy(store, {
    get(target, prop) {
      if (prop === 'setProperty') {
        return (name, value) => { target[name] = String(value); };
      }
      if (prop === 'removeProperty') {
        return (name) => {
          const prev = target[name];
          delete target[name];
          return prev;
        };
      }
      if (prop === 'getPropertyValue') {
        return (name) => target[name] || '';
      }
      return target[prop] || '';
    },
    set(target, prop, value) {
      target[prop] = String(value);
      return true;
    }
  });
}

/**
 * Lightweight MockElement providing standard DOM properties and methods.
 */
class MockElement {
  constructor(tagName = 'div', attributes = {}, id = '', className = '') {
    this.tagName = tagName.toUpperCase();
    this.attributes = { ...attributes };
    this.id = id || attributes.id || '';
    if (className) this.attributes.class = className;

    this.children = [];
    this.parentNode = null;
    this._textContent = '';
    this._innerHTML = '';
    this.value = attributes.value || '';
    this.checked = attributes.checked !== undefined ? true : false;
    this.hidden = attributes.hidden !== undefined ? true : false;
    this.disabled = attributes.disabled !== undefined ? true : false;
    this.type = attributes.type || 'text';
    this.style = createMockStyle();
    this.dataset = {};
    this.eventListeners = {};

    // Initialize dataset from attributes
    for (const [attr, val] of Object.entries(this.attributes)) {
      if (attr.startsWith('data-')) {
        const camel = attr.slice(5).replace(/-([a-z])/g, (_, g) => g.toUpperCase());
        this.dataset[camel] = val;
      }
    }

    // Set-backed classList mock
    const initialClasses = (this.attributes.class || className || '')
      .split(/\s+/)
      .filter(Boolean);
    const classSet = new Set(initialClasses);
    const self = this;

    this.classList = {
      add(...tokens) {
        tokens.forEach(t => classSet.add(t));
        self.attributes.class = Array.from(classSet).join(' ');
      },
      remove(...tokens) {
        tokens.forEach(t => classSet.delete(t));
        self.attributes.class = Array.from(classSet).join(' ');
      },
      toggle(token, force) {
        let result;
        if (force === true) {
          classSet.add(token);
          result = true;
        } else if (force === false) {
          classSet.delete(token);
          result = false;
        } else if (classSet.has(token)) {
          classSet.delete(token);
          result = false;
        } else {
          classSet.add(token);
          result = true;
        }
        self.attributes.class = Array.from(classSet).join(' ');
        return result;
      },
      contains(token) {
        return classSet.has(token);
      },
      toString() {
        return Array.from(classSet).join(' ');
      }
    };
  }

  get options() {
    return this.children.filter(c => c.tagName === 'OPTION');
  }

  get selectedIndex() {
    const opts = this.options;
    return opts.findIndex(o => o.value === this.value);
  }

  contains(child) {
    let curr = child;
    while (curr) {
      if (curr === this) return true;
      curr = curr.parentNode;
    }
    return false;
  }

  get id() {
    return this.attributes.id || '';
  }

  set id(val) {
    const sVal = String(val || '');
    this.attributes.id = sVal;
    if (this._ownerDocument && sVal) {
      this._ownerDocument.elementsById.set(sVal, this);
    }
  }

  get className() {
    return this.attributes.class || '';
  }

  set className(val) {
    this.attributes.class = String(val);
    const tokens = String(val).split(/\s+/).filter(Boolean);
    this.classList = {
      ...this.classList,
      contains: (t) => tokens.includes(t),
      toString: () => tokens.join(' ')
    };
  }

  get textContent() {
    if (this.children.length === 0) return this._textContent;
    return this.children.map(c => c.textContent).join('');
  }

  set textContent(val) {
    this._textContent = String(val ?? '');
    this.children = [];
  }

  get innerHTML() {
    if (this._innerHTML) return this._innerHTML;
    return this.textContent;
  }

  set innerHTML(val) {
    this._innerHTML = String(val ?? '');
    this._textContent = this._innerHTML.replace(/<[^>]*>/g, '');
    this.children = [];
    if (this._ownerDocument && this._innerHTML.includes('<')) {
      parseHtmlInto(this._innerHTML, this, this._ownerDocument);
    }
  }

  getAttribute(name) {
    return this.attributes[name] !== undefined ? this.attributes[name] : null;
  }

  setAttribute(name, val) {
    const sVal = String(val);
    this.attributes[name] = sVal;
    if (name === 'id') this.id = sVal;
    if (name === 'class') this.className = sVal;
    if (name === 'hidden') this.hidden = true;
    if (name === 'disabled') this.disabled = true;
    if (name.startsWith('data-')) {
      const camel = name.slice(5).replace(/-([a-z])/g, (_, g) => g.toUpperCase());
      this.dataset[camel] = sVal;
    }
  }

  hasAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attributes, name);
  }

  removeAttribute(name) {
    delete this.attributes[name];
    if (name === 'hidden') this.hidden = false;
    if (name === 'disabled') this.disabled = false;
    if (name.startsWith('data-')) {
      const camel = name.slice(5).replace(/-([a-z])/g, (_, g) => g.toUpperCase());
      delete this.dataset[camel];
    }
  }

  addEventListener(event, handler, options) {
    if (!this.eventListeners[event]) this.eventListeners[event] = [];
    this.eventListeners[event].push(handler);
  }

  removeEventListener(event, handler) {
    if (this.eventListeners[event]) {
      this.eventListeners[event] = this.eventListeners[event].filter(h => h !== handler);
    }
  }

  dispatchEvent(event) {
    event.target = this;
    event.currentTarget = this;
    const handlers = this.eventListeners[event.type] || [];
    for (const h of handlers) {
      try {
        h.call(this, event);
      } catch (err) {
        console.error(`Error in event listener for ${event.type}:`, err);
      }
    }
    return !event.defaultPrevented;
  }

  click() {
    const event = {
      type: 'click',
      target: this,
      currentTarget: this,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
      stopPropagation() {},
      stopImmediatePropagation() {},
      hasAttribute: (a) => this.hasAttribute(a),
      getAttribute: (a) => this.getAttribute(a)
    };
    return this.dispatchEvent(event);
  }

  appendChild(child) {
    if (!child) return child;
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) {
      child.parentNode = null;
      this.children.splice(idx, 1);
    }
    return child;
  }

  insertBefore(newChild, refChild) {
    if (!refChild) return this.appendChild(newChild);
    const idx = this.children.indexOf(refChild);
    if (idx !== -1) {
      newChild.parentNode = this;
      this.children.splice(idx, 0, newChild);
    } else {
      this.appendChild(newChild);
    }
    return newChild;
  }

  replaceChild(newChild, oldChild) {
    const idx = this.children.indexOf(oldChild);
    if (idx !== -1) {
      oldChild.parentNode = null;
      newChild.parentNode = this;
      this.children[idx] = newChild;
    }
    return oldChild;
  }

  remove() {
    if (this.parentNode) {
      this.parentNode.removeChild(this);
    }
  }

  getBoundingClientRect() {
    return {
      top: 100,
      left: 100,
      bottom: 200,
      right: 300,
      width: 200,
      height: 100,
      x: 100,
      y: 100
    };
  }

  scrollIntoView() {}
  focus() {}
  blur() {}

  matches(selector) {
    if (!selector) return false;
    const s = selector.trim();
    if (s.startsWith('#')) return this.id === s.slice(1);
    if (s.startsWith('.')) return this.classList.contains(s.slice(1));
    if (s.startsWith('[') && s.endsWith(']')) {
      const attr = s.slice(1, -1);
      if (attr.includes('=')) {
        const [k, v] = attr.split('=').map(x => x.replace(/['"]/g, '').trim());
        return this.getAttribute(k) === v;
      }
      return this.hasAttribute(attr);
    }
    return this.tagName.toLowerCase() === s.toLowerCase();
  }

  closest(selector) {
    let curr = this;
    while (curr) {
      if (curr.matches && curr.matches(selector)) return curr;
      curr = curr.parentNode;
    }
    return null;
  }

  querySelector(selector) {
    return querySelectorIn(this, selector);
  }

  querySelectorAll(selector) {
    return querySelectorAllIn(this, selector);
  }
}

/**
 * Helper to match selectors within element trees
 */
function querySelectorIn(root, selector) {
  const all = querySelectorAllIn(root, selector);
  return all.length > 0 ? all[0] : null;
}

function querySelectorAllIn(root, selector) {
  const results = [];
  const s = selector.trim();

  // Multi-selector: "a, b"
  if (s.includes(',')) {
    const subSelectors = s.split(',').map(x => x.trim());
    for (const sub of subSelectors) {
      results.push(...querySelectorAllIn(root, sub));
    }
    return Array.from(new Set(results));
  }

  // Descendant selector: "parent child"
  if (s.includes(' ')) {
    const parts = s.split(/\s+/).filter(Boolean);
    let candidates = [root];
    for (const part of parts) {
      const nextCandidates = [];
      for (const cand of candidates) {
        nextCandidates.push(...querySelectorAllIn(cand, part));
      }
      candidates = nextCandidates;
    }
    return Array.from(new Set(candidates));
  }

  function traverse(node) {
    if (!node || !node.children) return;
    for (const child of node.children) {
      if (child.matches && child.matches(s)) {
        results.push(child);
      }
      traverse(child);
    }
  }

  traverse(root);
  return results;
}

/**
 * Fast regex parser for HTML markup to seed elements into mock DOM.
 */
function parseHtmlInto(htmlContent, parent, doc) {
  const tagRegex = /<([a-zA-Z0-9\-]+)([^>]*)>/g;
  let match;

  while ((match = tagRegex.exec(htmlContent)) !== null) {
    const tagName = match[1].toLowerCase();
    const rawAttrs = match[2];

    // Skip closing tags or comments
    if (tagName.startsWith('/') || tagName.startsWith('!')) continue;

    const attributes = {};
    const attrRegex = /([a-zA-Z0-9\-]+)(?:=["']([^"']*)["']|(=[^\s>]+))?/g;
    let attrMatch;

    while ((attrMatch = attrRegex.exec(rawAttrs)) !== null) {
      const attrName = attrMatch[1];
      const attrVal = attrMatch[2] !== undefined ? attrMatch[2] : (attrMatch[3] ? attrMatch[3].slice(1) : '');
      attributes[attrName] = attrVal;
    }

    const id = attributes.id || '';
    const className = attributes.class || '';

    const el = new MockElement(tagName, attributes, id, className);
    el._ownerDocument = doc;
    if (doc) {
      doc.registerElement(el);
      if (id) {
        doc.elementsById.set(id, el);
      }
    }
    if (parent) {
      parent.appendChild(el);
    }
  }
}

function parseIndexHtml(htmlContent, doc) {
  parseHtmlInto(htmlContent, doc.body, doc);
}

/**
 * MockDocument representing document in browser
 */
class MockDocument {
  constructor() {
    this.elementsById = new Map();
    this.allElements = [];
    this.documentElement = new MockElement('html');
    this.head = new MockElement('head');
    this.body = new MockElement('body');
    this.documentElement._ownerDocument = this;
    this.head._ownerDocument = this;
    this.body._ownerDocument = this;
    this.documentElement.appendChild(this.head);
    this.documentElement.appendChild(this.body);
    this.title = 'LOG Calendar';
    this.eventListeners = {};
  }

  registerElement(el) {
    el._ownerDocument = this;
    this.allElements.push(el);
    if (el.id) {
      this.elementsById.set(el.id, el);
    }
  }

  getElementById(id) {
    return this.elementsById.get(String(id)) || null;
  }

  createElement(tagName) {
    const el = new MockElement(tagName);
    el._ownerDocument = this;
    this.registerElement(el);
    return el;
  }

  querySelector(selector) {
    const s = String(selector).trim();
    if (s.startsWith('#') && !s.includes(' ') && !s.includes('.')) {
      return this.getElementById(s.slice(1));
    }
    return querySelectorIn(this.documentElement, s);
  }

  querySelectorAll(selector) {
    return querySelectorAllIn(this.documentElement, String(selector));
  }

  addEventListener(event, handler) {
    if (!this.eventListeners[event]) this.eventListeners[event] = [];
    this.eventListeners[event].push(handler);
  }

  removeEventListener(event, handler) {
    if (this.eventListeners[event]) {
      this.eventListeners[event] = this.eventListeners[event].filter(h => h !== handler);
    }
  }

  dispatchEvent(event) {
    const handlers = this.eventListeners[event.type] || [];
    for (const h of handlers) h(event);
    return true;
  }
}

/**
 * Creates an isolated browser sandbox environment inside a Node.js VM context.
 */
function createBrowserEnv(options = {}) {
  const { parseHtml = true } = options;

  const doc = new MockDocument();
  const localStorage = new MockStorage();
  const sessionStorage = new MockStorage();

  if (parseHtml) {
    const indexPath = path.join(PROJECT_ROOT, 'index.html');
    if (fs.existsSync(indexPath)) {
      const htmlContent = fs.readFileSync(indexPath, 'utf8');
      parseIndexHtml(htmlContent, doc);
    }
  }

  const activeTimers = new Set();
  const activeIntervals = new Set();

  const mockSetTimeout = (fn, delay = 0, ...args) => {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      try {
        fn(...args);
      } catch (err) {
        // Suppress unhandled rejections during test teardown
      }
    }, delay);
    if (id && typeof id.unref === 'function') id.unref();
    activeTimers.add(id);
    return id;
  };

  const mockClearTimeout = (id) => {
    activeTimers.delete(id);
    clearTimeout(id);
  };

  const mockSetInterval = (fn, delay = 0, ...args) => {
    const id = setInterval(fn, delay, ...args);
    if (id && typeof id.unref === 'function') id.unref();
    activeIntervals.add(id);
    return id;
  };

  const mockClearInterval = (id) => {
    activeIntervals.delete(id);
    clearInterval(id);
  };

  const windowListeners = {};

  const win = {
    document: doc,
    localStorage,
    sessionStorage,
    location: {
      href: 'http://localhost/',
      origin: 'http://localhost',
      protocol: 'http:',
      host: 'localhost',
      hostname: 'localhost',
      port: '',
      pathname: '/',
      search: '',
      hash: ''
    },
    history: {
      state: null,
      pushState(state, title, url) { this.state = state; },
      replaceState(state, title, url) { this.state = state; }
    },
    navigator: {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LOG-Calendar-TestHarness',
      language: 'es-ES',
      languages: ['es-ES', 'es', 'en'],
      onLine: true,
      serviceWorker: {
        register: () => Promise.resolve({ scope: '/' }),
        controller: null
      }
    },
    innerWidth: 1200,
    innerHeight: 800,
    scrollX: 0,
    scrollY: 0,
    matchMedia: (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() { return true; }
    }),
    getComputedStyle: (el) => {
      return el && el.style ? el.style : {};
    },
    requestAnimationFrame: (cb) => {
      return mockSetTimeout(() => cb(Date.now()), 16);
    },
    cancelAnimationFrame: (id) => {
      mockClearTimeout(id);
    },
    addEventListener: (event, handler, opts) => {
      if (!windowListeners[event]) windowListeners[event] = [];
      windowListeners[event].push(handler);
    },
    removeEventListener: (event, handler) => {
      if (windowListeners[event]) {
        windowListeners[event] = windowListeners[event].filter(h => h !== handler);
      }
    },
    dispatchEvent: (event) => {
      const handlers = windowListeners[event.type] || [];
      for (const h of handlers) h(event);
      return true;
    },
    alert: () => {},
    confirm: () => true,
    prompt: () => null,
    scrollTo: () => {},
    scrollBy: () => {},
    DOMParser: class MockDOMParser {
      parseFromString() { return doc; }
    },
    setTimeout: mockSetTimeout,
    clearTimeout: mockClearTimeout,
    setInterval: mockSetInterval,
    clearInterval: mockClearInterval,
    App: {
      Tracker: {
        getDefaultRoutineHabits: () => []
      }
    }
  };

  // Build VM Sandbox with globals
  const sandbox = {
    window: win,
    document: doc,
    localStorage,
    sessionStorage,
    navigator: win.navigator,
    location: win.location,
    history: win.history,
    matchMedia: win.matchMedia,
    getComputedStyle: win.getComputedStyle,
    requestAnimationFrame: win.requestAnimationFrame,
    cancelAnimationFrame: win.cancelAnimationFrame,
    App: win.App,
    console,
    Date,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Intl,
    Set,
    Map,
    Promise,
    setTimeout: mockSetTimeout,
    clearTimeout: mockClearTimeout,
    setInterval: mockSetInterval,
    clearInterval: mockClearInterval
  };

  sandbox.global = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = win;

  const context = vm.createContext(sandbox);

  const teardown = () => {
    for (const id of activeTimers) clearTimeout(id);
    activeTimers.clear();
    for (const id of activeIntervals) clearInterval(id);
    activeIntervals.clear();
  };

  return {
    context,
    window: win,
    document: doc,
    localStorage,
    sessionStorage,
    teardown
  };
}

/**
 * Standard project script order matching index.html
 */
const SCRIPT_ORDER = [
  'js/core/constants.js',
  'js/core/utils.js',
  'js/core/i18n.js',
  'js/core/sound.js',
  'js/core/state.js',
  'js/features/tasks.js',
  'js/infrastructure/storage.js',
  'js/features/calendar.js',
  'js/features/tracker.js',
  'js/features/stats.js',
  'js/features/insights.js',
  'js/features/periods.js',
  'js/features/wrapped.js',
  'js/features/settings.js',
  'js/features/tutorial.js',
  'js/features/updater.js',
  'js/ui/theme.js',
  'js/ui/dock.js',
  'js/ui/day-panel.js',
  'js/main.js'
];

/**
 * Loads a single script into the VM context.
 */
function loadScript(env, relativeScriptPath) {
  const fullPath = path.isAbsolute(relativeScriptPath)
    ? relativeScriptPath
    : path.join(PROJECT_ROOT, relativeScriptPath);

  if (!fs.existsSync(fullPath)) {
    throw new Error(`Script not found: ${fullPath}`);
  }

  const code = fs.readFileSync(fullPath, 'utf8');
  const script = new vm.Script(code, { filename: fullPath });
  script.runInContext(env.context);
}

/**
 * Loads multiple scripts into the VM context.
 */
function loadAppScripts(env, scriptList = SCRIPT_ORDER) {
  for (const scriptPath of scriptList) {
    loadScript(env, scriptPath);
  }
}

/**
 * Convenience helper to initialize a full running App instance.
 */
function setupFullApp(options = {}) {
  const { initFallbackState = true, customState = null } = options;
  const env = createBrowserEnv({ parseHtml: true });

  loadAppScripts(env);

  const App = env.window.App;

  if (initFallbackState && App.Storage && typeof App.Storage.createFallbackState === 'function') {
    const fallback = App.Storage.createFallbackState();
    App.State.state = customState ? { ...fallback, ...customState } : fallback;
    App.State.selectedDate = App.Utils?.toDateKey?.(new Date()) || '2026-10-25';
    if (App.State.syncConfigFromState) {
      App.State.syncConfigFromState();
    }
  }

  return {
    env,
    window: env.window,
    document: env.document,
    localStorage: env.localStorage,
    App,
    teardown: env.teardown
  };
}

module.exports = {
  createBrowserEnv,
  loadScript,
  loadAppScripts,
  setupFullApp,
  SCRIPT_ORDER,
  PROJECT_ROOT,
  MockElement,
  MockDocument,
  MockStorage
};
