import React, { useState, useEffect } from 'react';
import { ArrowLeft, ShoppingBag, Sparkles, Check, Receipt, Camera } from 'lucide-react';
import type { Product, Variant, CartLine } from '../../types';
import { formatVnd } from '../../api';
import { LiveCameraTryOn } from './LiveCameraTryOn';

export type TryOnStudioMode = 'maison-edit' | 'live-camera';

interface FashionTryOnModalProps {
  product: Product | null;
  initialMode?: TryOnStudioMode;
  onClose: () => void;
  onAddToCart?: (variant: Variant, quantity: number, product: Product) => void;
  onAddCustomLines?: (lines: CartLine[]) => void;
  onOpenCheckout?: () => void;
  cartCount?: number;
}

export const FashionTryOnModal: React.FC<FashionTryOnModalProps> = ({
  product,
  initialMode = 'maison-edit',
  onClose,
  onAddToCart,
  onAddCustomLines,
  onOpenCheckout,
  cartCount = 0,
}) => {
  const [studioMode, setStudioMode] = useState<TryOnStudioMode>(initialMode);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [addedNotice, setAddedNotice] = useState(false);

  const activeVariant = product?.variants?.[selectedVariantIdx] ?? product?.variants?.[0];

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'MAISON_EDIT_ADD_LOOK' && Array.isArray(data.pieces)) {
        const lines: CartLine[] = data.pieces.map((p: any) => ({
          variantId: `maison-edit-${p.key}`,
          sku: `ME-${String(p.key || 'ITEM').toUpperCase()}`,
          name: `${p.name} (${String(p.store || 'Maison Edit').toUpperCase()})`,
          priceVnd: typeof p.priceVnd === 'number' ? p.priceVnd : Math.round((Number(p.price) || 30) * 25000),
          quantity: 1,
          sellerId: 'maison-edit-studio',
          sellerName: 'Maison Edit Studio',
          warehouseId: 'Kho Thời Trang HCM',
        }));
        if (onAddCustomLines) {
          onAddCustomLines(lines);
        }
      } else if (data.type === 'VIRTUALFIT_CHECKOUT' && data.item) {
        const it = data.item;
        const size = data.size || 'M';
        const line: CartLine = {
          variantId: `vf-${String(it.n || 'item').toLowerCase().replace(/\s+/g, '-')}-${size}`,
          sku: `VF-${size}`,
          name: `${it.n || 'Trang phục VirtualFit'} (Size ${size})`,
          priceVnd: typeof data.priceVnd === 'number' ? data.priceVnd : Math.round((Number(it.p) || 45) * 25000),
          quantity: 1,
          sellerId: 'virtual-fit-studio',
          sellerName: 'VirtualFit Men Studio',
          warehouseId: 'Kho Thời Trang HCM',
        };
        if (onAddCustomLines) {
          onAddCustomLines([line]);
        }
        if (onOpenCheckout) {
          onClose();
          onOpenCheckout();
        }
      } else if (data.type === 'RUNWAY_ADD_TO_CART') {
        const rawPrice = typeof data.price === 'string'
          ? Number(data.price.replace(/[^0-9.]/g, '')) || 100
          : Number(data.price) || 100;
        const priceVnd = rawPrice > 10000 ? rawPrice : Math.round(rawPrice * 25000);
        const qty = Number(data.quantity) || 1;
        const size = data.size || 'M';
        const itemName = data.option ? `${data.name} - ${data.option} (Size ${size})` : `${data.name || 'Maison Vell Piece'}`;
        const line: CartLine = {
          variantId: `mv-${itemName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
          sku: `MV-${size}`,
          name: itemName,
          priceVnd,
          quantity: qty,
          sellerId: 'maison-vell-runway',
          sellerName: 'Maison Vell Runway',
          warehouseId: 'Kho Thời Trang HCM',
        };
        if (onAddCustomLines) {
          onAddCustomLines([line]);
        }
        if (data.buyNow && onOpenCheckout) {
          onClose();
          onOpenCheckout();
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onAddCustomLines, onOpenCheckout, onClose]);

  const handleAddCurrent = () => {
    if (product && activeVariant && onAddToCart) {
      onAddToCart(activeVariant, 1, product);
    }
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const handleDirectCheckout = () => {
    if (cartCount === 0 && product && activeVariant && onAddToCart) {
      onAddToCart(activeVariant, 1, product);
    }
    if (onOpenCheckout) {
      onClose();
      onOpenCheckout();
    }
  };

  const iframeRef = React.useRef<HTMLIFrameElement | null>(null);
  const iframeSrc = '/maison-edit/index.html?v=17';

  const sendProductToIframe = React.useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !product) return;
    const priceVnd = activeVariant?.priceVnd ?? product.variants?.[0]?.priceVnd ?? 590000;
    const TRYON_MAP: Record<string, string> = {
      'mimosa-01': '/assets/fashion/tryon-mimosa-01.png',
      'mimosa-02': '/assets/fashion/tryon-mimosa-02.png',
      'mimosa-03': '/assets/fashion/tryon-mimosa-03.png',
      'mimosa-04': '/assets/fashion/tryon-mimosa-04.png',
      'mimosa-05': '/assets/fashion/tryon-mimosa-05.png',
      'mimosa-06': '/assets/fashion/tryon-mimosa-06.png',
      'mimosa-07': '/assets/fashion/tryon-mimosa-07.png',
      'mimosa-08': '/assets/fashion/tryon-mimosa-08.png',
    };
    const tryonImg = TRYON_MAP[product.id];
    win.postMessage(
      {
        type: 'MAISON_EDIT_INJECT_PRODUCT',
        product: {
          id: product.id,
          name: product.name,
          imageUrl: product.imageUrl || '/assets/fashion/mimosa-01-blouse.jpg',
          tryonImg,
          priceVnd,
          sellerName: product.sellerName || 'Mimosa Joy',
        },
      },
      '*'
    );
  }, [product, activeVariant]);

  useEffect(() => {
    const t = setTimeout(sendProductToIframe, 400);
    return () => clearTimeout(t);
  }, [sendProductToIframe]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0F1F17] text-white">
      {/* Top Studio Control Header */}
      <header className="min-h-14 border-b border-white/15 bg-[#0A3824] px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại Quần áo</span>
          </button>

          {product && (
            <div className="hidden lg:flex items-center gap-2.5 border-l border-white/15 pl-3">
              <span className="text-xs font-bold text-white truncate max-w-[200px]">
                {product.name}
              </span>
              {activeVariant && (
                <span className="rounded-lg bg-emerald-400/20 border border-emerald-300/30 px-2 py-0.5 text-xs font-bold text-emerald-200">
                  {formatVnd(activeVariant.priceVnd)}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Studio Mode Switcher: Maison Edit vs Live Camera AR */}
        <div className="flex items-center gap-1 rounded-xl bg-black/25 border border-white/15 p-1">
          <button
            type="button"
            onClick={() => setStudioMode('maison-edit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              studioMode === 'maison-edit'
                ? 'bg-white text-[#0A3824] shadow-xs'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mẫu 360° (Maison Edit)</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('live-camera')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              studioMode === 'live-camera'
                ? 'bg-emerald-400 text-[#071A10] shadow-xs'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Thử qua Camera (Live AR)</span>
          </button>
        </div>

        {/* Right Variant, Cart & Checkout Invoice Actions */}
        <div className="flex items-center gap-2">
          {product && product.variants.length > 1 && (
            <select
              value={selectedVariantIdx}
              onChange={(e) => setSelectedVariantIdx(Number(e.target.value))}
              className="h-9 rounded-xl border border-white/20 bg-white/10 px-2.5 text-xs font-semibold text-white outline-none"
            >
              {product.variants.map((v, idx) => (
                <option key={v.id} value={idx} className="text-slate-900">
                  {v.name} · {formatVnd(v.priceVnd)}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleAddCurrent}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-3.5 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            {addedNotice ? (
              <>
                <Check className="h-4 w-4 text-emerald-300" />
                <span>Đã thêm!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Thêm vào giỏ</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDirectCheckout}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 text-xs font-extrabold text-[#14291D] transition-colors cursor-pointer shadow-sm"
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Thanh toán{cartCount > 0 ? ` (${cartCount})` : ''}</span>
          </button>
        </div>
      </header>

      {/* Main Interactive Try-On Canvas */}
      <div className="relative flex-1 w-full h-full bg-[#efede9] overflow-hidden">
        {studioMode === 'live-camera' ? (
          <LiveCameraTryOn product={product} />
        ) : (
          <iframe
            ref={iframeRef}
            src={iframeSrc}
            onLoad={sendProductToIframe}
            title="Thử quần áo trên người mẫu"
            className="w-full h-full border-0"
          />
        )}
      </div>
    </div>
  );
};
