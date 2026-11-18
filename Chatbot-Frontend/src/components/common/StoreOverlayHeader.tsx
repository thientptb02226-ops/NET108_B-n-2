import React, { useState } from 'react';
import { Sparkles, ShoppingBag, User, Search, Menu } from 'lucide-react';

export interface StoreNavigation {
  home: () => void;
  search: (query: string) => void;
  category: (category: string) => void;
  assistant: () => void;
  wishlist: () => void;
  cart: () => void;
  account: () => void;
}

interface StoreOverlayHeaderProps {
  navigation: StoreNavigation;
  activeNav?: 'category' | 'books' | 'fashion' | 'stationery' | 'tools' | 'gifts' | 'sellers' | 'assistant' | 'explore' | 'home';
  cartCount?: number;
}

export const StoreOverlayHeader: React.FC<StoreOverlayHeaderProps> = ({
  navigation,
  activeNav = 'category',
  cartCount = 0,
}) => {
  const [query, setQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigation.search(query.trim());
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white shadow-xs border-b border-black/8 select-none">
      {/* Tier 1: White Upper Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap sm:gap-4">
        {/* Logo */}
        <button
          type="button"
          onClick={navigation.home}
          className="flex flex-col text-left group cursor-pointer shrink-0"
        >
          <span className="font-serif text-2xl font-bold tracking-tight text-[#141414] leading-tight">
            Net108Khai
          </span>
          <span className="text-[11px] text-zinc-500 font-medium tracking-tight">
            AI native Commerce
          </span>
        </button>

        {/* Search Capsule Input */}
        <form
          onSubmit={handleSearchSubmit}
          className="order-3 relative flex w-full items-center sm:order-none sm:mx-6 sm:w-auto sm:max-w-xl sm:flex-1"
        >
          <div className="relative w-full flex items-center bg-[#FAF7F0] border border-black/10 rounded-full px-4 py-1.5 focus-within:border-[#0A3824] focus-within:bg-white transition-all shadow-inner">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm sách, quần áo, đồ dùng..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#141414] placeholder-zinc-400 focus:outline-none pr-8 font-normal"
            />
            <button
              type="submit"
              className="absolute right-3 text-zinc-500 hover:text-[#0A3824] transition-colors cursor-pointer"
              title="Tìm kiếm"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Right Action Icons with Text */}
        <div className="ml-auto flex shrink-0 items-center gap-4 text-[#141414] sm:ml-0 sm:gap-6">
          {/* Trợ lý AI */}
          <button
            type="button"
            aria-label="Trợ lý AI"
            onClick={navigation.assistant}
            className="flex flex-col items-center group cursor-pointer hover:text-[#0A3824] transition-colors"
          >
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#141414] group-hover:text-[#0A3824] transition-colors" />
            <span className="hidden text-[11px] font-medium mt-0.5 sm:block">Trợ lý AI</span>
          </button>

          {/* Giỏ hàng */}
          <button
            type="button"
            aria-label="Giỏ hàng"
            onClick={navigation.cart}
            className="flex flex-col items-center relative group cursor-pointer hover:text-[#0A3824] transition-colors"
          >
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-[#141414] group-hover:text-[#0A3824] transition-colors" />
            <span className="hidden text-[11px] font-medium mt-0.5 sm:block">Giỏ hàng</span>
            {cartCount > 0 && (
              <span className="absolute -top-1 right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-white font-bold text-[9px] flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          {/* Tài khoản */}
          <button
            type="button"
            aria-label="Tài khoản"
            onClick={navigation.account}
            className="flex flex-col items-center group cursor-pointer hover:text-[#0A3824] transition-colors"
          >
            <User className="w-4 h-4 sm:w-5 sm:h-5 text-[#141414] group-hover:text-[#0A3824] transition-colors" />
            <span className="hidden text-[11px] font-medium mt-0.5 sm:block">Tài khoản</span>
          </button>
        </div>
      </div>

      {/* Tier 2: Dark Green Navigation Bar (#0A3824) */}
      <nav className="bg-[#0A3824] text-white text-xs sm:text-sm font-medium">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-5 sm:gap-7 overflow-x-auto h-11 scrollbar-none whitespace-nowrap">
          {/* Cổng chọn danh mục */}
          <button
            type="button"
            onClick={() => navigation.home()}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold transition-all cursor-pointer"
          >
            <Menu className="w-4 h-4" />
            <span>Chọn danh mục</span>
          </button>

          {/* 1. Quần áo */}
          <button
            type="button"
            onClick={() => navigation.category('fashion')}
            className={`transition-colors cursor-pointer hover:text-emerald-300 ${
              activeNav === 'fashion' ? 'text-emerald-300 font-bold underline underline-offset-4' : 'text-white/90'
            }`}
          >
            1. Quần áo
          </button>

          {/* 2. Sách */}
          <button
            type="button"
            onClick={() => navigation.category('books')}
            className={`transition-colors cursor-pointer hover:text-emerald-300 ${
              activeNav === 'books' ? 'text-emerald-300 font-bold underline underline-offset-4' : 'text-white/90'
            }`}
          >
            2. Sách
          </button>

          {/* 3. Đồ dùng học tập */}
          <button
            type="button"
            onClick={() => navigation.category('tools')}
            className={`transition-colors cursor-pointer hover:text-emerald-300 ${
              activeNav === 'tools' ? 'text-emerald-300 font-bold underline underline-offset-4' : 'text-white/90'
            }`}
          >
            3. Đồ dùng học tập
          </button>

          {/* 4. Văn phòng phẩm */}
          <button
            type="button"
            onClick={() => navigation.category('stationery')}
            className={`transition-colors cursor-pointer hover:text-emerald-300 ${
              activeNav === 'stationery' ? 'text-emerald-300 font-bold underline underline-offset-4' : 'text-white/90'
            }`}
          >
            4. Văn phòng phẩm
          </button>

          {/* 5. Tất cả */}
          <button
            type="button"
            onClick={() => navigation.category('all')}
            className={`transition-colors cursor-pointer hover:text-emerald-300 ${
              activeNav === 'category' ? 'text-emerald-300 font-bold underline underline-offset-4' : 'text-white/90'
            }`}
          >
            5. Tất cả
          </button>
        </div>
      </nav>
    </header>
  );
};
