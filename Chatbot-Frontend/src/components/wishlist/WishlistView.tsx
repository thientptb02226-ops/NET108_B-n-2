import React, { useState } from 'react';
import { Heart, ShoppingCart, Trash2, X } from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { UserProfile, Product } from '../../types';

interface WishlistViewProps {
  onBackToShopping?: () => void;
  onSelectProduct?: (product: Product) => void;
  onNavigate?: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  cartCount?: number;
  wishlistCount?: number;
}

interface WishlistItem {
  id: string;
  name: string;
  category: 'books' | 'stationery';
  categoryLabel: string;
  meta: string;
  thumbnail: string;
}

const INITIAL_WISHLIST_ITEMS: WishlistItem[] = [
  {
    id: 'w-1',
    name: 'Bước Chậm Giữa Thế Gian',
    category: 'books',
    categoryLabel: 'Sách giấy',
    meta: 'Sách văn học • Bìa mềm',
    thumbnail: '/assets/utility/thumb_buoc_cham.jpg',
  },
  {
    id: 'w-2',
    name: 'Nghệ Thuật Ghi Chép Hiệu Quả',
    category: 'books',
    categoryLabel: 'Sách giấy',
    meta: 'Sách kỹ năng • Bìa mềm',
    thumbnail: '/assets/utility/thumb_nghe_thuat.jpg',
  },
  {
    id: 'w-3',
    name: 'Sổ tay Dot A5',
    category: 'stationery',
    categoryLabel: 'Văn phòng phẩm',
    meta: 'Sổ tay • Giấy chấm dot',
    thumbnail: '/assets/utility/thumb_so_tay_dot.jpg',
  },
  {
    id: 'w-4',
    name: 'Bút gel viết êm',
    category: 'stationery',
    categoryLabel: 'Văn phòng phẩm',
    meta: 'Bút viết • Mực gel',
    thumbnail: '/assets/utility/thumb_but_gel.jpg',
  },
];

