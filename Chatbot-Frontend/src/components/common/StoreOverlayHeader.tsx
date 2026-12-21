import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Search,
  Camera,
  Heart,
  ShoppingCart,
  User,
  Shirt,
  ChevronDown,
  Folder,
  Gift,
  Tag,
  ShieldCheck,
  Truck,
  Sparkles,
  Store,
  MessageSquare,
  Hand,
} from 'lucide-react';
import { motion } from 'motion/react';
import { GlassSideDock } from './GlassSideDock';
import type { Product, UserProfile } from '../../types';
import { api } from '../../api';
import { VoiceSearchButton } from './VoiceSearchButton';
import { VisualSearchModal } from '../catalog/VisualSearchModal';

export interface StoreNavigation {
  home: () => void;
  search: (query: string) => void;
  category: (category: string) => void;
  assistant: () => void;
  wishlist: () => void;
  cart: () => void;
  account: () => void;
  admin?: () => void;
  seller?: () => void;
  orders?: () => void;
  flash?: () => void;
  contact?: () => void;
  events?: () => void;
}

export interface StoreOverlayHeaderProps {
  navigation: StoreNavigation;
  activeNav?: string;
  cartCount?: number;
  wishlistCount?: number;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  onOpenAdmin?: () => void;
  onOpenOrders?: () => void;
  onOpenFlashSale?: () => void;
  onOpenImageSearch?: () => void;
  onOpenPen3D?: () => void;
  onOpenSellerPortal?: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onSearchSubmit?: (q: string) => void;
  products?: Product[];
  onSelectProduct?: (product: Product) => void;
}

