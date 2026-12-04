import type { Product } from '../types';

const PASTEL_PENS = [
  { id: 'blue', name: 'Xanh pastel', src: '/assets/models/pastel_pen_blue.glb', image: '/assets/models/pastel_pen_blue.png' },
  { id: 'ivory', name: 'Kem ngà', src: '/assets/models/pastel_pen_ivory.glb', image: '/assets/models/pastel_pen_ivory.png' },
  { id: 'peach', name: 'Hồng đào', src: '/assets/models/pastel_pen_peach.glb', image: '/assets/models/pastel_pen_peach.png' },
];

// Visual samples do not create purchasable variants or change catalog prices/stock.
export function getProductModelGallery(product: Product) {
  const penSkus = ['DEMO-STAT-02', 'ST-202-BLK', 'ST-202-BLU', 'ST-202-GRN'];
  const defaultModels = ['/assets/models/demo-study-set.glb', '/assets/models/stationery-gel-pens.glb'];
  if (product.category !== 'stationery' || !product.variants.some(v => penSkus.includes(v.sku))) return [];
  if (product.model3dUrl && !defaultModels.includes(product.model3dUrl)) return [];
  return PASTEL_PENS;
}