export const WishlistView: React.FC<WishlistViewProps> = ({
  onBackToShopping,
  onSelectProduct: _onSelectProduct,
  onNavigate = () => {},
  currentUser = null,
  onOpenAuth = () => {},
  cartCount = 0,
  wishlistCount = 4,
}) => {
  const [items, setItems] = useState<WishlistItem[]>(INITIAL_WISHLIST_ITEMS);
  const [activeTab, setActiveTab] = useState<'all' | 'books' | 'stationery'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const filteredItems = items.filter((item) => {
    if (activeTab === 'books') return item.category === 'books';
    if (activeTab === 'stationery') return item.category === 'stationery';
    return true;
  });

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const isAllSelected =
    filteredItems.length > 0 && filteredItems.every((item) => selectedIds.has(item.id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredItems.map((i) => i.id)));
    }
  };

  const handleDeleteOne = (id: string, name: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    showToast(`Đã xóa "${name}" khỏi danh sách yêu thích`);
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) {
      showToast('Vui lòng chọn ít nhất một mục để xóa');
      return;
    }
    const count = selectedIds.size;
    setItems((prev) => prev.filter((item) => !selectedIds.has(item.id)));
    setSelectedIds(new Set());
    showToast(`Đã xóa ${count} sản phẩm đã chọn`);
  };

  const handleAddToCart = (name: string) => {
    showToast(`Đã thêm "${name}" vào giỏ hàng`);
  };

  const handleAddAllToCart = () => {
    const targetItems = selectedIds.size > 0 ? items.filter((i) => selectedIds.has(i.id)) : filteredItems;
    if (targetItems.length === 0) {
      showToast('Danh sách trống');
      return;
    }
    showToast(`Đã thêm ${targetItems.length} sản phẩm vào giỏ hàng`);
  };

  const booksCount = items.filter((i) => i.category === 'books').length;
  const stationeryCount = items.filter((i) => i.category === 'stationery').length;

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#141414] flex flex-col font-sans select-none relative">
      {/* Dark Green Signature Header */}
      <DarkGreenHeader
        activeNav="store"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
      />

      {/* Main Content Area */}
      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 flex-1 relative">
        {/* Title Block with Leaves Graphic in Top-Right Corner (Matching Ảnh 2) */}
        <div className="relative mb-6">
          {/* Top Right Foliage Branch Graphic */}
          <div className="absolute -top-3 -right-2 sm:-right-6 w-32 sm:w-40 pointer-events-none select-none mix-blend-multiply">
            <img
              src="/assets/utility/wishlist_leaves.jpg"
              alt="Decorative leaves"
              className="w-full h-auto object-contain rounded-2xl"
            />
          </div>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-full bg-transparent flex items-center justify-center text-[#141414]">
              <Heart className="w-7 h-7 text-[#141414]" strokeWidth={1.75} />
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] tracking-tight">
              Sản phẩm yêu thích
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#4A4A4A] pl-1 max-w-xl">
            Những cuốn sách và món đồ bạn đã lưu để xem lại hoặc mua sau
          </p>
        </div>

        {/* Filter Pills (Matching Ảnh 2) */}
        <div className="flex items-center gap-2 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-[#0A3824] text-white shadow-xs'
                : 'bg-white hover:bg-zinc-100 text-[#4A4A4A] border border-black/10'
            }`}
          >
            Tất cả ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('books')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'books'
                ? 'bg-[#0A3824] text-white shadow-xs'
                : 'bg-white hover:bg-zinc-100 text-[#4A4A4A] border border-black/10'
            }`}
          >
            Sách giấy ({booksCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('stationery')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'stationery'
                ? 'bg-[#0A3824] text-white shadow-xs'
                : 'bg-white hover:bg-zinc-100 text-[#4A4A4A] border border-black/10'
            }`}
          >
            Văn phòng phẩm ({stationeryCount})
          </button>
        </div>

        {/* Card Container for Wishlist Items */}
        <div className="bg-white rounded-3xl border border-black/8 shadow-xs overflow-hidden mb-6">
          {filteredItems.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <Heart className="w-12 h-12 mx-auto text-zinc-300 mb-3" />
              <p className="font-serif text-lg text-zinc-600">Không có sản phẩm trong mục này</p>
              <button
                type="button"
                onClick={onBackToShopping || (() => onNavigate('/'))}
                className="mt-4 px-4 py-2 bg-[#0A3824] text-white rounded-xl text-xs font-semibold"
              >
                Khám phá cửa hàng
              </button>
            </div>
          ) : (
            <div className="divide-y divide-black/6">
              {filteredItems.map((item) => {
                const isChecked = selectedIds.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F5] transition-colors"
                  >
                    {/* Left: Checkbox + Thumbnail + Info */}
                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                      {/* Checkbox */}
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectOne(item.id)}
                        className="w-4 h-4 rounded border-zinc-300 text-[#0A3824] focus:ring-[#0A3824] cursor-pointer"
                      />

                      {/* Thumbnail */}
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-[#FAF7F0] border border-black/6 shrink-0 shadow-2xs">
                        <img
                          src={item.thumbnail}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Text Info */}
                      <div className="min-w-0 flex-1">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-semibold bg-[#F5EFE6] text-[#6E5536] mb-1">
                          {item.categoryLabel}
                        </span>
                        <h3 className="font-serif font-bold text-sm sm:text-base text-[#141414] truncate">
                          {item.name}
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5">{item.meta}</p>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2 sm:self-center pl-8 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(item.name)}
                        className="bg-[#0A3824] hover:bg-[#144D33] text-white px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Thêm vào giỏ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOne(item.id, item.name)}
                        className="bg-white hover:bg-zinc-50 border border-black/10 text-zinc-700 px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5 text-zinc-400" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Actions Bar (Matching Ảnh 2) */}
        {filteredItems.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
            {/* Select All Checkbox */}
            <label className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#141414] cursor-pointer">
              <input
                type="checkbox"
                checked={isAllSelected}
                onChange={toggleSelectAll}
                className="w-4 h-4 rounded border-zinc-300 text-[#0A3824] focus:ring-[#0A3824] cursor-pointer"
              />
              <span>Chọn tất cả ({filteredItems.length})</span>
            </label>

            {/* Bulk Action Buttons */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="bg-[#FFF5F5] hover:bg-[#FFEBEB] text-[#C53030] border border-red-100 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa các mục đã chọn</span>
              </button>
              <button
                type="button"
                onClick={handleAddAllToCart}
                className="bg-[#0A3824] hover:bg-[#144D33] text-white px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Thêm tất cả vào giỏ</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#141414] text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
