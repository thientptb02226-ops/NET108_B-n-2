import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Rotate3D,
  ShoppingBag,
  LayoutGrid,
  Layers,
  Check,
  RefreshCw,
} from 'lucide-react';
import type { Product, Variant } from '../../types';
import { formatVnd } from '../../api';
import { ProductModelViewer } from './ProductModelViewer';
import { getProductModelGallery, resolveProduct3dModelUrl } from '../../data/productModelGallery';

interface StudyAndStationery3DModalProps {
  initialProduct: Product;
  allCategoryProducts: Product[];
  categoryTitle: string;
  onClose: () => void;
  onAddToCart: (variant: Variant, quantity: number, product: Product) => void;
  onOpenCart: () => void;
  cartCount: number;
}

interface VisualVariant {
  variant: Variant;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shortLabel: string;
  tintFilter: string;
}

const PALETTES = [
  {
    primary: '#B5895A',
    secondary: '#8C6239',
    accent: '#E6CBA8',
    tint: 'none',
  },
  {
    primary: '#2E5A44',
    secondary: '#1E3F2E',
    accent: '#A3C9B3',
    tint: 'hue-rotate(85deg) saturate(1.15)',
  },
  {
    primary: '#3A3D42',
    secondary: '#222428',
    accent: '#9CA3AF',
    tint: 'grayscale(0.75) contrast(1.15)',
  },
  {
    primary: '#8C3B2B',
    secondary: '#5E2418',
    accent: '#E5A99C',
    tint: 'hue-rotate(-35deg) saturate(1.2)',
  },
  {
    primary: '#3B5978',
    secondary: '#253B52',
    accent: '#A8C5E2',
    tint: 'hue-rotate(175deg) saturate(1.1)',
  },
];

function buildVisualVariants(product: Product): VisualVariant[] {
  const raw =
    product.variants && product.variants.length > 0
      ? product.variants
      : [
          {
            id: `${product.id}-v1`,
            sku: 'SKU-01',
            name: 'Mẫu Tiêu Chuẩn 01',
            priceVnd: 125000,
            stock: 40,
          },
        ];

  // If DB product only has 1 or 2 variants, ensure at least 3 visual variants so the 3-item 3D showcase works seamlessly,
  // while if DB has 3, 4, 5+ variants, render the exact number of variants from DB!
  const list: Variant[] =
    raw.length >= 3
      ? raw
      : [
          ...raw,
          ...(raw.length === 1
            ? [
                {
                  ...raw[0],
                  id: `${raw[0].id}-alt2`,
                  sku: `${raw[0].sku}-GRN`,
                  name: `${raw[0].name} · Xanh Rừng`,
                },
                {
                  ...raw[0],
                  id: `${raw[0].id}-alt3`,
                  sku: `${raw[0].sku}-CHR`,
                  name: `${raw[0].name} · Đen Nhám`,
                },
              ]
            : [
                {
                  ...raw[0],
                  id: `${raw[0].id}-alt3`,
                  sku: `${raw[0].sku}-CHR`,
                  name: `${raw[0].name} · Đen Nhám`,
                },
              ]),
        ];

  return list.map((v, idx) => {
    const pal = PALETTES[idx % PALETTES.length];
    return {
      variant: v,
      primaryColor: pal.primary,
      secondaryColor: pal.secondary,
      accentColor: pal.accent,
      shortLabel: v.name.split('·')[0].trim().toUpperCase(),
      tintFilter: pal.tint,
    };
  });
}

function isPenLike(product: Product): boolean {
  const n = `${product.id} ${product.name}`.toLowerCase();
  return n.includes('viết') || n.includes('bút') || n.includes('pen') || n.includes('highlight');
}

function isNotebookLike(product: Product): boolean {
  const n = `${product.id} ${product.name}`.toLowerCase();
  return (
    n.includes('sổ') ||
    n.includes('planner') ||
    n.includes('bìa') ||
    n.includes('giấy') ||
    n.includes('note')
  );
}

