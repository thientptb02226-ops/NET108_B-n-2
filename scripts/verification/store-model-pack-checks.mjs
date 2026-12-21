import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {findModelEntry, selectModelSample} from '../handoff/resolve-store-models.mjs';
const root=path.resolve(import.meta.dirname,'../..');
const pack=path.join(root,'assets/commerce-models');
const manifest=JSON.parse(fs.readFileSync(path.join(pack,'manifest.json')));
const catalog=JSON.parse(fs.readFileSync(path.join(root,'data/model-handoff/catalog.json')));
assert.equal(manifest.products.length,catalog.products.length);
assert.equal(new Set(manifest.products.map(p=>p.productId)).size,manifest.products.length);
const paths=new Set();
for(const product of catalog.products){
 const entry=findModelEntry(product,manifest);assert.ok(entry,product.id);
 assert.equal(entry.productId,product.id);assert.equal(entry.category,product.category);
 for(const variant of product.variants){
  const sample=selectModelSample(entry,variant);assert.equal(sample.variantId,variant.id);
  assert.equal(sample.sku,variant.sku);
 }
 for(const sample of entry.samples){
  assert.match(sample.src,/^\/assets\/store-models\/models\/[a-zA-Z0-9_-]+\.glb$/);
  const bytes=fs.readFileSync(path.join(pack,sample.src.replace('/assets/store-models/','')));
  assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sample.sha256);
  const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  assert.ok(json.meshes.length>0);assert.ok(json.buffers.every(b=>!b.uri));
  assert.ok((json.images??[]).every(i=>!i.uri&&i.bufferView!==undefined));
  for(const accessor of json.accessors){assert.ok(accessor.count>0);assert.ok((accessor.min??[]).every(Number.isFinite));assert.ok((accessor.max??[]).every(Number.isFinite));}
  const image=fs.readFileSync(path.join(pack,sample.image.replace('/assets/store-models/','')));
  assert.equal(image.subarray(1,4).toString(),'PNG');paths.add(sample.src);
 }
}
// Exact route that previously displayed the generic notebook-and-pen model.
const seaside=findModelEntry({id:'sb-02',variants:[]},manifest);
assert.equal(seaside.kind,'pen');
for(const color of ['blue','ivory','peach']){
 const id=`pastel_pen_${color}`;const sample=selectModelSample(seaside,null,id);
 assert.equal(sample.variantId,null);
 const original=fs.readFileSync(path.join(root,`Chatbot-Frontend/public/assets/models/${id}.glb`));
 assert.equal(createHash('sha256').update(original).digest('hex'),sample.sha256);
}
const bySku=findModelEntry({id:'new-db-id',variants:[{sku:'SB-02-01'}]},manifest);
assert.equal(bySku.productId,'sb-02');
assert.equal(findModelEntry({id:'unknown',variants:[]},manifest),null);
assert.equal(findModelEntry({id:'unknown',variants:[{sku:'AMBIGUOUS'}]}, {products:[{skus:['AMBIGUOUS']},{skus:['AMBIGUOUS']}]}),null);
console.log(`PASS: ${manifest.products.length} products, ${paths.size} GLBs, all catalog variants, embedded assets, hashes, thumbnails, sb-02 regression and SKU fallback.`);
