import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Crown,
  Gift,
  Heart,
  Home,
  Package,
  ShoppingCart,
  Ticket,
  Zap,
  Hand,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import type { Product, Variant, VoucherItem, VoucherClaimItem } from '../../types';
import { STORE_CATALOG_PRODUCTS } from '../../data/storeCatalogData';
import { getWishlist, toggleWishlist } from '../../wishlist';
import { api, getOrCreateVoucherGuestKey } from '../../api';

interface PromotionsSectionViewProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (variant: Variant, qty: number, product: Product) => void;
  onBackToHome: () => void;
  onNavigateCategory?: (slug: string) => void;
  onOpenVoucherEvent?: () => void;
}

type PromoTab = 'flash' | 'combo' | 'vouchers' | 'gifts' | 'members';

interface FlashDealItem {
  id: string;
  name: string;
  discountPct: number;
  originalVnd: number;
  saleVnd: number;
  imageUrl: string;
  tab: PromoTab[];
  productRef: Product;
}

const formatVnd = (n: number) => `${n.toLocaleString('vi-VN')} ₫`;

const VOUCHERS = [
  { code: 'POPPY50', amountLabel: 'Giảm 50K', minOrder: 'Đơn từ 390.000 ₫' },
  { code: 'POPPY100', amountLabel: 'Giảm 100K', minOrder: 'Đơn từ 690.000 ₫' },
  { code: 'POPPY200', amountLabel: 'Giảm 200K', minOrder: 'Đơn từ 1.290.000 ₫' },
];

