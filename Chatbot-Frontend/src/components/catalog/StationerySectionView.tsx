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
  FolderOpen,
  BookOpen,
  PenTool,
} from 'lucide-react';
import type { Product, Variant } from '../../types';
import { STORE_CATALOG_PRODUCTS } from '../../data/storeCatalogData';
import { getWishlist, toggleWishlist } from '../../wishlist';

interface StationerySectionViewProps {
  products?: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (variant: Variant, quantity: number, product: Product) => void;
  onBackToHome: () => void;
}

type MainGroupKey = 'all' | 'office' | 'study' | 'writing';
type SideCatKey = 'all' | 'notebook' | 'pen' | 'sticky' | 'planner' | 'folder' | 'organizer' | 'letter' | 'pouch';

interface SeabreezeItem {
  id: string;
  name: string;
  priceVnd: number;
  imageUrl: string;
  mainGroup: Exclude<MainGroupKey, 'all'>;
  sideCat: Exclude<SideCatKey, 'all'>;
  badge?: 'Mới' | 'Bán chạy';
  brand: string;
  material: string;
  swatches: string[];
  productRef: Product;
}

const MAIN_GROUPS: { key: MainGroupKey; title: string; subtitle: string; icon: typeof FolderOpen }[] = [
  {
    key: 'all',
    title: 'Tất cả Văn phòng phẩm & Học cụ',
    subtitle: 'Toàn bộ dụng cụ học tập & làm việc (136)',
    icon: LayoutGrid,
  },
  {
    key: 'office',
    title: 'Văn phòng phẩm',
    subtitle: 'Giấy in, File hồ sơ, Bấm kim, Thiết bị văn phòng...',
    icon: FolderOpen,
  },
  {
    key: 'study',
    title: 'Dụng cụ học tập',
    subtitle: 'Vở học sinh, Bút luyện chữ, Thước - Compa, Mỹ thuật...',
    icon: BookOpen,
  },
  {
    key: 'writing',
    title: 'Bút viết & Sổ tay',
    subtitle: 'Nhóm dùng chung chọn nhanh mỗi ngày',
    icon: PenTool,
  },
];

const SIDE_CATEGORIES: { key: SideCatKey; label: string; count: number }[] = [
  { key: 'all', label: 'Tất cả sản phẩm', count: 136 },
  { key: 'notebook', label: 'Sổ tay', count: 24 },
  { key: 'pen', label: 'Bút & Viết', count: 18 },
  { key: 'sticky', label: 'Giấy ghi chú', count: 16 },
  { key: 'planner', label: 'Sổ kế hoạch (Planner)', count: 12 },
  { key: 'folder', label: 'Bìa hồ sơ & Lưu trữ', count: 20 },
  { key: 'organizer', label: 'Tổ chức bàn làm việc', count: 14 },
  { key: 'letter', label: 'Phong bì & Giấy viết thư', count: 10 },
  { key: 'pouch', label: 'Hộp bút & Túi đựng', count: 12 },
];

const BRANDS = [
  { name: 'Midori', count: 18 },
  { name: 'Kokuyo', count: 22 },
  { name: 'Muji', count: 20 },
  { name: 'Leuchtturm1917', count: 12 },
  { name: 'Kinbor', count: 10 },
];

const MATERIALS = [
  { name: 'Giấy', count: 78 },
  { name: 'Nhựa (PP, PET)', count: 24 },
  { name: 'Vải', count: 12 },
  { name: 'Da PU', count: 10 },
  { name: 'Kim loại', count: 8 },
];

const COLOR_SWATCHES = ['#2B5D82', '#8BB5CF', '#E8D8C3', '#D97B59', '#E6B34C', '#7DA47B', '#B695B8', '#EBC9BE'];

const formatVnd = (n: number) => `${n.toLocaleString('vi-VN')} ₫`;