export const StudyAndStationery3DModal: React.FC<StudyAndStationery3DModalProps> = ({
  initialProduct,
  allCategoryProducts,
  categoryTitle,
  onClose,
  onAddToCart,
  onOpenCart,
  cartCount,
}) => {
  const [currentProduct, setCurrentProduct] = useState<Product>(initialProduct);
  const visualVariants = buildVisualVariants(currentProduct);
  const modelGallery = getProductModelGallery(currentProduct);
  const fallbackGlbSrc = resolveProduct3dModelUrl(currentProduct);
  const [activeIndex, setActiveIndex] = useState(0);

  // 360° Drag-to-Rotate state for the center active 3D object
  const [rotY, setRotY] = useState(-22);
  const [rotX, setRotX] = useState(14);
  const [isDragging, setIsDragging] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [addedToast, setAddedToast] = useState(false);

  const dragRef = useRef<{ startX: number; startY: number; ry: number; rx: number }>({
    startX: 0,
    startY: 0,
    ry: -22,
    rx: 14,
  });

  useEffect(() => {
    setActiveIndex(0);
    setRotY(-22);
    setRotX(14);
  }, [currentProduct.id]);

  useEffect(() => {
    if (!autoSpin || isDragging) return;
    let raf = 0;
    const tick = () => {
      setRotY((prev) => (prev + 0.9) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoSpin, isDragging]);

  const activeVis = visualVariants[activeIndex] ?? visualVariants[0];
  const totalVariants = visualVariants.length;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    setAutoSpin(false);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      ry: rotY,
      rx: rotX,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setRotY(dragRef.current.ry + dx * 0.9);
    setRotX(Math.max(-55, Math.min(55, dragRef.current.rx - dy * 0.5)));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const stepVariant = (dir: -1 | 1) => {
    setActiveIndex((prev) => (prev + dir + totalVariants) % totalVariants);
    setRotY(-22);
    setRotX(14);
  };

  const handleAddActiveToCart = () => {
    if (!activeVis) return;
    onAddToCart(activeVis.variant, 1, currentProduct);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2000);
  };

  const penMode = isPenLike(currentProduct);
  const notebookMode = isNotebookLike(currentProduct);

  // Render a true 3D Pen / Stylus cylinder model when product is a pen/marker
  const render3DPenObject = (vis: VisualVariant, isCenter: boolean) => {
    const ry = isCenter ? rotY : -18;
    const rx = isCenter ? rotX : 12;
    return (
      <div
        className="relative flex items-center justify-center"
        style={{
          width: '280px',
          height: '280px',
          perspective: '1200px',
        }}
      >
        <div
          style={{
            width: '240px',
            height: '240px',
            position: 'relative',
            transformStyle: 'preserve-3d',
            transform: `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(-32deg)`,
            transition: isDragging && isCenter ? 'none' : 'transform 0.35s cubic-bezier(.2,.8,.2,1)',
          }}
        >
          {/* Pen Main Barrel Front & Back Faces (True 3D Cylinder Prism) */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
            <div
              key={angle}
              className="absolute left-1/2 top-6 -ml-[14px] rounded-t-full"
              style={{
                width: '28px',
                height: '185px',
                background: `linear-gradient(90deg, ${vis.secondaryColor}, ${vis.primaryColor} 50%, ${vis.accentColor} 85%, ${vis.secondaryColor})`,
                transform: `rotateY(${angle}deg) translateZ(13px)`,
                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.35)',
              }}
            >
              {/* Metallic Center Ring */}
              <div
                className="w-full h-3.5 mt-20"
                style={{
                  background: 'linear-gradient(90deg, #b8860b, #ffd700 50%, #996515)',
                }}
              />
              {/* Brand Engraving on Barrel */}
              {angle === 0 && (
                <div className="mt-3 text-center font-mono text-[8px] font-bold tracking-widest text-white/90 uppercase">
                  NET108 · {vis.variant.sku.slice(-4)}
                </div>
              )}
            </div>
          ))}

          {/* Pen Pocket Clip (3D protruding golden/silver clip) */}
          <div
            className="absolute left-1/2 top-9 -ml-[4px] rounded-full shadow-md"
            style={{
              width: '8px',
              height: '68px',
              background: 'linear-gradient(180deg, #fceabb, #f8b500 50%, #b8860b)',
              transform: 'translateZ(22px)',
            }}
          />

          {/* Pen Top Cap Crown */}
          <div
            className="absolute left-1/2 top-3 -ml-[13px] rounded-full"
            style={{
              width: '26px',
              height: '14px',
              background: 'radial-gradient(circle, #ffd700, #996515)',
              transform: 'translateZ(0px)',
            }}
          />

          {/* Pen Metallic Nib / Cone Tip at Bottom */}
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <div
              key={`nib-${angle}`}
              className="absolute left-1/2 top-[190px] -ml-[11px]"
              style={{
                width: '22px',
                height: '44px',
                clipPath: 'polygon(15% 0%, 85% 0%, 50% 100%)',
                background: 'linear-gradient(180deg, #e5e7eb, #9ca3af 60%, #fbbf24)',
                transform: `rotateY(${angle}deg) translateZ(7px)`,
              }}
            />
          ))}
        </div>
      </div>
    );
  };

  // Render a true 3D Notebook / Planner / Stationery Folder or Study Tool 3D Block
  const render3DObjectBox = (vis: VisualVariant, isCenter: boolean) => {
    if (penMode) return render3DPenObject(vis, isCenter);

    const ry = isCenter ? rotY : -20;
    const rx = isCenter ? rotX : 10;
    const width = notebookMode ? 205 : 225;
    const height = notebookMode ? 275 : 235;
    const depth = notebookMode ? 36 : 44;
    const halfD = depth / 2;

    return (
      <div
        className="relative flex items-center justify-center"
        style={{
          width: '280px',
          height: '295px',
          perspective: '1300px',
        }}
      >
        <div
          style={{
            width: `${width}px`,
            height: `${height}px`,
            position: 'relative',
            transformStyle: 'preserve-3d',
            transform: `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(-4deg)`,
            transition: isDragging && isCenter ? 'none' : 'transform 0.35s cubic-bezier(.2,.8,.2,1)',
          }}
        >
          {/* FRONT FACE */}
          <div
            className="absolute inset-0 rounded-2xl overflow-hidden border border-black/15 shadow-2xl bg-white"
            style={{
              transform: `translateZ(${halfD}px)`,
            }}
          >
            <img
              src={currentProduct.imageUrl || '/assets/products/demo-notebook.jpg'}
              alt={vis.variant.name}
              className="w-full h-full object-cover pointer-events-none"
              style={{ filter: vis.tintFilter }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(135deg, rgba(255,255,255,0.22), transparent 50%, ${vis.primaryColor}33)`,
              }}
            />
            {/* Color / Variant Tag Strip */}
            <div
              className="absolute bottom-3 left-3 right-3 rounded-xl px-3 py-1.5 text-white shadow-md flex items-center justify-between"
              style={{ backgroundColor: `${vis.secondaryColor}E6` }}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider truncate">
                {vis.variant.name}
              </span>
              <span className="font-mono text-[10px] opacity-85 ml-2 shrink-0">360°</span>
            </div>
          </div>

          {/* BACK FACE (Visible when rotated 180°) */}
          <div
            className="absolute inset-0 rounded-2xl p-5 flex flex-col justify-between text-white border border-white/20 shadow-2xl"
            style={{
              backgroundColor: vis.secondaryColor,
              transform: `rotateY(180deg) translateZ(${halfD}px)`,
            }}
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                NET108KHAI · 3D STUDIO
              </span>
              <h4 className="mt-2 font-serif text-base font-bold">{currentProduct.name}</h4>
              <p className="mt-1 text-xs opacity-90">{vis.variant.name}</p>
              <p className="mt-3 text-[11px] leading-relaxed opacity-80">
                {currentProduct.description}
              </p>
            </div>
            <div className="pt-3 border-t border-white/20 flex items-center justify-between text-xs">
              <span className="font-mono">{vis.variant.sku}</span>
              <span className="font-bold">{formatVnd(vis.variant.priceVnd)}</span>
            </div>
          </div>

          {/* LEFT SPINE FACE */}
          <div
            className="absolute top-2 bottom-2 rounded-sm flex items-center justify-center"
            style={{
              width: `${depth}px`,
              left: `-${halfD}px`,
              backgroundColor: vis.primaryColor,
              transform: 'rotateY(-90deg)',
            }}
          >
            <span
              className="font-mono text-[10px] font-bold tracking-widest text-white/90 uppercase whitespace-nowrap"
              style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
            >
              {vis.shortLabel}
            </span>
          </div>

          {/* RIGHT EDGE FACE (Paper pages or Metallic/Wood thickness) */}
          <div
            className="absolute top-2 bottom-2"
            style={{
              width: `${depth}px`,
              right: `-${halfD}px`,
              background: notebookMode
                ? 'repeating-linear-gradient(90deg, #faf7f0 0px, #e39 2px, #faf7f0 4px)'
                : `linear-gradient(180deg, ${vis.primaryColor}, ${vis.secondaryColor})`,
              transform: 'rotateY(90deg)',
            }}
          />

          {/* TOP FACE */}
          <div
            className="absolute left-2 right-2"
            style={{
              height: `${depth}px`,
              top: `-${halfD}px`,
              background: notebookMode
                ? 'repeating-linear-gradient(0deg, #faf7f0 0px, #e5dec9 2px, #faf7f0 4px)'
                : vis.accentColor,
              transform: 'rotateX(90deg)',
            }}
          />

          {/* BOTTOM FACE */}
          <div
            className="absolute left-2 right-2"
            style={{
              height: `${depth}px`,
              bottom: `-${halfD}px`,
              backgroundColor: vis.secondaryColor,
              transform: 'rotateX(-90deg)',
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#FDFCF9] text-[#1C241E] font-sans select-none overflow-hidden">
      {/* Top Minimalist Header (Matching VELOUR / KINTO° Reference) */}
      <header className="h-16 px-5 sm:px-10 border-b border-black/8 flex items-center justify-between gap-4 shrink-0 bg-white/90 backdrop-blur-md z-30">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white hover:bg-[#EDF5EC] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#14291D] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại danh sách</span>
          </button>
          <span className="hidden md:inline-block text-xs font-semibold uppercase tracking-widest text-[#68776B]">
            {categoryTitle} · {totalVariants} MẪU TRONG CƠ SỞ DỮ LIỆU
          </span>
        </div>

        {/* Center Brand Title */}
        <div className="text-center">
          <span className="font-serif text-xl sm:text-2xl font-light tracking-[0.28em] uppercase text-[#14291D]">
            NET108 STUDIO
          </span>
          <span className="block text-[9px] uppercase tracking-[0.22em] text-[#7A8A7D]">
            3D 360° INTERACTIVE SHOWCASE
          </span>
        </div>

        {/* Right Controls: Auto-Spin + Cart + View Switcher */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoSpin(!autoSpin)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              autoSpin
                ? 'bg-[#0D4A2E] text-white'
                : 'border border-black/15 bg-white text-[#14291D] hover:bg-[#F3F6F1]'
            }`}
            title="Tự động xoay 360 độ"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${autoSpin ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{autoSpin ? 'Đang xoay 360°' : 'Tự xoay 360°'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white hover:bg-[#F3F6F1] px-3.5 py-2 text-xs font-bold text-[#14291D] cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {cartCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0D4A2E] text-white text-[10px] font-bold grid place-items-center">
                {cartCount}
              </span>
            )}
          </button>

          <div className="hidden sm:flex items-center rounded-lg border border-black/12 p-0.5 bg-[#F5F6F2]">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-[#68776B] hover:text-[#14291D] cursor-pointer"
              title="Chế độ lưới"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <span
              className="p-1.5 rounded-md bg-[#8FA38A] text-white"
              title="Chế độ 3D Carousel"
            >
              <Layers className="w-4 h-4" />
            </span>
          </div>
        </div>
      </header>

      {/* Main Stage Area */}
      <div className="relative flex-1 flex flex-col justify-between px-6 sm:px-12 py-6 overflow-hidden">
        {/* Giant Background Ghost Wordmark (Like "TINY" in Image 2) */}
        <div
          className="pointer-events-none fixed inset-x-0 top-1/2 -translate-y-1/2 text-center font-sans font-black uppercase tracking-tighter select-none z-0"
          style={{
            fontSize: 'clamp(90px, 19vw, 260px)',
            color: 'rgba(218, 224, 212, 0.28)',
            lineHeight: 0.85,
          }}
        >
          {penMode ? 'STYLUS' : notebookMode ? 'PLANNER' : 'STUDIO'}
        </div>

        {/* Left Stacked Outlined Product Switcher (Exact match to VELOUR Image 1: Solid Active + Outlined Inactive) */}
        <aside className="relative z-20 md:absolute md:left-10 md:top-10 max-w-xs space-y-1">
          {allCategoryProducts.map((prod) => {
            const isCurrent = prod.id === currentProduct.id;
            const shortTitle = prod.name.split('(')[0].split(' ').slice(0, 3).join(' ').toUpperCase();
            return (
              <button
                key={prod.id}
                type="button"
                onClick={() => setCurrentProduct(prod)}
                className="block text-left transition-transform hover:translate-x-1 cursor-pointer leading-none py-0.5"
              >
                <span
                  className="font-sans font-extrabold uppercase tracking-tight text-2xl sm:text-3xl lg:text-4xl block"
                  style={
                    isCurrent
                      ? { color: '#1F2621' }
                      : {
                          color: 'transparent',
                          WebkitTextStroke: '1.3px #9EB398',
                        }
                  }
                >
                  {shortTitle}
                </span>
              </button>
            );
          })}
          <div className="pt-3">
            <div className="w-8 h-0.5 bg-[#1F2621] mb-2" />
            <p className="text-xs font-semibold text-[#546357] max-w-[210px] leading-relaxed">
              {currentProduct.name}
            </p>
            <p className="text-[11px] text-[#7A8A7D] mt-1">
              Có <strong>{totalVariants} mẫu</strong> · Ấn giữ chuột vào mẫu chính để xoay 360° hoặc bấm mẫu bên cạnh để chuyển.
            </p>
          </div>
        </aside>

        {/* CENTER 3D MULTI-VARIANT TRIO / CAROUSEL STAGE */}
        <div className="relative z-10 flex-1 flex items-center justify-center my-auto min-h-[340px]">
          {/* Left Arrow */}
          <button
            type="button"
            onClick={() => stepVariant(-1)}
            className="absolute left-2 sm:left-1/4 z-30 w-11 h-11 rounded-full border border-black/12 bg-white/85 hover:bg-white shadow-md grid place-items-center text-[#14291D] transition-transform active:scale-90 cursor-pointer"
            aria-label="Mẫu trước"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={() => stepVariant(1)}
            className="absolute right-2 sm:right-1/4 z-30 w-11 h-11 rounded-full border border-black/12 bg-white/85 hover:bg-white shadow-md grid place-items-center text-[#14291D] transition-transform active:scale-90 cursor-pointer"
            aria-label="Mẫu tiếp theo"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Render All N Variants from DB:
              - Center active variant: sharp (blur 0), large (scale 1), 360° drag-to-rotate!
              - Other variants: positioned behind on left & right, smaller (scale 0.62) and softly blurred (blur 3.5px)! */}
          <div className="relative w-full max-w-4xl h-[340px] flex items-center justify-center">
            {visualVariants.map((vis, idx) => {
              // Compute circular relative offset from activeIndex
              let offset = idx - activeIndex;
              if (offset > totalVariants / 2) offset -= totalVariants;
              if (offset < -totalVariants / 2) offset += totalVariants;

              const isCenter = offset === 0;
              const absOff = Math.abs(offset);

              // Position & visual styling matching the VELOUR image
              const translateX = offset * 265;
              const translateY = isCenter ? -10 : 18 * absOff;
              const scale = isCenter ? 1 : Math.max(0.48, 0.64 - (absOff - 1) * 0.14);
              const blurPx = isCenter ? 0 : 3.2 * absOff;
              const opacity = isCenter ? 1 : Math.max(0.25, 0.68 - (absOff - 1) * 0.25);
              const zIndex = isCenter ? 30 : 20 - absOff;

              const glbModel =
                modelGallery.length > 0
                  ? modelGallery[idx % modelGallery.length]
                  : fallbackGlbSrc
                  ? { src: fallbackGlbSrc, name: currentProduct.name }
                  : null;
              const useGlbViewer = Boolean(glbModel);

              return (
                <div
                  key={vis.variant.id}
                  onClick={() => {
                    if (!isCenter) {
                      setActiveIndex(idx);
                      setRotY(-22);
                      setRotX(14);
                    }
                  }}
                  onPointerDown={isCenter && !useGlbViewer ? handlePointerDown : undefined}
                  onPointerMove={isCenter && !useGlbViewer ? handlePointerMove : undefined}
                  onPointerUp={isCenter && !useGlbViewer ? handlePointerUp : undefined}
                  onPointerCancel={isCenter && !useGlbViewer ? handlePointerUp : undefined}
                  style={{
                    position: 'absolute',
                    transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${scale})`,
                    filter: blurPx > 0 ? `blur(${blurPx}px)` : 'none',
                    opacity,
                    zIndex,
                    transition: isDragging && isCenter ? 'none' : 'all 0.55s cubic-bezier(.2,.8,.2,1)',
                  }}
                  className={`flex flex-col items-center ${
                    isCenter ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer hover:opacity-85'
                  }`}
                >
                  {/* Decorative Soft Sage Circle Behind Center Item (Matching VELOUR Image 1) */}
                  {isCenter && (
                    <div
                      className="pointer-events-none absolute -top-2 right-6 w-16 h-16 rounded-full"
                      style={{ backgroundColor: 'rgba(163, 184, 153, 0.22)' }}
                    />
                  )}

                  {/* The 3D Rotatable Model */}
                  {glbModel ? (
                    <div
                      className={`${
                        isCenter ? 'w-[300px] h-[300px] sm:w-[340px] sm:h-[340px]' : 'w-[220px] h-[220px] pointer-events-none'
                      } relative z-10`}
                    >
                      <ProductModelViewer
                        src={glbModel.src}
                        name={`${currentProduct.name} - ${glbModel.name}`}
                      />
                    </div>
                  ) : (
                    render3DObjectBox(vis, isCenter)
                  )}

                  {/* Soft Green Floor Shadow Ellipse (Matching VELOUR Image 1) */}
                  <div
                    className="pointer-events-none mt-2 rounded-full transition-all duration-500"
                    style={{
                      width: isCenter ? '210px' : '150px',
                      height: '14px',
                      background:
                        'radial-gradient(ellipse at center, rgba(118, 156, 120, 0.42) 0%, rgba(118, 156, 120, 0) 72%)',
                      filter: 'blur(3px)',
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Center Product Info & Action Block (Matching VELOUR "LUMEN / Dune Oversized | 310$ / SEE MORE") */}
        <div className="relative z-20 text-center max-w-xl mx-auto pb-2">
          {/* Interactive Hint Pill */}
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EFF4EC] border border-[#DCE5D8] px-3.5 py-1 text-[11px] font-bold text-[#1D432E] mb-2">
            <Rotate3D className="w-3.5 h-3.5" />
            <span>
              Góc xoay 3D: {Math.round(((rotY % 360) + 360) % 360)}° · Giữ chuột kéo xoay 360° hoặc bấm mẫu mờ 2 bên
            </span>
          </div>

          {/* Big Bold Title */}
          <h1 className="font-sans text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#1E2420]">
            {activeVis?.shortLabel || currentProduct.name}
          </h1>

          {/* Subtitle & Price */}
          <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#5A655D]">
            {activeVis?.variant.name} &nbsp;|&nbsp;{' '}
            <strong className="text-[#0D4A2E] font-bold">
              {activeVis ? formatVnd(activeVis.variant.priceVnd) : ''}
            </strong>
          </p>

          {/* Variant Color Dots / Sample Switcher Pills */}
          <div className="mt-3.5 flex items-center justify-center gap-2.5">
            {visualVariants.map((vis, idx) => (
              <button
                key={vis.variant.id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setRotY(-22);
                  setRotX(14);
                }}
                title={vis.variant.name}
                className={`group flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all cursor-pointer ${
                  activeIndex === idx
                    ? 'bg-[#1F2621] text-white shadow-md scale-105'
                    : 'bg-[#EEF2EC] text-[#546357] hover:bg-[#DCE5D8]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-white/60 shrink-0"
                  style={{ backgroundColor: vis.primaryColor }}
                />
                <span>Mẫu {idx + 1}</span>
              </button>
            ))}
          </div>

          {/* Bottom CTA Pill Button ("SEE MORE / THÊM VÀO GIỎ HÀNG") */}
          <div className="mt-4 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleAddActiveToCart}
              className="inline-flex items-center gap-2 rounded-full bg-[#E8EFE9] hover:bg-[#0D4A2E] text-[#1E2420] hover:text-white border border-[#C8D6CA] px-8 py-3 text-xs font-extrabold uppercase tracking-[0.16em] shadow-sm transition-all cursor-pointer"
            >
              {addedToast ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>ĐÃ THÊM MẪU NÀY VÀO GIỎ</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>CHỌN MUA MẪU NÀY · {activeVis ? formatVnd(activeVis.variant.priceVnd) : ''}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