export const PromotionsSectionView: React.FC<PromotionsSectionViewProps> = ({
  products,
  onSelectProduct,
  onAddToCart,
  onBackToHome,
  onNavigateCategory,
  onOpenVoucherEvent,
}) => {
  const [activeTab, setActiveTab] = useState<PromoTab>('flash');
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => getWishlist().map((e) => e.id));
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [liveVouchers, setLiveVouchers] = useState<VoucherItem[]>([]);
  const [claimedVouchers, setClaimedVouchers] = useState<VoucherClaimItem[]>([]);

  useEffect(() => {
    let active = true;
    api
      .getPublicVouchers(getOrCreateVoucherGuestKey())
      .then((res) => {
        if (!active) return;
        setLiveVouchers(res.items || []);
        setClaimedVouchers(res.claimedVouchers || []);
      })
      .catch(() => {
        // Fallback to local static vouchers if API unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  // Live countdown timer (starts at 12:34:56 matching mockup)
  const [secondsLeft, setSecondsLeft] = useState(12 * 3600 + 34 * 60 + 56);
  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 12 * 3600));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const hrs = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mins = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const catalogPool = products.length > 0 ? products : STORE_CATALOG_PRODUCTS;

  const makeRef = (id: string, name: string, priceVnd: number, imageUrl: string, desc: string): Product => {
    const existing = catalogPool.find((p) => p.id === id);
    if (existing) return existing;
    return {
      id,
      name,
      description: desc,
      currency: 'VND',
      category: 'gifts',
      imageUrl,
      isPublished: true,
      variants: [
        {
          id: `${id}-std`,
          sku: id.toUpperCase(),
          name: 'Ưu đãi Flash Sale',
          priceVnd,
          stock: 30,
        },
      ],
    };
  };

  const deals: FlashDealItem[] = useMemo(
    () => [
      {
        id: 'poppy-01',
        name: 'Sổ Tay Hoa Poppy',
        discountPct: 35,
        originalVnd: 220000,
        saleVnd: 143000,
        imageUrl: '/assets/promotions/poppy-01-notebook.jpg',
        tab: ['flash', 'combo', 'members'],
        productRef: makeRef('poppy-01', 'Sổ Tay Hoa Poppy', 143000, '/assets/promotions/poppy-01-notebook.jpg', 'Sổ lò xo bìa cứng in họa tiết hoa Poppy rực rỡ, giấy kem 120gsm mịn tay.'),
      },
      {
        id: 'poppy-02',
        name: 'Sổ Kế Hoạch Tuần',
        discountPct: 20,
        originalVnd: 290000,
        saleVnd: 232000,
        imageUrl: '/assets/promotions/poppy-02-planner.jpg',
        tab: ['flash', 'combo'],
        productRef: makeRef('poppy-02', 'Sổ Kế Hoạch Tuần', 232000, '/assets/promotions/poppy-02-planner.jpg', 'Weekly Planner bìa vải minh họa đồi hoa, có dây chun cài tiện lợi.'),
      },
      {
        id: 'poppy-03',
        name: 'Tranh Nghệ Thuật Poppy',
        discountPct: 30,
        originalVnd: 450000,
        saleVnd: 315000,
        imageUrl: '/assets/promotions/poppy-03-artprint.jpg',
        tab: ['flash', 'gifts', 'members'],
        productRef: makeRef('poppy-03', 'Tranh Nghệ Thuật Poppy', 315000, '/assets/promotions/poppy-03-artprint.jpg', 'Tranh in giấy mỹ thuật kèm khung gỗ sồi tự nhiên trang trí bàn làm việc.'),
      },
      {
        id: 'poppy-04',
        name: 'Cốc Sứ In Tên Poppy',
        discountPct: 25,
        originalVnd: 260000,
        saleVnd: 195000,
        imageUrl: '/assets/promotions/poppy-04-mug.jpg',
        tab: ['flash', 'gifts'],
        productRef: makeRef('poppy-04', 'Cốc Sứ In Tên Poppy', 195000, '/assets/promotions/poppy-04-mug.jpg', 'Cốc gốm sứ cao cấp 350ml in tên riêng và họa tiết hoa Poppy.'),
      },
      {
        id: 'poppy-05',
        name: 'Túi Tote Canvas Poppy',
        discountPct: 20,
        originalVnd: 320000,
        saleVnd: 256000,
        imageUrl: '/assets/promotions/poppy-05-tote.jpg',
        tab: ['flash', 'combo', 'gifts', 'members'],
        productRef: makeRef('poppy-05', 'Túi Tote Canvas Poppy', 256000, '/assets/promotions/poppy-05-tote.jpg', 'Túi tote vải canvas dày dặn họa tiết hoa Poppy, đựng vừa laptop 14 inch.'),
      },
    ],
    [catalogPool]
  );

  const visibleDeals = useMemo(() => {
    if (activeTab === 'flash' || activeTab === 'vouchers') return deals;
    const subset = deals.filter((d) => d.tab.includes(activeTab));
    return subset.length > 0 ? subset : deals;
  }, [deals, activeTab]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const handleCopyVoucher = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    showToast(`Đã sao chép mã giảm giá ${code}`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleWishlist = (e: React.MouseEvent, prod: Product) => {
    e.stopPropagation();
    toggleWishlist(prod);
    setWishlistIds(getWishlist().map((x) => x.id));
  };

  const handleQuickAdd = (e: React.MouseEvent, item: FlashDealItem) => {
    e.stopPropagation();
    const v = item.productRef.variants[0];
    if (v) onAddToCart(v, 1, item.productRef);
    showToast(`Đã thêm "${item.name}" vào giỏ hàng`);
  };

  const goCategory = (slug: string) => {
    if (onNavigateCategory) {
      onNavigateCategory(slug);
    } else {
      window.history.pushState({}, '', `/categories/${slug}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  return (
    <div className="poppy-promotions-page min-h-screen bg-[#FAF3E9] text-[#2A4030] font-sans">
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-2xl bg-[#2A4030] px-5 py-3 text-xs font-bold text-white shadow-2xl">
          <Check className="w-4 h-4 text-[#F3B067]" />
          <span>{toast}</span>
        </div>
      )}

      {/* 1. HERO BANNER (Poppy Frame — Compact & Seamless) */}
      <section className="poppy-hero relative overflow-hidden border-b border-[#E9DCC9] bg-[#F7EFE4]">
        <div className="mx-auto max-w-[1280px] relative h-[245px] sm:h-[275px] flex items-center px-4 sm:px-8">
          <div className="hidden lg:flex items-end justify-end absolute inset-y-0 right-2 w-[70%] pointer-events-none select-none overflow-hidden">
            <img
              src="/assets/promotions/poppy-hero-seamless.png"
              alt="Khuyến mãi & Ưu đãi Poppy Frame"
              className="h-full w-auto max-w-full object-contain object-right-bottom"
            />
          </div>

          <div className="relative z-10 w-full lg:w-[34%] py-4">
            <nav className="flex items-center gap-1.5 text-xs text-[#6B756C] mb-3">
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-1 hover:text-[#2A4030] cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Trang chủ</span>
              </button>
              <span>/</span>
              <span className="font-semibold text-[#2A4030]">Khuyến mãi</span>
            </nav>

            <h1 className="font-serif text-4xl sm:text-[48px] leading-[1.04] tracking-tight">
              <span className="block text-[#2A4030]">Khuyến mãi</span>
              <span className="block text-[#C9682B]">&amp; Ưu đãi</span>
            </h1>

            <p className="mt-3 font-serif italic text-sm sm:text-base text-[#4A5A4E]">
              Ưu đãi đặc biệt nở rộ mỗi ngày.
            </p>

            <div className="mt-4 w-9 h-[2px] bg-[#2A4030]" />
          </div>
        </div>
      </section>

      {/* 2. MAIN CONTENT CONTAINER */}
      <main className="mx-auto max-w-[1280px] px-4 sm:px-8 py-6 space-y-8">
        {/* 5 QUICK PROMO FILTER PILLS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {(
            [
              { key: 'flash', label: 'Flash Sale', icon: Zap },
              { key: 'combo', label: 'Combo Tiết Kiệm', icon: Package },
              { key: 'vouchers', label: 'Mã Giảm Giá', icon: Ticket },
              { key: 'gifts', label: 'Quà Tặng Nổi Bật', icon: Gift },
              { key: 'members', label: 'Ưu Đãi Thành Viên', icon: Crown },
            ] as const
          ).map((pill) => {
            const Icon = pill.icon;
            const active = activeTab === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setActiveTab(pill.key);
                  if (pill.key === 'vouchers') {
                    document.getElementById('poppy-vouchers')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className={`flex items-center justify-between gap-2 rounded-full border px-4 py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-[#E7BC96] bg-[#F8DFC9] text-[#2A4030] shadow-2xs'
                    : 'border-[#E3D7C5] bg-[#FDF9F3] text-[#3F4E43] hover:border-[#D49A6A]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C9682B]' : 'text-[#C9682B]/80'}`} />
                  <span className="truncate">{pill.label}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
              </button>
            );
          })}
        </div>

        {/* 3. FLASH SALE SECTION + LIVE COUNTDOWN */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <h2 className="font-serif text-3xl sm:text-[36px] leading-none">
                <span className="text-[#2A4030]">Flash </span>
                <span className="text-[#C9682B]">Sale</span>
              </h2>
              <span className="hidden sm:inline-block h-6 w-[1px] bg-[#D7CBB8]" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B685E] leading-snug">
                SỐ LƯỢNG CÓ HẠN
                <br />
                SĂN NGAY MÓN YÊU THÍCH!
              </p>
            </div>

            {/* Countdown Timer */}
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B685E]">
                KẾT THÚC SAU
              </span>
              <div className="flex items-center gap-1.5">
                {[
                  { val: hrs, lbl: 'GIỜ' },
                  { val: mins, lbl: 'PHÚT' },
                  { val: secs, lbl: 'GIÂY' },
                ].map((unit, idx) => (
                  <React.Fragment key={unit.lbl}>
                    <div className="flex flex-col items-center">
                      <span className="min-w-[36px] rounded-lg bg-[#364D3C] px-2 py-1 text-center text-sm font-bold text-white tabular-nums">
                        {unit.val}
                      </span>
                      <span className="mt-0.5 text-[9px] font-bold tracking-wider text-[#6B756C]">
                        {unit.lbl}
                      </span>
                    </div>
                    {idx < 2 && <span className="font-bold text-[#364D3C] -mt-3">:</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* 5-Column Flash Sale Product Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {visibleDeals.map((item) => {
              const isWished = wishlistIds.includes(item.productRef.id);
              return (
                <article
                  key={item.id}
                  onClick={() => onSelectProduct(item.productRef)}
                  className="group rounded-2xl border border-[#EAE0D0] bg-white p-2.5 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-xl bg-[#F6EFE4]">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2 left-2 rounded-full bg-[#C9682B] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-xs">
                      -{item.discountPct}%
                    </span>
                  </div>

                  <div className="pt-3 px-1 pb-1 flex-1 flex flex-col justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#2A4030] line-clamp-1 group-hover:text-[#C9682B] transition-colors">
                      {item.name}
                    </h3>
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-[#8B938C] line-through tabular-nums">
                          {formatVnd(item.originalVnd)}
                        </p>
                        <p className="text-sm font-bold text-[#C9682B] tabular-nums">
                          {formatVnd(item.saleVnd)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => handleWishlist(e, item.productRef)}
                          aria-label="Yêu thích"
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            isWished
                              ? 'border-rose-200 bg-rose-50 text-rose-600'
                              : 'border-[#E5DDD0] text-[#5B685E] hover:text-rose-600'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isWished ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleQuickAdd(e, item)}
                          aria-label="Thêm vào giỏ"
                          className="p-1.5 rounded-lg bg-[#364D3C] text-white hover:bg-[#233528] transition-colors cursor-pointer"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 4. 3 PROMO HIGHLIGHT BANNERS (Combo / Personalized / Buy 2 Get 1) */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[
            {
              img: '/assets/promotions/promo-combo.jpg',
              title: 'Combo Tiết Kiệm',
              highlightPrefix: 'Giảm đến ',
              highlight: '30%',
              desc: 'Mua theo bộ yêu thích để tiết kiệm nhiều hơn.',
              cta: 'XEM COMBO',
              slug: 'stationery',
            },
            {
              img: '/assets/promotions/promo-personal.jpg',
              title: 'Quà Cá Nhân Hóa',
              highlightPrefix: 'Giảm đến ',
              highlight: '20%',
              desc: 'Tạo dấu ấn riêng, gửi trọn ý nghĩa yêu thương.',
              cta: 'XEM QUÀ TẶNG',
              slug: 'gifts',
            },
            {
              img: '/assets/promotions/promo-b2g1.jpg',
              title: 'Mua 2 ',
              highlightPrefix: '',
              highlight: 'Tặng 1',
              desc: 'Thêm 3 sản phẩm áp dụng vào giỏ, miễn phí món thấp nhất.',
              cta: 'MUA NGAY',
              slug: 'fashion',
            },
          ].map((b) => (
            <div
              key={b.title}
              className="rounded-2xl border border-[#E8DEC9] bg-[#F5ECE0] p-4 flex items-center gap-4 overflow-hidden hover:shadow-md transition-shadow"
            >
              <img
                src={b.img}
                alt={b.title}
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <h3 className="font-serif text-xl font-bold text-[#2A4030] leading-tight">
                  {b.title}
                  {!b.highlightPrefix && <span className="text-[#C9682B]">{b.highlight}</span>}
                </h3>
                {b.highlightPrefix && (
                  <p className="font-serif text-2xl font-bold leading-tight mt-0.5">
                    <span className="text-[#2A4030]">{b.highlightPrefix}</span>
                    <span className="text-[#C9682B]">{b.highlight}</span>
                  </p>
                )}
                <p className="mt-1.5 text-[11px] uppercase tracking-wide text-[#5B685E] leading-relaxed">
                  {b.desc}
                </p>
                <button
                  type="button"
                  onClick={() => goCategory(b.slug)}
                  className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#364D3C] hover:bg-[#233528] px-4 py-1.5 text-[11px] font-bold tracking-wider text-white transition-colors cursor-pointer"
                >
                  <span>{b.cta}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* 5. HAND-TRACKING EVENT CTA + VOUCHERS TICKET STRIP */}
        <section className="rounded-2xl border border-emerald-800/20 bg-gradient-to-r from-[#0A5C36] to-[#134E3A] p-5 sm:p-6 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-md">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-200">
              <Sparkles className="w-3.5 h-3.5" />
              Sự kiện AI Camera · 15 giây mỗi lượt
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white">
              Thử thách Bắt Nhịp Ngón Tay · Săn Voucher Toàn Sàn đến 50.000 ₫
            </h2>
            <p className="text-sm text-emerald-50/90 leading-relaxed">
              Mở camera giơ 2 bàn tay trước ống kính, cụp đúng ngón tay sáng đèn trong 15 giây tăng tốc dần để mở khóa mã giảm giá dùng cho mọi sản phẩm trên Net108Khai.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (onOpenVoucherEvent) onOpenVoucherEvent();
              else window.location.assign('/events/voucher-hunt');
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-5 py-3 text-sm font-bold text-[#1A2E20] shadow-md transition-colors cursor-pointer shrink-0 min-h-[44px]"
          >
            <Hand className="w-4 h-4" />
            <span>Chơi ngay Săn Voucher</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        <section
          id="poppy-vouchers"
          className="pt-2 pb-6 flex flex-col lg:flex-row lg:items-start justify-between gap-5"
        >
          <div className="flex items-center gap-4 shrink-0 pt-1">
            <h2 className="font-serif text-3xl text-[#2A4030]">Mã Giảm Giá</h2>
            <span className="h-7 w-[1px] bg-[#D7CBB8]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5B685E] leading-snug">
              DÙNG TẠI BƯỚC
              <br />
              THANH TOÁN.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
            {liveVouchers.length > 0
              ? liveVouchers.map((v) => {
                  const isClaimed = claimedVouchers.some((c) => c.code === v.code);
                  const discountLabel =
                    v.discountType === 'percent'
                      ? `Giảm ${v.discountValue}%`
                      : v.discountValue >= 1000
                      ? `Giảm ${Math.round(v.discountValue / 1000)}K`
                      : `Giảm ${formatVnd(v.discountValue)}`;
                  return (
                    <div
                      key={v.id}
                      className="relative rounded-xl border border-dashed border-[#DFB691] bg-[#FBEADC] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="inline-block rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-[#2A4030] mb-1">
                          {v.scope === 'platform' ? 'Toàn sàn' : `Shop: ${v.sellerName}`}
                        </span>
                        <div className="font-serif text-xl sm:text-2xl font-bold text-[#C9682B] whitespace-nowrap">
                          {discountLabel}
                        </div>
                        <p className="text-[11px] text-[#5B685E] truncate">{v.title}</p>
                      </div>
                      <div className="text-right text-xs shrink-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6E5C4E]">
                          {v.minOrderVnd > 0 ? `Đơn từ ${formatVnd(v.minOrderVnd)}` : 'Mọi đơn hàng'}
                        </p>
                        {isClaimed && (
                          <p className="text-[10px] font-bold text-emerald-700 mt-0.5">Đã lưu vào ví</p>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              localStorage.setItem(
                                v.scope === 'platform'
                                  ? 'net108_selected_platform_voucher'
                                  : 'net108_selected_shop_voucher',
                                v.code
                              );
                            } catch {
                              // ignore
                            }
                            handleCopyVoucher(v.code);
                          }}
                          className="mt-1 inline-flex items-center gap-1 font-bold text-[#2A4030] hover:text-[#C9682B] cursor-pointer"
                        >
                          <span>Mã: {v.code}</span>
                          {copiedCode === v.code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 opacity-70" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              : VOUCHERS.map((v) => (
                  <div
                    key={v.code}
                    className="relative rounded-xl border border-dashed border-[#DFB691] bg-[#FBEADC] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <span className="font-serif text-2xl font-bold text-[#C9682B] whitespace-nowrap">
                      {v.amountLabel}
                    </span>
                    <div className="text-right text-xs">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6E5C4E]">
                        {v.minOrder}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopyVoucher(v.code)}
                        className="mt-1 inline-flex items-center gap-1 font-bold text-[#2A4030] hover:text-[#C9682B] cursor-pointer"
                      >
                        <span>Mã: {v.code}</span>
                        {copiedCode === v.code ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 opacity-70" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
          </div>
        </section>
      </main>
    </div>
  );
};
