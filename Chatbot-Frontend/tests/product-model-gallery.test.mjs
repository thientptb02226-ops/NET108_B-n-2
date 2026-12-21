import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import { getProductModelGallery } from '../src/data/productModelGallery.ts';

const product = {id: 'pens', name: 'Bộ bút gel nhiều màu', category: 'stationery', currency: 'VND',
  description: '', model3dUrl: '/assets/models/stationery-gel-pens.glb',
  variants: [{id: 'real-variant', sku: 'DEMO-STAT-02', name: 'Tiêu chuẩn', priceVnd: 79000, stock: 12}]};

test('three pen samples have embedded GLBs and actual thumbnail files, preserving catalog variants', () => {
  const before = JSON.stringify(product);
  const gallery = getProductModelGallery(product);
  assert.deepEqual(gallery.map(model => model.id), ['blue', 'ivory', 'peach']);
  for (const model of gallery) {
    const bytes = fs.readFileSync(path.join(import.meta.dirname, '../public', model.src));
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const json = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
    assert.ok(json.meshes.length > 0);
    assert.ok(json.buffers.every(buffer => !buffer.uri));
    assert.ok(fs.statSync(path.join(import.meta.dirname, '../public', model.image)).size > 0);
  }
  assert.equal(JSON.stringify(product), before);
  assert.deepEqual(getProductModelGallery({...product, category: 'books'}), []);
  assert.deepEqual(getProductModelGallery({...product, model3dUrl: '/assets/models/custom.glb'}), []);
  assert.deepEqual(getProductModelGallery({...product, name: 'Unknown item', variants: [{sku: 'UNKNOWN'}]}), []);
});

test('actual detail page switches each 3D sample and image while buying the real catalog variant', () => {
  const states = []; let cursor = 0, purchased;
  const react = {
    createElement: (type, props, ...children) => ({type, props: {...props, children}}),
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], next => {states[index] = typeof next === 'function' ? next(states[index]) : next;}];
    }, useEffect() {}, useMemo: factory => factory(),
  };
  const component = name => Object.defineProperty(() => null, 'name', {value: name});
  const exports = {};
  const source = fs.readFileSync(path.join(import.meta.dirname, '../src/components/catalog/ProductDetailPage.tsx'), 'utf8');
  const js = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true}}).outputText;
  vm.runInNewContext(js, {exports, require: spec => {
    if (spec === 'react') return react;
    if (spec === '../../data/productModelGallery') return {getProductModelGallery};
    if (spec === '../../data/storeCatalogData') return {STORE_CATALOG_PRODUCTS: []};
    if (spec === '../../wishlist') return {getWishlist: () => []};
    if (spec === '../../api') return {formatVnd: value => String(value)};
    return new Proxy({}, {get: (_, name) => component(String(name))});
  }, localStorage: {getItem: () => null}, console});
  const render = () => {cursor = 0; return exports.ProductDetailPage({product, onBuyNow: (...args) => {purchased = args;}});};
  const nodes = tree => Array.isArray(tree) ? tree.flatMap(nodes) : tree && typeof tree === 'object' ? [tree, ...nodes(tree.props?.children)] : [];
  for (const model of getProductModelGallery(product)) {
    const button = nodes(render()).find(node => node.props?.['aria-label'] === `Xem mẫu ${model.name}`);
    button.props.onClick();
    const viewer = nodes(render()).find(node => node.type?.name === 'ProductModelViewer');
    assert.equal(viewer.props.src, model.src);
  }
  nodes(render()).find(node => node.type === 'button' && node.props.children.includes('Ảnh')).props.onClick();
  assert.ok(nodes(render()).some(node => node.type === 'img' && node.props.src === '/assets/models/pastel_pen_peach.png' && node.props.alt === product.name));
  const buy = nodes(render()).find(node => node.type === 'button' && nodes(node).some(child => child.type === 'span' && child.props.children.includes('Mua ngay')));
  buy.props.onClick();
  assert.equal(purchased[1], product.variants[0]);
  assert.equal(purchased[2], 1);
});
