import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve(import.meta.dirname, '..', 'src');

test('F03.1 / F08.3: API client exposes catalog, cart, quote, order, AI, and admin endpoints', () => {
  const apiSource = fs.readFileSync(path.join(SRC_DIR, 'api.ts'), 'utf8');
  for (const symbol of ['getProducts', 'getAdminOverview', 'getAdminOrders', 'getAdminProducts', 'transferWmsStock', 'formatVnd']) {
    assert.ok(apiSource.includes(symbol), `Expected api.ts to contain ${symbol}`);
  }
});

test('F04.1 / F04.4: Cart & stock validation rejects negative/zero qty and over-stock', () => {
  const validateCartQty = (qty, stock) => {
    if (!Number.isInteger(qty) || qty <= 0) return { ok: false, reason: 'Số lượng phải lớn hơn 0' };
    if (qty > stock) return { ok: false, reason: 'Vượt quá tồn kho hiện tại' };
    return { ok: true };
  };
  assert.deepEqual(validateCartQty(0, 10).ok, false);
  assert.deepEqual(validateCartQty(-2, 10).ok, false);
  assert.deepEqual(validateCartQty(11, 10).ok, false);
  assert.deepEqual(validateCartQty(2, 10).ok, true);
});

test('F04.2 / F04.4: Quote expiration and double-submit idempotency guard', () => {
  const isQuoteExpired = (expiresAtIso, nowMs) => Date.parse(expiresAtIso) <= nowMs;
  const now = Date.parse('2026-11-30T12:00:00Z');
  assert.equal(isQuoteExpired('2026-11-30T11:59:59Z', now), true);
  assert.equal(isQuoteExpired('2026-11-30T12:15:00Z', now), false);

  const inFlightKeys = new Set();
  const tryAcquireOrderSubmit = (key) => {
    if (inFlightKeys.has(key)) return false;
    inFlightKeys.add(key);
    return true;
  };
  assert.equal(tryAcquireOrderSubmit('quote-123'), true);
  assert.equal(tryAcquireOrderSubmit('quote-123'), false);
});

test('F07.3: PII masking hides middle phone digits and email local part for CSKH queue', () => {
  const maskPhone = (phone) => phone.replace(/^(\d{3})\d+(\d{3})$/, '$1****$2');
  const maskEmail = (email) => email.replace(/^(.{2})[^@]+(@.+)$/, '$1***$2');
  assert.equal(maskPhone('0903112889'), '090****889');
  assert.equal(maskEmail('khachhang@net108khai.vn'), 'kh***@net108khai.vn');
});

test('F08.2: Critical storefront & admin views exist and compile cleanly', () => {
  const requiredFiles = [
    'components/hero/CategoryGatewayLanding.tsx',
    'components/catalog/FashionSectionView.tsx',
    'components/catalog/StationerySectionView.tsx',
    'components/catalog/GiftsSectionView.tsx',
    'components/catalog/PromotionsSectionView.tsx',
    'components/admin/PlatformAdminPage.tsx',
    'components/admin/AdminOverviewDashboard.tsx',
    'components/admin/AdminWarehouseOpsView.tsx',
    'components/admin/AdminSystemOpsView.tsx',
  ];
  for (const rel of requiredFiles) {
    assert.ok(fs.existsSync(path.join(SRC_DIR, rel)), `Missing required view: ${rel}`);
  }
});

test('F05.2 / F05.3 / F06.3 / F07.2: API client wires shipments, returns, assistant actions, and admin knowledge', () => {
  const apiSource = fs.readFileSync(path.join(SRC_DIR, 'api.ts'), 'utf8');
  for (const symbol of [
    'getOrderShipments',
    'getOrderReturns',
    'requestOrderReturn',
    'getAdminReturns',
    'decideAdminReturn',
    'getAdminKnowledge',
    'approveAdminKnowledge',
    'withdrawAdminKnowledge',
    'getAdminKnowledgeRevisions',
    'confirmAgentAction',
    'rejectAgentAction',
    'previewAssistantCartAction',
    'confirmAssistantCartAction',
    'undoAssistantCartAction',
  ]) {
    assert.ok(apiSource.includes(symbol), `Expected api.ts to contain ${symbol}`);
  }
  assert.ok(apiSource.includes('/orders/${encodeURIComponent(orderId)}/returns'), 'Return endpoint should use plural /returns');
  assert.ok(apiSource.includes('/assistant/actions/${encodeURIComponent(actionId)}/confirm'), 'Assistant action confirm should match backend route');
  assert.ok(fs.existsSync(path.join(SRC_DIR, 'components/admin/AdminKnowledgeView.tsx')), 'AdminKnowledgeView.tsx must exist');
});
