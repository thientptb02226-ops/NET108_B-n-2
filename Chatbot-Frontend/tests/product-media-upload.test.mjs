import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

function compile(file, require, extra = {}) {
  const source = fs.readFileSync(path.join(import.meta.dirname, '../src', file), 'utf8');
  const js = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true}}).outputText;
  const exports = {};
  vm.runInNewContext(js, {exports, require, AbortController, Error, console, ...extra});
  return exports;
}

test('API uploads FormData with bearer token and lets the browser set multipart boundaries', async () => {
  let request;
  const {api, setAuthToken} = compile('api.ts', () => ({}), {
    FormData, sessionStorage: {getItem: () => null, setItem() {}, removeItem() {}},
    fetch: async (url, options) => {request = {url, ...options};return {ok: true, json: async () => ({url: '/api/v1/product-assets/test.glb',kind: 'model'})};},
  });
  setAuthToken('test-token');
  const file = new File(['glTF'], 'pen.glb');
  await api.uploadProductAsset(file);
  assert.equal(request.url, '/api/v1/admin/product-assets');
  assert.equal(request.headers.Authorization, 'Bearer test-token');
  assert.equal(request.headers['Content-Type'], undefined);
  assert.equal(request.body.get('file').name, 'pen.glb');
});

test('locked-out login gives a recovery message and does not store a token', async () => {
  let stored = false;
  const {api} = compile('api.ts', () => ({}), {
    sessionStorage: {getItem: () => null, setItem() {stored = true;}, removeItem() {}},
    fetch: async () => ({ok: false,status: 401,json: async () => ({detail: 'LockedOut'})}),
  });
  await assert.rejects(api.login('admin@example.test','incorrect'), error => {
    assert.match(error.message, /15 phút/);
    assert.notEqual(error.message, 'LockedOut');
    assert.equal(error.status, 401);
    return true;
  });
  assert.equal(stored, false);
});

test('media fields validate type, upload image and model, show errors and release the save guard', async () => {
  const state = []; let cursor = 0, requestCount = 0, fail = false;
  const changed = {}, busy = [];
  const react = {
    useState(initial) {const i = cursor++;if (!(i in state)) state[i] = initial;return [state[i], next => {state[i] = next;}];},
    useRef: () => ({current: null}), useEffect() {},
  };
  const jsx = (type, props) => ({type, props});
  const {ProductMediaFields} = compile('components/admin/ProductMediaFields.tsx', spec => {
    if (spec === 'react') return react;
    if (spec === 'react/jsx-runtime') return {jsx, jsxs: jsx};
    if (spec === '../../api') return {api: {uploadProductAsset: async file => {
      requestCount++; if (fail) throw Error('Upload failed');
      return {url: `/api/v1/product-assets/${file.name}`, kind: file.name.endsWith('.glb') ? 'model' : 'image'};
    }}};
    return {ProductModelViewer: () => null};
  });
  const props = {imageUrl: '',model3dUrl: '',onImageChange: url => {changed.image = url;},onModelChange: url => {changed.model = url;},onBusyChange: value => busy.push(value)};
  const render = () => {cursor = 0;return ProductMediaFields(props);};
  const nodes = tree => Array.isArray(tree) ? tree.flatMap(nodes) : tree && typeof tree === 'object' ? [tree,...nodes(tree.props?.children)] : [];
  const input = kind => nodes(render()).find(n => n.type === 'input' && n.props.accept?.includes(kind));
  const select = async (kind, file) => {
    input(kind).props.onChange({target: {files: [file],value: 'selected'}});
    await Promise.resolve(); await Promise.resolve();
  };
  await select('.glb', new File(['x'],'bad.exe'));
  assert.equal(requestCount, 0);assert.ok(nodes(render()).some(n => n.props?.role === 'alert'));
  await select('.glb', new File(['x'],'pen.glb'));
  assert.equal(changed.model, '/api/v1/product-assets/pen.glb');
  await select('.png', new File(['x'],'photo.png'));
  assert.equal(changed.image, '/api/v1/product-assets/photo.png');
  assert.deepEqual(busy, [true,false,true,false]);
  fail = true;await select('.glb', new File(['x'],'failure.glb'));
  assert.ok(nodes(render()).some(n => n.props?.role === 'alert' && n.props.children === 'Upload failed'));
  assert.equal(busy.at(-1), false);
});
