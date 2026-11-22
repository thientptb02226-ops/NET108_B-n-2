import React from 'react';
import {
  Shirt,
  BookOpen,
  Wrench,
  PenTool,
  LayoutGrid,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import type { UserProfile } from '../../types';
import { StoreOverlayHeader } from '../common/StoreOverlayHeader';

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
    <div className="min-h-screen bg-transparent text-white flex flex-col font-sans">
      {/* Shared Storefront Header (3-tier) */}
      <StoreOverlayHeader
        navigation={{
          home: () => onNavigate('/'),
          search: () => onNavigate(`/categories/all`),
          category: (cat) => onSelectGateway(cat as GatewaySelection),
          assistant: () => onNavigate('/assistant'),
          wishlist: () => onNavigate('/wishlist'),
          cart: () => (onOpenCart ? onOpenCart() : onNavigate('/categories/all')),
          account: () => (currentUser ? onNavigate('/account') : onOpenAuth ? onOpenAuth() : onNavigate('/login')),
          admin: () => onNavigate('/admin'),
          orders: () => onNavigate('/orders'),
          flash: () => onSelectGateway('all'),
        }}
        activeNav="home"
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onOpenAdmin={() => onNavigate('/admin')}
        onOpenOrders={() => onNavigate('/orders')}
        onOpenFlashSale={() => onSelectGateway('all')}
      />

      {/* Main Gateway Hub Content inside VisionOS Frosted Glass Window */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="rounded-[32px] border border-white/20 bg-white/10 backdrop-blur-2xl p-5 sm:p-8 lg:p-10 shadow-2xl">
          {/* Hero Welcome Banner */}
          <div className="text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-4 py-1.5 text-xs font-bold text-amber-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Cổng mua sắm &amp; Đọc sách thông minh AI Native Commerce
            </span>
            <h1 className="mt-4 font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white drop-shadow-sm">
              Bạn muốn khám phá chuyên mục nào hôm nay?
            </h1>
            <p className="mt-3 text-sm sm:text-base text-white/75 leading-relaxed">
              Chọn một trong <strong className="text-white">5 khu vực bên dưới</strong> để đi thẳng vào trang chuyên biệt của từng nhóm mặt hàng.
            </p>
          </div>

          {/* 4 Category Glass Cards Grid */}
          <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
            {GATEWAY_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectGateway(card.id)}
                className="group relative overflow-hidden rounded-3xl border border-white/15 bg-black/35 hover:bg-black/45 hover:border-white/35 backdrop-blur-xl p-5 sm:p-6 text-left shadow-xl transition-all duration-200 cursor-pointer flex flex-col justify-between"
              >
                <div className="flex flex-col sm:flex-row items-start gap-5">
                  {/* Thumbnail Preview */}
                  <div className="relative w-full sm:w-40 h-44 sm:h-44 rounded-2xl overflow-hidden bg-white/10 border border-white/15 shrink-0">
                    <img
                      src={card.image}
                      alt={card.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-xl bg-black/70 backdrop-blur-md border border-white/15 px-2.5 py-1 font-mono text-xs font-bold text-white">
                      #{card.number}
                    </span>
                  </div>

                  {/* Text & Highlights */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                        <card.icon className="w-4 h-4" />
                        {card.subtitle}
                      </span>
                      <span className="rounded-full bg-amber-400/20 border border-amber-300/35 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                        {card.badgeText}
                      </span>
                    </div>

                    <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-bold text-white group-hover:text-amber-200 transition-colors">
                      {card.title}
                    </h2>

                    <p className="mt-2 text-xs sm:text-sm text-white/75 leading-relaxed">
                      {card.description}
                    </p>

                    <ul className="mt-3.5 flex flex-wrap gap-1.5">
                      {card.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="rounded-lg bg-white/10 border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-white/90"
                        >
                          ✓ {hl}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Bottom CTA Bar */}
                <div className="mt-5 pt-4 border-t border-white/12 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white/65">
                    Nhấn để vào thẳng trang {card.title.replace(/^\d+\.\s*/, '')}
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 backdrop-blur-xl text-white group-hover:bg-white/25 group-hover:border-white/40 px-4 py-2 text-xs font-bold transition-all shadow-md">
                    <span>Vào trang {card.title.replace(/^\d+\.\s*/, '')}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* 5. TẤT CẢ (Full Width Featured Glass Card) */}
          <div className="mt-6">
            <button
              type="button"
              onClick={() => onSelectGateway('all')}
              className="group w-full rounded-3xl border border-white/20 bg-gradient-to-r from-[#0b0d13]/85 via-[#13221a]/85 to-[#1a1f2c]/85 backdrop-blur-2xl p-6 sm:p-8 text-left text-white shadow-2xl hover:border-amber-300/45 transition-all cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="flex items-start gap-5">
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 border border-white/25 text-amber-300">
                  <LayoutGrid className="w-8 h-8" />
                </span>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-200">
                      #05
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Đại sảnh tổng hợp toàn sàn
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-bold text-white group-hover:text-amber-200 transition-colors">
                    5. Tất cả sản phẩm (Xem toàn bộ cửa hàng)
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-white/75 max-w-2xl leading-relaxed">
                    Vào thẳng trang cửa hàng tổng hợp đầy đủ cả 4 nhóm: Quần áo, Sách, Đồ dùng học tập và Văn phòng phẩm cùng bộ lọc thông minh &amp; Trợ lý AI.
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white/15 backdrop-blur-xl px-6 py-3.5 text-sm font-bold text-white group-hover:bg-white/25 group-hover:border-white/40 transition-all shrink-0 self-stretch md:self-center justify-center shadow-lg">
                <span>Vào trang Tất cả sản phẩm</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