export const StationerySectionView: React.FC<StationerySectionViewProps> = ({
  products = [],
  onSelectProduct,
  onAddToCart,
  onBackToHome,
}) => {
  const [mainGroup, setMainGroup] = useState<MainGroupKey>('all');
  const [sideCat, setSideCat] = useState<SideCatKey>('all');
  const [maxPrice, setMaxPrice] = useState<number>(500000);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'popular' | 'price-asc' | 'price-desc' | 'newest'>('popular');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => getWishlist().map((e) => e.id));
  const [toast, setToast] = useState<string | null>(null);

  const [openAcc, setOpenAcc] = useState({
    cat: true,
    price: true,
    color: true,
    brand: true,
    material: true,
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
      category: 'stationery',
      imageUrl,
      sellerName: 'Seabreeze Stationery',
      rating: 4.9,
      salesCount: 960,
      variants:
        id === 'sb-02'
          ? [
              { id: `${id}-v1`, sku: `${id.toUpperCase()}-BLU`, name: 'Xanh pastel', priceVnd, stock: 45 },
              { id: `${id}-v2`, sku: `${id.toUpperCase()}-IVR`, name: 'Kem ngà', priceVnd, stock: 38 },
              { id: `${id}-v3`, sku: `${id.toUpperCase()}-PCH`, name: 'Hồng đào', priceVnd, stock: 32 },
            ]
          : [
              { id: `${id}-v1`, sku: `${id.toUpperCase()}-01`, name: 'Phiên bản Biển Xanh', priceVnd, stock: 45 },
              { id: `${id}-v2`, sku: `${id.toUpperCase()}-02`, name: 'Phiên bản Cát Ấm', priceVnd, stock: 32 },
            ],
    };
  };

  const items: SeabreezeItem[] = useMemo(
    () => [
      {
        id: 'sb-01',
        name: 'Sổ tay bìa cứng Seaside',
        priceVnd: 120000,
        imageUrl: '/assets/stationery/seabreeze-01-notebook.jpg',
        mainGroup: 'writing',
        sideCat: 'notebook',
        badge: 'Mới',
        brand: 'Midori',
        material: 'Giấy',
        swatches: ['#4B799E', '#E3D5C0', '#DC8566'],
        productRef: makeRef('sb-01', 'Sổ tay bìa cứng Seaside', 120000, '/assets/stationery/seabreeze-01-notebook.jpg', 'Sổ tay bìa cứng gáy xoắn họa tiết sóng biển, giấy định lượng 120gsm chống thấm mực.'),
      },
      {
        id: 'sb-02',
        name: 'Bút gel mực êm Sailor 0.5mm',
        priceVnd: 45000,
        imageUrl: '/assets/stationery/seabreeze-02-pens.jpg',
        mainGroup: 'writing',
        sideCat: 'pen',
        badge: 'Bán chạy',
        brand: 'Kokuyo',
        material: 'Kim loại',
        swatches: ['#3A688E', '#E8DAC6', '#E59F87', '#95B490'],
        productRef: makeRef('sb-02', 'Bút gel mực êm Sailor 0.5mm', 45000, '/assets/stationery/seabreeze-02-pens.jpg', 'Bút gel ngòi 0.5mm viết êm tay, khô mực nhanh, thân kim loại phủ nhám sang trọng.'),
      },
      {
        id: 'sb-03',
        name: 'Giấy ghi chú dán (Sticky Notes) – Bộ Biển Xanh',
        priceVnd: 35000,
        imageUrl: '/assets/stationery/seabreeze-03-sticky.jpg',
        mainGroup: 'study',
        sideCat: 'sticky',
        brand: 'Muji',
        material: 'Giấy',
        swatches: ['#77A6C7', '#EBD48B', '#F0C76B', '#B8A2C9'],
        productRef: makeRef('sb-03', 'Giấy ghi chú dán (Sticky Notes) – Bộ Biển Xanh', 35000, '/assets/stationery/seabreeze-03-sticky.jpg', 'Bộ giấy note dính chắc, không để lại keo, màu pastel dịu mắt giúp ghi chú học tập hiệu quả.'),
      },
      {
        id: 'sb-04',
        name: 'Sổ kế hoạch (Planner) – Lighthouse',
        priceVnd: 220000,
        imageUrl: '/assets/stationery/seabreeze-04-planner.jpg',
        mainGroup: 'writing',
        sideCat: 'planner',
        badge: 'Mới',
        brand: 'Leuchtturm1917',
        material: 'Giấy',
        swatches: ['#466987', '#E6D8C5', '#9AB28F'],
        productRef: makeRef('sb-04', 'Sổ kế hoạch (Planner) – Lighthouse', 220000, '/assets/stationery/seabreeze-04-planner.jpg', 'Sổ lập kế hoạch tuần/tháng bìa hải đăng có dây chun cố định, tặng kèm sticker đánh dấu.'),
      },
      {
        id: 'sb-05',
        name: 'Bìa hồ sơ A4 – Bộ Sóng Biển (3 cái)',
        priceVnd: 75000,
        imageUrl: '/assets/stationery/seabreeze-05-folder.jpg',
        mainGroup: 'office',
        sideCat: 'folder',
        brand: 'Kokuyo',
        material: 'Nhựa (PP, PET)',
        swatches: ['#83ABC9', '#E6C2B5', '#D6CFAF'],
        productRef: makeRef('sb-05', 'Bìa hồ sơ A4 – Bộ Sóng Biển (3 cái)', 75000, '/assets/stationery/seabreeze-05-folder.jpg', 'Set 3 bìa nút A4 nhựa PP mờ chống nước, bảo quản tài liệu và bài kiểm tra gọn gàng.'),
      },
      {
        id: 'sb-06',
        name: 'Khay tổ chức bàn làm việc – Ocean',
        priceVnd: 165000,
        imageUrl: '/assets/stationery/seabreeze-06-organizer.jpg',
        mainGroup: 'office',
        sideCat: 'organizer',
        badge: 'Bán chạy',
        brand: 'Muji',
        material: 'Nhựa (PP, PET)',
        swatches: ['#5D82A3', '#E8DAC6', '#8FA986'],
        productRef: makeRef('sb-06', 'Khay tổ chức bàn làm việc – Ocean', 165000, '/assets/stationery/seabreeze-06-organizer.jpg', 'Khay chia 5 ngăn thông minh để bút, kéo, băng keo washi và giấy note trên bàn học.'),
      },
      {
        id: 'sb-07',
        name: 'Phong bì & Giấy viết thư – Sea Letter (10 bộ)',
        priceVnd: 95000,
        imageUrl: '/assets/stationery/seabreeze-07-letter.jpg',
        mainGroup: 'office',
        sideCat: 'letter',
        brand: 'Midori',
        material: 'Giấy',
        swatches: ['#EFE1CB', '#7DA4C2', '#D88267'],
        productRef: makeRef('sb-07', 'Phong bì & Giấy viết thư – Sea Letter (10 bộ)', 95000, '/assets/stationery/seabreeze-07-letter.jpg', 'Bộ 10 phong bì kèm giấy viết thư định lượng cao và tem sáp niêm phong phong cách cổ điển.'),
      },
      {
        id: 'sb-08',
        name: 'Hộp bút vải – Seagull',
        priceVnd: 140000,
        imageUrl: '/assets/stationery/seabreeze-08-pouch.jpg',
        mainGroup: 'study',
        sideCat: 'pouch',
        badge: 'Mới',
        brand: 'Kinbor',
        material: 'Vải',
        swatches: ['#587C9E', '#E3D4BF', '#D6835F', '#8DA887'],
        productRef: makeRef('sb-08', 'Hộp bút vải – Seagull', 140000, '/assets/stationery/seabreeze-08-pouch.jpg', 'Hộp bút vải canvas dày dặn sức chứa lớn đựng tới 30 cây bút, thước kẻ và compa.'),
      },
    ],
    [catalogPool]
  );

  const filtered = useMemo(() => {
    return items
      .filter((it) => {
        if (mainGroup !== 'all' && it.mainGroup !== mainGroup) return false;
        if (sideCat !== 'all' && it.sideCat !== sideCat) return false;
        if (it.priceVnd > maxPrice) return false;
        if (selectedBrands.length > 0 && !selectedBrands.includes(it.brand)) return false;
        if (selectedMaterials.length > 0 && !selectedMaterials.includes(it.material)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.priceVnd - b.priceVnd;
        if (sortBy === 'price-desc') return b.priceVnd - a.priceVnd;
        if (sortBy === 'newest') return (b.badge === 'Mới' ? 1 : 0) - (a.badge === 'Mới' ? 1 : 0);
        return (b.badge === 'Bán chạy' ? 1 : 0) - (a.badge === 'Bán chạy' ? 1 : 0);
      });
  }, [items, mainGroup, sideCat, maxPrice, selectedBrands, selectedMaterials, sortBy]);

  const toggleArr = (val: string, list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const handleWishlist = (e: React.MouseEvent, prod: Product) => {
    e.stopPropagation();
    toggleWishlist(prod);
    setWishlistIds(getWishlist().map((x) => x.id));
  };

  const handleQuickAdd = (e: React.MouseEvent, it: SeabreezeItem) => {
    e.stopPropagation();
    const v = it.productRef.variants[0];
    if (v) onAddToCart(v, 1, it.productRef);
    setToast(`Đã thêm "${it.name}" vào giỏ hàng`);
    setTimeout(() => setToast(null), 2400);
  };

  const totalBadge =
    mainGroup === 'all' && sideCat === 'all' && maxPrice === 500000 && selectedBrands.length === 0 && selectedMaterials.length === 0
      ? 136
      : filtered.length;

  return (
    <div className="seabreeze-stationery-page min-h-screen bg-[#F7F1E7] text-[#1D3549] font-sans">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#1F4E79] px-5 py-3 text-xs font-bold text-white shadow-2xl">
          <Check className="w-4 h-4 text-[#E6B34C]" />
          <span>{toast}</span>
        </div>
      )}

      {/* 0. SEABREEZE SUB-NAVIGATION TAB BAR (Matching Image 2) */}
      <div className="border-b border-[#E4D7C5] bg-[#FBF7F0]/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 h-13 flex items-center justify-center overflow-x-auto">
          <nav aria-label="Danh mục Văn phòng phẩm" className="flex items-center gap-6 sm:gap-9 text-xs sm:text-[13.5px] whitespace-nowrap">
            {(
              [
                { key: 'all', label: 'Văn Phòng Phẩm', onClick: () => { setMainGroup('all'); setSideCat('all'); } },
                { key: 'planner', label: 'Sổ & Kế hoạch', onClick: () => { setMainGroup('writing'); setSideCat('planner'); } },
                { key: 'writing', label: 'Viết & Ghi chép', onClick: () => { setMainGroup('writing'); setSideCat('pen'); } },
                { key: 'desk', label: 'Tổ chức bàn làm việc', onClick: () => { setMainGroup('office'); setSideCat('all'); } },
              ] as const
            ).map((tab) => {
              const isActive =
                (tab.key === 'all' && mainGroup === 'all' && sideCat === 'all') ||
                (tab.key === 'planner' && sideCat === 'planner') ||
                (tab.key === 'writing' && sideCat === 'pen') ||
                (tab.key === 'desk' && mainGroup === 'office');
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={tab.onClick}
                  className={`relative py-3.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'font-bold text-[#C86442]'
                      : 'font-medium text-[#3B5266] hover:text-[#C86442]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-[#C86442]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* 1. HERO BANNER (Seabreeze Stationery — Compact & Uncropped matching Image 5) */}
      <section className="seabreeze-hero relative overflow-hidden border-b border-[#E4D7C5] bg-[#F5EFE4]">
        <div className="mx-auto max-w-[1280px] relative h-[240px] sm:h-[268px] flex items-center px-4 sm:px-8">
          {/* Center-Right Coastal Illustration (object-contain, clear of SAME SEA on right) */}
          <div className="seabreeze-hero-frame hidden lg:flex items-end justify-center absolute inset-y-0 right-24 w-[62%] pointer-events-none select-none overflow-hidden">
            <img
              src="/assets/stationery/seabreeze-hero-seamless.png"
              alt="Văn phòng phẩm & Dụng cụ học tập Seabreeze"
              className="seabreeze-hero-img h-full w-auto max-w-full object-contain object-bottom"
            />
          </div>

          {/* Left Typography */}
          <div className="relative z-10 w-full lg:w-[32%] py-4">
            <nav className="flex items-center gap-1.5 text-xs text-[#697B8A] mb-3">
              <button type="button" onClick={onBackToHome} className="inline-flex items-center gap-1 hover:text-[#1F4E79] cursor-pointer">
                <Home className="w-3.5 h-3.5" />
                <span>Trang chủ</span>
              </button>
              <span>›</span>
              <span className="font-semibold text-[#1F4E79]">Văn phòng phẩm &amp; Học cụ</span>
            </nav>

            <h1 className="font-serif text-4xl sm:text-[48px] leading-[1.05] tracking-tight">
              <span className="block text-[#1F4E79]">Văn Phòng</span>
              <span className="block text-[#C86442]">Phẩm</span>
            </h1>

            <div className="mt-3 w-10 h-[2px] bg-[#1F4E79]" />

            <p className="mt-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#4C5E6D] leading-relaxed">
              DỤNG CỤ HỌC TẬP &amp; LÀM VIỆC
              <br />
              CHO NHỮNG Ý TƯỞNG BAY XA
            </p>
          </div>

          {/* Far-Right Editorial Color Dots */}
          <div className="hidden xl:flex flex-col items-center gap-3 absolute right-6 top-1/2 -translate-y-1/2 z-10 select-none">
            <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#4C5E6D] leading-tight text-center">
              SAME SEA
              <br />
              A BRIGHTER
              <br />
              WORKDAY
            </span>
            <span className="w-4 h-[1px] bg-[#1F4E79]/40" />
            <div className="flex flex-col items-center gap-2">
              {['#1F4E79', '#8BB5CF', '#C86442', '#E6B34C', '#7DA47B'].map((hex) => (
                <span
                  key={hex}
                  style={{ backgroundColor: hex }}
                  className="w-3 h-3 rounded-full border border-black/10"
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. MAIN 2-COLUMN LAYOUT */}
      <main className="mx-auto max-w-[1280px] px-4 sm:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* LEFT SIDEBAR BOX */}
          <aside className="w-full lg:w-[250px] shrink-0 rounded-2xl border border-[#E4D9C8] bg-[#FCF9F3] p-5 space-y-5 select-none shadow-2xs">
            {/* Danh mục */}
            <div className="border-b border-[#E3D5C2] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, cat: !p.cat }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E79] mb-2.5 cursor-pointer"
              >
                <span>Danh mục</span>
                {openAcc.cat ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.cat && (
                <ul className="space-y-1.5 text-xs">
                  {SIDE_CATEGORIES.map((c) => {
                    const checked = sideCat === c.key;
                    return (
                      <li key={c.key}>
                        <button
                          type="button"
                          onClick={() => setSideCat(c.key)}
                          className="w-full flex items-center justify-between py-1 text-left hover:text-[#C86442] cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ${
                                checked ? 'bg-[#C86442] border-[#C86442] text-white' : 'border-[#C6B8A5] bg-white'
                              }`}
                            >
                              {checked && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span className={checked ? 'font-bold text-[#1D3549]' : 'text-[#4C5E6D]'}>{c.label}</span>
                          </span>
                          <span className="text-[11px] text-[#8A98A5]">({c.count})</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Giá */}
            <div className="border-b border-[#E3D5C2] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, price: !p.price }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E79] mb-2.5 cursor-pointer"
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
                    <div className="flex-1 rounded-lg border border-[#DCD2C0] bg-white px-2.5 py-1.5 text-[#1D3549] font-semibold text-right">
                      {maxPrice.toLocaleString('vi-VN')} VNĐ
                    </div>
                  </div>
                  <input
                    type="range"
                    min={50000}
                    max={500000}
                    step={10000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#1F4E79] h-1.5 bg-[#DFD7C8] rounded-lg cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Màu sắc */}
            <div className="border-b border-[#E3D5C2] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, color: !p.color }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E79] mb-2.5 cursor-pointer"
              >
                <span>Màu sắc</span>
                {openAcc.color ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.color && (
                <div className="flex flex-wrap gap-2">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setSelectedColor(selectedColor === hex ? null : hex)}
                      style={{ backgroundColor: hex }}
                      className={`w-5 h-5 rounded-full border border-black/15 cursor-pointer transition-transform ${
                        selectedColor === hex ? 'ring-2 ring-[#1F4E79] ring-offset-2 scale-110' : 'hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Thương hiệu */}
            <div className="border-b border-[#E3D5C2] pb-4">
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, brand: !p.brand }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E79] mb-2.5 cursor-pointer"
              >
                <span>Thương hiệu</span>
                {openAcc.brand ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.brand && (
                <div className="space-y-1.5 text-xs">
                  {BRANDS.map((b) => {
                    const checked = selectedBrands.includes(b.name);
                    return (
                      <label
                        key={b.name}
                        onClick={() => toggleArr(b.name, selectedBrands, setSelectedBrands)}
                        className="flex items-center justify-between cursor-pointer text-[#4C5E6D] hover:text-[#1F4E79]"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ${
                              checked ? 'bg-[#1F4E79] border-[#1F4E79] text-white' : 'border-[#C6B8A5] bg-white'
                            }`}
                          >
                            {checked && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span>{b.name}</span>
                        </span>
                        <span className="text-[11px] text-[#8A98A5]">({b.count})</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Chất liệu */}
            <div>
              <button
                type="button"
                onClick={() => setOpenAcc((p) => ({ ...p, material: !p.material }))}
                className="w-full flex items-center justify-between text-sm font-bold text-[#1F4E79] mb-2.5 cursor-pointer"
              >
                <span>Chất liệu</span>
                {openAcc.material ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAcc.material && (
                <div className="space-y-1.5 text-xs">
                  {MATERIALS.map((m) => {
                    const checked = selectedMaterials.includes(m.name);
                    return (
                      <label
                        key={m.name}
                        onClick={() => toggleArr(m.name, selectedMaterials, setSelectedMaterials)}
                        className="flex items-center justify-between cursor-pointer text-[#4C5E6D] hover:text-[#1F4E79]"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ${
                              checked ? 'bg-[#1F4E79] border-[#1F4E79] text-white' : 'border-[#C6B8A5] bg-white'
                            }`}
                          >
                            {checked && <Check className="w-2.5 h-2.5" />}
                          </span>
                          <span>{m.name}</span>
                        </span>
                        <span className="text-[11px] text-[#8A98A5]">({m.count})</span>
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
                <h2 className="font-serif text-2xl sm:text-3xl text-[#1F4E79]">
                  {MAIN_GROUPS.find((g) => g.key === mainGroup)?.title || 'Tất cả sản phẩm'}
                </h2>
                <span className="text-sm text-[#697B8A]">({totalBadge})</span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-[#4C5E6D]">
                  <span>Sắp xếp theo:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="rounded-lg border border-[#DCD0BE] bg-white px-3 py-1.5 text-xs font-semibold text-[#1D3549] cursor-pointer"
                  >
                    <option value="popular">Phổ biến nhất</option>
                    <option value="newest">Mới nhất</option>
                    <option value="price-asc">Giá thấp đến cao</option>
                    <option value="price-desc">Giá cao đến thấp</option>
                  </select>
                </div>
                <div className="flex items-center rounded-lg border border-[#DCD0BE] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'grid' ? 'bg-[#F5E6DC] text-[#C86442]' : 'text-[#697B8A]'}`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'list' ? 'bg-[#F5E6DC] text-[#C86442]' : 'text-[#697B8A]'}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-2xl border border-[#E2D4C0] bg-white/80 p-12 text-center space-y-2">
                <p className="font-serif text-lg text-[#1F4E79]">Không tìm thấy sản phẩm phù hợp</p>
                <button
                  type="button"
                  onClick={() => {
                    setMainGroup('all');
                    setSideCat('all');
                    setMaxPrice(500000);
                    setSelectedBrands([]);
                    setSelectedMaterials([]);
                  }}
                  className="mt-2 rounded-full bg-[#1F4E79] px-5 py-2 text-xs font-bold text-white cursor-pointer"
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
                      className={`group rounded-2xl border border-[#E6DAC8] bg-[#FCF9F4] overflow-hidden shadow-2xs hover:shadow-md transition-all cursor-pointer ${
                        viewMode === 'list' ? 'flex items-center gap-4 p-3' : 'flex flex-col'
                      }`}
                    >
                      <div
                        className={`relative overflow-hidden bg-[#F2E9DB] ${
                          viewMode === 'list' ? 'w-36 h-36 rounded-xl shrink-0' : 'aspect-[4/3.6] w-full'
                        }`}
                      >
                        <img
                          src={it.imageUrl}
                          alt={it.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        {it.badge && (
                          <span className="absolute top-2.5 left-2.5 rounded-full bg-[#C86442] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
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
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-white/95 py-1.5 text-[11px] font-bold text-[#1F4E79] shadow-sm cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Chi tiết</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleQuickAdd(e, it)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#1F4E79] py-1.5 text-[11px] font-bold text-white shadow-sm cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>+ Giỏ</span>
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <h3 className="text-[13px] font-semibold text-[#1D3549] line-clamp-2 group-hover:text-[#C86442] transition-colors">
                            {it.name}
                          </h3>
                          <p className="mt-1 text-sm font-bold text-[#C86442]">{formatVnd(it.priceVnd)}</p>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5">
                            {it.swatches.map((hex) => (
                              <span
                                key={hex}
                                style={{ backgroundColor: hex }}
                                className="w-3.5 h-3.5 rounded-full border border-black/15"
                              />
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleWishlist(e, it.productRef)}
                            className="p-1 rounded-full hover:bg-[#F2E9DB] cursor-pointer"
                            aria-label="Yêu thích"
                          >
                            <Heart className={`w-4 h-4 ${isWished ? 'fill-[#C86442] text-[#C86442]' : 'text-[#697B8A]'}`} />
                          </button>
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
                className="w-8 h-8 rounded-full border border-[#DCD0BE] bg-white flex items-center justify-center text-[#4C5E6D] hover:border-[#1F4E79] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setCurrentPage(n)}
                  className={`w-8 h-8 rounded-full text-xs font-bold cursor-pointer ${
                    currentPage === n ? 'bg-[#C86442] text-white shadow-xs' : 'bg-white text-[#4C5E6D] hover:bg-[#EFE5D7]'
                  }`}
                >
                  {n}
                </button>
              ))}
              <span className="px-1 text-xs text-[#697B8A]">…</span>
              <button
                type="button"
                onClick={() => setCurrentPage(17)}
                className={`w-8 h-8 rounded-full text-xs font-bold cursor-pointer ${
                  currentPage === 17 ? 'bg-[#C86442] text-white' : 'bg-white text-[#4C5E6D]'
                }`}
              >
                17
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(17, p + 1))}
                className="w-8 h-8 rounded-full border border-[#DCD0BE] bg-white flex items-center justify-center text-[#4C5E6D] hover:border-[#1F4E79] cursor-pointer"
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
