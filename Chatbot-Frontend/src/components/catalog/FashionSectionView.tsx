import React, { useState, useMemo } from 'react';
import {
  Heart,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  ShoppingBag,
  Check,
  Plus,
  Eye,
  Palette,
  Upload,
  Camera,
} from 'lucide-react';
import type { Product, Variant } from '../../types';
import { STORE_CATALOG_PRODUCTS } from '../../data/storeCatalogData';
import { getWishlist, toggleWishlist } from '../../wishlist';
import { SKIN_TONE_PROFILES, type SkinToneKey } from '../../data/skinToneStyleEngine';
import { SkinToneStyleModal } from './SkinToneStyleModal';

interface FashionSectionViewProps {
  products?: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (variant: Variant, quantity: number, product: Product) => void;
  onBackToHome: () => void;
  onOpenTryOnStudio?: (product?: Product) => void;
  onOpenCart?: () => void;
  onOpenWishlist?: () => void;
  onOpenSkinAdvisor?: (tone?: SkinToneKey) => void;
  onOpenTryOn2D?: () => void;
  cartCount?: number;
  wishlistCount?: number;
}

type SubCategoryKey = 'all' | 'tops' | 'shirts' | 'dresses' | 'outerwear' | 'bottoms' | 'sets';
type CollectionTabKey = 'women' | 'men' | 'new-in' | 'best-sellers' | 'sale';
type SizeKey = 'XS' | 'S' | 'M' | 'L' | 'XL';
type MaterialKey = 'Cotton' | 'Linen' | 'Knit' | 'Denim' | 'Others';

interface MimosaFashionItem {
  id: string;
  title: string;
  viTitle: string;
  priceVnd: number;
  imageUrl: string;
  subCategory: SubCategoryKey;
  collectionTabs: CollectionTabKey[];
  badge?: 'New In' | 'Best Seller';
  swatches: { name: string; hex: string }[];
  sizes: SizeKey[];
  material: MaterialKey;
  productRef: Product;
}

const MIMOSA_COLOR_PALETTE = [
  { id: 'cream', name: 'Kem Sáng (Cream)', hex: '#F6EFE4' },
  { id: 'sand', name: 'Be Cát (Warm Sand)', hex: '#E3CCA8' },
  { id: 'caramel', name: 'Nâu Caramel', hex: '#9E6B43' },
  { id: 'espresso', name: 'Nâu Espresso', hex: '#3C251C' },
  { id: 'mimosa', name: 'Vàng Hoa Mimosa', hex: '#E5B22A' },
  { id: 'forest', name: 'Xanh Lá Rừng (Botanical)', hex: '#4B6B48' },
] as const;

const SUB_CATEGORIES: { key: SubCategoryKey; label: string; viLabel: string; count: number }[] = [
  { key: 'all', label: 'Tất cả trang phục', viLabel: 'Tất cả trang phục', count: 132 },
  { key: 'tops', label: 'Áo kiểu & Len', viLabel: 'Áo kiểu & Len', count: 28 },
  { key: 'shirts', label: 'Áo sơ mi & Blouse', viLabel: 'Áo sơ mi & Blouse', count: 24 },
  { key: 'dresses', label: 'Váy & Đầm', viLabel: 'Váy & Đầm', count: 19 },
  { key: 'outerwear', label: 'Áo khoác & Blazer', viLabel: 'Áo khoác & Blazer', count: 22 },
  { key: 'bottoms', label: 'Quần & Chân váy', viLabel: 'Quần & Chân váy', count: 25 },
  { key: 'sets', label: 'Set bộ phối sẵn', viLabel: 'Set bộ phối sẵn', count: 14 },
];

const SIZES: SizeKey[] = ['XS', 'S', 'M', 'L', 'XL'];
const MATERIALS: { key: MaterialKey; label: string }[] = [
  { key: 'Cotton', label: 'Vải Cotton' },
  { key: 'Linen', label: 'Vải Linen' },
  { key: 'Knit', label: 'Len dệt kim' },
  { key: 'Denim', label: 'Vải Denim' },
  { key: 'Others', label: 'Chất liệu khác' },
];

const formatMimosaPrice = (priceVnd: number) => `₫${priceVnd.toLocaleString('en-US')}`;

