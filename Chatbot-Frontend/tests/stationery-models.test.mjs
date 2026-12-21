import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { STATIONERY_MODELS, withStationeryModel } from '../src/data/stationeryModels.ts';

const root = path.resolve(import.meta.dirname, '..');
const product = (sku, extra = {}) => ({
  id: 'fixture', name: 'Fixture', description: 'Fixture', category: 'stationery', currency: 'VND',
  variants: [{ id: 'variant', sku, name: 'Standard', priceVnd: 1000, stock: 1 }], ...extra,
});

test('all ten live stationery SKUs resolve to distinct, valid, self-contained GLBs', () => {
  const hashes = new Set();
  for (let i = 1; i <= 10; i++) {
    const item = withStationeryModel(product(`DEMO-STAT-${String(i).padStart(2, '0')}`));
    assert.ok(item.model3dUrl?.startsWith('/assets/models/stationery-'));
    const bytes = fs.readFileSync(path.join(root, 'public', item.model3dUrl));
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
    assert.equal(bytes.readUInt32LE(4), 2);
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    assert.ok(bytes.length < 1_500_000);
    const jsonLength = bytes.readUInt32LE(12);
    assert.equal(bytes.toString('ascii', 16, 20), 'JSON');
    const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
    assert.ok(gltf.meshes.length && gltf.scenes[0].nodes.length);
    assert.ok(gltf.buffers.every(buffer => !buffer.uri), 'Geometry must be embedded');
    assert.ok((gltf.images ?? []).every(image => !image.uri && image.bufferView !== undefined), 'Textures must be embedded');
    for (const accessor of gltf.accessors) {
      assert.ok(accessor.count > 0);
      assert.ok((accessor.min ?? []).every(Number.isFinite));
      assert.ok((accessor.max ?? []).every(Number.isFinite));
    }
    hashes.add(createHash('sha256').update(bytes).digest('hex'));
  }
  assert.equal(hashes.size, 10, 'Products must not share the old generic scene');
});

test('catalog aliases resolve correctly without replacing custom or unrelated product models', () => {
  for (const model of STATIONERY_MODELS) {
    for (const sku of model.skus) assert.equal(withStationeryModel(product(sku)).model3dUrl, `/assets/models/${model.file}`);
  }
  const custom = product('DEMO-STAT-01', { model3dUrl: '/assets/models/my-custom.glb' });
  assert.equal(withStationeryModel(custom), custom);
  const fashion = product('DEMO-STAT-01', { category: 'fashion' });
  assert.equal(withStationeryModel(fashion), fashion);
  const unknown = product('NEW-SKU');
  assert.equal(withStationeryModel(unknown), unknown);
  assert.equal(withStationeryModel(product('DEMO-STAT-07', { model3dUrl: '/assets/models/demo-study-set.glb' })).model3dUrl,
    '/assets/models/stationery-pencils.glb');
});
