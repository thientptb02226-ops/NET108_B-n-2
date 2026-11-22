import { useEffect, useState } from 'react';
import { BookOpen, LayoutGrid, PenTool, Rotate3D, Search, Shirt, Wrench, ArrowLeft } from 'lucide-react';
import { api } from '../../api';
import type { Product } from '../../types';
import { STORE_CATALOG_PRODUCTS } from '../../data/storeCatalogData';
import { ProductCard } from './ProductCard';
import { ProductModelViewer } from './ProductModelViewer';

interface Props {
  categoryName?: string;
  categorySlug?: string;
  products?: Product[];
  onSelectProduct: (product: Product) => void;
  onBackToHome: () => void;
  onSwitchCategory?: (slug: 'fashion' | 'books' | 'tools' | 'stationery' | 'all') => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onAddToCart?: (productName: string) => void;
  onOpenReading?: () => void;
  onOpenFashionSample?: () => void;
}

const categories = ['books', 'fashion', 'stationery', 'tools', 'gifts'] as const;
type Category = (typeof categories)[number];
const isCategory = (value: string): value is Category => categories.some((category) => category === value);
const pageSize = 20;

const FIVE_MAIN_SECTIONS: {
  slug: 'fashion' | 'books' | 'tools' | 'stationery' | 'all';
  label: string;
  title: string;
  subtitle: string;
  icon: typeof Shirt;
}[] = [
  {
    slug: 'fashion',
    label: '1. Quần áo',
    title: 'Quần áo & Thời trang học đường',
    subtitle: 'Áo Hoodie, Áo thun Cotton, Áo khoác Cardigan, Sơ mi Oxford và Túi Tote Canvas.',
    icon: Shirt,
  },
  {
    slug: 'books',
    label: '2. Sách',
    title: 'Sách in · Đọc sách online · Xem sách 3D',
    subtitle: 'Tiểu thuyết văn học, sách kỹ năng, tư duy, kinh tế kèm chương đọc thử miễn phí và kệ sách 3D.',
    icon: BookOpen,
  },
  {
    slug: 'tools',
    label: '3. Đồ dùng học tập',
    title: 'Đồ dùng học tập & Bàn làm việc',
    subtitle: 'Giá đỡ đọc sách gỗ sồi, đèn bàn học chống cận, kệ gỗ để bàn, đồng hồ Pomodoro và bộ thước hợp kim.',
    icon: Wrench,
  },
  {
    slug: 'stationery',
    label: '4. Văn phòng phẩm',
    title: 'Văn phòng phẩm · Sổ tay · Bút viết',
    subtitle: 'Sổ tay chấm Dot Grid A5 120gsm, Daily Planner, bút gel 0.5mm êm tay, bút highlight pastel và bìa hồ sơ.',
    icon: PenTool,
  },
  {
    slug: 'all',
    label: '5. Tất cả',
    title: 'Tất cả sản phẩm toàn sàn',
    subtitle: 'Tổng hợp đầy đủ 4 nhóm mặt hàng: Quần áo, Sách, Đồ dùng học tập và Văn phòng phẩm.',
    icon: LayoutGrid,
  },
];

