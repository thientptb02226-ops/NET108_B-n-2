import React, { useState, useMemo } from 'react';
import {
  Heart,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Check,
  ShoppingBag,
  Eye,
  Home,
} from 'lucide-react';
import type { Product, Variant } from '../../types';
import { STORE_CATALOG_PRODUCTS } from '../../data/storeCatalogData';
import { getWishlist, toggleWishlist } from '../../wishlist';

interface GiftsSectionViewProps {
  products?: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (variant: Variant, quantity: number, product: Product) => void;
  onBackToHome: () => void;
}

type GiftCatKey = 'all' | 'mug' | 'tote' | 'notebook' | 'accessory' | 'frame' | 'giftbox';

interface BalloonGiftItem {
  id: string;
  name: string;
  priceVnd: number;
  imageUrl: string;
  cat: Exclude<GiftCatKey, 'all'>;
  badge?: 'Mới' | 'Bán chạy';
  occasion: string[];
  material: string;
  personalization: string[];
  swatches: string[];
  productRef: Product;
}

const GIFT_CATEGORIES: { key: GiftCatKey; label: string; count: number }[] = [
  { key: 'all', label: 'Tất cả sản phẩm', count: 124 },
  { key: 'mug', label: 'Cốc & Bình nước', count: 16 },
  { key: 'tote', label: 'Túi tote & Túi vải', count: 18 },
  { key: 'notebook', label: 'Sổ tay & Văn phòng phẩm', count: 20 },
  { key: 'accessory', label: 'Phụ kiện', count: 24 },
  { key: 'frame', label: 'Khung ảnh & Trang trí', count: 12 },
  { key: 'giftbox', label: 'Hộp quà & Set quà', count: 14 },
];

const OCCASIONS = ['Sinh nhật', '8/3', 'Kỷ niệm', '20/10', 'Lễ tốt nghiệp', 'Giáng sinh', 'Valentine', 'Khác'];
const GIFT_MATERIALS = ['Gốm sứ', 'Da PU', 'Vải canvas', 'Kim loại', 'Giấy cao cấp', 'Khác'];
const PERSONALIZATIONS = ['Có in / thêu tên', 'Có khắc chữ', 'Có in ảnh', 'Có tùy chỉnh thông điệp'];
const GIFT_COLORS = ['#1F4E35', '#9AB08C', '#EFE6D5', '#C25144', '#E5B2A8', '#A5BAD0', '#C3B2CC', '#C99E72'];

const formatGiftVnd = (n: number) => `${n.toLocaleString('vi-VN')} VNĐ`;

