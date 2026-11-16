import React, { useState, useEffect, useRef } from 'react';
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
  Sparkles,
} from 'lucide-react';

interface MallHeroShowcaseProps {
  showBanner?: boolean;
  onAddToCart?: (item: { name: string; priceVnd: number; imageUrl: string; sku: string }) => void;
  onExploreClick?: () => void;
  onCategoryClick?: (category: string) => void;
  onViewAllBestSellers?: () => void;
}

/**
 * 3D Interactive Tilt Card Component
 * Provides smooth, realistic 3D perspective tilt, specular light sheen, and multi-layered depth.
 */
interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  scale?: number;
  onClick?: () => void;
}

const Tilt3DCard: React.FC<Tilt3DCardProps> = ({
  children,
  className = '',
  maxTilt = 8,
  scale = 1.02,
  onClick,
}) => {
  const [tilt, setTilt] = useState({ x: 0, y: 0, glareX: 50, glareY: 50, isHovered: false });
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const normX = (x / rect.width) * 2 - 1; // -1 to 1
    const normY = (y / rect.height) * 2 - 1; // -1 to 1
    setTilt({
      x: -normY * maxTilt,
      y: normX * maxTilt,
      glareX: (x / rect.width) * 100,
      glareY: (y / rect.height) * 100,
      isHovered: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0, glareX: 50, glareY: 50, isHovered: false });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{ perspective: 1000 }}
      className="relative h-full"
    >
      <div
        style={{
          transform: tilt.isHovered
            ? `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale3d(${scale}, ${scale}, ${scale})`
            : 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
          transformStyle: 'preserve-3d',
          transition: tilt.isHovered ? 'transform 0.08s ease-out' : 'transform 0.45s cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
        className={className}
      >
        {children}
        {/* Dynamic Specular Glare */}
        {tilt.isHovered && (
          <div
            className="absolute inset-0 rounded-[inherit] pointer-events-none z-30 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255, 255, 255, 0.25) 0%, transparent 65%)`,
            }}
          />
        )}
      </div>
    </div>
  );
};

