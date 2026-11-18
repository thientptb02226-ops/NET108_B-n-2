import React, { useState, useRef } from 'react';
import {
  Search,
  Bell,
  ChevronDown,
  BookOpen,
  Bookmark,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Star,
  Home,
  Download,
  User,
  Settings,
  Rotate3D,
  ShoppingBag,
  Sparkles,
  ArrowLeft,
  X,
  Check,
  RefreshCw,
} from 'lucide-react';
import type { Product, Variant } from '../../types';
import { formatVnd } from '../../api';

export interface BookShowcaseItem {
  id: string;
  title: string;
  author: string;
  genre: 'Fiction' | 'Non-fiction' | 'Mystery' | 'Sci-Fi' | 'Fantasy';
  genreLabel: string;
  tags: string[];
  rating: number;
  priceVnd: number;
  cover: string;
  spineColor: string;
  backColor: string;
  synopsis: string;
  progress?: number;
  sku: string;
}

const SHOWCASE_BOOKS: BookShowcaseItem[] = [
  {
    id: 'bk-starless',
    title: 'The Starless Archive',
    author: 'Elian Voss',
    genre: 'Mystery',
    genreLabel: 'Dark Fantasy',
    tags: ["Editor's Pick", 'Dark Fantasy', 'Mystery'],
    rating: 4.9,
    priceVnd: 219000,
    cover: '/assets/catalog_mockups/cat_doi_gio_hu.jpg',
    spineColor: '#151922',
    backColor: '#10131a',
    synopsis:
      'Beneath a drowned city, a disgraced archivist discovers a library that remembers every future erased from the stars. Ấn본 bìa cứng dập nhũ bạc đặc biệt.',
    sku: 'BK-STAR-01',
  },
  {
    id: 'bk-dune',
    title: 'Dune — Xứ Cát',
    author: 'Frank Herbert',
    genre: 'Sci-Fi',
    genreLabel: 'Sci-Fi',
    tags: ['Bestseller', 'Sci-Fi', 'Classic'],
    rating: 4.6,
    priceVnd: 189000,
    cover: '/assets/catalog_mockups/cat_nha_gia_kim.jpg',
    spineColor: '#3d2314',
    backColor: '#2b180d',
    synopsis:
      'Thiên sử thi khoa học viễn tưởng vĩ đại về hành tinh cát Arrakis, cuộc chiến quyền lực, tôn giáo và sinh thái học.',
    sku: 'BK-DUNE-02',
  },
  {
    id: 'bk-hobbit',
    title: 'The Hobbit',
    author: 'J.R.R. Tolkien',
    genre: 'Fantasy',
    genreLabel: 'Fantasy',
    tags: ['Fantasy', 'Adventure', 'Classic'],
    rating: 4.8,
    priceVnd: 175000,
    cover: '/assets/catalog_mockups/cat_song.jpg',
    spineColor: '#132a1e',
    backColor: '#0e2017',
    synopsis:
      'Cuộc hành trình bất ngờ của chàng Hobbit Bilbo Baggins băng qua vùng đất Trung Địa huyền thoại để giành lại kho báu từ rồng Smaug.',
    sku: 'BK-HOB-03',
  },
  {
    id: 'bk-silent',
    title: 'The Silent Patient',
    author: 'Alex Michaelides',
    genre: 'Mystery',
    genreLabel: 'Mystery',
    tags: ['Mystery', 'Thriller', 'Psychological'],
    rating: 4.3,
    priceVnd: 149000,
    cover: '/assets/catalog_mockups/cat_tat_den.jpg',
    spineColor: '#2c2c30',
    backColor: '#1f1f23',
    synopsis:
      'Alicia Berenson, một nữ họa sĩ nổi tiếng đột ngột giữ im lặng tuyệt đối sau biến cố chấn động. Một nhà trị liệu tâm lý quyết tâm tìm ra sự thật.',
    sku: 'BK-SIL-04',
  },
  {
    id: 'bk-chemistry',
    title: 'Lessons in Chemistry',
    author: 'Bonnie Garmus',
    genre: 'Fiction',
    genreLabel: 'Fiction',
    tags: ['Fiction', 'Bestseller', 'Wit'],
    rating: 4.3,
    priceVnd: 159000,
    cover: '/assets/catalog_mockups/cat_buoc_cham_lai.jpg',
    spineColor: '#8c3b2b',
    backColor: '#6e2c1f',
    synopsis:
      'Câu chuyện thông minh, hài hước và đầy cảm hứng về nữ nhà hóa học Elizabeth Zott trong thập niên 1960.',
    sku: 'BK-CHEM-05',
  },
  {
    id: 'bk-thief',
    title: 'The Book Thief',
    author: 'Markus Zusak',
    genre: 'Fiction',
    genreLabel: 'Fiction',
    tags: ['Fiction', 'Historical', 'Emotional'],
    rating: 4.6,
    priceVnd: 165000,
    cover: '/assets/catalog_mockups/cat_tuoi_tho_du_doi.jpg',
    spineColor: '#231c16',
    backColor: '#1a1510',
    synopsis:
      'Kẻ trộm sách — Câu chuyện xúc động về cô bé Liesel và sức mạnh cứu rỗi của ngôn từ cùng những cuốn sách.',
    sku: 'BK-THF-06',
  },
  {
    id: 'bk-fourth-wing',
    title: 'Ngày Xưa Có Một Chuyện Tình',
    author: 'Nguyễn Nhật Ánh',
    genre: 'Fiction',
    genreLabel: 'Văn học Việt Nam',
    tags: ['Văn học', 'Bản đặc biệt', 'Có đọc thử'],
    rating: 4.9,
    priceVnd: 135000,
    cover: '/assets/catalog_mockups/cat_ngay_xua.jpg',
    spineColor: '#264733',
    backColor: '#1b3324',
    synopsis:
      'Tác phẩm văn học trong trẻo, sâu lắng của Nguyễn Nhật Ánh về tình bạn, tình yêu và sự trưởng thành của Vinh, Phúc và Miền.',
    progress: 50,
    sku: 'BK-VN-01',
  },
  {
    id: 'bk-iron-flame',
    title: 'Dế Mèn Phiêu Lưu Ký',
    author: 'Tô Hoài',
    genre: 'Fantasy',
    genreLabel: 'Thiếu nhi kinh điển',
    tags: ['Kinh điển', 'Minh họa màu'],
    rating: 4.9,
    priceVnd: 149000,
    cover: '/assets/catalog_mockups/cat_de_men.jpg',
    spineColor: '#6b4c1b',
    backColor: '#4f3813',
    synopsis:
      'Hành trình phiêu lưu kỳ thú của chú Dế Mèn qua thế giới loài vật đầy màu sắc cùng bài học về tình huynh đệ và hòa bình.',
    progress: 32,
    sku: 'BK-VN-02',
  },
  {
    id: 'bk-atomic',
    title: 'Atomic Habits — Thói Quen Nguyên Tử',
    author: 'James Clear',
    genre: 'Non-fiction',
    genreLabel: 'Kỹ năng & Tư duy',
    tags: ['Non-fiction', 'Self-help', 'Top 1'],
    rating: 5.0,
    priceVnd: 169000,
    cover: '/assets/hero/p_atomic.jpg',
    spineColor: '#213a2c',
    backColor: '#17291f',
    synopsis:
      'Thay đổi tí hon, hiệu quả bất ngờ: Phương pháp xây dựng thói quen tốt và loại bỏ thói quen xấu được chứng minh bằng khoa học.',
    progress: 71,
    sku: 'BK-NF-01',
  },
];

