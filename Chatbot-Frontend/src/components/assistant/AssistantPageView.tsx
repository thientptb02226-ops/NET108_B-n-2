import React, { useState } from 'react';
import {
  Sparkles,
  User,
  ShoppingBag,
  Send,
  Plus,
} from 'lucide-react';
import { StoreOverlayHeader, StoreNavigation } from '../common/StoreOverlayHeader';
import { Product, UserProfile } from '../../types';

interface AssistantPageViewProps {
  onNavigate?: (path: string) => void;
  onSelectProduct?: (product: Product) => void;
  currentUser?: UserProfile | null;
  cartCount?: number;
}

interface RecommendedBook {
  id: string;
  name: string;
  sellerName: string;
  image: string;
  priceVnd: number;
}

export const AssistantPageView: React.FC<AssistantPageViewProps> = ({
  onNavigate = () => {},
  onSelectProduct,
  cartCount = 0,
}) => {
  const [inputText, setInputText] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const storeNavigation: StoreNavigation = {
    home: () => onNavigate('/'),
    search: (q) => onNavigate(`/search?q=${encodeURIComponent(q)}`),
    category: (cat) => onNavigate(`/?tab=category&cat=${cat}`),
    assistant: () => onNavigate('/?tab=assistant'),
    wishlist: () => onNavigate('/wishlist'),
    cart: () => onNavigate('/'),
    account: () => onNavigate('/?tab=account'),
  };

  const recommendations: RecommendedBook[] = [
    {
      id: 'rec-tat-den',
      name: 'Tắt đèn',
      sellerName: 'Nhà sách Khai Minh',
      image: '/assets/catalog_mockups/ai_rec_tat_den.jpg',
      priceVnd: 65000,
    },
    {
      id: 'rec-song-mon',
      name: 'Sống mòn',
      sellerName: 'Sách & Học cụ An Bình',
      image: '/assets/catalog_mockups/ai_rec_song_mon.jpg',
      priceVnd: 85000,
    },
    {
      id: 'rec-tuoi-tho',
      name: 'Tuổi thơ dữ dội',
      sellerName: 'Nhà sách Phương Nam',
      image: '/assets/catalog_mockups/ai_rec_tuoi_tho.jpg',
      priceVnd: 140000,
    },
  ];

  const handleBookClick = (b: RecommendedBook) => {
    if (onSelectProduct) {
      const p: Product = {
        id: b.id,
        name: b.name,
        description: `${b.name} là tác phẩm nổi tiếng được đề xuất bởi Trợ lý AI.`,
        category: 'books',
        currency: 'VND',
        imageUrl: b.image,
        sellerName: b.sellerName,
        isBook: true,
        variants: [
          {
            id: `${b.id}-v1`,
            sku: `AI-${b.id.toUpperCase()}`,
            name: 'Bìa mềm',
            priceVnd: b.priceVnd,
            stock: 20,
          },
        ],
      };
      onSelectProduct(p);
    } else {
      onNavigate(`/product/${b.id}`);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    showToast(`Đã gửi câu hỏi: "${inputText}"`);
    setInputText('');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#141414] font-sans flex flex-col select-none relative">
      {/* 2-Tier Header Matching Board 01 */}
      <StoreOverlayHeader
        navigation={storeNavigation}
        activeNav="assistant"
        cartCount={cartCount}
      />

      {/* Main Container */}
      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1 flex flex-col justify-between">
        {/* Top Header Block (Matching Ảnh 3) */}
        <div className="mb-8">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-transparent flex items-center justify-center text-amber-500 shrink-0 mt-0.5">
              <Sparkles className="w-6 h-6 text-amber-500 fill-amber-400" />
            </div>
            <div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] tracking-tight mb-1">
                Trợ lý AI Net108Khai
              </h1>
              <p className="text-xs sm:text-sm text-[#525252] leading-relaxed max-w-xl">
                Hỏi gì cũng được: tìm sách, gợi ý bộ dụng cụ học tập, so sánh lựa chọn, hoặc nhờ gợi ý theo sở thích và nhu cầu của bạn.
              </p>
            </div>
          </div>
        </div>

        {/* Chat Stream (Matching Ảnh 3) */}
        <div className="space-y-6 flex-1 mb-8">
          {/* User Message (Right) */}
          <div className="flex items-start justify-end gap-3">
            <div className="bg-[#D9E9D2] text-[#1D3E24] px-4 sm:px-5 py-3 rounded-2xl sm:rounded-3xl max-w-lg text-xs sm:text-sm font-medium leading-relaxed shadow-2xs">
              Gợi ý vài tiểu thuyết văn học Việt Nam đáng đọc cho người mới bắt đầu.
            </div>
            <div className="w-8 h-8 rounded-full bg-[#E5ECE0] text-zinc-600 flex items-center justify-center shrink-0 border border-black/8">
              <User className="w-4 h-4 text-zinc-600" />
            </div>
          </div>

          {/* Assistant Message (Left) */}
          <div className="flex items-start gap-3">
            {/* Sparkle Avatar */}
            <div className="w-8 h-8 rounded-full bg-white text-amber-500 flex items-center justify-center shrink-0 border border-black/8 shadow-xs">
              <Sparkles className="w-4 h-4 text-amber-500 fill-amber-400" />
            </div>

            {/* Assistant Speech Bubble */}
            <div className="bg-white rounded-3xl border border-black/8 p-4 sm:p-5 shadow-xs max-w-3xl flex-1 space-y-4">
              <p className="text-xs sm:text-sm text-[#262626] leading-relaxed">
                Dưới đây là một số gợi ý tiểu thuyết văn học Việt Nam phù hợp để bắt đầu. Bạn có thể xem chi tiết và thêm vào giỏ hàng nếu quan tâm:
              </p>

              {/* 3 Product Cards Grid (Matching Ảnh 3) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
                {recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    onClick={() => handleBookClick(rec)}
                    className="bg-[#FAF7F0] border border-black/8 hover:border-black/15 rounded-2xl p-3 flex flex-col justify-between group transition-all cursor-pointer shadow-2xs"
                  >
                    {/* Cover photo */}
                    <div className="w-full aspect-[4/5] rounded-xl overflow-hidden bg-white mb-2.5">
                      <img
                        src={rec.image}
                        alt={rec.name}
                        className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                      />
                    </div>

                    {/* Title & Seller & Action */}
                    <div className="flex items-end justify-between gap-1.5 pt-1">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-serif font-bold text-xs sm:text-sm text-[#141414] truncate group-hover:text-[#0A3824] transition-colors">
                          {rec.name}
                        </h4>
                        <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                          {rec.sellerName}
                        </p>
                      </div>

                      {/* Green Cart Bag Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          showToast(`Đã thêm "${rec.name}" vào giỏ hàng`);
                        }}
                        className="w-7 h-7 rounded-lg bg-[#0A3824] hover:bg-[#144D33] text-white flex items-center justify-center shrink-0 shadow-xs transition-colors cursor-pointer"
                        title="Thêm vào giỏ"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Chat Input Bar (Matching Ảnh 3) */}
        <form
          onSubmit={handleSend}
          className="bg-white rounded-full border border-black/10 p-1.5 pl-3 flex items-center gap-2 shadow-sm"
        >
          {/* Options '+' button */}
          <button
            type="button"
            onClick={() => showToast('Đính kèm tập tin hoặc hình ảnh')}
            className="w-8 h-8 rounded-full hover:bg-zinc-100 flex items-center justify-center text-zinc-600 transition-colors cursor-pointer"
            title="Tùy chọn mở rộng"
          >
            <Plus className="w-4 h-4" />
          </button>

          {/* Text input */}
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Nhập câu hỏi hoặc nhu cầu của bạn..."
            className="flex-1 bg-transparent text-xs sm:text-sm text-[#141414] placeholder-zinc-400 focus:outline-none px-2"
          />

          {/* Send button with plane icon */}
          <button
            type="submit"
            className="w-8 h-8 rounded-full bg-[#0A3824] hover:bg-[#144D33] text-white flex items-center justify-center shadow-xs transition-all cursor-pointer shrink-0"
            title="Gửi câu hỏi"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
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
