import React, { useMemo, useState } from 'react';
import { Camera, Search, ShoppingBag, X, ChevronDown, ChevronUp } from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { VoiceSearchButton } from '../common/VoiceSearchButton';
import { VisualSearchModal } from './VisualSearchModal';
import { Product, UserProfile, Variant } from '../../types';
import { formatVnd } from '../../api';
import { STORE_CATALOG_PRODUCTS } from '../../data/storeCatalogData';

interface SearchProductViewProps {
  initialQuery?: string;
  products?: Product[];
  onNavigate: (path: string) => void;
  onSelectProduct?: (product: Product) => void;
  onAddToCart?: (variant: Variant, qty: number, product: Product) => void;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  cartCount?: number;
  wishlistCount?: number;
}

export const SearchProductView: React.FC<SearchProductViewProps> = ({
  initialQuery = '',
  products = [],
  onNavigate,
  onSelectProduct,
  onAddToCart,
  currentUser,
  onOpenAuth,
  cartCount = 0,
  wishlistCount = 0,
}) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<'all' | 'books' | 'stationery' | 'fashion' | 'tools' | 'gifts'>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedBrands, setSelectedBrands] = useState('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc'>('relevance');
  const [isVisualSearchOpen, setIsVisualSearchOpen] = useState(false);

  const suggestions = ['sổ tay', 'bút pastel', 'áo blazer', 'atomic habits', 'giấy ghi chú'];

  const mergedProducts = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.id, p);
    for (const p of STORE_CATALOG_PRODUCTS) {
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = mergedProducts.filter((p) => {
      if (activeTab !== 'all' && p.category !== activeTab) return false;
      const totalStock = (p.variants ?? []).reduce((s, v) => s + Math.max(0, v.stock), 0);
      if (inStockOnly && totalStock <= 0) return false;
      if (selectedBrands !== 'all') {
        const sellerLow = (p.sellerName ?? '').toLowerCase();
        if (!sellerLow.includes(selectedBrands)) return false;
      }
      if (!q) return true;
      const hay = `${p.name} ${p.description} ${p.category ?? ''} ${p.sellerName ?? ''}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });

    const minPrice = (p: Product) => {
      const prices = (p.variants ?? []).map((v) => v.priceVnd);
      return prices.length > 0 ? Math.min(...prices) : 0;
    };

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => minPrice(a) - minPrice(b));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => minPrice(b) - minPrice(a));
    }
    return list;
  }, [mergedProducts, searchQuery, activeTab, inStockOnly, selectedBrands, sortBy]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handlePickProduct = (product: Product) => {
    if (onSelectProduct) onSelectProduct(product);
    else onNavigate(`/product/${encodeURIComponent(product.id)}`);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#141414] flex flex-col font-sans select-none">
      {/* Dark Green Signature Header */}
      <DarkGreenHeader
        activeNav="store"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
      />

      {/* Hero Search Section (Matching Ảnh 1) */}
      <section className="relative w-full border-b border-black/8 overflow-hidden bg-[#F3EDE2]">
        {/* Left Botanical and Book Graphic */}
        <div className="absolute left-0 top-0 bottom-0 w-28 sm:w-36 md:w-48 pointer-events-none select-none z-0">
          <img
            src="/assets/utility/search_hero_left.png"
            alt=""
            className="w-full h-full object-cover object-right"
          />
        </div>

        {/* Right Leaning Books Graphic */}
        <div className="absolute right-0 top-0 bottom-0 w-20 sm:w-28 md:w-36 pointer-events-none select-none z-0">
          <img
            src="/assets/utility/search_hero_right.png"
            alt=""
            className="w-full h-full object-cover object-left"
          />
        </div>

        {/* Content Overlay */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 py-8 sm:py-10 text-center flex flex-col items-center">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] tracking-tight mb-1.5">
            Tìm kiếm sản phẩm
          </h1>
          <p className="text-xs sm:text-sm text-[#4A4A4A] mb-5 font-normal">
            Tìm sách, văn phòng phẩm và khám phá gợi ý từ AI
          </p>

          {/* Search Pill Bar */}
          <form onSubmit={handleSearch} className="w-full max-w-2xl relative flex items-center">
            <div className="relative flex-1 flex items-center bg-white rounded-full shadow-md border border-black/10 pl-5 pr-2 py-1.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nhập tên sách, đồ dùng hoặc bấm micro / ảnh..."
                className="w-full bg-transparent text-sm text-[#141414] font-medium placeholder-zinc-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa"
                  className="p-1 text-zinc-400 hover:text-black mr-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <div className="flex items-center gap-0.5 mr-1">
                <VoiceSearchButton
                  size="sm"
                  onTranscript={(cleaned) => {
                    if (cleaned) setSearchQuery(cleaned);
                  }}
                />
                <button
                  type="button"
                  onClick={() => setIsVisualSearchOpen(true)}
                  aria-label="Tìm kiếm bằng hình ảnh"
                  title="Tìm kiếm bằng hình ảnh"
                  className="p-1.5 min-h-[32px] min-w-[32px] rounded-full text-[#3F5347] hover:text-[#0A5C36] hover:bg-emerald-50 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
              <button
                type="submit"
                className="bg-[#0A3824] hover:bg-[#144D33] text-white p-2.5 rounded-2xl flex items-center justify-center transition-all cursor-pointer shadow-xs"
                title="Tìm kiếm"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Keywords suggestions */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-xs text-[#525252]">
            <span className="font-medium text-zinc-500">Gợi ý:</span>
            {suggestions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSearchQuery(item)}
                className="px-3 py-1 rounded-full bg-white/80 hover:bg-white border border-black/8 text-[#141414] font-medium shadow-2xs transition-all cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Workspace (Left Filter Sidebar + Right Results / Empty State) */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-8 items-start">
          {/* Left Sidebar Filter (Matching Ảnh 1) */}
          <aside className="bg-white rounded-3xl border border-black/8 p-5 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-black/8 pb-3">
              <span className="font-serif font-bold text-base text-[#141414]">Bộ lọc</span>
              <button
                type="button"
                onClick={() => {
                  setInStockOnly(false);
                  setSelectedBrands('all');
                }}
                className="text-xs text-zinc-500 hover:text-[#0A3824] font-semibold cursor-pointer"
              >
                Xóa lọc
              </button>
            </div>

            {/* Filter 1: Danh mục */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#141414]">
                <span>Danh mục</span>
                <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
              </div>
              <div className="space-y-2 text-xs text-zinc-700">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeTab === 'books'}
                    onChange={(e) => setActiveTab(e.target.checked ? 'books' : 'all')}
                    className="rounded accent-[#0A3824] cursor-pointer"
                  />
                  <span>Sách giấy</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeTab === 'stationery'}
                    onChange={(e) => setActiveTab(e.target.checked ? 'stationery' : 'all')}
                    className="rounded accent-[#0A3824] cursor-pointer"
                  />
                  <span>Văn phòng phẩm</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeTab === 'fashion'}
                    onChange={(e) => setActiveTab(e.target.checked ? 'fashion' : 'all')}
                    className="rounded accent-[#0A3824] cursor-pointer"
                  />
                  <span>Thời trang</span>
                </label>
              </div>
            </div>

            {/* Filter 2: Tình trạng */}
            <div className="space-y-3 border-t border-black/8 pt-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#141414]">
                <span>Tình trạng</span>
                <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
              </div>
              <div className="text-xs text-zinc-700">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="rounded accent-[#0A3824] cursor-pointer"
                  />
                  <span>Còn hàng</span>
                </label>
              </div>
            </div>

            {/* Filter 3: Thương hiệu */}
            <div className="space-y-3 border-t border-black/8 pt-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#141414]">
                <span>Thương hiệu</span>
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </div>
              <select
                value={selectedBrands}
                onChange={(e) => setSelectedBrands(e.target.value)}
                className="w-full text-xs bg-[#FAF7F0] border border-black/10 rounded-xl px-3 py-2 text-zinc-700 focus:outline-none focus:ring-1 focus:ring-[#0A3824]"
              >
                <option value="all">Tất cả thương hiệu</option>
                <option value="phuongnam">Nhà sách Phương Nam</option>
                <option value="nhanam">Nhã Nam</option>
                <option value="greennote">GreenNote</option>
              </select>
            </div>

            {/* Filter 4: Định dạng sách */}
            <div className="space-y-3 border-t border-black/8 pt-4">
              <div className="flex items-center justify-between text-xs font-bold text-[#141414]">
                <span>Định dạng sách</span>
                <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
              </div>
              <div className="space-y-2 text-xs text-zinc-700">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" className="rounded accent-[#0A3824] cursor-pointer" />
                  <span>Bìa mềm</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" className="rounded accent-[#0A3824] cursor-pointer" />
                  <span>Bìa cứng</span>
                </label>
              </div>
            </div>
          </aside>

          {/* Right Main Results / Empty State */}
          <div className="space-y-6">
            {/* Header Result + Tabs & Sort */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-black/8 pb-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#141414]">
                  {searchQuery.trim()
                    ? `Kết quả cho "${searchQuery.trim()}" (${filteredProducts.length})`
                    : `Tất cả sản phẩm (${filteredProducts.length})`}
                </h2>
                <div className="flex flex-wrap items-center gap-5 mt-3 text-xs font-medium text-zinc-600">
                  {([
                    { id: 'all', label: 'Tất cả' },
                    { id: 'books', label: 'Sách giấy' },
                    { id: 'stationery', label: 'Văn phòng phẩm' },
                    { id: 'fashion', label: 'Thời trang' },
                    { id: 'tools', label: 'Dụng cụ học tập' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`pb-1.5 transition-colors cursor-pointer relative ${
                        activeTab === tab.id
                          ? 'text-[#0A3824] font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#0A3824]'
                          : 'hover:text-black'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort Selector */}
              <div className="flex items-center gap-2 text-xs text-zinc-600">
                <span>Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'relevance' | 'price_asc' | 'price_desc')}
                  className="bg-white border border-black/10 rounded-xl px-3 py-1.5 text-xs font-medium text-[#141414] focus:outline-none cursor-pointer"
                >
                  <option value="relevance">Phù hợp nhất</option>
                  <option value="price_asc">Giá tăng dần</option>
                  <option value="price_desc">Giá giảm dần</option>
                </select>
              </div>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProducts.map((product) => {
                  const firstVar = product.variants?.[0];
                  const minPrice = product.variants?.length
                    ? Math.min(...product.variants.map((v) => v.priceVnd))
                    : 0;
                  return (
                    <article
                      key={product.id}
                      className="group flex flex-col overflow-hidden rounded-3xl border border-black/8 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#0A5C36] hover:shadow-md"
                    >
                      <button
                        type="button"
                        onClick={() => handlePickProduct(product)}
                        className="aspect-[4/3] w-full overflow-hidden bg-[#F3EDE2] cursor-pointer"
                      >
                        <img
                          src={product.imageUrl || '/assets/products/demo-planner.jpg'}
                          alt={product.name}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>
                      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#0A5C36]">
                            {product.category || 'cửa hàng'}
                          </div>
                          <button
                            type="button"
                            onClick={() => handlePickProduct(product)}
                            className="mt-1 line-clamp-2 text-left text-sm font-bold text-[#141414] hover:text-[#0A5C36] cursor-pointer"
                          >
                            {product.name}
                          </button>
                          <p className="mt-1 line-clamp-2 text-xs text-zinc-600">{product.description}</p>
                        </div>
                        <div className="flex items-center justify-between gap-2 border-t border-black/6 pt-3">
                          <span className="text-sm font-bold text-[#0A3824]">{formatVnd(minPrice)}</span>
                          {firstVar && onAddToCart && (
                            <button
                              type="button"
                              onClick={() => onAddToCart(firstVar, 1, product)}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#0A3824] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#144D33] cursor-pointer"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                              Thêm giỏ
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-black/8 p-8 sm:p-12 text-center flex flex-col items-center shadow-xs">
                <div className="w-56 h-28 mb-6 overflow-hidden rounded-2xl flex items-center justify-center">
                  <img
                    src="/assets/utility/search_empty_notebook.jpg"
                    alt="Sổ tay và cà phê"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#141414] mb-3">
                  Chưa tìm thấy sản phẩm phù hợp
                </h3>
                <div className="text-xs sm:text-sm text-zinc-600 max-w-md text-left space-y-1 mb-8 leading-relaxed">
                  <p className="font-medium text-zinc-800">
                    Hãy thử một trong các cách sau để có kết quả tốt hơn:
                  </p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Kiểm tra lại chính tả hoặc bấm biểu tượng micro để nói lại.</li>
                    <li>Thử từ khóa khác, ví dụ: &ldquo;sổ tay&rdquo;, &ldquo;bút pastel&rdquo;, &ldquo;áo blazer&rdquo;.</li>
                    <li>Hoặc bấm biểu tượng camera để tìm trực tiếp bằng hình ảnh.</li>
                  </ul>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSearchQuery('sổ tay')}
                    className="px-5 py-2.5 rounded-2xl bg-[#0A3824] hover:bg-[#144D33] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>Thử từ khóa gợi ý</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setInStockOnly(false);
                      setSelectedBrands('all');
                      setActiveTab('all');
                    }}
                    className="px-5 py-2.5 rounded-2xl bg-white hover:bg-zinc-50 border border-black/15 text-[#141414] text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <VisualSearchModal
        isOpen={isVisualSearchOpen}
        onClose={() => setIsVisualSearchOpen(false)}
        products={mergedProducts}
        onSelectProduct={(id, fallbackProd) => {
          if (fallbackProd) handlePickProduct(fallbackProd);
          else onNavigate(`/product/${encodeURIComponent(id)}`);
        }}
        onApplyQuery={(q) => setSearchQuery(q)}
      />
    </div>
  );
};
