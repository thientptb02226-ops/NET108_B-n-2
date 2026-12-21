import type { Product } from '../types';

// Original illustrative assets for the existing demo catalog; custom models take precedence.
export const STATIONERY_MODELS = [
  { file: 'stationery-planner.glb', skus: ['DEMO-STAT-01', 'ST-203-BRN', 'ST-203-OLV', 'ST-203-SND'] },
  { file: 'stationery-gel-pens.glb', skus: ['DEMO-STAT-02', 'ST-202-BLK', 'ST-202-BLU', 'ST-202-GRN'] },
  { file: 'stationery-highlighters.glb', skus: ['DEMO-STAT-03', 'ST-204-PST', 'ST-204-ERS', 'ST-204-WRM'] },
  { file: 'stationery-organizer.glb', skus: ['DEMO-STAT-04'] },
  { file: 'stationery-notebook.glb', skus: ['DEMO-STAT-05', 'ST-201-GRN', 'ST-201-BRN', 'ST-201-CRM'] },
  { file: 'stationery-folder.glb', skus: ['DEMO-STAT-06', 'ST-205-GRN', 'ST-205-CRM', 'ST-205-GRY'] },
  { file: 'stationery-pencils.glb', skus: ['DEMO-STAT-07'] },
  { file: 'stationery-ruler.glb', skus: ['DEMO-STAT-08'] },
  { file: 'stationery-sticky-notes.glb', skus: ['DEMO-STAT-09', 'ST-206-MRD', 'ST-206-FRS', 'ST-206-TRN'] },
  { file: 'stationery-washi-tape.glb', skus: ['DEMO-STAT-10'] },
];

export function withStationeryModel(product: Product): Product {
  if (product.category !== 'stationery' || (product.model3dUrl && product.model3dUrl !== '/assets/models/demo-study-set.glb')) return product;
  const asset = STATIONERY_MODELS.find(model => product.variants.some(variant => model.skus.includes(variant.sku)));
  return asset ? { ...product, model3dUrl: `/assets/models/${asset.file}` } : product;
}