export function CatalogCategoryView({
  categoryName = 'Sản phẩm',
  categorySlug = 'all',
  products = [],
  onSelectProduct,
  onBackToHome,
  onSwitchCategory,
  searchQuery = '',
  onSearchChange,
  onOpenReading,
  onOpenFashionSample,
}: Props) {
  const category = isCategory(categorySlug) ? categorySlug : undefined;
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [loaded, setLoaded] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [seller, setSeller] = useState('');
  const [sort, setSort] = useState<'name' | 'price-asc' | 'price-desc'>('name');
  const [showDemo, setShowDemo] = useState(() => new URLSearchParams(window.location.search).get('demo3d') === '1');

  const demo =
    category === 'fashion'
      ? { src: '/assets/models/demo-shirt.glb', name: 'áo mẫu minh họa' }
      : category === 'stationery' || category === 'tools'
      ? { src: '/assets/models/demo-study-set.glb', name: 'bộ đồ dùng học tập minh họa' }
      : null;

  useEffect(() => {
    setPage(1);
    setQuery('');
    setSeller('');
    setShowDemo(new URLSearchParams(window.location.search).get('demo3d') === '1');
  }, [categorySlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getProducts(query.trim(), page, pageSize, category)
      .then((result) => {
        if (!active) return;
        if (result.items.length > 0) {
          setLoaded(result.items);
          setTotal(result.total);
        } else {
          const fallback = category
            ? STORE_CATALOG_PRODUCTS.filter((p) => p.category === category)
            : STORE_CATALOG_PRODUCTS;
          setLoaded(fallback);
          setTotal(fallback.length);
        }
      })
      .catch(() => {
        if (!active) return;
        const fallback = category
          ? STORE_CATALOG_PRODUCTS.filter((p) => p.category === category)
          : STORE_CATALOG_PRODUCTS;
        setLoaded(fallback);
        setTotal(fallback.length);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, query, page]);

  const baseCatalog = loaded.length > 0 ? loaded : products.length > 0 ? products : STORE_CATALOG_PRODUCTS;
  const activeQuery = (category ? query : searchQuery || query).trim().toLocaleLowerCase('vi');

  const source = baseCatalog.filter((product) => {
    const matchCategory =
      !category || categorySlug === 'all' || categorySlug === 'search' || product.category === category;
    const matchText =
      !activeQuery ||
      `${product.name} ${product.description}`.toLocaleLowerCase('vi').includes(activeQuery);
    return matchCategory && matchText;
  });

  const sellers = [...new Set(source.map((product) => product.sellerName).filter((name): name is string => !!name))].sort();
  const visible = source
    .filter((product) => !seller || product.sellerName === seller)
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'vi');
      const price = (product: Product) =>
        product.variants.length ? Math.min(...product.variants.map((variant) => variant.priceVnd)) : Number.MAX_SAFE_INTEGER;
      return sort === 'price-asc' ? price(a) - price(b) : price(b) - price(a);
    });

  const activeSectionMeta =
    FIVE_MAIN_SECTIONS.find((s) => s.slug === categorySlug) ||
    FIVE_MAIN_SECTIONS.find((s) => s.slug === 'all')!;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 text-white sm:px-8">
      {/* Top Breadcrumb + Quick Switcher for the 5 Sections */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Đường dẫn" className="flex items-center gap-2 text-sm text-[#4A5B50] dark:text-white/65">
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-300/80 dark:border-white/20 bg-white/85 dark:bg-white/10 backdrop-blur-xl px-4 py-1.5 text-xs font-bold text-[#14291D] dark:text-white hover:bg-white dark:hover:bg-white/20 transition-colors cursor-pointer shadow-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Chọn lại danh mục (5 khu vực)</span>
          </button>
          <span>›</span>
          <span className="font-bold text-[#14291D] dark:text-white">{activeSectionMeta.label}</span>
        </nav>

        {/* 5 Section Pills Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FIVE_MAIN_SECTIONS.map((sec) => {
            const isCurrent = categorySlug === sec.slug;
            return (
              <button
                key={sec.slug}
                type="button"
                onClick={() => onSwitchCategory?.(sec.slug)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#0A5C36] text-white border border-[#0A5C36] shadow-sm backdrop-blur-xl'
                    : 'border border-slate-300/80 dark:border-white/15 bg-white/80 dark:bg-white/8 text-[#14291D] dark:text-white/80 hover:bg-white dark:hover:bg-white/18 hover:text-[#0A5C36] dark:hover:text-white backdrop-blur-xl shadow-xs'
                }`}
              >
                <sec.icon className="h-3.5 w-3.5" />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Hero Header (Dark Atmospheric Glass matching /categories/books) */}
      <div className="category-hero-banner flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-white/15 bg-gradient-to-r from-[#0b0d13]/85 via-[#131824]/85 to-[#1a1f2c]/85 backdrop-blur-2xl p-5 sm:p-7 shadow-2xl">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-amber-300">
            Chuyên trang mua sắm · {activeSectionMeta.label}
          </p>
          <h1 className="mt-1.5 break-words font-serif text-2xl font-bold sm:text-4xl text-white">
            {categorySlug in { fashion: 1, books: 1, tools: 1, stationery: 1, all: 1 }
              ? activeSectionMeta.title
              : categoryName}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-white/75">{activeSectionMeta.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(category === 'books' || categorySlug === 'all') && (
            <button
              type="button"
              onClick={onOpenReading}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/25 bg-white/15 backdrop-blur-xl px-4 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              <BookOpen size={16} />
              <span>Đọc sách online 3D</span>
            </button>
          )}
          {(category === 'fashion' || categorySlug === 'all') && (
            <button
              type="button"
              onClick={onOpenFashionSample}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/25 bg-white/15 backdrop-blur-xl px-4 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
            >
              <Shirt size={16} />
              <span>Phòng thử &amp; Mẫu trang phục 3D</span>
            </button>
          )}
          {demo && (
            <button
              type="button"
              aria-expanded={showDemo}
              onClick={() => setShowDemo((value) => !value)}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/20 bg-white/10 backdrop-blur-xl px-4 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <Rotate3D size={16} />
              <span>{showDemo ? 'Đóng mẫu 3D' : 'Xem mẫu 3D'}</span>
            </button>
          )}
        </div>
      </div>

      {showDemo && demo && (
        <section
          aria-label="Mô hình 3D minh họa"
          className="mt-5 rounded-3xl border border-white/15 bg-black/35 backdrop-blur-xl p-5"
        >
          <p className="text-sm font-semibold text-amber-300">Mẫu 3D minh họa tương tác</p>
          <p className="mt-1 text-xs text-white/75">
            Kéo để xoay, cuộn để phóng to. Mô hình 3D trực quan giúp bạn quan sát kiểu dáng sản phẩm.
          </p>
          <ProductModelViewer src={demo.src} name={demo.name} />
        </section>
      )}

      {/* Main Layout: Frosted Glass Filter Sidebar + Product Cards Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="rounded-3xl border border-white/15 bg-white/8 backdrop-blur-xl p-5 lg:self-start space-y-5">
          <div>
            <h2 className="font-serif text-lg font-bold text-white">Chuyển nhanh 5 trang</h2>
            <div className="mt-3 space-y-1.5">
              {FIVE_MAIN_SECTIONS.map((sec) => (
                <button
                  key={sec.slug}
                  type="button"
                  onClick={() => onSwitchCategory?.(sec.slug)}
                  className={`flex w-full items-center gap-2.5 rounded-full px-3.5 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                    categorySlug === sec.slug
                      ? 'bg-white/25 border border-white/30 text-white shadow-xs'
                      : 'text-white/75 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <sec.icon className="h-4 w-4 shrink-0" />
                  <span>{sec.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-white/15 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/65">Bộ lọc gian hàng</h3>
            <label className="mt-2.5 block text-xs font-semibold text-white/90">
              Người bán / Thương hiệu
              <select
                value={seller}
                onChange={(event) => setSeller(event.target.value)}
                className="mt-1.5 min-h-10 w-full rounded-full border border-white/20 bg-white/10 backdrop-blur-xl px-3.5 text-xs font-normal text-white outline-none focus:border-white/40"
              >
                <option value="">Tất cả người bán ({sellers.length})</option>
                {sellers.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </aside>

        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="relative min-w-[200px] flex-1">
              <span className="sr-only">Tìm trong {categoryName}</span>
              <Search size={17} className="absolute left-3.5 top-3.5 text-[#607162]" />
              <input
                value={category ? query : searchQuery || query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  onSearchChange?.(event.target.value);
                  setPage(1);
                }}
                maxLength={100}
                placeholder={`Tìm sản phẩm trong ${activeSectionMeta.label}...`}
                className="min-h-11 w-full rounded-xl border border-[#d2dcd1] bg-white pl-10 pr-3 text-sm outline-none focus:border-[#0D4A2E]"
              />
            </label>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#5B695E]">
                Hiển thị <strong>{visible.length}</strong> mặt hàng
              </span>
              <label className="text-xs font-semibold text-[#607162]">
                Sắp xếp
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as typeof sort)}
                  className="ml-2 min-h-11 rounded-xl border border-[#d2dcd1] bg-white px-3 text-xs font-semibold text-[#14291D]"
                >
                  <option value="name">Tên A → Z</option>
                  <option value="price-asc">Giá thấp → cao</option>
                  <option value="price-desc">Giá cao → thấp</option>
                </select>
              </label>
            </div>
          </div>

          {loading ? (
            <p role="status" className="mt-8 text-sm text-[#607162]">
              Đang tải sản phẩm…
            </p>
          ) : visible.length ? (
            <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-3">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-[#c6d6c5] bg-white p-10 text-center">
              <Search size={30} className="mx-auto text-[#849b88]" />
              <h2 className="mt-4 font-serif text-2xl">Chưa tìm thấy sản phẩm khớp từ khóa</h2>
              <p className="mt-2 text-sm text-[#68776b]">
                Hãy thử xóa từ khóa tìm kiếm hoặc chuyển sang một trong 5 trang danh mục khác.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSeller('');
                  onSearchChange?.('');
                }}
                className="mt-4 rounded-xl bg-[#0D4A2E] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            </div>
          )}

          {category && total > pageSize && (
            <div className="mt-6 flex items-center justify-end gap-3 text-sm">
              <button
                disabled={page === 1 || loading}
                onClick={() => setPage((value) => value - 1)}
                className="min-h-11 rounded-lg border border-[#cddacc] px-4 disabled:opacity-40"
              >
                Trang trước
              </button>
              <span>
                Trang {page}/{Math.ceil(total / pageSize)}
              </span>
              <button
                disabled={page >= Math.ceil(total / pageSize) || loading}
                onClick={() => setPage((value) => value + 1)}
                className="min-h-11 rounded-lg border border-[#cddacc] px-4 disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