export const GiftsSectionView: React.FC<GiftsSectionViewProps> = ({
  products = [],
  onSelectProduct,
  onAddToCart,
  onBackToHome,
}) => {
  const [activeCat, setActiveCat] = useState<GiftCatKey>('all');
  const [maxPrice, setMaxPrice] = useState<number>(1000000);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedOccasions, setSelectedOccasions] = useState<string[]>([]);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [selectedPersonal, setSelectedPersonal] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'price-asc' | 'price-desc'>('popular');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => getWishlist().map((e) => e.id));
  const [toast, setToast] = useState<string | null>(null);

  const [openAcc, setOpenAcc] = useState({
    cat: true,
    price: true,
    color: true,
    occasion: true,
    material: true,
    personal: true,
  });

  const catalogPool = useMemo(() => {
    const merged = [...STORE_CATALOG_PRODUCTS];
    for (const p of products) {
      if (!merged.some((m) => m.id === p.id)) merged.push(p);
    }
    return merged;
  }, [products]);

  const makeRef = (id: string, name: string, priceVnd: number, imageUrl: string, desc: string): Product => {
    const found = catalogPool.find((p) => p.id === id);
    if (found) return found;
    return {
      id,
      name,
      description: desc,
      currency: 'VND',
      category: 'gifts',
      imageUrl,
      sellerName: 'Balloon & Bloom Gift Studio',
      rating: 5.0,
      salesCount: 1180,
      variants: [
        { id: `${id}-v1`, sku: `${id.toUpperCase()}-01`, name: 'Gói tiêu chuẩn + In/Khắc tên', priceVnd, stock: 40 },
        { id: `${id}-v2`, sku: `${id.toUpperCase()}-02`, name: 'Kèm hộp quà ruy-băng đỏ', priceVnd: priceVnd + 45000, stock: 25 },
      ],
    };
  };

  const items: BalloonGiftItem[] = useMemo(
    () => [
      {
        id: 'bb-01',
        name: 'Cốc sứ in tên cá nhân hóa',
        priceVnd: 269000,
        imageUrl: '/assets/gifts/gift-01-mug.jpg',
        cat: 'mug',
        badge: 'Bán chạy',
        occasion: ['Sinh nhật', '8/3', '20/10', 'Giáng sinh'],
        material: 'Gốm sứ',
        personalization: ['Có in / thêu tên', 'Có tùy chỉnh thông điệp'],
        swatches: ['#EFE6D5', '#9AB08C', '#C25144'],
        productRef: makeRef('bb-01', 'Cốc sứ in tên cá nhân hóa', 269000, '/assets/gifts/gift-01-mug.jpg', 'Cốc sứ men kem thủ công in họa tiết cành hoa đỏ và tên riêng theo yêu cầu.'),
      },
      {
        id: 'bb-02',
        name: 'Túi tote thêu tên theo yêu cầu',
        priceVnd: 389000,
        imageUrl: '/assets/gifts/gift-02-tote.jpg',
        cat: 'tote',
        badge: 'Mới',
        occasion: ['Sinh nhật', 'Lễ tốt nghiệp', '8/3', '20/10'],
        material: 'Vải canvas',
        personalization: ['Có in / thêu tên'],
        swatches: ['#EFE6D5', '#9AB08C', '#D8C7AE'],
        productRef: makeRef('bb-02', 'Túi tote thêu tên theo yêu cầu', 389000, '/assets/gifts/gift-02-tote.jpg', 'Túi vải canvas dày thêu tay họa tiết hoa lá và tên cá nhân sắc nét.'),
      },
      {
        id: 'bb-03',
        name: 'Khung ảnh khắc tên / thông điệp',
        priceVnd: 459000,
        imageUrl: '/assets/gifts/gift-03-frame.jpg',
        cat: 'frame',
        occasion: ['Kỷ niệm', 'Valentine', 'Sinh nhật'],
        material: 'Khác',
        personalization: ['Có khắc chữ', 'Có in ảnh', 'Có tùy chỉnh thông điệp'],
        swatches: ['#7D5A38', '#C99E72'],
        productRef: makeRef('bb-03', 'Khung ảnh khắc tên / thông điệp', 459000, '/assets/gifts/gift-03-frame.jpg', 'Khung ảnh gỗ sồi tự nhiên khắc laser thông điệp kỷ niệm, kèm in ảnh sắc nét.'),
      },
      {
        id: 'bb-04',
        name: 'Sổ tay khắc tên cá nhân hóa',
        priceVnd: 329000,
        imageUrl: '/assets/gifts/gift-04-notebook.jpg',
        cat: 'notebook',
        badge: 'Mới',
        occasion: ['Lễ tốt nghiệp', 'Sinh nhật', '20/10'],
        material: 'Da PU',
        personalization: ['Có khắc chữ'],
        swatches: ['#1F4E35', '#9AB08C', '#EFE6D5', '#E5B2A8'],
        productRef: makeRef('bb-04', 'Sổ tay khắc tên cá nhân hóa', 329000, '/assets/gifts/gift-04-notebook.jpg', 'Sổ tay bìa da PU xanh rừng thông dập nhũ tên riêng tinh tế, giấy kem 120gsm.'),
      },
      {
        id: 'bb-05',
        name: 'Móc khóa khắc chữ / tên',
        priceVnd: 189000,
        imageUrl: '/assets/gifts/gift-05-keychain.jpg',
        cat: 'accessory',
        occasion: ['Kỷ niệm', 'Valentine', 'Sinh nhật', 'Khác'],
        material: 'Kim loại',
        personalization: ['Có khắc chữ'],
        swatches: ['#D4AF5A', '#C4C8CC', '#D6B2A6'],
        productRef: makeRef('bb-05', 'Móc khóa khắc chữ / tên', 189000, '/assets/gifts/gift-05-keychain.jpg', 'Móc khóa đồng thau phối dây da thật, khắc tên và biểu tượng theo yêu cầu.'),
      },
      {
        id: 'bb-06',
        name: 'Hộp quà mini cá nhân hóa',
        priceVnd: 589000,
        imageUrl: '/assets/gifts/gift-06-giftbox.jpg',
        cat: 'giftbox',
        badge: 'Bán chạy',
        occasion: ['Sinh nhật', 'Kỷ niệm', '8/3', '20/10', 'Giáng sinh'],
        material: 'Gốm sứ',
        personalization: ['Có in / thêu tên', 'Có khắc chữ', 'Có tùy chỉnh thông điệp'],
        swatches: ['#1F4E35', '#C25144', '#EFE6D5'],
        productRef: makeRef('bb-06', 'Hộp quà mini cá nhân hóa', 589000, '/assets/gifts/gift-06-giftbox.jpg', 'Set hộp quà gồm cốc sứ in tên, sổ tay khắc tên, thiệp viết tay và ruy-băng đỏ sang trọng.'),
      },
      {
        id: 'bb-07',
        name: 'Sticker tên cá nhân hóa',
        priceVnd: 69000,
        imageUrl: '/assets/gifts/gift-07-sticker.jpg',
        cat: 'accessory',
        occasion: ['Sinh nhật', 'Lễ tốt nghiệp', 'Khác'],
        material: 'Giấy cao cấp',
        personalization: ['Có in / thêu tên'],
        swatches: ['#9AB08C', '#A5BAD0', '#E5B2A8'],
        productRef: makeRef('bb-07', 'Sticker tên cá nhân hóa', 69000, '/assets/gifts/gift-07-sticker.jpg', 'Bộ sticker chống nước in tên riêng kèm họa tiết hoa lá và mèo dễ thương.'),
      },
      {
        id: 'bb-08',
        name: 'Ví / Pouch cá nhân hóa',
        priceVnd: 249000,
        imageUrl: '/assets/gifts/gift-08-pouch.jpg',
        cat: 'tote',
        occasion: ['8/3', '20/10', 'Sinh nhật', 'Valentine'],
        material: 'Vải canvas',
        personalization: ['Có in / thêu tên'],
        swatches: ['#EFE6D5', '#C25144', '#E5B2A8'],
        productRef: makeRef('bb-08', 'Ví / Pouch cá nhân hóa', 249000, '/assets/gifts/gift-08-pouch.jpg', 'Ví cầm tay vải canvas khóa kéo đồng thêu tên cá nhân và nhánh hoa đỏ nổi bật.'),
      },
    ],
    [catalogPool]
  );

  const filtered = useMemo(() => {
    return items
      .filter((it) => {
        if (activeCat !== 'all' && it.cat !== activeCat) return false;
        if (it.priceVnd > maxPrice) return false;
        if (selectedOccasions.length > 0 && !selectedOccasions.some((o) => it.occasion.includes(o))) return false;
        if (selectedMaterials.length > 0 && !selectedMaterials.includes(it.material)) return false;
        if (selectedPersonal.length > 0 && !selectedPersonal.some((p) => it.personalization.includes(p))) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.priceVnd - b.priceVnd;
        if (sortBy === 'price-desc') return b.priceVnd - a.priceVnd;
        if (sortBy === 'newest') return (b.badge === 'Mới' ? 1 : 0) - (a.badge === 'Mới' ? 1 : 0);
        return (b.badge === 'Bán chạy' ? 1 : 0) - (a.badge === 'Bán chạy' ? 1 : 0);
      });
  }, [items, activeCat, maxPrice, selectedOccasions, selectedMaterials, selectedPersonal, sortBy]);

  const toggleArr = (val: string, list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleWishlist = (e: React.MouseEvent, prod: Product) => {
    e.stopPropagation();
    toggleWishlist(prod);
    setWishlistIds(getWishlist().map((x) => x.id));
  };

  const handleQuickAdd = (e: React.MouseEvent, it: BalloonGiftItem) => {
    e.stopPropagation();
    const v = it.productRef.variants[0];
    if (v) onAddToCart(v, 1, it.productRef);
    setToast(`Đã thêm "${it.name}" vào giỏ hàng`);
    setTimeout(() => setToast(null), 2400);
  };

  const totalBadge =
    activeCat === 'all' &&
    maxPrice === 1000000 &&
    selectedOccasions.length === 0 &&
    selectedMaterials.length === 0 &&
    selectedPersonal.length === 0
      ? 124
      : filtered.length;

  return (
    <div className="balloon-gifts-page min-h-screen bg-[#F8F4EC] text-[#1D3528] font-sans">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#1F4E35] px-5 py-3 text-xs font-bold text-white shadow-2xl">
          <Check className="w-4 h-4 text-[#F3D27A]" />
          <span>{toast}</span>
        </div>
      )}

      {/* 0. BALLOON & BLOOM SUB-NAVIGATION BAR (Matching Image 3) */}
      <div className="border-b border-[#E4D9C8] bg-[#FCF9F3]/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 h-13 flex items-center justify-center overflow-x-auto">
          <nav aria-label="Danh mục Quà tặng" className="flex items-center gap-6 sm:gap-10 text-xs sm:text-[13.5px] whitespace-nowrap">
            {(
              [
                { key: 'products', label: 'Sản phẩm', hasChevron: true, onClick: () => setActiveCat('all') },
                { key: 'gifts', label: 'Quà tặng & Đồ cá nhân hóa', hasChevron: true, onClick: () => setActiveCat('all') },
                { key: 'collection', label: 'Bộ sưu tập', hasChevron: false, onClick: () => setActiveCat('giftbox') },
                { key: 'about', label: 'Về chúng tôi', hasChevron: false, onClick: onBackToHome },
              ] as const
            ).map((tab) => {
              const isActive =
                (tab.key === 'gifts' && activeCat !== 'giftbox') ||
                (tab.key === 'collection' && activeCat === 'giftbox');
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={tab.onClick}
                  className={`relative py-3.5 inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    isActive
                      ? 'font-bold text-[#1F4E35]'
                      : 'font-medium text-[#4D5D53] hover:text-[#A93226]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.hasChevron && <ChevronDown className="w-3.5 h-3.5 opacity-70" />}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#A93226]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* 1. HERO BANNER (Balloon & Bloom — Compact & Uncropped matching Image 6) */}
      <section className="balloon-hero relative overflow-hidden border-b border-[#E4D9C8] bg-[#F6F2E9]">
        <div className="mx-auto max-w-[1280px] relative h-[240px] sm:h-[268px] flex items-center px-4 sm:px-8">
          {/* Center-Right Balloon & Bloom Illustration (object-contain so gift box & tote bag are 100% visible) */}
          <div className="balloon-hero-frame hidden lg:flex items-end justify-end absolute inset-y-0 right-4 w-[66%] pointer-events-none select-none overflow-hidden">
            <img
              src="/assets/gifts/balloon-hero-seamless.png"
              alt="Quà tặng & Đồ cá nhân hóa Balloon & Bloom"
              className="balloon-hero-img h-full w-auto max-w-full object-contain object-right-bottom"
            />
          </div>

          {/* Left Editorial Typography */}
          <div className="relative z-10 w-full lg:w-[34%] py-4">
            <nav className="flex items-center gap-1.5 text-xs text-[#6B7A70] mb-3">
              <button type="button" onClick={onBackToHome} className="inline-flex items-center gap-1 hover:text-[#1F4E35] cursor-pointer">
                <Home className="w-3.5 h-3.5" />
                <span>Trang chủ</span>
              </button>
              <span>›</span>
              <span className="font-semibold text-[#1F4E35]">Quà tặng &amp; Đồ cá nhân hóa</span>
            </nav>

            <h1 className="font-serif text-4xl sm:text-[46px] leading-[1.06] tracking-tight">
              <span className="block text-[#1F4E35]">Quà tặng &amp;</span>
              <span className="block text-[#A93226]">Đồ cá nhân hóa</span>
            </h1>

            <p className="mt-3 font-serif italic text-sm sm:text-base text-[#4A5A50]">
              Những món quà nhỏ mang dấu ấn riêng.
            </p>

            <div className="mt-4 w-10 h-[2px] bg-[#1F4E35]" />
          </div>
        </div>
      </section>

      {/* 2. MAIN 2-COLUMN LAYOUT */}
      <main className="mx-auto max-w-[1280px] px-4 sm:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* LEFT SIDEBAR BOX */}
          <aside className="w-full lg:w-[250px] shrink-0 rounded-2xl border border-[#E4D9C8] bg-[#FCF9F3] p-5 space-y-5 select-none shadow-2xs">
            {/* Danh mục */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, cat: !p.cat }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E35] mb-2.5 cursor-pointer"
              >
                <span>Danh mục</span>
                {openAcc.cat ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.cat && (
                <ul className="space-y-1.5 text-xs">
                  {GIFT_CATEGORIES.map((c) => {
                    const checked = activeCat === c.key;
                    return (
                      <li key={c.key}>
                        <button
                          type="button"
                          onClick={() => setActiveCat(c.key)}
                          className="w-full flex items-center justify-between py-0.5 text-left hover:text-[#1F4E35] cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ${
                                checked ? 'bg-[#1F4E35] border-[#1F4E35] text-white' : 'border-[#C8BFA9] bg-white'
                              }`}
                            >
                              {checked && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span className={checked ? 'font-bold text-[#1D3528]' : 'text-[#4D5D53]'}>
                              {c.label} ({c.count})
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Giá */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, price: !p.price }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E35] mb-2.5 cursor-pointer"
              >
                <span>Giá</span>
                {openAcc.price ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.price && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[11px]">
                    <div className="flex-1 rounded-lg border border-[#DCD2C0] bg-white px-2.5 py-1.5 text-[#5D6D63]">
                      0 VNĐ
                    </div>
                    <div className="flex-1 rounded-lg border border-[#DCD2C0] bg-white px-2.5 py-1.5 text-[#1D3528] font-semibold text-right">
                      {formatGiftVnd(maxPrice)}
                    </div>
                  </div>
                  <input
                    type="range"
                    min={100000}
                    max={1000000}
                    step={50000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#1F4E35] h-1.5 bg-[#DFD7C8] rounded-lg cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Màu sắc */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, color: !p.color }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E35] mb-2.5 cursor-pointer"
              >
                <span>Màu sắc</span>
                {openAcc.color ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.color && (
                <div className="flex flex-wrap gap-2">
                  {GIFT_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setSelectedColor(selectedColor === hex ? null : hex)}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded-full border border-black/15 cursor-pointer transition-transform ${
                        selectedColor === hex ? 'ring-2 ring-[#1F4E35] ring-offset-2 scale-110' : 'hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Dịp tặng */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, occasion: !p.occasion }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E35] mb-2.5 cursor-pointer"
              >
                <span>Dịp tặng</span>
                {openAcc.occasion ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.occasion && (
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {OCCASIONS.map((o) => {
                    const checked = selectedOccasions.includes(o);
                    return (
                      <label
                        key={o}
                        onClick={() => toggleArr(o, selectedOccasions, setSelectedOccasions)}
                        className="flex items-center gap-1.5 cursor-pointer text-[#4D5D53] hover:text-[#1F4E35]"
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#1F4E35] border-[#1F4E35] text-white' : 'border-[#C8BFA9] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className="truncate">{o}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chất liệu */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, material: !p.material }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E35] mb-2.5 cursor-pointer"
              >
                <span>Chất liệu</span>
                {openAcc.material ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.material && (
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {GIFT_MATERIALS.map((m) => {
                    const checked = selectedMaterials.includes(m);
                    return (
                      <label
                        key={m}
                        onClick={() => toggleArr(m, selectedMaterials, setSelectedMaterials)}
                        className="flex items-center gap-1.5 cursor-pointer text-[#4D5D53] hover:text-[#1F4E35]"
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#1F4E35] border-[#1F4E35] text-white' : 'border-[#C8BFA9] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className="truncate">{m}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cá nhân hóa */}
            <div>
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, personal: !p.personal }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E35] mb-2.5 cursor-pointer"
              >
                <span>Cá nhân hóa</span>
                {openAcc.personal ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.personal && (
                <div className="space-y-1.5 text-xs">
                  {PERSONALIZATIONS.map((p) => {
                    const checked = selectedPersonal.includes(p);
                    return (
                      <label
                        key={p}
                        onClick={() => toggleArr(p, selectedPersonal, setSelectedPersonal)}
                        className="flex items-center gap-2 cursor-pointer text-[#4D5D53] hover:text-[#1F4E35]"
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 ${
                            checked ? 'bg-[#A93226] border-[#A93226] text-white' : 'border-[#C8BFA9] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span>{p}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* RIGHT PRODUCT GRID */}
          <div className="flex-1 min-w-0 w-full">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-baseline gap-2">
                <h2 className="font-serif text-2xl sm:text-3xl text-[#1D3528]">
                  Tất cả sản phẩm
                </h2>
                <span className="text-sm text-[#5D6D63]">({totalBadge})</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-[#4D5D53]">
                  <span>Sắp xếp theo:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="rounded-lg border border-[#DCD2C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D3528] cursor-pointer"
                  >
                    <option value="popular">Bán chạy nhất</option>
                    <option value="newest">Mới nhất</option>
                    <option value="price-asc">Giá thấp đến cao</option>
                    <option value="price-desc">Giá cao đến thấp</option>
                  </select>
                </div>
                <div className="flex items-center rounded-lg border border-[#DCD2C0] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'grid' ? 'bg-[#E8EFEA] text-[#1F4E35]' : 'text-[#5D6D63]'}`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'list' ? 'bg-[#E8EFEA] text-[#1F4E35]' : 'text-[#5D6D63]'}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-[#E4D9C8] bg-white/80 p-12 text-center space-y-2">
                <p className="font-serif text-lg text-[#1F4E35]">Không tìm thấy quà tặng phù hợp</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCat('all');
                    setMaxPrice(1000000);
                    setSelectedOccasions([]);
                    setSelectedMaterials([]);
                    setSelectedPersonal([]);
                  }}
                  className="mt-2 rounded-full bg-[#1F4E35] px-5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5'
                    : 'space-y-4'
                }
              >
                {filtered.map((it) => {
                  const isWished = wishlistIds.includes(it.id);
                  return (
                    <article
                      key={it.id}
                      onClick={() => onSelectProduct(it.productRef)}
                      className={`group rounded-2xl border border-[#E6DCCB] bg-[#FCF9F3] overflow-hidden shadow-2xs hover:shadow-md transition-all cursor-pointer ${
                        viewMode === 'list' ? 'flex items-center gap-4 p-3' : 'flex flex-col'
                      }`}
                    >
                      <div
                        className={`relative overflow-hidden bg-[#EFE8DA] ${
                          viewMode === 'list' ? 'w-36 h-36 rounded-xl shrink-0' : 'aspect-[4/3.6] w-full'
                        }`}
                      >
                        <img
                          src={it.imageUrl}
                          alt={it.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        {it.badge && (
                          <span
                            className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs ${
                              it.badge === 'Bán chạy' ? 'bg-[#A93226]' : 'bg-[#3D6B4F]'
                            }`}
                          >
                            {it.badge}
                          </span>
                        )}
                        <div className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-1.5 opacity-0 translate-y-1.5 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectProduct(it.productRef);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-white/95 py-1.5 text-[11px] font-bold text-[#1F4E35] shadow-sm cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Chi tiết</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleQuickAdd(e, it)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F4E35] py-1.5 text-[11px] font-bold text-white shadow-sm cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>+ Giỏ</span>
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-[13px] font-semibold text-[#1D3528] line-clamp-2 group-hover:text-[#A93226] transition-colors">
                              {it.name}
                            </h3>
                            <button
                              type="button"
                              onClick={(e) => handleWishlist(e, it.productRef)}
                              className="p-1 rounded-full hover:bg-[#EFE8DA] shrink-0 cursor-pointer"
                              aria-label="Yêu thích"
                            >
                              <Heart className={`w-4 h-4 ${isWished ? 'fill-[#A93226] text-[#A93226]' : 'text-[#5D6D63]'}`} />
                            </button>
                          </div>
                          <p className="mt-1 text-sm font-bold text-[#1D3528]">{formatGiftVnd(it.priceVnd)}</p>
                        </div>
                        <div className="flex items-center gap-1.5 pt-1">
                          {it.swatches.map((hex) => (
                            <span
                              key={hex}
                              style={{ backgroundColor: hex }}
                              className="w-3.5 h-3.5 rounded-full border border-black/15"
                            />
                          ))}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            <div className="mt-10 flex items-center justify-center gap-2 select-none">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded-full border border-[#DCD2C0] bg-white flex items-center justify-center text-[#4D5D53] hover:border-[#1F4E35] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCurrentPage(n)}
                  className={`w-8 h-8 rounded-full text-xs font-bold cursor-pointer ${
                    currentPage === n ? 'bg-[#1F4E35] text-white shadow-xs' : 'bg-white text-[#4D5D53] hover:bg-[#EAE3D5]'
                  }`}
                >
                  {n}
                </button>
              ))}
              <span className="px-1 text-xs text-[#5D6D63]">…</span>
              <button
                type="button"
                onClick={() => setCurrentPage(16)}
                className={`w-8 h-8 rounded-full text-xs font-bold cursor-pointer ${
                  currentPage === 16 ? 'bg-[#1F4E35] text-white' : 'bg-white text-[#4D5D53]'
                }`}
              >
                16
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(16, p + 1))}
                className="w-8 h-8 rounded-full border border-[#DCD2C0] bg-white flex items-center justify-center text-[#4D5D53] hover:border-[#1F4E35] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
