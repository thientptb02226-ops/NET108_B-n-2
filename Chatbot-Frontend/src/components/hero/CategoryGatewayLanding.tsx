import React, { useState } from 'react';
import {
  Shirt,
  BookOpen,
  Wrench,
  PenTool,
  LayoutGrid,
  ArrowRight,
  Sparkles,
  Search,
  Camera,
  Check,
} from 'lucide-react';
import type { UserProfile } from '../../types';
import { StoreOverlayHeader } from '../common/StoreOverlayHeader';

export type GatewaySelection = 'fashion' | 'books' | 'tools' | 'stationery' | 'all';

interface CategoryGatewayLandingProps {
  onSelectGateway: (selection: GatewaySelection) => void;
  onNavigate: (path: string) => void;
  onSearch?: (query: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  currentUser: UserProfile | null;
  cartCount: number;
  wishlistCount: number;
}

const GATEWAY_CARDS: {
  id: GatewaySelection;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  image: string;
  icon: typeof Shirt;
  ctaLabel: string;
}[] = [
  {
    id: 'fashion',
    title: '1. Quần áo',
    subtitle: 'THỜI TRANG HỌC ĐƯỜNG & LIFESTYLE',
    description:
      'Áo Hoodie nỉ bông, Áo thun Cotton 250gsm, đồng phục, áo khoác, và nhiều lựa chọn thời trang học đường, thường ngày.',
    highlights: ['Đủ size S/M/L/XL', 'Xem mẫu phối đồ 3D', 'Đổi size miễn phí 07 ngày'],
    image: '/assets/home/cat-01-fashion.jpg',
    icon: Shirt,
    ctaLabel: 'Vào trang Quần áo',
  },
  {
    id: 'books',
    title: '2. Sách',
    subtitle: 'SÁCH IN · ĐỌC SÁCH ONLINE · XEM SÁCH 3D',
    description:
      'Tiểu thuyết văn học, sách kỹ năng tư duy, kinh tế và phát triển bản thân, sách học tập cho mọi lứa tuổi, cùng nhiều nội dung chọn lọc.',
    highlights: ['Đọc sách online miễn phí', 'Lật trang sách 3D trực quan', 'Sách bản quyền NXB'],
    image: '/assets/home/cat-02-books.jpg',
    icon: BookOpen,
    ctaLabel: 'Vào trang Sách',
  },
  {
    id: 'tools',
    title: '3. Đồ dùng học tập',
    subtitle: 'DỤNG CỤ HỌC TẬP & BÀN LÀM VIỆC',
    description:
      'Giá đỡ đọc sách gỗ sồi tự nhiên, đèn bàn học chống cận CRI > 95, kệ gỗ chia ngăn, đồng hồ Pomodoro và nhiều dụng cụ học tập hữu ích.',
    highlights: ['Thiết kế công thái học', 'Bảo vệ mắt & chống mỏi cổ', 'Bảo hành 1 đổi 1'],
    image: '/assets/home/cat-03-tools.jpg',
    icon: Wrench,
    ctaLabel: 'Vào trang Đồ dùng học tập',
  },
  {
    id: 'stationery',
    title: '4. Văn phòng phẩm',
    subtitle: 'SỔ TAY · BÚT VIẾT · PLANNER · GIẤY NOTE',
    description:
      'Sổ tay chấm Dot Grid A5 120gsm chống thấm mực, Daily Planner bìa da, bút gel êm tay 0.5mm, bút highlight pastel và nhiều lựa chọn văn phòng phẩm.',
    highlights: ['Giấy 120gsm chống lem', 'Mực gel khô nhanh', 'Combo tiết kiệm'],
    image: '/assets/home/cat-04-stationery.jpg',
    icon: PenTool,
    ctaLabel: 'Vào trang Văn phòng phẩm',
  },
];

export const CategoryGatewayLanding: React.FC<CategoryGatewayLandingProps> = ({
  onSelectGateway,
  onNavigate,
  onSearch,
  onOpenCart,
  onOpenAuth,
  currentUser,
  cartCount,
  wishlistCount,
}) => {
  const [heroQuery, setHeroQuery] = useState('');

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroQuery.trim()) {
      if (onSearch) onSearch(heroQuery.trim());
      else onNavigate(`/categories/all?q=${encodeURIComponent(heroQuery.trim())}`);
    } else {
      onNavigate('/assistant');
    }
  };

  return (
    <div className="home-gateway-page min-h-screen bg-[#F8F3EA] text-[#1D3528] flex flex-col font-sans">
      {/* Shared Storefront Header (3-tier) */}
      <StoreOverlayHeader
        navigation={{
          home: () => onNavigate('/'),
          search: (q) => (onSearch ? onSearch(q) : onNavigate('/categories/all')),
          category: (cat) => {
            if (cat === 'flash' || cat === 'gifts') onNavigate(`/categories/${cat}`);
            else onSelectGateway(cat as GatewaySelection);
          },
          assistant: () => onNavigate('/assistant'),
          wishlist: () => onNavigate('/wishlist'),
          cart: () => (onOpenCart ? onOpenCart() : onNavigate('/categories/all')),
          account: () =>
            currentUser ? onNavigate('/account') : onOpenAuth ? onOpenAuth() : onNavigate('/login'),
          admin: () => onNavigate('/admin'),
          orders: () => onNavigate('/orders'),
          flash: () => onNavigate('/categories/flash'),
        }}
        activeNav="home"
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onOpenAdmin={() => onNavigate('/admin')}
        onOpenOrders={() => onNavigate('/orders')}
        onOpenFlashSale={() => onNavigate('/categories/flash')}
        searchQuery={heroQuery}
        onSearchChange={(q) => setHeroQuery(q)}
        onSearchSubmit={(q) => {
          if (q.trim() && onSearch) onSearch(q.trim());
        }}
      />

      {/* 1. BOTANICAL HERO BANNER */}
      <section className="home-gateway-hero relative overflow-hidden bg-[#F5EFE4] border-b border-[#E7DEC9]">
        {/* Left & Right Feathered Illustrations */}
        <img
          src="/assets/home/hero-left.png"
          alt=""
          aria-hidden="true"
          className="hidden lg:block absolute left-0 bottom-0 h-[92%] w-auto max-w-[26%] object-contain object-left-bottom pointer-events-none select-none"
        />
        <img
          src="/assets/home/hero-right.png"
          alt=""
          aria-hidden="true"
          className="hidden lg:block absolute right-0 bottom-0 h-[92%] w-auto max-w-[26%] object-contain object-right-bottom pointer-events-none select-none"
        />

        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-8 py-10 sm:py-12 text-center">
          {/* Top Pill Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5C9A8] bg-[#FCF7EE]/95 px-4 py-1.5 text-xs font-semibold text-[#9A5B25] shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-[#C9712D]" />
            <span>Cổng mua sắm &amp; Đọc sách thông minh AI Native Commerce</span>
          </div>

          {/* Serif Headline */}
          <h1 className="mt-5 font-serif text-3xl sm:text-5xl font-bold leading-[1.14] tracking-tight text-[#1A3326]">
            Bạn muốn khám phá
            <br />
            <span className="relative inline-block text-[#C9712D]">
              chuyên mục
              <svg
                viewBox="0 0 180 12"
                fill="none"
                aria-hidden="true"
                className="w-full h-2.5 -mt-1 text-[#D98B48]"
              >
                <path
                  d="M3 9C48 2 132 2 177 9"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </svg>
            </span>{' '}
            nào hôm nay?
          </h1>

          <p className="mt-3 text-sm sm:text-[15px] text-[#4C5C52]">
            Chọn một trong <b className="text-[#1A3326]">5 khu vực bên dưới</b> để đi thẳng vào trang chuyên biệt của từng nhóm mặt hàng.
          </p>

          {/* Pill AI Search Bar */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-6 mx-auto max-w-2xl flex items-center gap-2 rounded-full border border-[#DFD4C2] bg-white p-1.5 pl-4 shadow-md"
          >
            <Search className="w-4 h-4 text-[#6B7A70] shrink-0" />
            <input
              type="text"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="Tìm sách, bút viết, sổ tay, đồ dùng học tập, quà tặng..."
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-[#1D3528] placeholder:text-[#7D8A81] outline-none"
            />
            <button
              type="button"
              onClick={() => onNavigate('/assistant')}
              title="Tìm kiếm bằng hình ảnh / Trợ lý AI"
              className="p-2 rounded-full text-[#5B695E] hover:bg-[#F3EDE2] transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#194530] hover:bg-[#113323] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#F3D27A]" />
              <span>Tìm kiếm AI</span>
            </button>
          </form>
        </div>
      </section>

      {/* 2. 5 EDITORIAL CATEGORY GATEWAY CARDS */}
      <main className="mx-auto w-full max-w-[1160px] px-4 sm:px-8 py-8 sm:py-10 space-y-5 flex-1">
        {/* 2x2 Grid for Categories 1–4 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {GATEWAY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <article
                key={card.id}
                onClick={() => onSelectGateway(card.id)}
                className="home-gateway-card group rounded-3xl border border-[#EAE0D0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col sm:flex-row gap-5 items-stretch"
              >
                {/* Left Vertical Artwork */}
                <div className="sm:w-[39%] shrink-0 overflow-hidden rounded-2xl bg-[#F4ECE0] aspect-[4/4.4] sm:aspect-auto">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                {/* Right Editorial Content */}
                <div className="flex-1 flex flex-col justify-between py-0.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#4F6256]">
                      <Icon className="w-3.5 h-3.5 text-[#1E563B] shrink-0" />
                      <span className="truncate">{card.subtitle}</span>
                    </div>

                    <h2 className="mt-1.5 font-serif text-2xl sm:text-[26px] font-bold text-[#1A3326] group-hover:text-[#1E563B] transition-colors">
                      {card.title}
                    </h2>

                    <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-[#4C5C52]">
                      {card.description}
                    </p>

                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {card.highlights.map((h) => (
                        <span
                          key={h}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E6DDD0] bg-[#FAF6EE] px-2.5 py-1 text-[11px] font-medium text-[#36493E]"
                        >
                          <Check className="w-3 h-3 text-[#1E563B]" />
                          <span>{h}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#1C4532] group-hover:bg-[#133224] px-5 py-2 text-xs font-bold text-white transition-colors">
                      <span>{card.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Full-Width Bottom Banner Card: 5. Tất cả sản phẩm */}
        <article
          onClick={() => onSelectGateway('all')}
          className="home-gateway-card group rounded-3xl border border-[#EAE0D0] bg-[#FFFDF9] p-4 sm:p-5 shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col md:flex-row items-center gap-5 overflow-hidden"
        >
          <div className="w-full md:w-64 h-36 md:h-28 shrink-0 overflow-hidden rounded-2xl bg-[#F5EDE0]">
            <img
              src="/assets/home/cat-05-all.jpg"
              alt="Tất cả sản phẩm Net108Khai"
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>

          <div className="flex-1 min-w-0 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[#C9712D]">
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>ĐẠI SẢNH TỔNG HỢP TOÀN SÀN</span>
            </div>
            <h2 className="mt-1 font-serif text-xl sm:text-2xl font-bold text-[#1A3326]">
              5. Tất cả sản phẩm (Xem toàn bộ cửa hàng)
            </h2>
            <p className="mt-1 text-xs sm:text-[13px] text-[#4C5C52]">
              Vào thẳng trang cửa hàng tổng hợp đầy đủ cả 4 nhóm: Quần áo, Sách, Đồ dùng học tập và Văn phòng phẩm cùng bộ lọc thông minh &amp; Trợ lý AI.
            </p>
          </div>

          <span className="shrink-0 inline-flex items-center gap-2 rounded-full bg-[#1C4532] group-hover:bg-[#133224] px-6 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors">
            <span>Vào trang Tất cả sản phẩm</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </article>
      </main>
    </div>
  );
};
