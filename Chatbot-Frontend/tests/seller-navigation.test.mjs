import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

// Exercise the actual App/header callbacks and returned route trees without a browser or heavy 3D modules.
function appHarness(startPath, user = { id: 'admin', email: 'admin@example.test', roles: ['Admin'] }) {
  const states = [], effects = [], components = new Map();
  let cursor = 0;
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  const location = new URL(startPath, 'http://localhost:3000');
  const logoutCalls = [];
  location.assign = value => { logoutCalls.push('redirect'); location.href = new URL(value, location).href; };
  const window = { location, localStorage: storage, sessionStorage: storage, scrollTo() {},
    addEventListener() {}, removeEventListener() {},
    history: { pushState(_state, _title, value) { location.href = new URL(value, location).href; } } };
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    Fragment: Symbol('Fragment'),
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], next => { states[index] = typeof next === 'function' ? next(states[index]) : next; }];
    },
    useEffect: effect => effects.push(effect),
  };
  const component = name => {
    if (!components.has(name)) components.set(name, Object.defineProperty(() => null, 'name', { value: name }));
    return components.get(name);
  };
  function load(file) {
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '../src', file), 'utf8');
    const js = ts.transpileModule(source, { compilerOptions: {
      module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true,
    } }).outputText;
    const exports = {};
    const require = spec => {
      if (spec === 'react') return react;
      if (spec === './api' || spec === '../../api') return { api: {
        getMe: () => Promise.resolve(user),
        logout: async () => { logoutCalls.push('logout'); },
      } };
      if (spec === './wishlist') return { getWishlist: () => [] };
      if (spec === './data/storeCatalogData') return { STORE_CATALOG_PRODUCTS: [] };
      if (spec === 'motion/react') return { motion: new Proxy({}, { get: (_, name) => component(`motion.${String(name)}`) }) };
      return new Proxy({}, { get: (_, name) => name === '__esModule' ? false : component(String(name)) });
    };
    vm.runInNewContext(js, { exports, require, window, document: {}, sessionStorage: storage,
      localStorage: storage, URLSearchParams, URL, console, setTimeout, clearTimeout }, { filename: file });
    return exports;
  }
  const { App } = load('App.tsx');
  const { StoreOverlayHeader } = load('components/common/StoreOverlayHeader.tsx');
  const render = () => { cursor = 0; effects.length = 0; return App(); };
  const nodes = tree => {
    if (Array.isArray(tree)) return tree.flatMap(nodes);
    if (!tree || typeof tree !== 'object') return [];
    return [tree, ...nodes(tree.props?.children)];
  };
  return { render, nodes, location, effects, StoreOverlayHeader, logoutCalls,
    async signIn() {
      render();
      const effect = effects.find(effect => effect.toString().includes('.getMe('));
      assert.ok(effect, 'Expected the real App authentication effect');
      effect(); await Promise.resolve(); await Promise.resolve();
    },
  };
}

for (const [action, tab] of [['account', 'account'], ['orders', 'orders']]) {
  test(`account dropdown ${action} action opens its page from a category`, async () => {
    const h = appHarness('/categories/stationery'); await h.signIn();
    const header = h.nodes(h.render()).find(node => node.type?.name === 'StoreOverlayHeader');
    header.props.navigation[action]();
    const page = h.nodes(h.render()).find(node => node.type?.name === 'CustomerAccountView');
    assert.equal(page?.props.initialTab, tab);
  });
}

test('signed-in account disclosure contains exactly the three requested actions', () => {
  const h = appHarness('/categories/stationery');
  let account = 0, orders = 0;
  const tree = h.StoreOverlayHeader({ currentUser: {email: 'buyer@example.test', roles: ['Customer']},
    navigation: {account: () => account++, orders: () => orders++} });
  const menu = h.nodes(tree).find(node => node.type === 'details' && 'data-account-menu' in node.props);
  assert.ok(menu);
  const buttons = h.nodes(menu).filter(node => node.type === 'button');
  assert.deepEqual(buttons.map(node => node.props.children.join('')), ['Thông tin cá nhân', 'Đơn hàng', 'Đăng xuất']);
  const event = { currentTarget: {closest: () => ({removeAttribute() {}})} };
  buttons[0].props.onClick(event); buttons[1].props.onClick(event);
  assert.equal(account, 1); assert.equal(orders, 1);
  const summary = {focused: false, focus() {this.focused = true;}};
  const details = {open: true, querySelector: () => summary};
  menu.props.onKeyDown({key: 'Escape', currentTarget: details});
  assert.equal(details.open, false); assert.equal(summary.focused, true);
});

test('account menu logs out before returning to the storefront', async () => {
  const h = appHarness('/categories/stationery');
  const tree = h.StoreOverlayHeader({navigation: {}, currentUser: {email: 'buyer@example.test', roles: []}});
  const menu = h.nodes(tree).find(node => node.type === 'details');
  const logout = h.nodes(menu).filter(node => node.type === 'button').at(-1);
  const button = {disabled: false};
  await logout.props.onClick({currentTarget: button});
  assert.equal(button.disabled, true);
  assert.deepEqual(h.logoutCalls, ['logout', 'redirect']);
  assert.equal(h.location.pathname, '/');
});

for (const route of ['/categories/stationery', '/categories/fashion', '/product/example', '/admin/overview']) {
  test(`seller button opens on the actual ${route} route and closes back to it`, async () => {
    const h = appHarness(route);
    await h.signIn();
    let tree = h.render();
    const header = h.nodes(tree).find(node => node.type?.name === 'StoreOverlayHeader');
    assert.ok(header, 'Expected the storefront header on this route');
    header.props.onOpenSellerPortal();
    tree = h.render();
    const seller = h.nodes(tree).find(node => node.type?.name === 'SellerBackOfficeModal' && node.props.isOpen);
    assert.ok(seller, 'Seller portal must render after clicking the header action');
    seller.props.onClose();
    h.render();
    assert.equal(h.location.pathname, route);
  });
}

test('books header can open seller portal through shared navigation without a dedicated callback', async () => {
  const h = appHarness('/categories/books'); await h.signIn();
  const books = h.nodes(h.render()).find(node => node.type?.name === 'BooksSectionView');
  assert.ok(books);
  const header = h.StoreOverlayHeader({ navigation: books.props.navigation, currentUser: { email: 'admin@example.test', roles: ['Admin'] } });
  const button = h.nodes(header).find(node => node.type === 'button' && node.props.title === 'Mở cổng quản trị người bán & kho hàng');
  assert.equal(typeof button?.props.onClick, 'function', 'Seller button must always have a working action');
  button.props.onClick();
  assert.ok(h.nodes(h.render()).some(node => node.type?.name === 'SellerBackOfficeModal' && node.props.isOpen));
});

test('direct guest seller route prompts login and opens seller portal after authentication', () => {
  const h = appHarness('/seller', null);
  const login = h.nodes(h.render()).find(node => node.type?.name === 'AuthModal' && node.props.isOpen);
  assert.ok(login, 'Guest must see a sign-in dialog');
  login.props.onAuthSuccess({ id: 'buyer', email: 'buyer@example.test', roles: [] });
  assert.ok(h.nodes(h.render()).some(node => node.type?.name === 'SellerBackOfficeModal' && node.props.isOpen));
});
