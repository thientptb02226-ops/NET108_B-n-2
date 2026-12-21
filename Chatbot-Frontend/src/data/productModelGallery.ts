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
  const isStationery = !product.category || product.category === 'stationery' || product.category === 'tools';
  const isGelPen =
    product.id === 'sb-02' ||
    product.variants.some((v) => penSkus.includes(v.sku)) ||
    /bút\s*gel|bút\s*mực|gel\s*pen/i.test(product.name || '');
  if (!isStationery || !isGelPen) return [];
  if (product.model3dUrl && !defaultModels.includes(product.model3dUrl)) return [];
  return PASTEL_PENS;
}

export function resolveProduct3dModelUrl(product: Product): string | null {
  const gallery = getProductModelGallery(product);
  if (gallery.length > 0) return gallery[0].src;

  const isLegacyDemo =
    product.model3dUrl === '/assets/models/demo-study-set.glb' ||
    product.model3dUrl === '/assets/models/demo-shirt.glb' ||
    product.model3dUrl === '/assets/models/stationery-gel-pens.glb';

  if (product.model3dUrl && !isLegacyDemo) {
    return product.model3dUrl;
  }

  const key = `${product.id} ${product.name}`.toLowerCase();

  if (product.category === 'fashion') {
    return '/assets/models/cream_blouse.glb';
  }

  if (product.category === 'gifts' || product.id.startsWith('bb-') || product.id.startsWith('gift-')) {
    if (product.id === 'bb-01' || key.includes('cốc') || key.includes('ly') || key.includes('mug') || key.includes('minh anh')) {
      return '/assets/models/gifts_3d/01_mug_minh_anh.glb';
    }
    if (product.id === 'bb-02' || key.includes('tote') || key.includes('an nhiên')) {
      return '/assets/models/gifts_3d/03_tote_an_nhien.glb';
    }
    if (product.id === 'bb-03' || key.includes('khung ảnh') || key.includes('photo') || key.includes('frame')) {
      return '/assets/models/gifts_3d/04_photo_frame.glb';
    }
    if (product.id === 'bb-04' || key.includes('sổ') || key.includes('notebook') || key.includes('ngọc hà')) {
      return '/assets/models/gifts_3d/05_notebook_ngoc_ha.glb';
    }
    if (product.id === 'bb-05' || key.includes('móc khóa') || key.includes('keychain') || key.includes('bảo')) {
      return '/assets/models/gifts_3d/06_keychain_bao.glb';
    }
    if (product.id === 'bb-06' || key.includes('hộp quà') || key.includes('set quà') || key.includes('gift box')) {
      return '/assets/models/gifts_3d/gift_box_realistic_v2.glb';
    }
    if (product.id === 'bb-07' || key.includes('sticker') || key.includes('nhãn dán')) {
      return '/assets/models/gifts_3d/07_stickers.glb';
    }
    if (product.id === 'bb-08' || key.includes('ví') || key.includes('pouch') || key.includes('linh')) {
      return '/assets/models/gifts_3d/08_pouch_linh.glb';
    }
    return '/assets/models/gifts_3d/gift_box_realistic_v2.glb';
  }

  if (product.category === 'stationery' || product.category === 'tools' || product.id.startsWith('sb-')) {
    if (key.includes('highlight') || key.includes('dạ quang') || key.includes('đánh dấu')) {
      return '/assets/models/stationery-highlighters.glb';
    }
    if (key.includes('hộp bút') || key.includes('pouch') || key.includes('pencil case') || product.id === 'sb-08') {
      return '/assets/models/ocean_6_models/07_pencil_case.glb';
    }
    if (key.includes('bút chì') || key.includes('pencil')) {
      return '/assets/models/stationery-pencils.glb';
    }
    if (key.includes('planner') || key.includes('kế hoạch') || product.id === 'sb-04') {
      return '/assets/models/ocean_6_models/04_lighthouse_planner.glb';
    }
    if (key.includes('sổ tay') || key.includes('notebook') || product.id === 'sb-01') {
      return '/assets/models/ocean_6_models/02_spiral_notebooks.glb';
    }
    if (key.includes('bìa hồ sơ') || key.includes('folder') || product.id === 'sb-05') {
      return '/assets/models/ocean_6_models/05_document_folders.glb';
    }
    if (key.includes('khay') || key.includes('organizer') || product.id === 'sb-06') {
      return '/assets/models/ocean_individual/ocean_organizer_realistic.glb';
    }
    if (key.includes('thước') || key.includes('ruler')) {
      return '/assets/models/stationery-ruler.glb';
    }
    if (key.includes('sticky') || key.includes('ghi chú') || key.includes('note') || product.id === 'sb-03') {
      return '/assets/models/ocean_6_models/03_sticky_notes.glb';
    }
    if (key.includes('phong bì') || key.includes('viết thư') || key.includes('letter') || product.id === 'sb-07') {
      return '/assets/models/ocean_6_models/06_sea_letter.glb';
    }
    if (key.includes('washi') || key.includes('băng keo')) {
      return '/assets/models/stationery-washi-tape.glb';
    }
    return '/assets/models/ocean_6_models/02_spiral_notebooks.glb';
  }

  return null;
}