interface BooksSectionViewProps {
  onBackToGateway: () => void;
  onSwitchCategory: (slug: 'fashion' | 'books' | 'tools' | 'stationery' | 'all') => void;
  onAddToCart: (variant: Variant, quantity: number, product?: Product) => void;
  onOpenCart: () => void;
  cartCount: number;
}

export const BooksSectionView: React.FC<BooksSectionViewProps> = ({
  onBackToGateway,
  onSwitchCategory,
  onAddToCart,
  onOpenCart,
  cartCount,
}) => {
  // 2 main sub-modes of the Books page:
  // 1. 'buy' -> Glassmorphism Book Storefront matching the user's uploaded image + 360° 3D Book Rotation on click
  // 2. 'read3d' -> Online 3D Book Reading Shelf (/sach3d/index.html)
  const [bookSubMode, setBookSubMode] = useState<'buy' | 'read3d'>('buy');
  const [activeGenreTab, setActiveGenreTab] = useState<'Discover' | 'Fiction' | 'Non-fiction' | 'Mystery'>('Discover');
  const [searchQuery, setSearchQuery] = useState('');
  const [heroIndex, setHeroIndex] = useState(0);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [inspectingBook, setInspectingBook] = useState<BookShowcaseItem | null>(null);

  // 360° Rotation state inside the Inspector Modal
  const [rotY, setRotY] = useState(-28);
  const [rotX, setRotX] = useState(10);
  const [isDragging360, setIsDragging360] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [coverType, setCoverType] = useState<'hardcover' | 'paperback'>('hardcover');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ry: number; rx: number }>({
    x: 0,
    y: 0,
    ry: -28,
    rx: 10,
  });

  // Auto-spin effect when toggled
  React.useEffect(() => {
    if (!inspectingBook || !autoSpin || isDragging360) return;
    let raf = 0;
    const loop = () => {
      setRotY((prev) => (prev + 0.8) % 360);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [inspectingBook, autoSpin, isDragging360]);

  const openBook360 = (book: BookShowcaseItem) => {
    setInspectingBook(book);
    setRotY(-28);
    setRotX(10);
    setAutoSpin(false);
    setAddedFeedback(false);
  };

  const handlePointerDown360 = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging360(true);
    setAutoSpin(false);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      ry: rotY,
      rx: rotX,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove360 = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging360) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setRotY(dragStartRef.current.ry + dx * 0.85);
    setRotX(Math.max(-45, Math.min(45, dragStartRef.current.rx - dy * 0.45)));
  };

  const handlePointerUp360 = () => {
    setIsDragging360(false);
  };

  const handleBuyInspectedBook = () => {
    if (!inspectingBook) return;
    const finalPrice =
      coverType === 'hardcover' ? inspectingBook.priceVnd : Math.max(79000, inspectingBook.priceVnd - 35000);
    const variant: Variant = {
      id: `${inspectingBook.id}-${coverType}`,
      sku: `${inspectingBook.sku}-${coverType === 'hardcover' ? 'HC' : 'PB'}`,
      name: `${inspectingBook.title} (${coverType === 'hardcover' ? 'Bìa cứng' : 'Bìa mềm'})`,
      priceVnd: finalPrice,
      stock: 80,
    };
    const prod: Product = {
      id: inspectingBook.id,
      name: inspectingBook.title,
      description: inspectingBook.synopsis,
      currency: 'VND',
      category: 'books',
      imageUrl: inspectingBook.cover,
      variants: [variant],
    };
    onAddToCart(variant, 1, prod);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const heroCandidates = [SHOWCASE_BOOKS[0], SHOWCASE_BOOKS[1], SHOWCASE_BOOKS[2], SHOWCASE_BOOKS[6]];
  const currentHero = heroCandidates[heroIndex % heroCandidates.length];

  const filteredBooks = SHOWCASE_BOOKS.filter((b) => {
    const matchTab =
      activeGenreTab === 'Discover' ||
      b.genre === activeGenreTab ||
      (activeGenreTab === 'Mystery' && (b.genre === 'Mystery' || b.genre === 'Fantasy' || b.genre === 'Sci-Fi'));
    const matchQ =
      !searchQuery.trim() ||
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.author.toLowerCase().includes(searchQuery.toLowerCase());
    return matchTab && matchQ;
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#1b1916] text-white font-sans select-none">
      {/* Top Bar: 2 Big Mode Switcher Buttons (1. Đọc sách online sach3d | 2. Mua sách & Xoay 360°) + 5 Category Navigation */}
      <header className="sticky top-0 z-40 bg-[#0A3824] border-b border-white/15 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToGateway}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Chọn danh mục</span>
          </button>

          {/* Quick jump to other categories */}
          <div className="hidden xl:flex items-center gap-1 text-xs">
            <button onClick={() => onSwitchCategory('fashion')} className="px-2.5 py-1 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer">1. Quần áo</button>
            <span className="px-2.5 py-1 rounded-lg bg-white/20 text-white font-bold">2. Sách</span>
            <button onClick={() => onSwitchCategory('tools')} className="px-2.5 py-1 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer">3. Đồ dùng học tập</button>
            <button onClick={() => onSwitchCategory('stationery')} className="px-2.5 py-1 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer">4. Văn phòng phẩm</button>
            <button onClick={() => onSwitchCategory('all')} className="px-2.5 py-1 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer">5. Tất cả</button>
          </div>
        </div>

        {/* THE 2 DISTINCT BOOK MODES REQUESTED BY USER */}
        <div className="flex items-center gap-2 rounded-2xl bg-black/30 p-1 border border-white/15">
          <button
            type="button"
            onClick={() => setBookSubMode('buy')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              bookSubMode === 'buy'
                ? 'bg-white text-[#0A3824] shadow-md'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Rotate3D className="w-4 h-4" />
            <span>2. Mua sách &amp; Xoay 360°</span>
          </button>

          <button
            type="button"
            onClick={() => setBookSubMode('read3d')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-1.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              bookSubMode === 'read3d'
                ? 'bg-amber-400 text-[#14291D] shadow-md'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>1. Đọc sách online (Kệ sách 3D · sach3d)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenCart}
          className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4 text-amber-300" />
          <span>Giỏ hàng ({cartCount})</span>
        </button>
      </header>

      {/* ===================================================================== */}
      {/* MODE 1: ĐỌC SÁCH ONLINE -> TRANG SÁCH 3D FILE "sach3d"                */}
      {/* ===================================================================== */}
      {bookSubMode === 'read3d' ? (
        <div className="relative flex-1 w-full min-h-[calc(100vh-56px)] bg-[#0c1811]">
          <iframe
            src="/sach3d/index.html"
            title="Không gian đọc sách 3D (sach3d)"
            className="w-full h-[calc(100vh-56px)] border-0"
          />
        </div>
      ) : (
        /* ===================================================================== */
        /* MODE 2: MUA SÁCH (GIAO DIỆN GLASSMORPHISM GIỐNG HỆT ẢNH GỬI + XOAY 360) */
        /* ===================================================================== */
        <div className="relative flex-1 flex items-center justify-center p-3 sm:p-6 lg:p-8 overflow-x-hidden">
          {/* Warm Cozy Room with Bookshelves & Indoor Plant Background */}
          <div
            className="fixed inset-0 bg-cover bg-center scale-105 pointer-events-none"
            style={{
              backgroundImage: 'url("/assets/hero/net108-reading-nook-v2.png")',
              filter: 'blur(16px) brightness(0.78) saturate(1.1)',
            }}
          />
          <div className="fixed inset-0 bg-gradient-to-br from-[#2a231c]/55 via-[#1c1814]/45 to-[#17130f]/70 pointer-events-none" />

          {/* Outer Container with Left Floating Glass Dock + Main Frosted Glass Window */}
          <div className="relative z-10 w-full max-w-[1360px] flex items-center gap-4">
            {/* Left Floating Glass Icon Dock (Matching reference image) */}
            <aside className="hidden lg:flex flex-col items-center gap-3 rounded-full border border-white/25 bg-white/15 backdrop-blur-2xl p-2.5 shadow-2xl">
              <button
                type="button"
                onClick={() => setActiveGenreTab('Discover')}
                className="w-10 h-10 rounded-full bg-white/30 text-white grid place-items-center shadow-inner cursor-pointer"
                title="Khám phá"
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openBook360(currentHero)}
                className="w-10 h-10 rounded-full hover:bg-white/20 text-white/80 hover:text-white grid place-items-center transition-colors cursor-pointer"
                title="Xoay sách 360°"
              >
                <Rotate3D className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setBookSubMode('read3d')}
                className="w-10 h-10 rounded-full hover:bg-white/20 text-white/80 hover:text-white grid place-items-center transition-colors cursor-pointer"
                title="Mở kệ sách 3D (sach3d)"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onOpenCart}
                className="w-10 h-10 rounded-full hover:bg-white/20 text-white/80 hover:text-white grid place-items-center transition-colors cursor-pointer"
                title="Giỏ hàng"
              >
                <User className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onBackToGateway}
                className="w-10 h-10 rounded-full hover:bg-white/20 text-white/80 hover:text-white grid place-items-center transition-colors cursor-pointer"
                title="Chọn danh mục"
              >
                <Settings className="w-4 h-4" />
              </button>
            </aside>

            {/* Main Translucent Glassmorphism Window Frame */}
            <div className="flex-1 rounded-[34px] border border-white/25 bg-[#5a524a]/45 backdrop-blur-2xl shadow-[0_32px_80px_-20px_rgba(0,0,0,0.65)] p-4 sm:p-6 lg:p-7">
              {/* Top Glass Navigation Row inside Window */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
                {/* Search Books Pill */}
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-white/60" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search books / Tìm sách..."
                    className="w-full h-10 rounded-full border border-white/15 bg-black/20 pl-10 pr-4 text-xs text-white placeholder-white/55 outline-none focus:border-white/40"
                  />
                </div>

                {/* Center Genre Tabs */}
                <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
                  {(['Discover', 'Fiction', 'Non-fiction', 'Mystery'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveGenreTab(tab)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                        activeGenreTab === tab
                          ? 'bg-white/20 text-white border border-white/25 shadow-sm'
                          : 'text-white/70 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setBookSubMode('read3d')}
                    className="px-4 py-2 rounded-full text-xs font-semibold text-amber-300 hover:bg-white/10 transition-all cursor-pointer"
                  >
                    Đọc sách 3D →
                  </button>
                </div>

                {/* Right Bell + User Profile Pill */}
                <div className="hidden md:flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="relative w-10 h-10 rounded-full border border-white/15 bg-white/10 grid place-items-center hover:bg-white/20 cursor-pointer"
                  >
                    <Bell className="w-4 h-4 text-white/85" />
                    <span className="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-emerald-400" />
                  </button>

                  <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 pl-1.5 pr-3.5 py-1">
                    <div className="w-7 h-7 rounded-full bg-indigo-400/80 grid place-items-center text-xs font-bold text-white">
                      N
                    </div>
                    <div className="text-left leading-tight">
                      <p className="text-xs font-semibold text-white">Net108 Reader</p>
                      <p className="text-[10px] text-white/60">@net108khai</p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-white/60 ml-1" />
                  </div>
                </div>
              </div>

              {/* Two-Column Glass Interior Grid */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
                {/* LEFT COLUMN: New Releases & Continue Reading */}
                <div className="space-y-5">
                  {/* Card 1: New Releases */}
                  <section className="rounded-3xl border border-white/15 bg-white/8 p-4 backdrop-blur-xl">
                    <div className="flex items-center justify-between mb-3.5">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-white/90">
                        <BookOpen className="w-3.5 h-3.5 text-white/75" />
                        New Releases
                      </span>
                      <span className="text-[11px] text-white/60 flex items-center gap-1">
                        Sort by: <strong className="text-white/90">Latest</strong>
                        <ChevronDown className="w-3 h-3" />
                      </span>
                    </div>

                    <div className="space-y-3">
                      {SHOWCASE_BOOKS.slice(1, 6).map((book) => (
                        <div
                          key={book.id}
                          onClick={() => openBook360(book)}
                          className="group flex items-center justify-between gap-2.5 rounded-2xl p-1.5 hover:bg-white/12 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={book.cover}
                              alt={book.title}
                              className="w-10 h-14 rounded-lg object-cover shadow-md shrink-0 group-hover:scale-105 transition-transform"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate group-hover:text-amber-200">
                                {book.title}
                              </p>
                              <p className="text-[11px] text-white/60 truncate">{book.author}</p>
                              <p className="text-[11px] font-bold text-emerald-300 mt-0.5">
                                {formatVnd(book.priceVnd)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSavedIds((prev) => ({ ...prev, [book.id]: !prev[book.id] }));
                            }}
                            className="p-1.5 text-white/60 hover:text-white cursor-pointer"
                            title="Lưu sách"
                          >
                            <Bookmark
                              className={`w-4 h-4 ${savedIds[book.id] ? 'fill-white text-white' : ''}`}
                            />
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Card 2: Continue Reading */}
                  <section className="rounded-3xl border border-white/15 bg-white/8 p-4 backdrop-blur-xl">
                    <h3 className="text-xs font-bold text-white/90 mb-3.5">Continue Reading</h3>
                    <div className="space-y-3.5">
                      {[
                        { book: SHOWCASE_BOOKS[8], pct: 50 },
                        { book: SHOWCASE_BOOKS[6], pct: 32 },
                        { book: SHOWCASE_BOOKS[7], pct: 71 },
                        { book: SHOWCASE_BOOKS[2], pct: 43 },
                      ].map(({ book, pct }) => (
                        <div
                          key={book.id}
                          onClick={() => openBook360(book)}
                          className="group flex items-center gap-3 cursor-pointer"
                        >
                          <img
                            src={book.cover}
                            alt={book.title}
                            className="w-8 h-11 rounded-md object-cover shadow-sm shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between text-xs">
                              <p className="font-semibold text-white truncate group-hover:text-amber-200">
                                {book.title}
                              </p>
                              <span className="text-[11px] text-white/70 ml-2 shrink-0">{pct}%</span>
                            </div>
                            <p className="text-[10px] text-white/55 truncate">{book.author}</p>
                            <div className="mt-1.5 h-1 w-full rounded-full bg-white/15 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-white/85"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* RIGHT COLUMN: Dark Hero Banner + "You might like" 5-Card Row */}
                <div className="space-y-6 min-w-0">
                  {/* Featured Dark Atmospheric Hero Card */}
                  <section className="relative overflow-hidden rounded-[28px] border border-white/15 bg-gradient-to-r from-[#0b0d13] via-[#131824] to-[#1a1f2c] p-6 sm:p-8 shadow-2xl min-h-[320px] flex flex-col md:flex-row items-center justify-between gap-6">
                    {/* Left Hero Info */}
                    <div className="relative z-10 max-w-md space-y-3.5">
                      <div className="flex flex-wrap gap-2">
                        {currentHero.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/85"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
                        {currentHero.title}
                      </h1>

                      <p className="text-sm font-medium text-white/80">
                        {currentHero.author} ·{' '}
                        <span className="text-amber-300 font-bold">{formatVnd(currentHero.priceVnd)}</span>
                      </p>

                      <p className="text-xs sm:text-sm text-white/65 leading-relaxed line-clamp-3">
                        {currentHero.synopsis}
                      </p>

                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openBook360(currentHero)}
                          className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-[#111] hover:bg-amber-100 transition-colors cursor-pointer shadow-lg"
                        >
                          <Rotate3D className="w-4 h-4" />
                          <span>Xem &amp; Xoay Sách 360°</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setSavedIds((prev) => ({
                              ...prev,
                              [currentHero.id]: !prev[currentHero.id],
                            }))
                          }
                          className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 hover:bg-white/20 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors cursor-pointer"
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              savedIds[currentHero.id] ? 'fill-white' : ''
                            }`}
                          />
                          <span>{savedIds[currentHero.id] ? 'Đã lưu' : 'Save'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setBookSubMode('read3d')}
                          className="w-10 h-10 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 grid place-items-center text-white cursor-pointer"
                          title="Đọc thử trên kệ sách 3D"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Right Hero 3D Standing Hardcover Book Preview (Click to open 360° Inspector) */}
                    <div className="relative z-10 flex flex-col items-center">
                      <div
                        onClick={() => openBook360(currentHero)}
                        title="Ấn vào để xoay sách 360 độ"
                        className="group cursor-pointer"
                        style={{ perspective: '1000px' }}
                      >
                        <div
                          className="relative w-44 h-64 sm:w-48 sm:h-72 transition-transform duration-500 group-hover:scale-105"
                          style={{
                            transformStyle: 'preserve-3d',
                            transform: 'rotateY(-24deg) rotateX(6deg)',
                          }}
                        >
                          {/* Book Front Cover */}
                          <div
                            className="absolute inset-0 rounded-r-md overflow-hidden shadow-[0_25px_50px_rgba(0,0,0,0.85)] border border-white/20"
                            style={{ transform: 'translateZ(18px)' }}
                          >
                            <img
                              src={currentHero.cover}
                              alt={currentHero.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-tr from-black/50 via-transparent to-white/15" />
                            <div className="absolute bottom-3 left-3 right-3 rounded-lg bg-black/65 backdrop-blur-md px-2.5 py-1.5 text-center">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1">
                                <Rotate3D className="w-3 h-3" /> Ấn để xoay 360°
                              </span>
                            </div>
                          </div>
                          {/* Book Spine */}
                          <div
                            className="absolute top-0 bottom-0 left-0 w-9"
                            style={{
                              backgroundColor: currentHero.spineColor,
                              transform: 'rotateY(-90deg) translateZ(18px)',
                            }}
                          />
                          {/* Book Pages Right Edge */}
                          <div
                            className="absolute top-1 bottom-1 right-0 w-8"
                            style={{
                              background:
                                'repeating-linear-gradient(90deg, #f5f0e6 0px, #e2dacb 2px, #f5f0e6 4px)',
                              transform: 'rotateY(90deg) translateZ(154px)',
                            }}
                          />
                        </div>
                      </div>

                      {/* Prev / Next Hero Switcher Buttons */}
                      <div className="mt-4 flex items-center gap-2 self-end">
                        <button
                          type="button"
                          onClick={() =>
                            setHeroIndex(
                              (prev) => (prev - 1 + heroCandidates.length) % heroCandidates.length
                            )
                          }
                          className="w-9 h-9 rounded-full border border-white/20 bg-white/10 hover:bg-white/25 grid place-items-center text-white cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setHeroIndex((prev) => (prev + 1) % heroCandidates.length)
                          }
                          className="w-9 h-9 rounded-full border border-white/20 bg-white/10 hover:bg-white/25 grid place-items-center text-white cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* Bottom Section: "You might like" 3D Standing Book Cards */}
                  <section>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-base sm:text-lg font-bold text-white">
                          You might like · Sách nổi bật (Ấn vào sách để xoay 360° &amp; đặt mua)
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveGenreTab('Discover');
                          setSearchQuery('');
                        }}
                        className="rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-3.5 py-1 text-xs font-semibold text-white/85 cursor-pointer"
                      >
                        See all ({SHOWCASE_BOOKS.length})
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
                      {filteredBooks.map((book) => (
                        <div
                          key={book.id}
                          onClick={() => openBook360(book)}
                          className="group relative rounded-3xl border border-white/15 bg-gradient-to-b from-[#2b2723]/90 to-[#141210]/95 p-3.5 flex flex-col justify-between shadow-xl hover:border-amber-300/60 hover:-translate-y-1 transition-all cursor-pointer"
                        >
                          {/* Top 3-dots badge */}
                          <div className="flex items-center justify-between mb-2">
                            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-300 flex items-center gap-1">
                              <Rotate3D className="w-3 h-3" /> 360°
                            </span>
                            <span className="w-7 h-7 rounded-full bg-white/10 grid place-items-center text-white/70">
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </span>
                          </div>

                          {/* 3D Tilted Standing Book Cover on Pedestal */}
                          <div
                            className="my-2 mx-auto w-28 h-40 sm:w-32 sm:h-44 relative"
                            style={{ perspective: '700px' }}
                          >
                            <div
                              className="w-full h-full rounded-r-md overflow-hidden shadow-[10px_14px_24px_rgba(0,0,0,0.75)] border-l-4 border-white/30 group-hover:scale-105 transition-transform duration-300"
                              style={{
                                transform: 'rotateY(-18deg) rotateX(4deg)',
                              }}
                            >
                              <img
                                src={book.cover}
                                alt={book.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <span className="absolute bottom-2 left-1 rounded-full bg-black/65 backdrop-blur-md border border-white/20 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                              {book.genreLabel}
                            </span>
                          </div>

                          {/* Book Bottom Meta */}
                          <div className="mt-3 pt-2 border-t border-white/10 flex items-end justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-xs font-bold text-white truncate group-hover:text-amber-200">
                                {book.title}
                              </h3>
                              <p className="text-[11px] text-white/60 truncate">{book.author}</p>
                              <div className="mt-1 flex items-center gap-2">
                                <span className="text-[11px] font-bold text-amber-400 flex items-center gap-0.5">
                                  {book.rating.toFixed(1)} <Star className="w-3 h-3 fill-amber-400" />
                                </span>
                                <span className="text-[11px] font-bold text-emerald-300">
                                  {formatVnd(book.priceVnd)}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openBook360(book);
                              }}
                              className="w-8 h-8 rounded-full bg-white text-[#141414] hover:bg-amber-300 grid place-items-center shrink-0 shadow-md cursor-pointer"
                              title="Xoay 360° & Mua sách"
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL XOAY SÁCH 360 ĐỘ KHI ẤN VÀO SẢN PHẨM SÁCH (DRAG TO ROTATE 360°) */}
      {/* ===================================================================== */}
      {inspectingBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xl p-4">
          <div className="relative w-full max-w-4xl rounded-[32px] border border-white/25 bg-[#1b221e] text-white shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-[1.15fr_1fr]">
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setInspectingBook(null)}
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center text-white cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Column: Interactive 360° Drag-to-Rotate 3D Book Stage */}
            <div
              onPointerDown={handlePointerDown360}
              onPointerMove={handlePointerMove360}
              onPointerUp={handlePointerUp360}
              onPointerCancel={handlePointerUp360}
              className="relative min-h-[420px] sm:min-h-[480px] bg-gradient-to-b from-[#0d1912] via-[#13281c] to-[#0a140e] flex flex-col items-center justify-center p-6 cursor-grab active:cursor-grabbing select-none overflow-hidden"
            >
              {/* Top Helper Badge */}
              <div className="absolute top-4 left-4 right-14 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-bold text-emerald-200">
                  <Rotate3D className="w-3.5 h-3.5" />
                  Ấn giữ chuột và kéo để xoay sách 360°
                </span>
                <span className="rounded-full bg-black/40 px-2.5 py-1 font-mono text-[11px] text-white/80">
                  Góc xoay: {Math.round(((rotY % 360) + 360) % 360)}°
                </span>
              </div>

              {/* 3D Preserve-3D Book Box (Front, Back, Spine, Pages, Top, Bottom) */}
              <div
                className="relative flex items-center justify-center my-6"
                style={{ perspective: '1200px' }}
              >
                <div
                  style={{
                    width: '210px',
                    height: '310px',
                    position: 'relative',
                    transformStyle: 'preserve-3d',
                    transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
                    transition: isDragging360 ? 'none' : 'transform 0.08s ease-out',
                  }}
                >
                  {/* 1. FRONT COVER */}
                  <div
                    className="absolute inset-0 rounded-r-md overflow-hidden border border-white/25 shadow-2xl"
                    style={{
                      transform: 'translateZ(22px)',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <img
                      src={inspectingBook.cover}
                      alt={inspectingBook.title}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                    <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/45 to-transparent" />
                  </div>

                  {/* 2. BACK COVER (Visible when rotated 180 degrees!) */}
                  <div
                    className="absolute inset-0 rounded-l-md p-5 flex flex-col justify-between border border-white/20 shadow-2xl"
                    style={{
                      backgroundColor: inspectingBook.backColor,
                      transform: 'rotateY(180deg) translateZ(22px)',
                    }}
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                        Net108Khai · Ấn bản chính thức
                      </span>
                      <h4 className="mt-2 font-serif text-base font-bold text-white">
                        {inspectingBook.title}
                      </h4>
                      <p className="text-xs text-white/70 mt-0.5">{inspectingBook.author}</p>
                      <p className="mt-3 text-[11px] leading-relaxed text-white/80">
                        {inspectingBook.synopsis}
                      </p>
                    </div>
                    <div className="pt-3 border-t border-white/15 flex items-center justify-between text-[10px] text-white/70">
                      <span>SKU: {inspectingBook.sku}</span>
                      <span className="font-bold text-amber-300">
                        {formatVnd(inspectingBook.priceVnd)}
                      </span>
                    </div>
                  </div>

                  {/* 3. SPINE (Left Side, 44px thick) */}
                  <div
                    className="absolute top-0 bottom-0 flex items-center justify-center border-y border-white/20"
                    style={{
                      width: '44px',
                      left: '-22px',
                      backgroundColor: inspectingBook.spineColor,
                      transform: 'rotateY(-90deg)',
                    }}
                  >
                    <span
                      className="font-serif text-xs font-bold tracking-wider text-white/90 whitespace-nowrap"
                      style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                    >
                      {inspectingBook.title} · {inspectingBook.author}
                    </span>
                  </div>

                  {/* 4. PAGES EDGE (Right Side, 44px thick) */}
                  <div
                    className="absolute top-1 bottom-1"
                    style={{
                      width: '42px',
                      right: '-21px',
                      background:
                        'repeating-linear-gradient(90deg, #faf6ee 0px, #e4dccd 2px, #faf6ee 4px)',
                      transform: 'rotateY(90deg)',
                    }}
                  />

                  {/* 5. TOP PAGES EDGE */}
                  <div
                    className="absolute left-1 right-1"
                    style={{
                      height: '42px',
                      top: '-21px',
                      background:
                        'repeating-linear-gradient(0deg, #faf6ee 0px, #e4dccd 2px, #faf6ee 4px)',
                      transform: 'rotateX(90deg)',
                    }}
                  />

                  {/* 6. BOTTOM PAGES EDGE */}
                  <div
                    className="absolute left-1 right-1"
                    style={{
                      height: '42px',
                      bottom: '-21px',
                      background:
                        'repeating-linear-gradient(0deg, #e8e0d2 0px, #d2c8b8 2px, #e8e0d2 4px)',
                      transform: 'rotateX(-90deg)',
                    }}
                  />
                </div>
              </div>

              {/* 360° Turntable Floor Ring & Controls */}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAutoSpin(!autoSpin);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    autoSpin
                      ? 'bg-amber-400 text-[#14291D]'
                      : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${autoSpin ? 'animate-spin' : ''}`} />
                  <span>{autoSpin ? 'Đang tự xoay 360°' : 'Tự động xoay 360°'}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRotY((prev) => prev + 90);
                  }}
                  className="rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Xoay +90°
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRotY(180);
                    setRotX(0);
                  }}
                  className="rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Xem bìa sau (180°)
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRotY(-28);
                    setRotX(10);
                  }}
                  className="rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Mặt trước
                </button>
              </div>
            </div>

            {/* Right Column: Book Purchase & Online Reading Actions */}
            <div className="p-6 sm:p-8 flex flex-col justify-between bg-[#FAF7F0] text-[#14291D]">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#E1F3E8] border border-[#B8E2C8] px-3 py-0.5 text-xs font-bold text-[#0E5A36]">
                    {inspectingBook.genreLabel}
                  </span>
                  <span className="text-xs font-bold text-amber-600 flex items-center gap-1">
                    ★ {inspectingBook.rating.toFixed(1)} / 5.0
                  </span>
                </div>

                <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">
                  {inspectingBook.title}
                </h2>
                <p className="mt-1 text-sm font-semibold text-[#5B695E]">
                  Tác giả: <span className="text-[#14291D]">{inspectingBook.author}</span>
                </p>

                <p className="mt-4 text-2xl font-bold text-[#0D4A2E]">
                  {formatVnd(
                    coverType === 'hardcover'
                      ? inspectingBook.priceVnd
                      : Math.max(79000, inspectingBook.priceVnd - 35000)
                  )}
                </p>

                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#3E4E42]">
                  {inspectingBook.synopsis}
                </p>

                {/* Cover Format Selection */}
                <div className="mt-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5B695E]">
                    Chọn phiên bản sách
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCoverType('hardcover')}
                      className={`rounded-xl border p-3 text-left text-xs transition-all cursor-pointer ${
                        coverType === 'hardcover'
                          ? 'border-[#0D4A2E] bg-[#EDF5EC] font-bold text-[#0D4A2E]'
                          : 'border-[#DCE3D7] bg-white text-[#3E4E42]'
                      }`}
                    >
                      <span className="block">Bìa cứng cao cấp</span>
                      <span className="text-[11px] opacity-80">
                        {formatVnd(inspectingBook.priceVnd)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverType('paperback')}
                      className={`rounded-xl border p-3 text-left text-xs transition-all cursor-pointer ${
                        coverType === 'paperback'
                          ? 'border-[#0D4A2E] bg-[#EDF5EC] font-bold text-[#0D4A2E]'
                          : 'border-[#DCE3D7] bg-white text-[#3E4E42]'
                      }`}
                    >
                      <span className="block">Bìa mềm tiêu chuẩn</span>
                      <span className="text-[11px] opacity-80">
                        {formatVnd(Math.max(79000, inspectingBook.priceVnd - 35000))}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E6ECE2] space-y-2.5">
                <button
                  type="button"
                  onClick={handleBuyInspectedBook}
                  className="w-full min-h-11 rounded-xl bg-[#0D4A2E] hover:bg-[#093822] px-5 py-3 text-sm font-bold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-md"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Đã thêm sách vào giỏ hàng!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>Thêm vào giỏ hàng · Mua ngay</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setInspectingBook(null);
                    setBookSubMode('read3d');
                  }}
                  className="w-full min-h-10 rounded-xl border border-[#0D4A2E] bg-white hover:bg-[#EDF5EC] px-4 py-2.5 text-xs font-bold text-[#0D4A2E] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Chuyển sang Đọc sách online 3D (sach3d)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
