import React, { useState } from 'react';
import { ArrowLeft, ShoppingBag, Sparkles, User, Rotate3D, Check } from 'lucide-react';
import type { Product, Variant } from '../../types';
import { formatVnd } from '../../api';

export type TryOnStudioMode = 'virtual-fit' | 'maison-edit' | 'maison-vell';

interface FashionTryOnModalProps {
  product: Product | null;
  initialMode?: TryOnStudioMode;
  onClose: () => void;
  onAddToCart?: (variant: Variant, quantity: number, product: Product) => void;
}

export const FashionTryOnModal: React.FC<FashionTryOnModalProps> = ({
  product,
  initialMode = 'maison-edit',
  onClose,
  onAddToCart,
}) => {
  const [mode, setMode] = useState<TryOnStudioMode>(initialMode);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [addedNotice, setAddedNotice] = useState(false);

  const activeVariant = product?.variants?.[selectedVariantIdx] ?? product?.variants?.[0];

  const handleAddCurrent = () => {
    if (product && activeVariant && onAddToCart) {
      onAddToCart(activeVariant, 1, product);
    }
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  const iframeSrc =
    mode === 'virtual-fit'
      ? '/virtual-fit/index.html'
      : mode === 'maison-edit'
      ? '/maison-edit/index.html'
      : '/maison-vell/index.html';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0F1F17] text-white">
      {/* Top Studio Control Header */}
      <header className="h-14 border-b border-white/15 bg-[#0A3824] px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 shrink-0">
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
            <div className="hidden md:flex items-center gap-2.5 border-l border-white/15 pl-3">
              <span className="text-xs font-bold text-white truncate max-w-[240px]">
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

        {/* Mode Switcher: 3 Try-On Experiences */}
        <div className="flex items-center gap-1.5 rounded-xl bg-black/25 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => setMode('maison-edit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              mode === 'maison-edit'
                ? 'bg-white text-[#0A3824] shadow-xs'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Mẫu Nữ 360° (Maison Edit)</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('virtual-fit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              mode === 'virtual-fit'
                ? 'bg-white text-[#0A3824] shadow-xs'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Mẫu Nam Vòng cung (VirtualFit)</span>
          </button>

          <button
            type="button"
            onClick={() => setMode('maison-vell')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              mode === 'maison-vell'
                ? 'bg-white text-[#0A3824] shadow-xs'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            <Rotate3D className="h-3.5 w-3.5" />
            <span>Lookbook 3D (Maison Vell)</span>
          </button>
        </div>

        {/* Right Variant & Cart Action */}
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
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 text-xs font-bold text-[#14291D] transition-colors cursor-pointer shadow-sm"
          >
            {addedNotice ? (
              <>
                <Check className="h-4 w-4" />
                <span>Đã thêm vào giỏ!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Thêm trang phục vào giỏ</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Interactive Try-On Iframe Canvas */}
      <div className="relative flex-1 w-full h-full bg-[#efede9]">
        <iframe
          key={mode}
          src={iframeSrc}
          title="Thử quần áo trên người mẫu"
          className="w-full h-full border-0"
        />
      </div>
    </div>
  );
};
