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
      if (spec === './api') return { api: { getMe: () => Promise.resolve(user) } };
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
  return { render, nodes, location, effects, StoreOverlayHeader,
    async signIn() {
      render();
      const effect = effects.find(effect => effect.toString().includes('.getMe('));
      assert.ok(effect, 'Expected the real App authentication effect');
      effect(); await Promise.resolve(); await Promise.resolve();
    },
  };
}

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