export const FashionSectionView: React.FC<FashionSectionViewProps> = ({
  products = [],
  onSelectProduct,
  onAddToCart,
  onBackToHome,
  onOpenSkinAdvisor,
  onOpenTryOn2D,
}) => {
  const [internalSkinOpen, setInternalSkinOpen] = useState(false);
  const [internalTone, setInternalTone] = useState<SkinToneKey | undefined>(undefined);
  const openSkinModal = (tone?: SkinToneKey) => {
    if (onOpenSkinAdvisor) {
      onOpenSkinAdvisor(tone);
      return;
    }
    setInternalTone(tone);
    setInternalSkinOpen(true);
  };
  const [activeCollectionTab, setActiveCollectionTab] = useState<CollectionTabKey>('women');
  const [activeSubCategory, setActiveSubCategory] = useState<SubCategoryKey>('all');
  const [selectedSizes, setSelectedSizes] = useState<SizeKey[]>([]);
  const [selectedColorHex, setSelectedColorHex] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number>(2000000);
  const [selectedMaterials, setSelectedMaterials] = useState<MaterialKey[]>([]);
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc' | 'popular'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => getWishlist().map((entry) => entry.id));
  const [addedToast, setAddedToast] = useState<string | null>(null);

  // Accordion states for sidebar
  const [openSections, setOpenSections] = useState({
    categories: true,
    size: true,
    color: true,
    price: true,
    material: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const catalogSource = useMemo(() => {
    const merged = [...STORE_CATALOG_PRODUCTS];
    for (const p of products) {
      if (!merged.some((m) => m.id === p.id)) {
        merged.push(p);
      }
    }
    return merged;
  }, [products]);

  const findProductRef = (id: string, fallbackTitle: string, priceVnd: number, imageUrl: string): Product => {
    const found = catalogSource.find((p) => p.id === id);
    if (found) return found;
    return {
      id,
      name: fallbackTitle,
      description: `${fallbackTitle} — Thiết kế thuộc bộ sưu tập Mimosa Joy Vol. 01 (Everyday Pieces For A Brighter You).`,
      currency: 'VND',
      category: 'fashion',
      imageUrl,
      sellerName: 'Mimosa Joy Atelier',
      rating: 4.9,
      salesCount: 1250,
      variants: [
        { id: `${id}-s`, sku: `${id.toUpperCase()}-S`, name: 'Size S · Chuẩn phom', priceVnd, stock: 35 },
        { id: `${id}-m`, sku: `${id.toUpperCase()}-M`, name: 'Size M · Chuẩn phom', priceVnd, stock: 42 },
        { id: `${id}-l`, sku: `${id.toUpperCase()}-L`, name: 'Size L · Chuẩn phom', priceVnd, stock: 28 },
      ],
    };
  };

  const mimosaItems: MimosaFashionItem[] = useMemo(
    () => [
      {
        id: 'mimosa-01',
        title: 'Puff-Sleeve Blouse',
        viTitle: 'Áo Blouse Tay Phồng Kem Mimosa',
        priceVnd: 590000,
        imageUrl: '/assets/fashion/mimosa-01-blouse.jpg',
        subCategory: 'shirts',
        collectionTabs: ['women', 'new-in'],
        swatches: [
          { name: 'Cream', hex: '#EDE2D3' },
          { name: 'Caramel', hex: '#8F5B34' },
          { name: 'Olive', hex: '#5D6333' },
        ],
        sizes: ['XS', 'S', 'M', 'L'],
        material: 'Cotton',
        productRef: findProductRef('mimosa-01', 'Puff-Sleeve Blouse', 590000, '/assets/fashion/mimosa-01-blouse.jpg'),
      },
      {
        id: 'mimosa-02',
        title: 'Tailored Blazer',
        viTitle: 'Áo Khoác Blazer Nâu Caramel Chuẩn Phom',
        priceVnd: 1290000,
        imageUrl: '/assets/fashion/mimosa-02-blazer.jpg',
        subCategory: 'outerwear',
        collectionTabs: ['women', 'men', 'new-in', 'best-sellers'],
        badge: 'New In',
        swatches: [
          { name: 'Caramel', hex: '#7A4F2F' },
          { name: 'Espresso', hex: '#3A2319' },
          { name: 'Warm Grey', hex: '#D8CFC4' },
        ],
        sizes: ['S', 'M', 'L', 'XL'],
        material: 'Cotton',
        productRef: findProductRef('mimosa-02', 'Tailored Blazer', 1290000, '/assets/fashion/mimosa-02-blazer.jpg'),
      },
      {
        id: 'mimosa-03',
        title: 'Midi Flare Dress',
        viTitle: 'Đầm Midi Xòe Dáng Dài Thanh Lịch',
        priceVnd: 890000,
        imageUrl: '/assets/fashion/mimosa-03-dress.jpg',
        subCategory: 'dresses',
        collectionTabs: ['women', 'best-sellers'],
        swatches: [
          { name: 'Cream', hex: '#EDE2D3' },
          { name: 'Warm Sand', hex: '#C6A378' },
          { name: 'Olive', hex: '#5D6333' },
        ],
        sizes: ['XS', 'S', 'M', 'L'],
        material: 'Linen',
        productRef: findProductRef('mimosa-03', 'Midi Flare Dress', 890000, '/assets/fashion/mimosa-03-dress.jpg'),
      },
      {
        id: 'mimosa-04',
        title: 'Wide-Leg Trousers',
        viTitle: 'Quần Ống Rộng Cạp Cao Nâu Espresso',
        priceVnd: 790000,
        imageUrl: '/assets/fashion/mimosa-04-trousers.jpg',
        subCategory: 'bottoms',
        collectionTabs: ['women', 'men', 'best-sellers'],
        swatches: [
          { name: 'Espresso', hex: '#4B3022' },
          { name: 'Sand', hex: '#E4CDA9' },
          { name: 'Onyx', hex: '#1E1A18' },
        ],
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        material: 'Cotton',
        productRef: findProductRef('mimosa-04', 'Wide-Leg Trousers', 790000, '/assets/fashion/mimosa-04-trousers.jpg'),
      },
      {
        id: 'mimosa-05',
        title: 'Knit Cardigan',
        viTitle: 'Áo Cardigan Len Dệt Vàng Hoa Mimosa',
        priceVnd: 690000,
        imageUrl: '/assets/fashion/mimosa-05-cardigan.jpg',
        subCategory: 'tops',
        collectionTabs: ['women', 'new-in', 'sale'],
        swatches: [
          { name: 'Mimosa Yellow', hex: '#E5B22A' },
          { name: 'Cream', hex: '#EDE2D3' },
          { name: 'Caramel', hex: '#8F5B34' },
        ],
        sizes: ['S', 'M', 'L'],
        material: 'Knit',
        productRef: findProductRef('mimosa-05', 'Knit Cardigan', 690000, '/assets/fashion/mimosa-05-cardigan.jpg'),
      },
      {
        id: 'mimosa-06',
        title: 'Striped Shirt',
        viTitle: 'Áo Sơ Mi Kẻ Sọc Tinh Tế Everyday',
        priceVnd: 590000,
        imageUrl: '/assets/fashion/mimosa-06-shirt.jpg',
        subCategory: 'shirts',
        collectionTabs: ['women', 'men', 'sale'],
        swatches: [
          { name: 'Cream', hex: '#EDE2D3' },
          { name: 'Mist Blue', hex: '#A9B6BF' },
          { name: 'Sand', hex: '#DEC9AE' },
        ],
        sizes: ['XS', 'S', 'M', 'L', 'XL'],
        material: 'Cotton',
        productRef: findProductRef('mimosa-06', 'Striped Shirt', 590000, '/assets/fashion/mimosa-06-shirt.jpg'),
      },
      {
        id: 'mimosa-07',
        title: 'A-Line Skirt',
        viTitle: 'Chân Váy Chữ A Midi Kèm Đai Nâu Trầm',
        priceVnd: 690000,
        imageUrl: '/assets/fashion/mimosa-07-skirt.jpg',
        subCategory: 'bottoms',
        collectionTabs: ['women', 'sale'],
        swatches: [
          { name: 'Espresso', hex: '#4B3022' },
          { name: 'Onyx', hex: '#1E1A18' },
        ],
        sizes: ['XS', 'S', 'M', 'L'],
        material: 'Cotton',
        productRef: findProductRef('mimosa-07', 'A-Line Skirt', 690000, '/assets/fashion/mimosa-07-skirt.jpg'),
      },
      {
        id: 'mimosa-08',
        title: 'Linen Co-ord Set',
        viTitle: 'Set Áo Gile & Quần Short Linen Kem',
        priceVnd: 1190000,
        imageUrl: '/assets/fashion/mimosa-08-coord.jpg',
        subCategory: 'sets',
        collectionTabs: ['women', 'best-sellers', 'new-in'],
        badge: 'Best Seller',
        swatches: [
          { name: 'Cream', hex: '#EDE2D3' },
          { name: 'Warm Sand', hex: '#C6A378' },
          { name: 'Olive', hex: '#5D6333' },
        ],
        sizes: ['XS', 'S', 'M', 'L'],
        material: 'Linen',
        productRef: findProductRef('mimosa-08', 'Linen Co-ord Set', 1190000, '/assets/fashion/mimosa-08-coord.jpg'),
      },
    ],
    [catalogSource]
  );

  const filteredItems = useMemo(() => {
    return mimosaItems
      .filter((item) => {
        if (activeCollectionTab !== 'women' && !item.collectionTabs.includes(activeCollectionTab)) {
          return false;
        }
        if (activeSubCategory !== 'all' && item.subCategory !== activeSubCategory) {
          return false;
        }
        if (item.priceVnd > maxPrice) {
          return false;
        }
        if (selectedSizes.length > 0 && !selectedSizes.some((s) => item.sizes.includes(s))) {
          return false;
        }
        if (selectedMaterials.length > 0 && !selectedMaterials.includes(item.material)) {
          return false;
        }
        if (searchFilter.trim()) {
          const q = searchFilter.toLowerCase();
          if (!item.title.toLowerCase().includes(q) && !item.viTitle.toLowerCase().includes(q)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.priceVnd - b.priceVnd;
        if (sortBy === 'price-desc') return b.priceVnd - a.priceVnd;
        if (sortBy === 'popular') return (b.badge === 'Best Seller' ? 1 : 0) - (a.badge === 'Best Seller' ? 1 : 0);
        return 0;
      });
  }, [
    mimosaItems,
    activeCollectionTab,
    activeSubCategory,
    maxPrice,
    selectedSizes,
    selectedMaterials,
    searchFilter,
    sortBy,
  ]);

  const handleToggleSize = (size: SizeKey) => {
    setSelectedSizes((prev) => (prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]));
  };

  const handleToggleMaterial = (mat: MaterialKey) => {
    setSelectedMaterials((prev) => (prev.includes(mat) ? prev.filter((m) => m !== mat) : [...prev, mat]));
  };

  const handleToggleWishlist = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    toggleWishlist(product);
    setWishlistIds(getWishlist().map((entry) => entry.id));
  };

  const handleQuickAdd = (e: React.MouseEvent, item: MimosaFashionItem) => {
    e.stopPropagation();
    const variant = item.productRef.variants[0] || {
      id: `${item.id}-default`,
      sku: item.id.toUpperCase(),
      name: 'Freesize',
      priceVnd: item.priceVnd,
      stock: 20,
    };
    onAddToCart(variant, 1, item.productRef);
    setAddedToast(`Đã thêm "${item.title}" vào giỏ hàng`);
    setTimeout(() => setAddedToast(null), 2600);
  };

  const activeCategoryMeta = SUB_CATEGORIES.find((c) => c.key === activeSubCategory) || SUB_CATEGORIES[0];
  const displayCount =
    activeSubCategory === 'all' &&
    selectedSizes.length === 0 &&
    selectedMaterials.length === 0 &&
    maxPrice === 2000000 &&
    !searchFilter.trim() &&
    activeCollectionTab === 'women'
      ? 132
      : filteredItems.length;

  return (
    <div className="mimosa-fashion-page min-h-screen bg-[#FAF3E8] text-[#2F1E16] font-sans selection:bg-[#E5B22A]/30 selection:text-[#2F1E16]">
      {/* Toast Notification */}
      {addedToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-[#3A241B] px-5 py-3.5 text-xs font-bold text-[#FAF3E8] shadow-2xl border border-[#E5B22A]/40">
          <Check className="w-4 h-4 text-[#E5B22A]" />
          <span>{addedToast}</span>
        </div>
      )}

      {/* 1. MIMOSA JOY EDITORIAL SUB-NAVIGATION BAR */}
      <div className="border-b border-[#E6D7C3] bg-[#FBF6EE]/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-8 h-14 flex items-center justify-center gap-4">
          {/* Center: Collection Links (Women | Men | New In | Best Sellers | Sale) */}
          <nav aria-label="Bộ sưu tập Mimosa Joy" className="flex items-center gap-6 sm:gap-9 text-xs sm:text-[14px]">
            {(
              [
                { key: 'women', label: 'Thời trang Nữ' },
                { key: 'men', label: 'Thời trang Nam' },
                { key: 'new-in', label: 'Hàng mới về' },
                { key: 'best-sellers', label: 'Bán chạy nhất' },
                { key: 'sale', label: 'Khuyến mãi' },
              ] as { key: CollectionTabKey; label: string }[]
            ).map((tab) => {
              const isActive = activeCollectionTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveCollectionTab(tab.key)}
                  className={`relative py-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'font-bold text-[#2F1E16]'
                      : 'font-medium text-[#6B574A] hover:text-[#2F1E16]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <>
                      <span className="absolute bottom-0.5 left-0 right-0 h-[2px] rounded-full bg-[#3A241B]" />
                      <span className="absolute -right-2 bottom-1.5 w-1.5 h-1.5 rounded-full bg-[#E5B22A]" />
                    </>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* 2. HERO BANNER: WOMEN'S CLOTHING (Compact & Uncropped matching Image 4) */}
      <section className="relative overflow-hidden border-b border-[#E6D6C1] bg-[#F6EEE2]">
        <div className="mx-auto max-w-[1280px] relative h-[255px] sm:h-[285px] flex items-center px-4 sm:px-8">
          {/* Right/Center Mimosa Joy Illustration (object-contain so nothing is zoomed or cropped) */}
          <div className="mimosa-hero-art-frame hidden lg:flex items-end justify-center absolute inset-y-0 right-6 w-[72%] pointer-events-none select-none overflow-hidden">
            <img
              src="/assets/fashion/mimosa-hero-seamless.png"
              alt="Mimosa Joy — Running with a bright yellow bouquet"
              className="mimosa-hero-img h-full w-auto max-w-full object-contain object-bottom"
            />
          </div>

          {/* Left Editorial Typography */}
          <div className="relative z-10 w-full lg:w-[36%] py-4">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#7A6251] mb-3">
              <button
                type="button"
                onClick={onBackToHome}
                className="hover:text-[#3A241B] hover:underline cursor-pointer"
              >
                Trang chủ
              </button>
              <span>›</span>
              <span>
                {activeCollectionTab === 'men'
                  ? 'Thời trang Nam'
                  : activeCollectionTab === 'new-in'
                  ? 'Hàng mới về'
                  : activeCollectionTab === 'best-sellers'
                  ? 'Bán chạy nhất'
                  : activeCollectionTab === 'sale'
                  ? 'Khuyến mãi'
                  : 'Thời trang Nữ'}
              </span>
              <span>›</span>
              <span className="font-medium text-[#4A3529]">Trang phục</span>
            </nav>

            <h1 className="font-serif text-4xl sm:text-[48px] leading-[1.05] tracking-tight">
              <span className="block text-[#3A241B]">
                {activeCollectionTab === 'men'
                  ? 'Thời trang'
                  : activeCollectionTab === 'new-in'
                  ? 'Bộ sưu tập'
                  : activeCollectionTab === 'best-sellers'
                  ? 'Thiết kế'
                  : activeCollectionTab === 'sale'
                  ? 'Ưu đãi'
                  : 'Thời trang'}
              </span>
              <span className="block text-[#E2AC26] mt-0.5">
                {activeCollectionTab === 'men'
                  ? 'Nam'
                  : activeCollectionTab === 'new-in'
                  ? 'Hàng Mới'
                  : activeCollectionTab === 'best-sellers'
                  ? 'Bán Chạy'
                  : activeCollectionTab === 'sale'
                  ? 'Theo Mùa'
                  : 'Nữ'}
              </span>
            </h1>

            <p className="mt-4 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#5B4639] leading-relaxed">
              TRANG PHỤC MỖI NGÀY
              <br />
              CHO NGÀY THÊM RẠNG RỠ
            </p>

            <div className="mt-4 w-10 h-[1.5px] bg-[#3A241B]" />
          </div>
        </div>
      </section>

      {/* 3. MAIN 2-COLUMN CONTENT: LEFT SIDEBAR FILTERS + RIGHT 4-COLUMN PRODUCT GRID */}
      <main className="mx-auto max-w-[1280px] px-4 sm:px-8 py-8 sm:py-10 space-y-6">
        {/* AI Skin-Tone & Self Photo Advisor Banner */}
        <div className="rounded-2xl border border-[#DFCFBE] bg-gradient-to-r from-[#3A241B] via-[#513427] to-[#0A5C36] px-5 py-4 !text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider !text-amber-200">
              <Palette className="w-3 h-3" />
              AI Personal Stylist · Theo Tông Da &amp; Hình Ảnh
            </div>
            <h2 className="font-serif text-lg sm:text-xl font-bold !text-white">
              Chưa biết màu nào tôn da? Chọn tông da hoặc gửi ảnh bản thân lên
            </h2>
            <p className="text-xs !text-white/85">
              Hệ thống tự đề xuất bảng màu hợp sắc da, màu nên tránh và phối set đồ vừa size sẵn có ngay trong bộ sưu tập.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 rounded-full bg-black/25 border border-white/15 px-2.5 py-1.5">
              {(Object.keys(SKIN_TONE_PROFILES) as SkinToneKey[]).map((key) => {
                const prof = SKIN_TONE_PROFILES[key];
                return (
                  <button
                    key={key}
                    type="button"
                    title={prof.label}
                    aria-label={prof.label}
                    onClick={() => openSkinModal(key)}
                    className="h-6 w-6 rounded-full border-2 border-white/80 hover:scale-110 transition-transform cursor-pointer"
                    style={{ backgroundColor: prof.sampleHex }}
                  />
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => openSkinModal()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-extrabold !text-[#2F1E16] shadow-xs cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Gửi ảnh / Chọn tông da</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (onOpenTryOn2D) onOpenTryOn2D();
                else window.location.assign('/tryon-2d');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-bold !text-white shadow-xs cursor-pointer transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Thử áo 2D AR</span>
            </button>
          </div>
        </div>

        <SkinToneStyleModal
          isOpen={internalSkinOpen}
          onClose={() => setInternalSkinOpen(false)}
          products={products}
          initialTone={internalTone}
          onSelectProduct={onSelectProduct}
          onAddToCart={(variant, qty, prod) => onAddToCart(variant, qty, prod)}
        />

        <div className="flex flex-col lg:flex-row gap-8 xl:gap-10 items-start">
          {/* LEFT SIDEBAR (Categories, Size, Color, Price, Material — Unified Card Style) */}
          <aside className="w-full lg:w-[250px] shrink-0 rounded-2xl border border-[#E4D9C8] bg-[#FCF9F3] p-5 space-y-5 select-none shadow-2xs">
            {/* Filter Group 1: Categories */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => toggleSection('categories')}
                className="w-full flex items-center justify-between text-sm font-bold text-[#2F1E16] mb-2.5 cursor-pointer"
              >
                <span>Danh mục</span>
                {openSections.categories ? (
                  <ChevronUp className="w-4 h-4 text-[#6E5646]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E5646]" />
                )}
              </button>

              {openSections.categories && (
                <ul className="space-y-1.5 text-xs">
                  {SUB_CATEGORIES.map((cat) => {
                    const isSelected = activeSubCategory === cat.key;
                    return (
                      <li key={cat.key}>
                        <button
                          type="button"
                          onClick={() => setActiveSubCategory(cat.key)}
                          className="w-full flex items-center justify-between py-0.5 text-left hover:text-[#2F1E16] cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ${
                                isSelected
                                  ? 'bg-[#3A241B] border-[#3A241B] text-white'
                                  : 'border-[#C8BFA9] bg-white'
                              }`}
                            >
                              {isSelected && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span className={isSelected ? 'font-bold text-[#2F1E16]' : 'text-[#5A4638]'}>
                              {cat.label}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Filter Group 2: Size */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => toggleSection('size')}
                className="w-full flex items-center justify-between text-sm font-bold text-[#2F1E16] mb-2.5 cursor-pointer"
              >
                <span>Kích cỡ</span>
                {openSections.size ? (
                  <ChevronUp className="w-4 h-4 text-[#6E5646]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E5646]" />
                )}
              </button>

              {openSections.size && (
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((sz) => {
                    const active = selectedSizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleToggleSize(sz)}
                        className={`min-w-[38px] h-8 px-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'border-[#3A241B] bg-[#3A241B] text-[#FAF3E8]'
                            : 'border-[#DCD2C0] bg-white text-[#4A372B] hover:border-[#B59A7D]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Filter Group 3: Color */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => toggleSection('color')}
                className="w-full flex items-center justify-between text-sm font-bold text-[#2F1E16] mb-2.5 cursor-pointer"
              >
                <span>Màu sắc</span>
                {openSections.color ? (
                  <ChevronUp className="w-4 h-4 text-[#6E5646]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E5646]" />
                )}
              </button>

              {openSections.color && (
                <div className="flex items-center flex-wrap gap-2">
                  {MIMOSA_COLOR_PALETTE.map((c) => {
                    const isSelected = selectedColorHex === c.hex;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedColorHex(isSelected ? null : c.hex)}
                        title={c.name}
                        style={{ backgroundColor: c.hex }}
                        className={`w-5 h-5 rounded-full border border-black/15 transition-transform cursor-pointer ${
                          isSelected ? 'ring-2 ring-[#3A241B] ring-offset-2 scale-110' : 'hover:scale-105'
                        }`}
                      />
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setSelectedColorHex(null)}
                    title="Tất cả màu sắc"
                    className="w-5 h-5 rounded-full border border-[#C8BFA9] bg-white text-[#5A4638] flex items-center justify-center hover:bg-[#EADAC5] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Filter Group 4: Price */}
            <div className="border-b border-[#E9DFCF] pb-4">
              <button
                type="button"
                onClick={() => toggleSection('price')}
                className="w-full flex items-center justify-between text-sm font-bold text-[#2F1E16] mb-2.5 cursor-pointer"
              >
                <span>Giá</span>
                {openSections.price ? (
                  <ChevronUp className="w-4 h-4 text-[#6E5646]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E5646]" />
                )}
              </button>

              {openSections.price && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[11px]">
                    <div className="flex-1 rounded-lg border border-[#DCD2C0] bg-white px-2.5 py-1.5 text-[#5A4638]">
                      0 VNĐ
                    </div>
                    <div className="flex-1 rounded-lg border border-[#DCD2C0] bg-white px-2.5 py-1.5 text-[#2F1E16] font-semibold text-right">
                      {maxPrice.toLocaleString('vi-VN')} VNĐ
                    </div>
                  </div>
                  <input
                    type="range"
                    min={200000}
                    max={2000000}
                    step={50000}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(Number(e.target.value))}
                    className="w-full accent-[#3A241B] h-1.5 bg-[#DFD7C8] rounded-lg cursor-pointer"
                  />
                </div>
              )}
            </div>

            {/* Filter Group 5: Material */}
            <div>
              <button
                type="button"
                onClick={() => toggleSection('material')}
                className="w-full flex items-center justify-between text-sm font-bold text-[#2F1E16] mb-2.5 cursor-pointer"
              >
                <span>Chất liệu</span>
                {openSections.material ? (
                  <ChevronUp className="w-4 h-4 text-[#6E5646]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#6E5646]" />
                )}
              </button>

              {openSections.material && (
                <div className="space-y-1.5 text-xs">
                  {MATERIALS.map((mat) => {
                    const checked = selectedMaterials.includes(mat.key);
                    return (
                      <label
                        key={mat.key}
                        onClick={() => handleToggleMaterial(mat.key)}
                        className="flex items-center gap-2 text-[#5A4638] hover:text-[#2F1E16] cursor-pointer"
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-[#3A241B] border-[#3A241B] text-white'
                              : 'border-[#C8BFA9] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span>{mat.label}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>

          {/* RIGHT MAIN AREA: HEADER + 4-COLUMN PRODUCT GRID + PAGINATION */}
          <div className="flex-1 min-w-0 w-full">
            {/* Section Title & Sort Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-serif text-2xl sm:text-[32px] font-normal text-[#2F1E16]">
                  {activeCategoryMeta.label}
                </h2>
                <span className="text-sm sm:text-base text-[#7A6251] font-normal">
                  ({displayCount})
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-xs text-[#5A4638]">
                  <span>Sắp xếp theo:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="rounded-lg border border-[#DCD2C0] bg-white px-3 py-1.5 text-xs font-semibold text-[#2F1E16] cursor-pointer"
                  >
                    <option value="newest">Mới nhất</option>
                    <option value="popular">Bán chạy nhất</option>
                    <option value="price-asc">Giá thấp đến cao</option>
                    <option value="price-desc">Giá cao đến thấp</option>
                  </select>
                </div>

                {/* Grid / List View Buttons */}
                <div className="flex items-center rounded-lg border border-[#DCD2C0] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[#EFE4D4] text-[#3A241B]'
                        : 'text-[#6E5646] hover:text-[#2F1E16]'
                    }`}
                    title="Hiển thị dạng lưới"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-[#EFE4D4] text-[#3A241B]'
                        : 'text-[#6E5646] hover:text-[#2F1E16]'
                    }`}
                    title="Hiển thị dạng danh sách"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Product Grid (4 Columns on Desktop matching Image 2) */}
            {filteredItems.length === 0 ? (
              <div className="rounded-3xl border border-[#E5D4BE] bg-[#FBF6EE] p-12 text-center space-y-3">
                <p className="font-serif text-xl text-[#3A241B]">
                  Không tìm thấy trang phục phù hợp với bộ lọc hiện tại
                </p>
                <p className="text-xs text-[#7A6251]">
                  Hãy thử mở rộng khoảng giá hoặc đặt lại bộ lọc kích cỡ, chất liệu.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubCategory('all');
                    setSelectedSizes([]);
                    setSelectedMaterials([]);
                    setSelectedColorHex(null);
                    setMaxPrice(2000000);
                    setSearchFilter('');
                  }}
                  className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#3A241B] px-5 py-2.5 text-xs font-bold text-[#FAF3E8] hover:bg-[#523428] cursor-pointer"
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-5 gap-y-8'
                    : 'space-y-4'
                }
              >
                {filteredItems.map((item) => {
                  const isWished = wishlistIds.includes(item.id);

                  if (viewMode === 'list') {
                    return (
                      <div
                        key={item.id}
                        onClick={() => onSelectProduct(item.productRef)}
                        className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-[#E5D4BE] bg-[#FBF6EE] p-4 hover:shadow-md transition-all cursor-pointer"
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-36 h-44 object-cover rounded-xl shrink-0 bg-[#F2E3CF]"
                        />
                        <div className="flex-1 space-y-2 text-left">
                          {item.badge && (
                            <span className="inline-block rounded-full bg-[#E5B22A] px-3 py-0.5 text-[11px] font-bold text-[#3A241B]">
                              {item.badge}
                            </span>
                          )}
                          <h3 className="font-serif text-xl font-bold text-[#2F1E16]">{item.title}</h3>
                          <p className="text-xs text-[#6E5646]">{item.viTitle}</p>
                          <p className="text-base font-bold text-[#2F1E16]">
                            {formatMimosaPrice(item.priceVnd)}
                          </p>
                          <div className="flex items-center gap-2 pt-1">
                            {item.swatches.map((sw) => (
                              <span
                                key={sw.name}
                                style={{ backgroundColor: sw.hex }}
                                className="w-4 h-4 rounded-full border border-black/15"
                                title={sw.name}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="flex sm:flex-col gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleQuickAdd(e, item)}
                            className="rounded-full bg-[#3A241B] px-4 py-2 text-xs font-bold text-[#FAF3E8] hover:bg-[#523428] cursor-pointer"
                          >
                            + Thêm giỏ hàng
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(item.productRef)}
                            className="rounded-full border border-[#3A241B]/25 px-4 py-2 text-xs font-bold text-[#3A241B] hover:bg-[#EFE2D0] cursor-pointer"
                          >
                            Xem 3D &amp; Chi tiết
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <article
                      key={item.id}
                      onClick={() => onSelectProduct(item.productRef)}
                      className="group flex flex-col cursor-pointer"
                    >
                      {/* Warm Cream Photo Frame with Mimosa Motif */}
                      <div className="relative aspect-[328/386] w-full overflow-hidden rounded-2xl bg-[#F2E3D0] shadow-2xs transition-all duration-300 group-hover:shadow-md group-hover:-translate-y-0.5">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                        />

                        {/* Top-left New In / Best Seller Golden Pill Badge */}
                        {item.badge && (
                          <span className="absolute top-3 left-3 rounded-full bg-[#E5B22A] px-3 py-1 text-[11px] font-bold text-[#3A241B] shadow-2xs">
                            {item.badge === 'New In' ? 'Mới về' : 'Bán chạy'}
                          </span>
                        )}

                        {/* Top-right Wishlist Heart Icon */}
                        <button
                          type="button"
                          onClick={(e) => handleToggleWishlist(e, item.productRef)}
                          aria-label="Yêu thích"
                          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/55 hover:bg-white/90 backdrop-blur-xs flex items-center justify-center text-[#3A241B] transition-all cursor-pointer"
                        >
                          <Heart
                            className={`w-4 h-4 transition-colors ${
                              isWished ? 'fill-[#D9534F] text-[#D9534F]' : 'text-[#3A241B]'
                            }`}
                          />
                        </button>

                        {/* Subtle Hover Quick Actions Overlay */}
                        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectProduct(item.productRef);
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FAF3E8]/95 hover:bg-white py-2 px-2.5 text-[11px] font-bold text-[#3A241B] shadow-md backdrop-blur-md cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#9E6B43]" />
                            <span>Xem 3D</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleQuickAdd(e, item)}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#3A241B]/95 hover:bg-[#3A241B] py-2 px-2.5 text-[11px] font-bold text-[#FAF3E8] shadow-md cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5 text-[#E5B22A]" />
                            <span>+ Giỏ</span>
                          </button>
                        </div>
                      </div>

                      {/* Product Info Below Image */}
                      <div className="pt-3 space-y-1">
                        <h3 className="text-[14px] font-medium text-[#2F1E16] group-hover:text-[#8F5B34] transition-colors truncate">
                          {item.viTitle}
                        </h3>
                        <p className="text-[14px] font-bold text-[#2F1E16]">
                          {formatMimosaPrice(item.priceVnd)}
                        </p>
                        <div className="flex items-center gap-1.5 pt-1">
                          {item.swatches.map((sw) => (
                            <span
                              key={sw.name}
                              style={{ backgroundColor: sw.hex }}
                              title={sw.name}
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-2xs"
                            />
                          ))}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination Bar (Matching Image 2: < 1 2 3 4 ... 14 >) */}
            <div className="mt-12 flex items-center justify-center gap-2 select-none">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#6E5646] hover:bg-[#EADAC5] transition-colors cursor-pointer"
                aria-label="Trang trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {[1, 2, 3, 4].map((pageNum) => {
                const active = currentPage === pageNum;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-8 h-8 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#E5B22A] text-white shadow-xs'
                        : 'bg-[#EFE2D0]/70 text-[#4A372B] hover:bg-[#EADAC5]'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <span className="px-1 text-xs text-[#7A6251]">…</span>

              <button
                type="button"
                onClick={() => setCurrentPage(14)}
                className={`w-8 h-8 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  currentPage === 14
                    ? 'bg-[#E5B22A] text-white shadow-xs'
                    : 'bg-[#EFE2D0]/70 text-[#4A372B] hover:bg-[#EADAC5]'
                }`}
              >
                14
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(14, p + 1))}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#6E5646] hover:bg-[#EADAC5] transition-colors cursor-pointer"
                aria-label="Trang tiếp"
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
