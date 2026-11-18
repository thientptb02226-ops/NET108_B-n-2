import React from 'react';
import {
  Shirt,
  BookOpen,
  Wrench,
  PenTool,
  LayoutGrid,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  ShoppingBag,
  User,
  Heart,
} from 'lucide-react';
import type { UserProfile } from '../../types';

export type GatewaySelection = 'fashion' | 'books' | 'tools' | 'stationery' | 'all';

interface CategoryGatewayLandingProps {
  onSelectGateway: (selection: GatewaySelection) => void;
  onNavigate: (path: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  currentUser: UserProfile | null;
  cartCount: number;
  wishlistCount: number;
}

const GATEWAY_CARDS: {
  id: GatewaySelection;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  image: string;
  icon: typeof Shirt;
  accentBg: string;
  badgeText: string;
}[] = [
  {
    id: 'fashion',
    number: '01',
    title: '1. Quần áo',
    subtitle: 'Thời trang học đường & Lifestyle',
    description: 'Áo Hoodie nỉ bông, Áo thun Cotton 250gsm, Cardigan len mềm, Sơ mi Oxford và Túi Tote Canvas.',
    highlights: ['Đủ size S / M / L / XL', 'Xem mẫu phối đồ 3D', 'Đổi size miễn phí 07 ngày'],
    image: '/assets/products/demo-fash-01.svg',
    icon: Shirt,
    accentBg: 'from-[#0D4A2E] to-[#1A6340]',
    badgeText: '6+ mẫu mới',
  },
  {
    id: 'books',
    number: '02',
    title: '2. Sách',
    subtitle: 'Sách in · Đọc sách online · Xem sách 3D',
    description: 'Tiểu thuyết văn học, sách kỹ năng tư duy, kinh tế và AI kèm trích đoạn đọc thử trực tuyến và kệ sách 3D.',
    highlights: ['Đọc sách online miễn phí', 'Lật trang sách 3D trực quan', 'Sách bản quyền NXB'],
    image: '/assets/catalog_mockups/cat_ngay_xua.jpg',
    icon: BookOpen,
    accentBg: 'from-[#143D29] to-[#235D40]',
    badgeText: 'Có đọc thử & 3D',
  },
  {
    id: 'tools',
    number: '03',
    title: '3. Đồ dùng học tập',
    subtitle: 'Dụng cụ học tập & Bàn làm việc',
    description: 'Giá đỡ đọc sách gỗ sồi tự nhiên, đèn bàn học chống cận CRI > 95, kệ gỗ chia ngăn, đồng hồ Pomodoro và bộ thước hợp kim.',
    highlights: ['Thiết kế công thái học', 'Bảo vệ mắt & chống mỏi cổ', 'Bảo hành 1 đổi 1'],
    image: '/assets/products/demo-organizer.jpg',
    icon: Wrench,
    accentBg: 'from-[#6B4812] to-[#946624]',
    badgeText: 'Bền bỉ & Tiện dụng',
  },
  {
    id: 'stationery',
    number: '04',
    title: '4. Văn phòng phẩm',
    subtitle: 'Sổ tay · Bút viết · Planner · Giấy note',
    description: 'Sổ tay chấm Dot Grid A5 120gsm chống thấm mực, Daily Planner bìa da, bút gel êm tay 0.5mm, bút highlight pastel.',
    highlights: ['Giấy 120gsm chống lem', 'Mực gel khô nhanh', 'Combo tiết kiệm'],
    image: '/assets/products/demo-notebook.jpg',
    icon: PenTool,
    accentBg: 'from-[#1B4D3E] to-[#2C6E58]',
    badgeText: 'Bán chạy nhất',
  },
];

export const CategoryGatewayLanding: React.FC<CategoryGatewayLandingProps> = ({
  onSelectGateway,
  onNavigate,
  onOpenCart,
  onOpenAuth,
  currentUser,
  cartCount,
  wishlistCount,
}) => {
  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#14291D] flex flex-col font-sans">
      {/* Top Signature Header */}
      <header className="sticky top-0 z-40 bg-[#0A3824] text-white border-b border-white/10 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif text-2xl font-bold tracking-tight text-white block leading-none">
                Net108Khai
              </span>
              <span className="text-[10px] uppercase tracking-widest text-emerald-200 font-semibold">
                AI Native Commerce
              </span>
            </div>
          </div>

          {/* Quick Top Bar Links */}
          <div className="hidden md:flex items-center gap-2">
            {GATEWAY_CARDS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectGateway(c.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white/85 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                {c.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onSelectGateway('all')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/15 text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              5. Tất cả
            </button>
          </div>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/assistant')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Trợ lý AI</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800/80 hover:bg-emerald-700 border border-emerald-400/30 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-200" />
              <span className="hidden sm:inline">Quản trị Admin</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/wishlist')}
              className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Yêu thích"
            >
              <Heart className="w-4 h-4" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-[10px] font-bold flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              title="Giỏ hàng"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#EA580C] text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white text-[#0A3824] hover:bg-emerald-50 px-3 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span className="max-w-[90px] truncate">
                {currentUser ? currentUser.email.split('@')[0] : 'Đăng nhập'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Gateway Hub Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Hero Welcome Banner */}
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0D4A2E]/20 bg-[#E1F3E8] px-3.5 py-1 text-xs font-bold text-[#0D4A2E]">
            <Sparkles className="w-3.5 h-3.5" />
            Cổng mua sắm & Đọc sách thông minh AI Native Commerce
          </span>
          <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-bold tracking-tight text-[#14291D]">
            Bạn muốn khám phá chuyên mục nào hôm nay?
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#5B695E] leading-relaxed">
            Chọn một trong <strong>5 khu vực bên dưới</strong> để đi thẳng vào trang chuyên biệt của từng nhóm mặt hàng.
          </p>
        </div>

        {/* 4 Category Cards Grid (1. Quần áo, 2. Sách, 3. Đồ dùng học tập, 4. Văn phòng phẩm) */}
        <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {GATEWAY_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectGateway(card.id)}
              className="group relative overflow-hidden rounded-3xl border-2 border-[#DCE3D7] bg-white p-6 sm:p-7 text-left shadow-sm hover:border-[#0D4A2E] hover:shadow-xl transition-all duration-200 cursor-pointer flex flex-col justify-between"
            >
              <div className="flex flex-col sm:flex-row items-start gap-5">
                {/* Thumbnail Preview */}
                <div className="relative w-full sm:w-40 h-44 sm:h-44 rounded-2xl overflow-hidden bg-[#F4F1EA] border border-[#E6ECE2] shrink-0">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-xl bg-[#0A3824]/90 px-2.5 py-1 font-mono text-xs font-bold text-white">
                    #{card.number}
                  </span>
                </div>

                {/* Text & Highlights */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D4A2E]">
                      <card.icon className="w-4 h-4" />
                      {card.subtitle}
                    </span>
                    <span className="rounded-full bg-[#FBF2DC] border border-[#DFC28B] px-2.5 py-0.5 text-[11px] font-bold text-[#6B4812]">
                      {card.badgeText}
                    </span>
                  </div>

                  <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-[#14291D] group-hover:text-[#0D4A2E] transition-colors">
                    {card.title}
                  </h2>

                  <p className="mt-2 text-xs sm:text-sm text-[#49584C] leading-relaxed">
                    {card.description}
                  </p>

                  <ul className="mt-3.5 flex flex-wrap gap-1.5">
                    {card.highlights.map((hl) => (
                      <li
                        key={hl}
                        className="rounded-lg bg-[#F3F6F1] border border-[#E2E8DD] px-2.5 py-1 text-[11px] font-semibold text-[#234230]"
                      >
                        ✓ {hl}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Bottom CTA Bar */}
              <div className="mt-6 pt-4 border-t border-[#EEF2EB] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#617064]">
                  Nhấn để vào thẳng trang {card.title.replace(/^\d+\.\s*/, '')}
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl bg-[#0D4A2E] group-hover:bg-[#093822] px-4 py-2 text-xs font-bold text-white transition-colors">
                  <span>Vào trang {card.title.replace(/^\d+\.\s*/, '')}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* 5. TẤT CẢ (Full Width Featured Card) */}
        <div className="mt-6">
          <button
            type="button"
            onClick={() => onSelectGateway('all')}
            className="group w-full rounded-3xl border-2 border-[#0A3824] bg-gradient-to-r from-[#0A3824] via-[#124E33] to-[#0D4A2E] p-6 sm:p-8 text-left text-white shadow-lg hover:shadow-2xl transition-all cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div className="flex items-start gap-5">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 border border-white/25 text-white">
                <LayoutGrid className="w-8 h-8" />
              </span>
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-200">
                    #05
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                    Đại sảnh tổng hợp toàn sàn
                  </span>
                </div>
                <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-white">
                  5. Tất cả sản phẩm (Xem toàn bộ cửa hàng)
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-white/80 max-w-2xl leading-relaxed">
                  Vào thẳng trang cửa hàng tổng hợp đầy đủ cả 4 nhóm: Quần áo, Sách, Đồ dùng học tập và Văn phòng phẩm cùng bộ lọc thông minh & Trợ lý AI.
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-2.5 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-[#0A3824] group-hover:bg-emerald-50 transition-colors shrink-0 self-stretch md:self-center justify-center">
              <span>Vào trang Tất cả sản phẩm</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </button>
        </div>
      </main>
    </div>
  );
};