export const MallHeroShowcase: React.FC<MallHeroShowcaseProps> = ({
  showBanner = true,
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

  // 3D Hero Banner Tilt State
  const [heroTilt, setHeroTilt] = useState({ x: 0, y: 0, glareX: 50, glareY: 50, isHovered: false });
  const heroRef = useRef<HTMLDivElement>(null);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const normX = (x / rect.width) * 2 - 1;
    const normY = (y / rect.height) * 2 - 1;
    setHeroTilt({
      x: -normY * 4.5, // Subtle max tilt 4.5 deg for large banner
      y: normX * 4.5,
      glareX: (x / rect.width) * 100,
      glareY: (y / rect.height) * 100,
      isHovered: true,
    });
  };

  const handleHeroMouseLeave = () => {
    setHeroTilt({ x: 0, y: 0, glareX: 50, glareY: 50, isHovered: false });
    setIsHovered(false);
  };

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // 3 Hero banner slides (Horizontal Carousel)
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

  // Auto-slide every 6 seconds unless hovered
  useEffect(() => {
    if (isHovered) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isHovered, heroSlides.length]);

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

  // Best seller products matching the user's mockup exactly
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
      {/* 1. MAIN HERO BANNER (With Real-Time 3D Perspective Tilt & Multi-Layer Depth) */}
      {showBanner && (
        <div
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={handleHeroMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          style={{ perspective: 1200 }}
          className="relative select-none"
        >
          <div
            style={{
              transform: heroTilt.isHovered
                ? `rotateX(${heroTilt.x}deg) rotateY(${heroTilt.y}deg) scale3d(1.008, 1.008, 1.008)`
                : 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
              transformStyle: 'preserve-3d',
              transition: heroTilt.isHovered
                ? 'transform 0.08s ease-out'
                : 'transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)',
            }}
            className="relative rounded-3xl overflow-hidden border border-[#0A5C36]/12 shadow-[0_12px_36px_-8px_rgba(10,92,54,0.08)] min-h-[300px] sm:min-h-[340px]"
          >
            {/* Dynamic Specular Light Glare following cursor */}
            {heroTilt.isHovered && (
              <div
                className="absolute inset-0 pointer-events-none z-30 transition-opacity duration-300"
                style={{
                  background: `radial-gradient(circle at ${heroTilt.glareX}% ${heroTilt.glareY}%, rgba(255, 255, 255, 0.3) 0%, transparent 60%)`,
                }}
              />
            )}

            {/* Floating 3D Badge: "Trải Nghiệm 3D Net108Khai" */}
            <div
              style={{
                transform: 'translateZ(45px)',
                transformStyle: 'preserve-3d',
              }}
              className="absolute top-4 right-4 z-25 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 backdrop-blur-md border border-[#0A5C36]/20 shadow-sm text-[11px] font-bold text-[#0A5C36]"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" style={{ animationDuration: '6s' }} />
              <span>Tương tác 3D Parallax</span>
            </div>

            {/* Horizontal Sliding Track */}
            <div
              className="flex w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {heroSlides.map((slide, idx) => (
                <div
                  key={slide.id}
                  className={`w-full shrink-0 min-h-[300px] sm:min-h-[340px] ${slide.bgClass} relative flex items-center`}
                >
                  {/* Mobile Gradient Protection */}
                  <div className="absolute inset-0 bg-gradient-to-r from-inherit via-inherit/90 to-transparent z-5 lg:hidden pointer-events-none" />

                  {/* Left Content Area (With 3D translateZ layered depth) */}
                  <div
                    style={{
                      transform: 'translateZ(35px)',
                      transformStyle: 'preserve-3d',
                    }}
                    className="relative z-10 w-full lg:w-[52%] p-6 sm:p-10 lg:pl-12 flex flex-col justify-center space-y-3.5 select-none"
                  >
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

                    {/* CTA Button (With 3D pop depth translateZ 55px) */}
                    <div
                      style={{
                        transform: 'translateZ(55px)',
                        transformStyle: 'preserve-3d',
                      }}
                      className="pt-2"
                    >
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                        onClick={slide.ctaAction}
                        className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#EA580C] hover:bg-[#D44A00] text-white font-bold text-sm tracking-wide shadow-lg shadow-[#EA580C]/30 hover:shadow-xl hover:shadow-[#EA580C]/40 transition-all cursor-pointer"
                      >
                        <span>{slide.ctaText}</span>
                        <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                      </motion.button>
                    </div>
                  </div>

                  {/* Right Setup Photograph (Layered 3D Depth) */}
                  <div
                    style={{
                      transform: 'translateZ(20px)',
                      transformStyle: 'preserve-3d',
                    }}
                    className="absolute right-0 top-0 bottom-0 w-full lg:w-[60%] h-full pointer-events-none overflow-hidden flex items-center justify-end"
                  >
                    <img
                      src={slide.image}
                      alt={slide.titlePrefix}
                      className="h-full w-full object-cover object-center lg:object-right select-none opacity-90 lg:opacity-100 transition-transform duration-700 hover:scale-105"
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
              className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-zinc-700 hover:text-black shadow-lg flex items-center justify-center transition-transform hover:scale-110 active:scale-90 border border-black/8 cursor-pointer"
              aria-label="Slide trước"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentSlide((s) => (s < heroSlides.length - 1 ? s + 1 : 0))}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-zinc-700 hover:text-black shadow-lg flex items-center justify-center transition-transform hover:scale-110 active:scale-90 border border-black/8 cursor-pointer"
              aria-label="Slide tiếp theo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Slider Pagination Dots (Clickable & Active Pill animation) */}
            <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-white/85 backdrop-blur-md px-3 py-1.5 rounded-full border border-black/8 shadow-sm">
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
        </div>
      )}

      {/* 2. FIVE VALUE PROPOSITION BADGES (Trust Bar Directly Under Hero Banner) */}
      <div className="bg-white rounded-2xl border border-[#0A5C36]/10 shadow-[0_2px_14px_-4px_rgba(10,92,54,0.06)] py-3.5 px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 lg:gap-4 divide-y lg:divide-y-0 lg:divide-x divide-zinc-100">
          {/* 1. Sản phẩm chính hãng */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:first:pl-0 lg:pl-3 group cursor-pointer hover:bg-emerald-50/40 p-1.5 rounded-xl transition-colors">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#0A5C36] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:bg-[#0A5C36] group-hover:text-white transition-all shadow-2xs">
              <ShieldCheck className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-[#141414] group-hover:text-[#0A5C36] transition-colors">Sản phẩm chính hãng</div>
              <div className="text-[10px] text-[#6D6A63]">Đa dạng, chất lượng, rõ nguồn gốc</div>
            </div>
          </div>

          {/* 2. Giao hàng nhanh */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:pl-3 group cursor-pointer hover:bg-emerald-50/40 p-1.5 rounded-xl transition-colors">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#0A5C36] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:bg-[#0A5C36] group-hover:text-white transition-all shadow-2xs">
              <Truck className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-[#141414] group-hover:text-[#0A5C36] transition-colors">Giao hàng nhanh</div>
              <div className="text-[10px] text-[#6D6A63]">Toàn quốc, nhiều lựa chọn</div>
            </div>
          </div>

          {/* 3. Đổi trả dễ dàng */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:pl-3 group cursor-pointer hover:bg-emerald-50/40 p-1.5 rounded-xl transition-colors">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#0A5C36] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:bg-[#0A5C36] group-hover:text-white transition-all shadow-2xs">
              <RotateCcw className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-[#141414] group-hover:text-[#0A5C36] transition-colors">Đổi trả dễ dàng</div>
              <div className="text-[10px] text-[#6D6A63]">Trong 7 ngày</div>
            </div>
          </div>

          {/* 4. Thanh toán an toàn */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:pl-3 group cursor-pointer hover:bg-emerald-50/40 p-1.5 rounded-xl transition-colors">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#0A5C36] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:bg-[#0A5C36] group-hover:text-white transition-all shadow-2xs">
              <CreditCard className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-[#141414] group-hover:text-[#0A5C36] transition-colors">Thanh toán an toàn</div>
              <div className="text-[10px] text-[#6D6A63]">Nhiều phương thức</div>
            </div>
          </div>

          {/* 5. Ưu đãi mỗi ngày */}
          <div className="flex items-center gap-3 pt-2 lg:pt-0 lg:pl-3 group cursor-pointer hover:bg-emerald-50/40 p-1.5 rounded-xl transition-colors">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#0A5C36] flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:bg-[#0A5C36] group-hover:text-white transition-all shadow-2xs">
              <Gift className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div className="text-left leading-snug">
              <div className="text-xs font-bold text-[#141414] group-hover:text-[#0A5C36] transition-colors">Ưu đãi mỗi ngày</div>
              <div className="text-[10px] text-[#6D6A63]">Giảm giá, combo hấp dẫn</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. SIX QUICK CATEGORY CAROUSEL CARDS (With 3D Tilt & Icon Pop) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Sách mới', cat: 'books', img: '/assets/hero/cat_books.png' },
          { label: 'Bút viết', cat: 'pens', img: '/assets/hero/cat_pens.png' },
          { label: 'Sổ tay', cat: 'stationery', img: '/assets/hero/cat_notebook.png' },
          { label: 'Dụng cụ học tập', cat: 'tools', img: '/assets/hero/cat_organizer.png' },
          { label: 'Văn phòng phẩm', cat: 'stationery', img: '/assets/hero/cat_files.png' },
          { label: 'Quà tặng', cat: 'gift', img: '/assets/hero/cat_gift.png' },
        ].map((item, idx) => (
          <Tilt3DCard
            key={idx}
            maxTilt={10}
            scale={1.03}
            onClick={() => onCategoryClick?.(item.cat)}
            className="p-2.5 sm:p-3 rounded-2xl bg-[#FAF8F3] hover:bg-white border border-[#0A5C36]/12 hover:border-[#0A5C36]/40 transition-all shadow-xs hover:shadow-lg flex items-center justify-between group cursor-pointer h-full"
          >
            <div
              style={{ transform: 'translateZ(25px)' }}
              className="w-12 h-12 rounded-xl bg-white/90 p-1 flex items-center justify-center shrink-0 border border-black/5 shadow-2xs overflow-hidden"
            >
              <img
                src={item.img}
                alt={item.label}
                className="w-full h-full object-contain group-hover:scale-115 transition-transform duration-300"
              />
            </div>
            <div
              style={{ transform: 'translateZ(15px)' }}
              className="flex items-center gap-1 font-bold text-xs text-[#141414] group-hover:text-[#0A5C36] transition-colors pr-1"
            >
              <span>{item.label}</span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-[#0A5C36] group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Tilt3DCard>
        ))}
      </div>

      {/* 4. BEST SELLERS SECTION ("🔥 Sản phẩm bán chạy" - Vertical Cards with 3D Tilt) */}
      <div className="pt-2 space-y-3">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <h2 className="text-lg sm:text-xl font-bold text-[#141414] tracking-tight flex items-center gap-1.5">
              <Flame className="w-5 h-5 text-[#EA580C] fill-current" />
              <span>Sản phẩm bán chạy</span>
            </h2>
            <span className="text-xs text-[#6D6A63] hidden sm:inline font-normal">
              Những sản phẩm được khách hàng yêu thích nhất tại Net108Khai Mall
            </span>
          </div>

          <button
            type="button"
            onClick={onViewAllBestSellers}
            className="text-xs font-bold text-[#0A5C36] hover:text-[#074327] hover:underline flex items-center gap-0.5 transition-colors cursor-pointer"
          >
            <span>Xem tất cả</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Product Cards Row (5 Vertical Items matching mockup exactly with 3D Perspective Tilt) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
          {bestSellers.map((prod) => {
            const isFav = wishlist[prod.id];
            return (
              <Tilt3DCard
                key={prod.id}
                maxTilt={8}
                scale={1.03}
                className="bg-white rounded-2xl border border-black/8 hover:border-[#0A5C36]/35 shadow-xs hover:shadow-xl transition-all duration-300 p-2.5 flex flex-col justify-between group relative select-none cursor-pointer h-full"
              >
                {/* Top: Product Image Box with Badges */}
                <div
                  style={{ transform: 'translateZ(20px)' }}
                  className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#FAF8F5] mb-2 flex items-center justify-center border border-black/4"
                >
                  {/* Wishlist Heart Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(prod.id);
                    }}
                    style={{ transform: 'translateZ(30px)' }}
                    className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-white/85 backdrop-blur-xs flex items-center justify-center text-zinc-400 hover:text-red-500 shadow-2xs hover:scale-110 active:scale-95 transition-all cursor-pointer border border-black/5"
                    aria-label="Yêu thích"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 transition-colors ${
                        isFav ? 'text-red-500 fill-current' : 'text-zinc-400'
                      }`}
                    />
                  </button>

                  {/* Main Product Image */}
                  <img
                    src={prod.image}
                    alt={prod.title}
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500"
                    loading="lazy"
                  />
                </div>

                {/* Middle: Info */}
                <div
                  style={{ transform: 'translateZ(15px)' }}
                  className="flex-1 flex flex-col justify-between"
                >
                  <div>
                    {/* Title */}
                    <h3
                      className="text-xs font-semibold text-[#141414] group-hover:text-[#0A5C36] transition-colors line-clamp-2 leading-tight min-h-[32px]"
                      title={prod.title}
                    >
                      {prod.title}
                    </h3>

                    {/* Rating & Sales */}
                    <div className="flex items-center gap-1 text-[10px] text-[#6D6A63] pt-1">
                      <Star className="w-3 h-3 text-amber-500 fill-current" />
                      <span className="font-bold text-[#141414]">{prod.rating}</span>
                      <span>({prod.reviewCount})</span>
                    </div>
                  </div>

                  <div className="pt-2">
                    {/* Price Row */}
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span className="text-sm font-black text-[#EA580C] font-mono leading-none">
                        {prod.priceVnd.toLocaleString('vi-VN')}₫
                      </span>
                      {prod.originalPriceVnd > 0 && (
                        <span className="text-[10px] text-zinc-400 line-through">
                          {prod.originalPriceVnd.toLocaleString('vi-VN')}₫
                        </span>
                      )}
                      {prod.discountPercent > 0 && (
                        <span className="text-[9px] font-bold text-[#EA580C] bg-[#EA580C]/10 px-1 py-0.5 rounded">
                          -{prod.discountPercent}%
                        </span>
                      )}
                    </div>

                    {/* Add To Cart Button (Forest Green matching mockup exactly) */}
                    <div
                      style={{ transform: 'translateZ(25px)' }}
                      className="mt-2.5"
                    >
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddToCart?.({
                            name: prod.title,
                            priceVnd: prod.priceVnd,
                            imageUrl: prod.image,
                            sku: prod.sku,
                          });
                        }}
                        className="w-full py-2 px-3 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Thêm vào giỏ</span>
                      </motion.button>
                    </div>
                  </div>
                </div>
              </Tilt3DCard>
            );
          })}
        </div>
      </div>
    </div>
  );
};
