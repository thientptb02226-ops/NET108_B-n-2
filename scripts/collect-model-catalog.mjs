import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(path.join(root, 'Chatbot-Frontend/package.json'));
const ts = require('typescript');
const entries = new Map();
function literal(node) {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
  if (node.kind === ts.SyntaxKind.NullKeyword) return null;
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
  if (ts.isObjectLiteralExpression(node)) return Object.fromEntries(node.properties.map(p => [p.name.text, literal(p.initializer)]));
  if (ts.isAsExpression(node)) return literal(node.expression);
  throw new Error(`Unsupported catalog expression: ${node.getText().slice(0, 80)}`);
}
function add(product, source) {
  const existing = entries.get(product.id);
  if (existing) { existing.sources.push(source); return; }
  entries.set(product.id, { ...product, sources: [source] });
}
for (const [file, category] of [
  ['data/storeCatalogData.ts', null], ['components/catalog/StationerySectionView.tsx', 'stationery'],
  ['components/catalog/FashionSectionView.tsx', 'fashion'], ['components/catalog/GiftsSectionView.tsx', 'gifts'],
  ['components/catalog/BooksSectionView.tsx', 'books'],
]) {
  const source = `Chatbot-Frontend/src/${file}`;
  const ast = ts.createSourceFile(source, fs.readFileSync(path.join(root, source), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText() === 'STORE_CATALOG_PRODUCTS') {
      for (const product of literal(node.initializer)) add(product, source);
    }
    if (ts.isVariableDeclaration(node) && node.name.getText() === 'SHOWCASE_BOOKS') {
      for (const b of literal(node.initializer)) add({id: b.id, name: b.title, category, imageUrl: b.cover,
        variants: ['HC', 'PB'].map(type => ({id: `${b.id}-${type}`, sku: `${b.sku}-${type}`, name: type === 'HC' ? 'Bìa cứng cao cấp' : 'Bìa mềm tiêu chuẩn'}))}, source);
    }
    if (ts.isCallExpression(node) && ['makeRef', 'findProductRef'].includes(node.expression.getText()) && node.arguments.length >= 4) {
      const [id, name, , imageUrl] = node.arguments.map(literal);
      const variants = category === 'fashion' ? ['S', 'M', 'L'].map(size => ({id: `${id}-${size.toLowerCase()}`, sku: `${id.toUpperCase()}-${size}`, name: `Size ${size} · Chuẩn phom`}))
        : [1, 2].map(n => ({id: `${id}-v${n}`, sku: `${id.toUpperCase()}-0${n}`, name: category === 'stationery' ? (n === 1 ? 'Phiên bản Biển Xanh' : 'Phiên bản Cát Ấm') : (n === 1 ? 'Gói tiêu chuẩn + In/Khắc tên' : 'Kèm hộp quà ruy-băng đỏ')}));
      add({id, name, category, imageUrl, variants}, source);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
}
let apiCount = 0;
for (let page = 1; ; page++) {
  const response = await fetch(`http://localhost:5274/api/v1/products?page=${page}&pageSize=100`);
  if (!response.ok) throw new Error(`Cannot snapshot API catalog: ${response.status}`);
  const body = await response.json();
  for (const product of body.items) { add(product, 'api/v1/products'); apiCount++; }
  if (!body.items.length || page * body.pageSize >= body.total) break;
  if (page > 100) throw new Error('API pagination did not terminate');
}
const products = [...entries.values()];
fs.mkdirSync(path.join(root, 'data/model-handoff'), {recursive: true});
fs.writeFileSync(path.join(root, 'data/model-handoff/catalog.json'), JSON.stringify({snapshotDate: '2026-12-04', apiCount, products}, null, 2));
console.log(JSON.stringify({products: products.length, apiCount, categories: products.reduce((a,p) => (a[p.category] = (a[p.category] || 0) + 1, a), {})}));
for (const p of products) console.log(`${p.id}\t${p.category}\t${p.name}`);
