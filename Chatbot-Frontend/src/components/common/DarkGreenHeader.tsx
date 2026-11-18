import React, { useState } from 'react';
import { BookOpen, Search, Heart, ShoppingBag, User } from 'lucide-react';
import { UserProfile } from '../../types';

interface DarkGreenHeaderProps {
  activeNav?: 'store' | 'library' | 'assistant';
  onNavigate: (path: string) => void;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  cartCount?: number;
  wishlistCount?: number;
  onOpenCart?: () => void;
  onOpenWishlist?: () => void;
}

export const DarkGreenHeader: React.FC<DarkGreenHeaderProps> = ({
  activeNav = 'store',
  onNavigate,
  currentUser,
  onOpenAuth,
  cartCount = 0,
  wishlistCount = 0,
  onOpenCart,
  onOpenWishlist,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  return (
    <header className="bg-[#0A3824] border-b border-[#144D33] text-white sticky top-0 z-50 select-none shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Logo & Subtitle */}
        <button
          onClick={() => onNavigate('/')}
          className="flex items-center gap-3 text-left group cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-[#144D33] border border-emerald-400/30 flex items-center justify-center text-emerald-300 shadow-xs group-hover:scale-105 transition-transform">
            <BookOpen className="w-5 h-5 text-emerald-300" />
          </div>
          <div className="leading-none">
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-xl font-bold tracking-tight text-white">Net108Khai</span>
            </div>
            <span className="text-[10px] text-emerald-300/80 tracking-wider font-medium block mt-0.5">
              AI Native Commerce
            </span>
          </div>
        </button>

        {/* Center: Main Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 sm:gap-8 text-sm font-medium">
          <button
            onClick={() => onNavigate('/')}
            className={`transition-colors cursor-pointer ${
              activeNav === 'store'
                ? 'text-white font-bold underline decoration-emerald-400 decoration-2 underline-offset-8'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Mua sách
          </button>
          <button
            onClick={() => onNavigate('/read')}
            className={`transition-colors cursor-pointer ${
              activeNav === 'library'
                ? 'text-white font-bold underline decoration-emerald-400 decoration-2 underline-offset-8'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Thư viện đọc
          </button>
          <button
            onClick={() => onNavigate('/?tab=assistant')}
            className={`transition-colors cursor-pointer ${
              activeNav === 'assistant'
                ? 'text-white font-bold underline decoration-emerald-400 decoration-2 underline-offset-8'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Khám phá AI
          </button>
        </nav>

        {/* Right: Search Capsule & Action Icons */}
        <div className="flex items-center gap-4">
          {/* Warm Ivory Search Capsule */}
          <form onSubmit={handleSearchSubmit} className="hidden sm:block relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm sách, tác giả, chủ đề..."
              className="w-48 sm:w-60 lg:w-72 bg-[#FAF7F0] text-[#141414] placeholder-[#737373] text-xs rounded-full pl-9 pr-4 py-2 border border-black/10 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:bg-white transition-all shadow-inner"
            />
          </form>

          {/* Heart / Wishlist Icon */}
          <button
            onClick={onOpenWishlist || (() => onNavigate('/?tab=wishlist'))}
            className="relative p-2 text-white/85 hover:text-white transition-colors cursor-pointer"
            title="Danh sách yêu thích"
            aria-label="Danh sách yêu thích"
          >
            <Heart className="w-5 h-5 hover:text-rose-400 transition-colors" />
            {wishlistCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#EA580C] text-white text-[9px] font-bold flex items-center justify-center">
                {wishlistCount}
              </span>
            )}
          </button>

          {/* Cart Icon */}
          <button
            onClick={onOpenCart}
            className="relative p-2 text-white/85 hover:text-white transition-colors cursor-pointer"
            title="Giỏ hàng"
            aria-label="Giỏ hàng"
          >
            <ShoppingBag className="w-5 h-5 hover:text-emerald-300 transition-colors" />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#EA580C] text-white text-[9px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>

          {/* User Avatar / Login */}
          {currentUser ? (
            <button
              onClick={() => onNavigate('/?tab=account')}
              className="flex items-center gap-2 p-1 rounded-full bg-[#144D33] hover:bg-[#1A5C3E] text-white transition-all cursor-pointer border border-emerald-400/30"
              title="Tài khoản của tôi"
            >
              <div className="w-7 h-7 rounded-full bg-emerald-200 text-[#0A3824] flex items-center justify-center font-bold text-xs">
                {currentUser.email.charAt(0).toUpperCase()}
              </div>
            </button>
          ) : (
            <button
              onClick={onOpenAuth}
              className="p-1.5 rounded-full hover:bg-white/10 text-white/85 hover:text-white transition-colors cursor-pointer"
              title="Đăng nhập tài khoản"
              aria-label="Đăng nhập tài khoản"
            >
              <User className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
