/** Pure adapter for Antigravity. Product and variant IDs remain owned by the catalog. */
export function findModelEntry(product, manifest) {
  const byId = manifest.products.find(entry => entry.productId === product.id);
  if (byId) return byId;
  const skus = new Set((product.variants ?? []).map(variant => variant.sku));
  const matches = manifest.products.filter(entry => entry.skus.some(sku => skus.has(sku)));
  return matches.length === 1 ? matches[0] : null;
}

export function selectModelSample(entry, selectedVariant, previewSampleId) {
  if (!entry) return null;
  const preview = entry.samples.find(sample => sample.id === previewSampleId);
  if (preview) return preview;
  return entry.samples.find(sample => sample.variantId === selectedVariant?.id)
    ?? entry.samples.find(sample => sample.sku && sample.sku === selectedVariant?.sku)
    ?? entry.samples[0] ?? null;
}