export const StoreOverlayHeader: React.FC<StoreOverlayHeaderProps> = ({
  navigation,
  activeNav = 'home',
  cartCount = 0,
  wishlistCount = 0,
  currentUser = null,
  onOpenAuth,
  onOpenAdmin,
  onOpenOrders,
  onOpenFlashSale,
  onOpenImageSearch,
  onOpenSellerPortal,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  products,
  onSelectProduct,
}) => {
  const [internalQuery, setInternalQuery] = useState(searchQuery || '');
  const [isVisualSearchOpen, setIsVisualSearchOpen] = useState(false);

  const triggerQuerySearch = (rawQuery: string) => {
    const cleaned = rawQuery.trim();
    setInternalQuery(cleaned);
    if (onSearchChange) onSearchChange(cleaned);
    if (onSearchSubmit) {
      onSearchSubmit(cleaned);
    } else if (cleaned) {
      navigation.search(cleaned);
    }
  };

  useEffect(() => {
    if (searchQuery !== undefined) {
      setInternalQuery(searchQuery);
    }
  }, [searchQuery]);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-account-menu]')) {
        document.querySelectorAll<HTMLDetailsElement>('[data-account-menu]').forEach(menu => { menu.open = false; });
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = (searchQuery !== undefined ? searchQuery : internalQuery).trim();
    if (onSearchSubmit) {
      onSearchSubmit(val);
    } else if (val) {
      navigation.search(val);
    }
  };

  const dockActive =
    activeNav === 'fashion' || activeNav === 'books' || activeNav === 'tools' || activeNav === 'stationery'
      ? activeNav
      : activeNav === 'home'
      ? 'home'
      : undefined;

  const isAdminRoute =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    return null;
  }

  return (
    <>
      <GlassSideDock navigation={navigation} active={dockActive} />

      {/* 1. TOP UTILITY BAR (Matching Mockup) */}
      <div className="store-utility bg-[#FAF8F5] dark:bg-[#072417] border-b border-black/8 dark:border-white/10 text-[11px] text-[#6D6A63] dark:text-[#a5b4a9] py-1.5 px-4 sm:px-6 lg:px-8 relative z-40 select-none">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-medium text-[#141414] dark:text-[#f4f4eb]">
              <BookOpen className="w-3.5 h-3.5 text-[#0A5C36] dark:text-emerald-400" />
              <span>Sách giấy · Đồ dùng học tập · Đọc mẫu</span>
            </span>
            <span className="hidden sm:inline text-black/20 dark:text-white/20">|</span>
            <span className="hidden sm:inline text-[#6D6A63] dark:text-[#a5b4a9] font-medium">
              Chào mừng bạn đến với <b className="text-[#141414] dark:text-white font-bold">Net108Khai</b>
            </span>
          </div>

          <div className="flex items-center gap-3.5 font-medium">
            <button
              type="button"
              onClick={() => {
                if (onOpenAdmin) onOpenAdmin();
                else if (navigation.admin) navigation.admin();
                else window.history.pushState({}, '', '/admin');
              }}
              className="hover:text-[#0A5C36] dark:hover:text-emerald-300 flex items-center gap-1 text-[#0A5C36] dark:text-emerald-400 font-semibold transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#0A5C36] dark:text-emerald-400" />
              <span>Quản trị Admin</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (onOpenOrders) onOpenOrders();
                else if (navigation.orders) navigation.orders();
                else navigation.category('orders');
              }}
              className="hover:text-[#0A5C36] dark:hover:text-emerald-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Truck className="w-3 h-3 text-[#6D6A63] dark:text-[#a5b4a9]" />
              <span>Theo dõi đơn hàng</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (navigation.contact) navigation.contact();
                else {
                  window.history.pushState({}, '', '/contact');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              }}
              className="hover:text-[#0A5C36] dark:hover:text-emerald-300 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3 h-3 text-[#6D6A63] dark:text-[#a5b4a9]" />
              <span>Liên hệ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (onOpenFlashSale) onOpenFlashSale();
                else if (navigation.flash) navigation.flash();
                else navigation.category('flash');
              }}
              className="hover:text-[#EA580C] flex items-center gap-1 text-[#EA580C] font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-[#EA580C]" />
              <span>Ưu đãi &amp; Khuyến mãi</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN HEADER (Matching Mockup with Book Icon Logo, Pill Search & Dark Green Button) */}
      <header className="store-header bg-white dark:bg-[#0c2e1f] sticky top-0 z-40 border-b border-black/8 dark:border-white/10 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo & Branding */}
          <div className="flex items-center justify-between w-full md:w-auto">
            <button
              type="button"
              onClick={navigation.home}
              className="flex items-center gap-2.5 group text-left cursor-pointer select-none"
            >
              <div className="w-10 h-10 rounded-xl bg-[#0A5C36] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-serif text-2xl font-bold tracking-tight text-[#0A5C36] dark:text-emerald-400">
                    Net108Khai
                  </span>
                </div>
                <span className="text-[9px] text-[#6D6A63] dark:text-[#a5b4a9] tracking-widest block font-bold mt-1 uppercase">
                  AI NATIVE COMMERCE
                </span>
              </div>
            </button>

            {/* Mobile Actions */}
            <div className="md:hidden flex items-center gap-2">
              <button
                type="button"
                onClick={() => (currentUser ? navigation.account() : onOpenAuth ? onOpenAuth() : navigation.account())}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-black/15 dark:border-white/20 bg-white dark:bg-white/10 text-[#174d32] dark:text-white"
                aria-label={currentUser ? 'Tài khoản của tôi' : 'Đăng nhập hoặc đăng ký'}
              >
                <User className="h-5 w-5" />
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={navigation.cart}
                className="relative w-10 h-10 rounded-xl bg-white dark:bg-white/10 text-[#141414] dark:text-white flex items-center justify-center border border-black/15 dark:border-white/20 shadow-xs"
                aria-label="Giỏ hàng"
              >
                <ShoppingCart className="w-5 h-5 text-[#141414] dark:text-white" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white font-bold text-[10px] flex items-center justify-center shadow-xs">
                    {cartCount}
                  </span>
                )}
              </motion.button>
            </div>
          </div>

          {/* Central Pill Search Bar with Dark Green Button */}
          <form
            onSubmit={handleSearchSubmit}
            className="w-full md:max-w-2xl flex items-center"
          >
            <div className="relative flex-1 flex items-center">
              <Search className="absolute left-4 w-4 h-4 text-[#4B5E53] dark:text-zinc-300 pointer-events-none" />
              <input
                type="text"
                value={searchQuery !== undefined ? searchQuery : internalQuery}
                onChange={(e) => {
                  setInternalQuery(e.target.value);
                  if (onSearchChange) onSearchChange(e.target.value);
                }}
                placeholder="Tìm sách, bút viết, sổ tay, đồ dùng học tập, quà tặng..."
                className="w-full bg-[#F7F9F8] dark:bg-white/10 focus:bg-white dark:focus:bg-[#072417] border border-[#C6D2CB] dark:border-white/20 focus:border-[#0A5C36] dark:focus:border-emerald-400 rounded-full pl-10 pr-20 py-2.5 text-xs sm:text-sm text-[#141414] dark:text-white focus:outline-none transition-all placeholder-[#4B5E53] dark:placeholder-zinc-300 shadow-[0_1px_3px_rgba(20,41,29,0.06)]"
              />
              <div className="absolute right-2 flex items-center gap-0.5">
                <VoiceSearchButton
                  size="sm"
                  onTranscript={(cleaned) => {
                    if (cleaned) triggerQuerySearch(cleaned);
                  }}
                />
                <button
                  type="button"
                  onClick={() => (onOpenImageSearch ? onOpenImageSearch() : setIsVisualSearchOpen(true))}
                  aria-label="Tìm kiếm bằng hình ảnh"
                  className="text-[#3F5347] dark:text-zinc-300 hover:text-[#0A5C36] dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-white/10 rounded-full transition-colors p-1.5 min-h-[32px] min-w-[32px] inline-flex items-center justify-center cursor-pointer"
                  title="Tìm kiếm bằng hình ảnh (Chụp ảnh / Tải ảnh)"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
              className="store-search-submit-btn ml-2 px-6 py-2.5 rounded-full bg-[#0b432b] hover:bg-[#082f20] text-white font-bold text-xs shadow-sm transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4 text-white" />
              <span className="hidden sm:inline text-white font-bold">Tìm kiếm</span>
            </motion.button>
          </form>

          {/* Right Action Icons (Matching Mockup) */}
          <div className="hidden md:flex items-center gap-5 text-[#141414] dark:text-white select-none">
            {currentUser?.roles.includes('Admin') && (
              <button
                type="button"
                onClick={() => {
                  if (onOpenAdmin) onOpenAdmin();
                  else if (navigation.admin) navigation.admin();
                  else window.history.pushState({}, '', '/admin');
                }}
                className="flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-3 text-xs font-bold !text-emerald-950 dark:!text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-900 cursor-pointer transition-colors"
              >
                <ShieldCheck className="h-4 w-4 !text-emerald-800 dark:!text-emerald-200" />
                Quản trị Admin
              </button>
            )}

            {currentUser && currentUser.roles.some((r) => ['Admin', 'CatalogManager', 'InventoryManager', 'SupportAgent'].includes(r)) && (
              <button
                type="button"
                onClick={onOpenSellerPortal ?? navigation.seller ?? (() => window.location.assign('/seller'))}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900 !text-teal-950 dark:!text-teal-100 border border-teal-200 dark:border-teal-700 text-[11px] font-bold transition-all shadow-2xs cursor-pointer"
                title="Mở cổng quản trị người bán & kho hàng"
              >
                <Store className="w-3.5 h-3.5 !text-teal-800 dark:!text-teal-200" />
                <span>Cổng Seller</span>
              </button>
            )}

            {/* Login / Register / Account */}
            {currentUser ? (
              <details data-account-menu className="relative" onKeyDown={event => {
                if (event.key === 'Escape') {
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector('summary')?.focus();
                }
              }}>
                <summary
                  className="flex min-h-11 list-none items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-700 [&::-webkit-details-marker]:hidden hover:text-[#0A5C36] dark:hover:text-emerald-300 transition-colors cursor-pointer group text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-600 flex items-center justify-center font-bold text-xs text-emerald-800 dark:text-emerald-200">
                    {currentUser.email.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left text-[11px] leading-tight">
                    <div className="font-bold !text-white truncate max-w-[100px]">
                      {currentUser.email.split('@')[0]}
                    </div>
                    <div className="!text-emerald-200 text-[10px] font-medium flex items-center gap-0.5">
                      <ShieldCheck className="w-2.5 h-2.5" /> {currentUser.roles[0]}
                    </div>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5" />
                </summary>
                <div className="absolute right-0 top-full z-[70] mt-2 w-52 rounded-xl border border-emerald-100 bg-white p-1.5 text-sm text-slate-800 shadow-lg dark:border-emerald-900 dark:bg-zinc-900 dark:text-zinc-100">
                  <button type="button" className="flex min-h-11 w-full items-center rounded-lg px-3 text-left hover:bg-emerald-50 focus-visible:bg-emerald-50 dark:hover:bg-emerald-950 dark:focus-visible:bg-emerald-950" onClick={event => {
                    event.currentTarget.closest('details')?.removeAttribute('open');
                    navigation.account();
                  }}>Thông tin cá nhân</button>
                  <button type="button" className="flex min-h-11 w-full items-center rounded-lg px-3 text-left hover:bg-emerald-50 focus-visible:bg-emerald-50 dark:hover:bg-emerald-950 dark:focus-visible:bg-emerald-950" onClick={event => {
                    event.currentTarget.closest('details')?.removeAttribute('open');
                    (onOpenOrders ?? navigation.orders ?? (() => window.location.assign('/orders')))();
                  }}>Đơn hàng</button>
                  <button type="button" className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-rose-700 hover:bg-rose-50 focus-visible:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-950 dark:focus-visible:bg-rose-950" onClick={async event => {
                    event.currentTarget.disabled = true;
                    await api.logout();
                    window.location.assign('/');
                  }}>Đăng xuất</button>
                </div>
              </details>
            ) : (
              <button
                type="button"
                onClick={() => (onOpenAuth ? onOpenAuth() : navigation.account())}
                className="flex items-center gap-2 hover:text-[#0A5C36] dark:hover:text-emerald-300 transition-colors cursor-pointer group text-left"
              >
                <div className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-200 group-hover:text-[#0A5C36] dark:group-hover:text-emerald-300 transition-colors">
                  <User className="w-4 h-4" />
                </div>
                <div className="text-left text-[11px] leading-tight">
                  <div className="font-bold">Đăng nhập</div>
                  <div className="text-zinc-500 dark:text-zinc-400 text-[10px]">Đăng ký</div>
                </div>
              </button>
            )}

            {/* Wishlist Button */}
            <button
              type="button"
              onClick={navigation.wishlist}
              className="relative flex flex-col items-center justify-center gap-0.5 hover:text-[#0A5C36] dark:hover:text-emerald-300 transition-colors cursor-pointer group px-1"
              title="Danh sách yêu thích"
            >
              <div className="relative">
                <Heart className="w-5 h-5 text-zinc-700 dark:text-zinc-200 group-hover:text-red-500 transition-colors" />
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#EA580C] text-white font-bold text-[9px] flex items-center justify-center shadow-xs">
                  {wishlistCount}
                </span>
              </div>
              <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-200 group-hover:text-[#0A5C36] dark:group-hover:text-emerald-300 transition-colors leading-none mt-0.5">
                Yêu thích
              </span>
            </button>

            {/* Divider Line */}
            <div className="h-6 w-px bg-zinc-200 dark:bg-white/15 mx-0.5 self-center" />

            {/* Cart Button */}
            <button
              type="button"
              onClick={navigation.cart}
              className="relative flex flex-col items-center justify-center gap-0.5 hover:text-[#0A5C36] dark:hover:text-emerald-300 transition-colors cursor-pointer group px-1"
              title="Giỏ hàng của bạn"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-zinc-700 dark:text-zinc-200 group-hover:text-[#0A5C36] dark:group-hover:text-emerald-300 transition-colors" />
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#EA580C] text-white font-bold text-[9px] flex items-center justify-center shadow-xs">
                  {cartCount}
                </span>
              </div>
              <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-200 group-hover:text-[#0A5C36] dark:group-hover:text-emerald-300 transition-colors leading-none mt-0.5">
                Giỏ hàng
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* 3. SUB-NAVIGATION BAR (Category Dropdowns & 3D Gateways) */}
      <nav className="store-nav bg-white/95 dark:bg-[#0b3b28] border-b border-black/10 dark:border-[#174a33] py-2 px-4 sm:px-6 lg:px-8 relative z-30 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-4 overflow-x-auto text-xs font-semibold text-[#141414] dark:text-[#f4f4eb] select-none">
          {/* Center Navigation Links */}
          <div className="flex items-center gap-5 sm:gap-6 shrink-0 whitespace-nowrap">
            <button
              type="button"
              onClick={() => navigation.category('fashion')}
              className={`flex min-h-11 items-center gap-1.5 transition-colors font-semibold cursor-pointer ${
                activeNav === 'fashion'
                  ? 'text-[#0A5C36] dark:text-emerald-300 font-bold underline underline-offset-4'
                  : 'text-[#14291D] dark:text-[#f4f4eb] hover:text-[#0A5C36] dark:hover:text-emerald-300'
              }`}
            >
              <Shirt className="w-3.5 h-3.5 text-[#0A5C36] dark:text-emerald-400" />
              <span>1. Quần áo</span>
            </button>

            <button
              type="button"
              onClick={() => navigation.category('stationery')}
              className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
                activeNav === 'stationery' || activeNav === 'tools'
                  ? 'text-[#0A5C36] dark:text-emerald-300 font-bold underline underline-offset-4'
                  : 'text-[#14291D] dark:text-[#f4f4eb] hover:text-[#0A5C36] dark:hover:text-emerald-300'
              }`}
              title="Văn phòng phẩm · Dụng cụ học tập · Bút viết & Sổ tay"
            >
              <Folder className="w-3.5 h-3.5 text-[#0A5C36] dark:text-emerald-400" />
              <span>2. Văn phòng phẩm &amp; Học cụ</span>
              <ChevronDown className="w-3 h-3 text-[#4B6354] dark:text-emerald-300" />
            </button>

            <button
              type="button"
              onClick={() => navigation.category('gifts')}
              className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
                activeNav === 'gifts'
                  ? 'text-[#0A5C36] dark:text-emerald-300 font-bold underline underline-offset-4'
                  : 'text-[#14291D] dark:text-[#f4f4eb] hover:text-[#0A5C36] dark:hover:text-emerald-300'
              }`}
            >
              <Gift className="w-3.5 h-3.5 text-[#0A5C36] dark:text-emerald-400" />
              <span>3. Quà tặng &amp; Đồ cá nhân hóa</span>
              <ChevronDown className="w-3 h-3 text-[#4B6354] dark:text-emerald-300" />
            </button>

            <button
              type="button"
              onClick={() => navigation.category('books')}
              className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
                activeNav === 'books'
                  ? 'text-[#0A5C36] dark:text-emerald-300 font-bold underline underline-offset-4'
                  : 'text-[#14291D] dark:text-[#f4f4eb] hover:text-[#0A5C36] dark:hover:text-emerald-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#0A5C36] dark:text-emerald-400" />
              <span>4. Sách</span>
              <ChevronDown className="w-3 h-3 text-[#4B6354] dark:text-emerald-300" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (onOpenFlashSale) onOpenFlashSale();
                else if (navigation.flash) navigation.flash();
                else navigation.category('flash');
              }}
              className="flex items-center gap-1.5 text-[#C2410C] font-bold hover:underline transition-colors cursor-pointer"
            >
              <Tag className="w-3.5 h-3.5 text-[#C2410C]" />
              <span>Khuyến mãi</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (navigation.events) navigation.events();
                else window.location.assign('/events/voucher-hunt');
              }}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                activeNav === 'events'
                  ? 'border-[#0A5C36] bg-[#0A5C36] !text-white shadow-xs'
                  : 'border-[#0A5C36]/25 bg-emerald-50 text-[#0A5C36] hover:bg-emerald-100'
              }`}
            >
              <Hand className={`w-3.5 h-3.5 ${activeNav === 'events' ? '!text-emerald-200' : 'text-[#0A5C36]'}`} />
              <span>Săn Voucher</span>
            </button>

            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new CustomEvent('net108:open-ai-chat'));
              }}
              className="flex items-center gap-1.5 rounded-full bg-[#0A5C36] px-3 py-1 text-xs font-bold !text-white hover:bg-[#08492A] transition-colors cursor-pointer shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 !text-emerald-200" />
              <span>Chat với AI</span>
            </button>
          </div>
        </div>
      </nav>

      <VisualSearchModal
        isOpen={isVisualSearchOpen}
        onClose={() => setIsVisualSearchOpen(false)}
        products={products}
        onSelectProduct={(id, fallbackProd) => {
          if (onSelectProduct && fallbackProd) {
            onSelectProduct(fallbackProd);
          } else {
            window.history.pushState({}, '', `/product/${encodeURIComponent(id)}`);
            window.dispatchEvent(new PopStateEvent('popstate'));
          }
        }}
        onApplyQuery={(q) => {
          if (q.trim()) triggerQuerySearch(q.trim());
        }}
      />
    </>
  );
};
