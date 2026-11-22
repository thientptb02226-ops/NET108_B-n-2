import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Truck,
  RotateCcw,
  CreditCard,
  Gift,
  ChevronRight,
  ChevronLeft,
  Heart,
  Star,
  ShoppingCart,
  Flame,
  ArrowRight,
} from 'lucide-react';

interface MallHeroShowcaseProps {
  showBanner?: boolean;
  onAddToCart?: (item: { name: string; priceVnd: number; imageUrl: string; sku: string }) => void;
  onExploreClick?: () => void;
  onCategoryClick?: (category: string) => void;
  onViewAllBestSellers?: () => void;
}

export const MallHeroShowcase: React.FC<MallHeroShowcaseProps> = ({
  showBanner = false,
  onAddToCart,
  onExploreClick,
  onCategoryClick,
  onViewAllBestSellers,
}) => {
  // Slider state
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // 3 Hero banner slides (Chạy trượt ngang mượt mà - Horizontal Sliding Carousel)
  const heroSlides = [
    {
      id: 0,
      titlePrefix: 'Chạm cảm hứng',
      titleHighlight: 'học tập mỗi ngày',
      hasSketch: true,
      subtitle:
        'Sách hay, dụng cụ học tập, văn phòng phẩm và quà tặng được chọn lọc dành cho học tập, làm việc và cuộc sống sáng tạo.',
      ctaText: 'Khám phá ngay',
      ctaAction: onExploreClick,
      image: '/assets/hero/hero_desk_clean.jpg',
      bgClass: 'bg-[#FAF7F2]',
    },
    {
      id: 1,
      titlePrefix: 'Sổ tay & Planner',
      titleHighlight: 'khơi nguồn cảm hứng',
      hasSketch: false,
      subtitle:
        'Dòng sổ tay Daily Planner A5 bìa cứng, giấy dày 100gsm chống thấm mực, bút gel pastel êm ái cho kế hoạch năm học mới.',
      ctaText: 'Xem sổ tay & planner',
      ctaAction: () => onCategoryClick?.('stationery'),
      image: '/assets/hero/hero_slide_planner.jpg',
      bgClass: 'bg-[#F4F9F5]',
    },
    {
      id: 2,
      titlePrefix: 'Tủ sách tinh hoa',
      titleHighlight: 'phát triển bản thân',
      hasSketch: false,
      subtitle:
        'Những cuốn sách hay nhất về tư duy, kỹ năng sống và văn học kinh điển giúp bạn mở rộng góc nhìn và hoàn thiện mỗi ngày.',
      ctaText: 'Khám phá tủ sách',
      ctaAction: () => onCategoryClick?.('books'),
      image: '/assets/hero/hero_slide_books.jpg',
      bgClass: 'bg-[#FBF8F3]',
    },
  ];

  // Tự động chạy qua ngang mỗi 5 giây (Tạm dừng khi rê chuột lên banner)
  useEffect(() => {
    if (isHovered) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isHovered, heroSlides.length]);

  // Hỗ trợ vuốt chạm qua ngang trên màn hình cảm ứng & thiết bị di động
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX === null) return;
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (diff > 45) {
      setCurrentSlide((s) => (s < heroSlides.length - 1 ? s + 1 : 0));
    } else if (diff < -45) {
      setCurrentSlide((s) => (s > 0 ? s - 1 : heroSlides.length - 1));
    }
    setTouchStartX(null);
  };

  // Best seller products matching the user's mockup
  const bestSellers = [
    {
      id: 'bs-1',
      title: 'Sách Thói quen nguyên tử – Atomic Habits',
      displayTitle: 'Sách Thói quen nguyên tử – Atomic...',
      image: '/assets/hero/p_atomic.jpg',
      badge: 'Bán chạy',
      rating: '4.9',
      reviewCount: '2.156',
      priceVnd: 143000,
      originalPriceVnd: 179000,
      discountPercent: 20,
      sku: 'BOOK-ATOMIC-HABITS',
    },
    {
      id: 'bs-2',
      title: 'Bộ bút gel viết êm 0.5mm (5 cây)',
      displayTitle: 'Bộ bút gel viết êm 0.5mm (5 cây)',
      image: '/assets/hero/p_pens.jpg',
      badge: 'Bán chạy',
      rating: '4.8',
      reviewCount: '3.421',
      priceVnd: 45000,
      originalPriceVnd: 60000,
      discountPercent: 25,
      sku: 'PEN-GEL-PASTEL-5',
    },
    {
      id: 'bs-3',
      title: 'Sổ tay Daily Planner A5 – Lập kế hoạch học tập',
      displayTitle: 'Sổ tay Daily Planner A5 – Lập kế hoạch...',
      image: '/assets/hero/p_planner.jpg',
      badge: 'Bán chạy',
      rating: '4.9',
      reviewCount: '1.087',
      priceVnd: 69000,
      originalPriceVnd: 89000,
      discountPercent: 22,
      sku: 'NOTE-PLANNER-A5-FLOWER',
    },
    {
      id: 'bs-4',
      title: 'Bộ bút marker 2 đầu – 36 màu chuyên nghiệp',
      displayTitle: 'Bộ bút marker 2 đầu – 36 màu',
      image: '/assets/hero/p_marker.jpg',
      badge: '',
      rating: '4.8',
      reviewCount: '756',
      priceVnd: 189000,
      originalPriceVnd: 0,
      discountPercent: 0,
      sku: 'MARKER-DUALTIP-36',
    },
    {
      id: 'bs-5',
      title: 'Kệ để bàn đa năng – Gọn gàng, tiện lợi',
      displayTitle: 'Kệ để bàn đa năng – Gọn gàng, tiện lợi',
      image: '/assets/hero/p_shelf.jpg',
      badge: '',
      rating: '4.9',
      reviewCount: '2.942',
      priceVnd: 129000,
      originalPriceVnd: 0,
      discountPercent: 0,
      sku: 'DESK-ORGANIZER-WOOD',
    },
  ];

  return (
    <div className="w-full space-y-4">
      {/* 1. MAIN HERO BANNER (Chạy qua ngang - Horizontal Carousel Track) */}
      {showBanner && (
        <div
          className="relative rounded-3xl overflow-hidden border border-[#0A5C36]/10 shadow-[0_8px_30px_-6px_rgba(10,92,54,0.06)] min-h-[290px] sm:min-h-[330px] select-none"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Horizontal Sliding Track */}
          <div
            className="flex w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {heroSlides.map((slide, idx) => (
              <div
                key={slide.id}
                className={`w-full shrink-0 min-h-[290px] sm:min-h-[330px] ${slide.bgClass} relative flex items-center`}
              >
                {/* Mobile Gradient Protection to guarantee text legibility on all small screens */}
                <div className="absolute inset-0 bg-gradient-to-r from-inherit via-inherit/90 to-transparent z-5 lg:hidden pointer-events-none" />

                {/* Left Content Area */}
                <div className="relative z-10 w-full lg:w-[50%] p-6 sm:p-10 lg:pl-12 flex flex-col justify-center space-y-3.5 select-none">
                  {/* Main Headline */}
                  <div className="space-y-0.5">
                    <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-black text-[#141414] tracking-tight leading-[1.15]">
                      {slide.titlePrefix}
                    </h1>
                    <div className="relative inline-flex items-center">
                      <span className="text-3xl sm:text-4xl lg:text-[44px] font-black text-[#EA580C] tracking-tight leading-[1.15]">
                        {slide.titleHighlight}
                      </span>
                      {/* Playful Orange Sketch Marks Accent on slide 0 */}
                      {slide.hasSketch && (
                        <svg
                          className="absolute -top-3.5 -right-7 w-6 h-6 text-[#EA580C]"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          aria-hidden="true"
                        >
                          <path d="M4 14L8 6" />
                          <path d="M12 16L14 4" />
                          <path d="M18 17L22 8" />
                        </svg>
                      )}
                    </div>
                  </div>

                  {/* Subtitle */}
                  <p className="text-xs sm:text-sm text-[#525252] max-w-md leading-relaxed font-normal">
                    {slide.subtitle}
                  </p>

                  {/* CTA Button */}
                  <div className="pt-2">
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                      onClick={slide.ctaAction}
                      className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#EA580C] hover:bg-[#D44A00] text-white font-bold text-sm tracking-wide shadow-md shadow-[#EA580C]/25 transition-colors cursor-pointer"
                    >
                      <span>{slide.ctaText}</span>
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </motion.button>
                  </div>
                </div>

                {/* Right Setup Photograph */}
                <div className="absolute right-0 top-0 bottom-0 w-full lg:w-[60%] h-full pointer-events-none overflow-hidden flex items-center justify-end">
                  <img
                    src={slide.image}
                    alt={slide.titlePrefix}
                    className="h-full w-full object-cover object-center lg:object-right select-none opacity-90 lg:opacity-100"
                    style={{
                      maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.6) 20%, black 45%)',
                      WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.6) 20%, black 45%)',
                    }}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Slider Navigation Arrows */}
          <button
            type="button"
            onClick={() => setCurrentSlide((s) => (s > 0 ? s - 1 : heroSlides.length - 1))}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-zinc-700 hover:text-black shadow-md flex items-center justify-center transition-transform hover:scale-110 active:scale-90 border border-black/5 cursor-pointer"
            aria-label="Slide trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setCurrentSlide((s) => (s < heroSlides.length - 1 ? s + 1 : 0))}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-zinc-700 hover:text-black shadow-md flex items-center justify-center transition-transform hover:scale-110 active:scale-90 border border-black/5 cursor-pointer"
            aria-label="Slide tiếp theo"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Slider Pagination Dots (Clickable & Active Pill animation) */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-white/85 backdrop-blur-xs px-2.5 py-1 rounded-full border border-black/5 shadow-xs">
            {heroSlides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentSlide(i)}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  currentSlide === i ? 'w-6 h-2 bg-[#0A5C36]' : 'w-2 h-2 bg-zinc-300 hover:bg-zinc-400'
                }`}
                aria-label={`Chuyển tới slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* 2. FIVE VALUE PROPOSITION BADGES (Frosted Dark Glass Trust Bar) */}
      <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/15 shadow-lg py-3.5 px-4 sm:px-6 text-white">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 lg:gap-4 divide-y lg:divide-y-0 lg:divide-x divide-white/12">
          {/* 1. Sản phẩm chính hãng */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:first:pl-0 lg:pl-3">
            <div className="w-9 h-9 rounded-xl bg-white/12 border border-white/15 text-emerald-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-white">Sản phẩm chính hãng</div>
              <div className="text-[10px] text-white/65">Đa dạng, chất lượng, rõ nguồn gốc</div>
            </div>
          </div>

          {/* 2. Giao hàng nhanh */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:pl-3">
            <div className="w-9 h-9 rounded-xl bg-white/12 border border-white/15 text-emerald-300 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-white">Giao hàng nhanh</div>
              <div className="text-[10px] text-white/65">Toàn quốc, nhiều lựa chọn</div>
            </div>
          </div>

          {/* 3. Đổi trả dễ dàng */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:pl-3">
            <div className="w-9 h-9 rounded-xl bg-white/12 border border-white/15 text-emerald-300 flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-white">Đổi trả dễ dàng</div>
              <div className="text-[10px] text-white/65">Trong 7 ngày</div>
            </div>
          </div>

          {/* 4. Thanh toán an toàn */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:pl-3">
            <div className="w-9 h-9 rounded-xl bg-white/12 border border-white/15 text-emerald-300 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-white">Thanh toán an toàn</div>
              <div className="text-[10px] text-white/65">Nhiều phương thức</div>
            </div>
          </div>

          {/* 5. Ưu đãi mỗi ngày */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:pl-3">
            <div className="w-9 h-9 rounded-xl bg-white/12 border border-white/15 text-emerald-300 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-white">Ưu đãi mỗi ngày</div>
              <div className="text-[10px] text-white/65">Giảm giá, combo hấp dẫn</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. SIX QUICK CATEGORY GLASS CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Sách mới', cat: 'books', img: '/assets/hero/cat_books.png' },
          { label: 'Bút viết', cat: 'pens', img: '/assets/hero/cat_pens.png' },
          { label: 'Sổ tay', cat: 'stationery', img: '/assets/hero/cat_notebook.png' },
          { label: 'Dụng cụ học tập', cat: 'tools', img: '/assets/hero/cat_organizer.png' },
          { label: 'Văn phòng phẩm', cat: 'stationery', img: '/assets/hero/cat_files.png' },
          { label: 'Quà tặng', cat: 'gift', img: '/assets/hero/cat_gift.png' },
        ].map((item, idx) => (
          <motion.button
            key={idx}
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onCategoryClick?.(item.cat)}
            className="p-2.5 sm:p-3 rounded-2xl bg-white/10 hover:bg-white/18 backdrop-blur-xl border border-white/15 hover:border-white/30 transition-all shadow-md flex items-center justify-between group cursor-pointer"
          >
            <div className="w-11 h-11 rounded-xl bg-white/15 p-1 flex items-center justify-center shrink-0 border border-white/15 overflow-hidden">
              <img src={item.img} alt={item.label} className="w-full h-full object-contain group-hover:scale-110 transition-transform" />
            </div>
            <div className="flex items-center gap-1 font-bold text-xs text-white group-hover:text-amber-200 transition-colors pr-1">
              <span>{item.label}</span>
              <ChevronRight className="w-3.5 h-3.5 text-white/60 group-hover:text-amber-200 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </motion.button>
        ))}
      </div>

      {/* 4. BEST SELLERS SECTION ("🔥 Sản phẩm bán chạy") */}
      <div className="pt-2 space-y-3">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight flex items-center gap-1.5">
              <Flame className="w-5 h-5 text-amber-400 fill-current" />
              <span>Sản phẩm bán chạy</span>
            </h2>
            <span className="text-xs text-white/65 hidden sm:inline font-normal">
              Những sản phẩm được khách hàng yêu thích nhất tại Net108Khai Mall
            </span>
          </div>

          <button
            type="button"
            onClick={onViewAllBestSellers}
            className="text-xs font-bold text-emerald-300 hover:text-amber-200 flex items-center gap-0.5 transition-colors cursor-pointer"
          >
            <span>Xem tất cả</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Product Cards Row (5 Glass Items) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-3.5">
          {bestSellers.map((prod) => {
            const isFav = wishlist[prod.id];
            return (
              <div
                key={prod.id}
                className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/15 hover:bg-white/15 hover:border-white/30 shadow-lg transition-all duration-200 p-2.5 flex items-stretch gap-2.5 group relative select-none text-white"
              >
                {/* Left: Product Image Thumbnail with rounded corners */}
                <div className="relative w-24 h-24 sm:w-26 sm:h-26 shrink-0 rounded-xl overflow-hidden bg-black/25 flex items-center justify-center border border-white/10">
                  <img
                    src={prod.image}
                    alt={prod.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                </div>

                {/* Right: Info & Actions */}
                <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                  <div>
                    {/* Header: Title and Heart */}
                    <div className="flex items-start justify-between gap-1">
                      <h3
                        className="text-[11px] sm:text-xs font-semibold text-white group-hover:text-amber-200 transition-colors line-clamp-2 leading-tight"
                        title={prod.title}
                      >
                        {prod.displayTitle}
                      </h3>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(prod.id)}
                        className="text-white/50 hover:text-rose-400 shrink-0 p-0.5 transition-colors cursor-pointer"
                        aria-label="Yêu thích"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 transition-colors ${
                            isFav ? 'text-rose-400 fill-current' : 'text-white/50'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Rating & Sales */}
                    <div className="flex items-center gap-1 text-[10px] text-white/65 pt-0.5">
                      <Star className="w-2.5 h-2.5 text-amber-400 fill-current" />
                      <span className="font-bold text-white">{prod.rating}</span>
                      <span>({prod.reviewCount})</span>
                    </div>
                  </div>

                  <div>
                    {/* Price Row */}
                    <div className="flex items-baseline gap-1 flex-wrap pt-0.5">
                      <span className="text-xs sm:text-[13px] font-black text-emerald-300 font-mono leading-none">
                        {prod.priceVnd.toLocaleString()}đ
                      </span>
                      {prod.originalPriceVnd > 0 && (
                        <span className="text-[9px] text-white/45 line-through">
                          {prod.originalPriceVnd.toLocaleString()}đ
                        </span>
                      )}
                      {prod.discountPercent > 0 && (
                        <span className="text-[8px] font-bold text-amber-300 bg-amber-400/20 px-1 py-0.2 rounded">
                          -{prod.discountPercent}%
                        </span>
                      )}
                    </div>

                    {/* Add To Cart Button (Frosted Glass Pill) */}
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                      onClick={() =>
                        onAddToCart?.({
                          name: prod.title,
                          priceVnd: prod.priceVnd,
                          imageUrl: prod.image,
                          sku: prod.sku,
                        })
                      }
                      className="w-full py-1.5 px-2 rounded-full border border-white/25 bg-white/15 hover:bg-white/25 text-white font-bold text-[10px] sm:text-[11px] backdrop-blur-md transition-colors flex items-center justify-center gap-1 mt-1.5 cursor-pointer"
                    >
                      <ShoppingCart className="w-3 h-3" />
                      <span>Thêm vào giỏ</span>
                    </motion.button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
