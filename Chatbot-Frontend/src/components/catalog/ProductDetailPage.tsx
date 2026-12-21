import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Star,
  ShoppingCart,
  Store,
  MessageCircle,
  ShieldCheck,
  Truck,
  Rotate3D,
  Check,
  Minus,
  Plus,
  Heart,
  Sparkles,
  Image as ImageIcon,
  Shirt,
  Camera,
} from 'lucide-react';
import type { Product, Variant } from '../../types';
import { formatVnd } from '../../api';
import { ProductModelViewer } from './ProductModelViewer';
import { Camera3DExperience } from './Camera3DExperience';
import { FashionTryOnModal } from './FashionTryOnModal';
import { SizeAdvisorWidget } from './SizeAdvisorWidget';
import { getWishlist, toggleWishlist } from '../../wishlist';
import { STORE_CATALOG_PRODUCTS } from '../../data/storeCatalogData';
import { getProductModelGallery, resolveProduct3dModelUrl } from '../../data/productModelGallery';
import { supportsSizeAdvisor } from '../../data/sizeGuideEngine';

const RECENT_FASHION_KEY = 'net108_recent_fashion_v1';

function saveRecentFashionId(id: string): string[] {
  try {
    const raw = localStorage.getItem(RECENT_FASHION_KEY);
    const parsed: string[] = raw ? JSON.parse(raw) : [];
    const next = [id, ...parsed.filter((item) => item !== id)].slice(0, 8);
    localStorage.setItem(RECENT_FASHION_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [id];
  }
}

interface ProductDetailPageProps {
  product: Product;
  relatedProducts?: Product[];
  onBack: () => void;
  onAddToCart: (product: Product, variant: Variant, qty: number) => void;
  onBuyNow: (product: Product, variant: Variant, qty: number) => void;
  onOpenAssistant: () => void;
  onSelectRelated: (product: Product) => void;
  onOpen3DRoom?: (product: Product) => void;
}

const Solid3DBox: React.FC<{
  image: string;
  title: string;
  isBook: boolean;
  rotX: number;
  rotY: number;
  dragging: boolean;
}> = ({ image, title, isBook, rotX, rotY, dragging }) => {
  const W = isBook ? 190 : 230;
  const H = isBook ? 280 : 230;
  const D = isBook ? 44 : 60;
  const pages = 'repeating-linear-gradient(90deg, #faf6ee 0px, #e4dccd 2px, #faf6ee 4px)';
  const pagesV = 'repeating-linear-gradient(0deg, #faf6ee 0px, #e4dccd 2px, #faf6ee 4px)';
  const side = isBook ? '#1f2a24' : '#2b3a33';
  return (
    <div style={{ perspective: '1200px' }} className="flex items-center justify-center">
      <div
        style={{
          width: W,
          height: H,
          position: 'relative',
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          transition: dragging ? 'none' : 'transform 0.08s ease-out',
        }}
      >
        {/* Front cover */}
        <div
          className="absolute inset-0 overflow-hidden rounded-r-md border border-white/20"
          style={{ transform: `translateZ(${D / 2}px)`, backfaceVisibility: 'hidden' }}
        >
          <img src={image} alt={title} className="w-full h-full object-cover pointer-events-none" draggable={false} />
          <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/45 to-transparent" />
        </div>
        {/* Back cover */}
        <div
          className="absolute inset-0 flex flex-col justify-between rounded-l-md border border-white/15 p-4"
          style={{ background: side, transform: `rotateY(180deg) translateZ(${D / 2}px)`, backfaceVisibility: 'hidden' }}
        >
          <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">Net108Khai · Ấn bản chính thức</span>
          <p className="font-serif text-sm font-bold text-white">{title}</p>
          <span className="text-[10px] text-white/60">Bìa sau</span>
        </div>
        {/* Spine (left) */}
        <div
          className="absolute top-0 bottom-0 flex items-center justify-center border-y border-white/15"
          style={{ width: D, left: -D / 2, background: side, transform: 'rotateY(-90deg)' }}
        >
          <span
            className="font-serif text-[11px] font-bold text-white/90 whitespace-nowrap overflow-hidden"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', maxHeight: H - 20 }}
          >
            {title}
          </span>
        </div>
        {/* Right edge (pages) */}
        <div
          className="absolute top-1 bottom-1"
          style={{ width: D - 2, right: -(D - 2) / 2, background: isBook ? pages : side, transform: 'rotateY(90deg)' }}
        />
        {/* Top edge */}
        <div
          className="absolute left-1 right-1"
          style={{ height: D - 2, top: -(D - 2) / 2, background: isBook ? pagesV : side, transform: 'rotateX(90deg)' }}
        />
        {/* Bottom edge */}
        <div
          className="absolute left-1 right-1"
          style={{ height: D - 2, bottom: -(D - 2) / 2, background: isBook ? pagesV : side, transform: 'rotateX(-90deg)' }}
        />
      </div>
    </div>
  );
};

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  relatedProducts = [],
  onBack,
  onAddToCart,
  onBuyNow,
  onOpenAssistant,
  onSelectRelated,
  onOpen3DRoom,
}) => {
  const modelGallery = getProductModelGallery(product);
  const isLibraryOnly = !product.variants || product.variants.length === 0;
  const rawVariants = !isLibraryOnly
    ? product.variants
    : [
        {
          id: `${product.id}-default`,
          sku: product.id.toUpperCase(),
          name: 'Bản đọc trực tuyến',
          priceVnd: 0,
          stock: 0,
        },
      ];
  const variants: Variant[] = rawVariants;

  const [selectedVariant, setSelectedVariant] = useState<Variant>(variants[0]);
  const [selectedModelId, setSelectedModelId] = useState(modelGallery[0]?.id ?? 'blue');
  const selectedModel = modelGallery.find(model => model.id === selectedModelId) ?? modelGallery[0];
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [viewMode, setViewMode] = useState<'3d' | 'image'>(product.category === 'fashion' && !product.model3dUrl ? 'image' : '3d');
  const [recentFashionIds, setRecentFashionIds] = useState<string[]>(() =>
    product.category === 'fashion' ? saveRecentFashionId(product.id) : []
  );

  useEffect(() => {
    setSelectedVariant(variants[0]);
    setSelectedModelId('blue');
    setSelectedImage(null);
    setQty(1);
    setViewMode(product.category === 'fashion' && !product.model3dUrl ? 'image' : '3d');
    if (product.category === 'fashion') {
      setRecentFashionIds(saveRecentFashionId(product.id));
    }
  }, [product.id]);

  const recentFashionProducts = useMemo(() => {
    if (product.category !== 'fashion') return [];
    const pool = [...relatedProducts, ...STORE_CATALOG_PRODUCTS.filter((p) => p.category === 'fashion')];
    const byId = new Map<string, Product>();
    byId.set(product.id, product);
    for (const p of pool) {
      if (!byId.has(p.id)) byId.set(p.id, p);
    }
    const ordered: Product[] = [];
    for (const id of recentFashionIds) {
      const found = byId.get(id);
      if (found) ordered.push(found);
    }
    // Ensure at least the current product + other clicked/catalog items are available to swap
    if (ordered.length < 4) {
      for (const p of pool) {
        if (!ordered.some((o) => o.id === p.id)) ordered.push(p);
        if (ordered.length >= 6) break;
      }
    }
    return ordered;
  }, [product, relatedProducts, recentFashionIds]);
  const [rotY, setRotY] = useState(-18);
  const [rotX, setRotX] = useState(6);
  const [isDragging, setIsDragging] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [dragStartY, setDragStartY] = useState(0);
  const [addedToast, setAddedToast] = useState(false);
  const [isSaved, setIsSaved] = useState(() => getWishlist().some((w) => w.id === product.id));
  const [reviewFilter, setReviewFilter] = useState<'all' | '5' | '4' | 'photo'>('all');

  const discountPercent =
    product.originalPriceVnd && product.originalPriceVnd > selectedVariant.priceVnd
      ? Math.round(((product.originalPriceVnd - selectedVariant.priceVnd) / product.originalPriceVnd) * 100)
      : 0;

  const resolved3dModelUrl =
    selectedModel?.src || resolveProduct3dModelUrl(product);

  const galleryImages =
    product.category === 'fashion'
      ? [
          product.imageUrl || '/assets/fashion/mimosa-01-blouse.jpg',
          '/assets/fashion/mimosa-02-blazer.jpg',
          '/assets/fashion/mimosa-05-cardigan.jpg',
        ]
      : [
          product.imageUrl || '/assets/catalog_mockups/cat_nha_gia_kim.jpg',
          '/assets/catalog_mockups/cat_song.jpg',
          '/assets/catalog_mockups/cat_tat_den.jpg',
        ];

  const handleAdd = () => {
    onAddToCart(product, selectedVariant, qty);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2000);
  };

  return (
    <div
      className={`w-full ${
        product.category === 'fashion'
          ? 'pdp-fashion-theme min-h-screen bg-[#FAF3E8] text-[#2F1E16]'
          : product.category === 'stationery' || product.category === 'tools'
          ? 'pdp-stationery-theme min-h-screen bg-[#F7F1E7] text-[#1D3549]'
          : product.category === 'gifts'
          ? 'pdp-gifts-theme min-h-screen bg-[#F8F4EC] text-[#1D3528]'
          : ''
      }`}
    >
    <div className="pdp-page mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-white/75 dark:text-white/75">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại</span>
          </button>
          <span>/</span>
          <span className="capitalize">{product.category || 'Sản phẩm'}</span>
          <span>/</span>
          <span className="font-semibold text-white truncate max-w-[260px] sm:max-w-md">{product.name}</span>
        </div>
      </div>

      {/* 1. TOP MAIN PRODUCT CARD (3D Viewer Left + Purchase Info Right) */}
      <section className="rounded-3xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-6 shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-[440px_minmax(0,1fr)] gap-6 lg:gap-8">
          {/* LEFT: 3D Interactive Stage + Thumbnails */}
          <div className="space-y-3">
            <div className="relative aspect-square rounded-2xl border border-slate-200/80 bg-gradient-to-br from-[#FAF9F6] via-[#F3F4F6] to-[#E8ECEF] overflow-hidden flex items-center justify-center shadow-inner">
              {/* Top-left 3D badge */}
              <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#0A5C36] px-3 py-1 text-[11px] font-bold text-white shadow-md">
                  <Rotate3D className="w-3.5 h-3.5" />
                  <span>Xem 3D 360°</span>
                </span>
              </div>

              {/* Mode toggle */}
              <div className="absolute top-3 right-3 z-20 flex items-center gap-1 rounded-full bg-white/90 p-1 border border-slate-200/90 shadow-sm backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setViewMode('3d')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                    viewMode === '3d' ? 'bg-[#0A5C36] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  3D
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('image')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                    viewMode === 'image' ? 'bg-[#0A5C36] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Ảnh
                </button>
              </div>

              {viewMode === '3d' && resolved3dModelUrl ? (
                <div className="w-full h-full">
                  <ProductModelViewer src={resolved3dModelUrl} name={product.name} />
                </div>
              ) : viewMode === '3d' ? (
                <div
                  onPointerDown={(e) => {
                    setIsDragging(true);
                    setDragStartX(e.clientX);
                    setDragStartY(e.clientY);
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!isDragging) return;
                    setRotY((prev) => prev + (e.clientX - dragStartX) * 0.8);
                    setRotX((prev) => Math.max(-80, Math.min(80, prev - (e.clientY - dragStartY) * 0.6)));
                    setDragStartX(e.clientX);
                    setDragStartY(e.clientY);
                  }}
                  onPointerUp={() => setIsDragging(false)}
                  onPointerCancel={() => setIsDragging(false)}
                  className="w-full h-full flex flex-col items-center justify-center cursor-grab active:cursor-grabbing select-none p-6 touch-none"
                  style={{ perspective: '1000px' }}
                >
                  <Solid3DBox
                    image={product.imageUrl || '/assets/catalog_mockups/cat_nha_gia_kim.jpg'}
                    title={product.name}
                    isBook={product.category === 'books'}
                    rotX={rotX}
                    rotY={rotY}
                    dragging={isDragging}
                  />
                  <p className="mt-4 text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5">
                    <Rotate3D className="w-3.5 h-3.5" />
                    Kéo để xoay ngang/dọc ({Math.round(((rotY % 360) + 360) % 360)}° / {Math.round(rotX)}°)
                    <button
                      type="button"
                      onClick={() => { setRotY(-18); setRotX(6); }}
                      className="ml-2 underline cursor-pointer"
                    >
                      Đặt lại
                    </button>
                  </p>
                </div>
              ) : (
                <img
                  src={selectedImage || selectedModel?.image || product.imageUrl || '/assets/catalog_mockups/cat_nha_gia_kim.jpg'}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            {/* Thumbnail Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`w-16 h-16 rounded-xl border-2 flex flex-col items-center justify-center shrink-0 cursor-pointer transition-all ${
                  viewMode === '3d'
                    ? 'border-[#0A5C36] bg-[#0A5C36]/20 text-emerald-300'
                    : 'border-white/15 bg-white/5 text-white/70 hover:border-white/40'
                }`}
              >
                <Rotate3D className="w-5 h-5" />
                <span className="text-[10px] font-bold mt-0.5">3D View</span>
              </button>
              {modelGallery.map(model => (
                <button key={model.id} type="button" title={`Xem mẫu ${model.name}`} aria-label={`Xem mẫu ${model.name}`}
                  aria-pressed={selectedModel?.id === model.id}
                  onClick={() => { setSelectedModelId(model.id); setViewMode('3d'); setSelectedImage(null); }}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-[#f8f4eb] text-[#233b2b] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${selectedModel?.id === model.id ? 'border-[#0A5C36]' : 'border-transparent hover:border-emerald-500'}`}>
                  <img src={model.image} alt="" className="h-14 w-full object-contain" />
                  <span className="block text-[10px] font-semibold">{model.name}</span>
                </button>
              ))}
              {modelGallery.length === 0 && galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => { setSelectedImage(img); setViewMode('image'); }}
                  className="w-16 h-16 rounded-xl border border-white/15 overflow-hidden shrink-0 hover:border-[#0A5C36] cursor-pointer"
                >
                  <img src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
              {onOpen3DRoom && (
                <button
                  type="button"
                  onClick={() => onOpen3DRoom(product)}
                  className="px-3 h-16 rounded-xl border border-amber-400/40 bg-amber-400/15 text-amber-300 text-[11px] font-bold flex items-center gap-1.5 shrink-0 hover:bg-amber-400/25 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Không gian 3D</span>
                </button>
              )}
              {(product.category === 'fashion' || Boolean(product.model3dUrl) || product.name.toLocaleLowerCase('vi').includes('bút')) && (
                <button
                  type="button"
                  onClick={() => setCameraOpen(true)}
                  className="flex h-16 shrink-0 items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/15 px-3 text-[11px] font-bold text-emerald-200 hover:bg-emerald-400/25"
                >
                  <Camera className="h-4 w-4" />
                  <span>{product.category === 'fashion' ? 'Thử áo qua camera' : 'Điều khiển 3D bằng tay'}</span>
                </button>
              )}
            </div>

            {modelGallery.length > 0 && <p className="mt-2 text-xs text-[#52665a]">Chọn mẫu bên trên để xem 3D. Phiên bản mua hàng được chọn ở phần Phân loại sản phẩm.</p>}

            {/* Quick Garment Swapper for Fashion Products (Recently Clicked Items) */}
            {product.category === 'fashion' && recentFashionProducts.length > 1 && (
              <div className="rounded-2xl border border-white/15 bg-white/5 p-3 space-y-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5" />
                    <span>Thay áo nhanh (Sản phẩm bạn đã ấn)</span>
                  </span>
                  <span className="text-white/60">{recentFashionProducts.length} mẫu</span>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {recentFashionProducts.map((item) => {
                    const isCurrent = item.id === product.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (!isCurrent) onSelectRelated(item);
                        }}
                        title={item.name}
                        className={`group flex flex-col items-center w-20 shrink-0 rounded-xl p-1.5 border transition-all cursor-pointer ${
                          isCurrent
                            ? 'border-emerald-400 bg-emerald-500/20 ring-1 ring-emerald-400'
                            : 'border-white/15 bg-black/25 hover:border-amber-300/60 hover:bg-white/10'
                        }`}
                      >
                        <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#F2E3D0]">
                          <img
                            src={item.imageUrl || '/assets/fashion/mimosa-01-blouse.jpg'}
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <span className="mt-1 w-full truncate text-[10px] font-semibold text-white text-center">
                          {item.name.split('(')[0].trim()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Product Info, Variants & Actions */}
          <div className="flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#0A5C36] px-2 py-0.5 text-[11px] font-bold text-white">
                  Yêu thích
                </span>
                <span className="text-xs font-semibold text-emerald-300">
                  {product.sellerName || 'Net108Khai Official'}
                </span>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white leading-snug">
                {product.name}
              </h1>

              {/* Rating & Sales */}
              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-white/75">
                <span className="flex items-center gap-1 text-amber-400 font-bold">
                  {(product.rating ?? 4.9).toFixed(1)}
                  <Star className="w-4 h-4 fill-amber-400" />
                </span>
                <span className="h-3.5 w-px bg-white/20" />
                <span>
                  <strong className="text-white">{(product.salesCount ?? 1240).toLocaleString()}</strong> Đã bán
                </span>
                <span className="h-3.5 w-px bg-white/20" />
                <button
                  type="button"
                  onClick={() => setIsSaved(toggleWishlist(product))}
                  className="inline-flex items-center gap-1 hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span>{isSaved ? 'Đã thích' : 'Yêu thích'}</span>
                </button>
              </div>

              {/* Price Box */}
              <div className="rounded-2xl bg-white/8 border border-white/10 p-4 flex flex-wrap items-baseline gap-3">
                {isLibraryOnly ? (
                  <span className="font-serif text-2xl sm:text-3xl font-bold text-emerald-300">
                    Sách thư viện · Đọc miễn phí
                  </span>
                ) : (
                  <span className="font-serif text-3xl font-bold text-white">
                    {formatVnd(selectedVariant.priceVnd)}
                  </span>
                )}
                {product.originalPriceVnd && product.originalPriceVnd > selectedVariant.priceVnd && (
                  <span className="text-sm text-white/50 line-through">
                    {formatVnd(product.originalPriceVnd)}
                  </span>
                )}
                {discountPercent > 0 && (
                  <span className="rounded-md bg-[#EA580C] px-2 py-0.5 text-xs font-bold text-white">
                    -{discountPercent}% GIẢM
                  </span>
                )}
              </div>

              {/* Shipping Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-white/80">
                <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3 border border-white/10">
                  <Truck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <p className="font-semibold text-white">Miễn phí vận chuyển</p>
                    <p className="text-[11px] text-white/60">Giao nhanh 2–3 ngày toàn quốc</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-white/5 p-3 border border-white/10">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <p className="font-semibold text-white">Đổi trả miễn phí 7 ngày</p>
                    <p className="text-[11px] text-white/60">Hàng chính hãng 100%</p>
                  </div>
                </div>
              </div>

              {/* Variants */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white/70 mb-2">
                  Phân loại sản phẩm
                </p>
                <div className="flex flex-wrap gap-2">
                  {variants.map((v, idx) => {
                    const active = selectedVariant.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariant(v);
                          if (modelGallery.length > 0) {
                            setSelectedModelId(modelGallery[idx % modelGallery.length].id);
                          }
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? 'border-[#0A5C36] bg-[#0A5C36] text-white shadow-sm'
                            : 'border-white/20 bg-white/8 text-white/85 hover:border-white/40'
                        }`}
                      >
                        {v.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {supportsSizeAdvisor(product) && (
                <SizeAdvisorWidget
                  product={product}
                  variants={variants}
                  selectedVariantId={selectedVariant.id}
                  onSelectVariant={(v) => {
                    setSelectedVariant(v);
                    const idx = variants.findIndex((item) => item.id === v.id);
                    if (idx >= 0 && modelGallery.length > 0) {
                      setSelectedModelId(modelGallery[idx % modelGallery.length].id);
                    }
                  }}
                />
              )}

              {/* Quantity */}
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold uppercase tracking-wider text-white/70">Số lượng</span>
                <div className="inline-flex items-center rounded-xl border border-white/20 bg-white/8">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 grid place-items-center text-white hover:bg-white/10 cursor-pointer"
                    aria-label="Giảm số lượng"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-bold text-white">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(selectedVariant.stock || 99, q + 1))}
                    className="w-9 h-9 grid place-items-center text-white hover:bg-white/10 cursor-pointer"
                    aria-label="Tăng số lượng"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-xs text-white/60">
                  {selectedVariant.stock} sản phẩm có sẵn
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center gap-3">
              {isLibraryOnly ? (
                <>
                  <a
                    href={`/sach3d/index.html?book=${encodeURIComponent(product.name)}&read=1`}
                    className="flex-1 min-w-[200px] h-12 rounded-xl bg-[#0A5C36] hover:bg-[#074327] !text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
                  >
                    <Rotate3D className="w-4 h-4" />
                    <span>Đọc sách online 3D</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onOpenAssistant()}
                    className="flex-1 min-w-[180px] h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Hỏi AI về cuốn sách</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleAdd}
                    className="flex-1 min-w-[180px] h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 shadow-2xs transition-colors cursor-pointer"
                  >
                    {addedToast ? <Check className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                    <span>{addedToast ? 'Đã thêm vào giỏ!' : 'Thêm vào giỏ hàng'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onBuyNow(product, selectedVariant, qty)}
                    className="flex-1 min-w-[180px] h-12 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
                  >
                    <span>Mua ngay</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. SELLER INFO BAR */}
      <section className="rounded-3xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-[#0A5C36] text-white font-serif text-xl font-bold grid place-items-center border-2 border-emerald-400/40 shrink-0">
            {(product.sellerName || 'N').charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">
                {product.sellerName || 'Net108Khai Official Store'}
              </h2>
              <span className="rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                Online
              </span>
            </div>
            <p className="text-xs text-white/60 mt-0.5">Phản hồi chat: 99% · Đánh giá: 4.9/5</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (product.sellerId) {
                window.dispatchEvent(
                  new CustomEvent('net108:open-shop-chat', {
                    detail: {
                      sellerId: product.sellerId,
                      productId: product.id,
                      productName: product.name,
                    },
                  })
                );
              } else {
                onOpenAssistant();
              }
            }}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{product.sellerId ? 'Chat với Shop' : 'Chat ngay'}</span>
          </button>
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Store className="w-4 h-4" />
            <span>Xem Shop</span>
          </button>
        </div>
      </section>

      {/* 3. PRODUCT SPECS + RICH SELLER DESCRIPTION (With Images) */}
      <section className="rounded-3xl border border-white/15 bg-black/35 backdrop-blur-2xl p-5 sm:p-7 space-y-6">
        <div>
          <h3 className="text-base font-bold uppercase tracking-wider text-white mb-4 border-b border-white/10 pb-2">
            Chi tiết sản phẩm
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-8 text-xs sm:text-sm">
            <div className="flex justify-between py-1.5 border-b border-white/8">
              <span className="text-white/60">Danh mục</span>
              <span className="font-semibold text-white capitalize">{product.category || 'Tổng hợp'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/8">
              <span className="text-white/60">Thương hiệu / Nhà bán</span>
              <span className="font-semibold text-white">{product.sellerName || 'Net108Khai'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/8">
              <span className="text-white/60">Trạng thái 3D</span>
              <span className="font-semibold text-emerald-300">Hỗ trợ xem xoay 360°</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-white/8">
              <span className="text-white/60">Kho hàng</span>
              <span className="font-semibold text-white">{selectedVariant.stock} sản phẩm</span>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-base font-bold uppercase tracking-wider text-white mb-3 border-b border-white/10 pb-2">
            Mô tả sản phẩm từ Người bán
          </h3>
          <div className="space-y-4 text-sm leading-relaxed text-white/85">
            <p>
              {product.description ||
                `${product.name} được thiết kế tinh tế, chất lượng cao, phù hợp cho nhu cầu học tập, làm việc và sử dụng hàng ngày.`}
            </p>
            <ul className="list-disc pl-5 space-y-1 text-white/80">
              <li>Hình ảnh và mô hình 3D thực tế giúp bạn kiểm tra từng góc cạnh trước khi đặt mua.</li>
              <li>Cam kết sản phẩm đúng mô tả, đóng gói cẩn thận chống va đập.</li>
              <li>Hỗ trợ đổi trả trong vòng 7 ngày nếu có lỗi từ nhà sản xuất.</li>
            </ul>

            {/* Rich Seller Description Images */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                <ImageIcon className="w-4 h-4" />
                <span>Hình ảnh chi tiết từ Người bán</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {galleryImages.slice(0, 2).map((img, i) => (
                  <div key={i} className="rounded-2xl overflow-hidden border border-white/15 bg-black/20">
                    <img src={img} alt={`Mô tả ${product.name} ${i + 1}`} className="w-full h-64 object-cover" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. CUSTOMER REVIEWS */}
      <section className="rounded-3xl border border-white/15 bg-black/35 backdrop-blur-2xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-base font-bold uppercase tracking-wider text-white">
              Đánh giá sản phẩm
            </h3>
            <p className="text-xs text-amber-400 font-bold mt-1">
              {(product.rating ?? 4.9).toFixed(1)} trên 5 ★
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: '5', label: '5 Sao' },
              { id: '4', label: '4 Sao' },
              { id: 'photo', label: 'Có hình ảnh' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReviewFilter(f.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                  reviewFilter === f.id
                    ? 'bg-[#0A5C36] border-[#0A5C36] text-white'
                    : 'bg-white/8 border-white/15 text-white/80 hover:bg-white/15'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 divide-y divide-white/10">
          {[
            {
              user: 'Minh Anh',
              stars: 5,
              variant: selectedVariant.name,
              comment: 'Xem 3D trước khi mua rất tiện, nhận hàng đúng như mô tả, đóng gói kỹ.',
              time: '2 ngày trước',
            },
            {
              user: 'Hoàng Nam',
              stars: 5,
              variant: variants[0].name,
              comment: 'Giao hàng nhanh, chất lượng tốt so với tầm giá. Sẽ ủng hộ shop tiếp!',
              time: '5 ngày trước',
            },
          ].map((rev, idx) => (
            <div key={idx} className="pt-3 first:pt-0 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">{rev.user}</span>
                <span className="text-white/50">{rev.time}</span>
              </div>
              <div className="flex items-center gap-1 text-amber-400 text-xs">
                {'★'.repeat(rev.stars)}
                <span className="text-white/55 ml-2">Phân loại: {rev.variant}</span>
              </div>
              <p className="text-xs sm:text-sm text-white/85">{rev.comment}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. RELATED PRODUCTS */}
      {relatedProducts.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-bold text-white">Sản phẩm tương tự</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {relatedProducts.slice(0, 4).map((rp) => {
              const rpPrice = rp.variants?.length ? Math.min(...rp.variants.map((v) => v.priceVnd)) : 149000;
              return (
                <button
                  key={rp.id}
                  type="button"
                  onClick={() => onSelectRelated(rp)}
                  className="text-left rounded-2xl border border-white/15 bg-black/35 p-3 hover:border-[#0A5C36] transition-all cursor-pointer"
                >
                  <img
                    src={rp.imageUrl || '/assets/catalog_mockups/cat_nha_gia_kim.jpg'}
                    alt={rp.name}
                    className="w-full h-36 object-cover rounded-xl mb-2"
                  />
                  <p className="text-xs font-bold text-white line-clamp-2">{rp.name}</p>
                  <p className="text-xs font-bold text-emerald-300 mt-1">{formatVnd(rpPrice)}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}
      {cameraOpen &&
        (product.category === 'fashion' ? (
          <FashionTryOnModal
            product={product}
            initialMode="live-camera"
            onClose={() => setCameraOpen(false)}
            onAddToCart={(variant, quantity, prod) => onAddToCart(prod, variant, quantity)}
            onOpenCheckout={() => {
              setCameraOpen(false);
              onBuyNow(product, selectedVariant, qty);
            }}
          />
        ) : (
          <Camera3DExperience product={product} relatedProducts={relatedProducts} onClose={() => setCameraOpen(false)} />
        ))}
    </div>
    </div>
  );
};
