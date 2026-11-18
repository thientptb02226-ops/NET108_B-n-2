import React, { useState } from 'react';
import { Search, X, ChevronDown, ChevronUp } from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { UserProfile } from '../../types';

interface SearchProductViewProps {
  initialQuery?: string;
  onNavigate: (path: string) => void;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  cartCount?: number;
  wishlistCount?: number;
}

export const SearchProductView: React.FC<SearchProductViewProps> = ({
  initialQuery = 'sổ tay chấm dot',
  onNavigate,
  currentUser,
  onOpenAuth,
  cartCount = 0,
  wishlistCount = 0,
}) => {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<'all' | 'books' | 'stationery'>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedBrands, setSelectedBrands] = useState('all');

  const suggestions = ['sổ tay', 'bút gel', 'sách tiểu thuyết', 'planning', 'giấy ghi chú'];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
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
            <div className="relative flex-1 flex items-center bg-white rounded-full shadow-md border border-black/10 overflow-hidden pl-5 pr-2 py-1.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nhập tên sách, văn phòng phẩm..."
                className="w-full bg-transparent text-sm text-[#141414] font-medium placeholder-zinc-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="p-1 text-zinc-400 hover:text-black mr-2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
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
                  <input type="checkbox" className="rounded accent-[#0A3824] cursor-pointer" />
                  <span>Sách giấy</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" className="rounded accent-[#0A3824] cursor-pointer" />
                  <span>Văn phòng phẩm</span>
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

          {/* Right Main Results / Empty State (Matching Ảnh 1) */}
          <div className="space-y-6">
            {/* Header Result + Tabs & Sort */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-black/8 pb-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-[#141414]">
                  Kết quả cho &ldquo;{searchQuery || 'sổ tay chấm dot'}&rdquo;
                </h2>
                <div className="flex items-center gap-6 mt-3 text-xs font-medium text-zinc-600">
                  <button
                    onClick={() => setActiveTab('all')}
                    className={`pb-1.5 transition-colors cursor-pointer relative ${
                      activeTab === 'all'
                        ? 'text-[#0A3824] font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#0A3824]'
                        : 'hover:text-black'
                    }`}
                  >
                    Tất cả
                  </button>
                  <button
                    onClick={() => setActiveTab('books')}
                    className={`pb-1.5 transition-colors cursor-pointer relative ${
                      activeTab === 'books'
                        ? 'text-[#0A3824] font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#0A3824]'
                        : 'hover:text-black'
                    }`}
                  >
                    Sách giấy
                  </button>
                  <button
                    onClick={() => setActiveTab('stationery')}
                    className={`pb-1.5 transition-colors cursor-pointer relative ${
                      activeTab === 'stationery'
                        ? 'text-[#0A3824] font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[#0A3824]'
                        : 'hover:text-black'
                    }`}
                  >
                    Văn phòng phẩm
                  </button>
                </div>
              </div>

              {/* Sort Selector */}
              <div className="flex items-center gap-2 text-xs text-zinc-600">
                <span>Sắp xếp:</span>
                <select className="bg-white border border-black/10 rounded-xl px-3 py-1.5 text-xs font-medium text-[#141414] focus:outline-none cursor-pointer">
                  <option>Phù hợp nhất</option>
                  <option>Giá tăng dần</option>
                  <option>Giá giảm dần</option>
                  <option>Mới nhất</option>
                </select>
              </div>
            </div>

            {/* Empty State Card (Exact match with Ảnh 1) */}
            <div className="bg-white rounded-3xl border border-black/8 p-8 sm:p-12 text-center flex flex-col items-center shadow-xs">
              {/* Illustration: Open Dotted Notebook with Twig and Coffee Cup */}
              <div className="w-56 h-28 mb-6 overflow-hidden rounded-2xl flex items-center justify-center">
                <img
                  src="/assets/utility/search_empty_notebook.jpg"
                  alt="Sổ tay và cà phê"
                  className="w-full h-full object-cover object-center"
                />
              </div>

              {/* Title & Guidance */}
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#141414] mb-3">
                Chưa tìm thấy sản phẩm phù hợp
              </h3>
              <div className="text-xs sm:text-sm text-zinc-600 max-w-md text-left space-y-1 mb-8 leading-relaxed">
                <p className="font-medium text-zinc-800">
                  Hãy thử một trong các cách sau để có kết quả tốt hơn:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Kiểm tra lại chính tả hoặc rút gọn từ khóa.</li>
                  <li>Thử từ khóa tương tự, ví dụ: &ldquo;sổ tay dot&rdquo;, &ldquo;sổ dot&rdquo;.</li>
                  <li>Bỏ bớt bộ lọc hoặc mở rộng danh mục.</li>
                </ul>
              </div>

              {/* Action Buttons */}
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
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-white hover:bg-zinc-50 border border-black/15 text-[#141414] text-xs sm:text-sm font-semibold transition-all cursor-pointer"
                >
                  Xóa bộ lọc
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
