import React, { useEffect, useState } from 'react';
import { Product } from '../../types';
import { formatVnd } from '../../api';
import { ShoppingBag, Star, BookOpen, Flame, Store, AlertTriangle, Heart, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { getWishlist, toggleWishlist } from '../../wishlist';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  onReadSample?: (slug: string) => void;
  onOpenRunway?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect, onReadSample, onOpenRunway }) => {
  const [isSaved, setIsSaved] = useState(() => getWishlist().some(item => item.id === product.id));
  useEffect(() => {
    const sync = () => setIsSaved(getWishlist().some(item => item.id === product.id));
    window.addEventListener('storage', sync);
    window.addEventListener('net108:wishlist', sync);
    return () => { window.removeEventListener('storage', sync); window.removeEventListener('net108:wishlist', sync); };
  }, [product.id]);
  const variants = product.variants || [];
  const minPrice = variants.length > 0 ? Math.min(...variants.map((v) => v.priceVnd)) : 0;
  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const isOutOfStock = variants.length > 0 && totalStock === 0;

  // Calculate discount percentage if original price exists
  const discountPercent = product.originalPriceVnd && minPrice > 0
    ? Math.round(((product.originalPriceVnd - minPrice) / product.originalPriceVnd) * 100)
    : null;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.985 }}
      transition={{
        type: 'spring',
        stiffness: 380,
        damping: 28,
      }}
      onClick={() => onSelect(product)}
      onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onSelect(product); } }}
      role="button"
      tabIndex={0}
      className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/15 shadow-[0_8px_24px_-6px_rgba(0,0,0,0.35)] hover:bg-white/15 hover:border-white/30 hover:shadow-[0_16px_36px_-6px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col h-full group select-none relative cursor-pointer text-white"
      aria-labelledby={`product-title-${product.id}`}
    >
      {/* 1. Square Image Container */}
      <div className="relative aspect-square bg-black/25 overflow-hidden">
        <button type="button" aria-label={isSaved ? `Bỏ yêu thích ${product.name}` : `Yêu thích ${product.name}`} aria-pressed={isSaved} onClick={event => { event.stopPropagation(); setIsSaved(toggleWishlist(product)); }} className="absolute right-2.5 top-2.5 z-30 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/45 backdrop-blur-md text-white shadow-sm hover:bg-white/25"><Heart size={16} fill={isSaved ? 'currentColor' : 'none'} /></button>
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/50 bg-black/20">
            <ShoppingBag className="w-12 h-12 stroke-1" />
          </div>
        )}

        {/* Top-Left Ribbon Tags */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-20">
          {product.isDemo && (
            <span className="rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white/90 shadow-xs">Dữ liệu mẫu</span>
          )}
          {product.isIllustrationOnly && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-amber-400 text-[#14291D] shadow-xs">
              <AlertTriangle className="w-2.5 h-2.5" />
              Minh họa
            </span>
          )}
          {product.tags && product.tags.length > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-black/60 backdrop-blur-md border border-white/15 text-white shadow-xs">
              <Flame className="w-2.5 h-2.5 fill-current text-amber-400" />
              {product.tags[0]}
            </span>
          )}
          {product.sampleReadSlug && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight bg-white/90 text-[#0A3824] shadow-xs">
              <BookOpen className="w-2.5 h-2.5 text-[#0A3824]" />
              Đọc thử 3D
            </span>
          )}
        </div>

        {/* Top-Right Discount Badge */}
        {discountPercent && discountPercent > 0 && (
          <div className="absolute bottom-2.5 right-2.5 z-20">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-[#14291D] text-[11px] font-black shadow-xs">
              -{discountPercent}%
            </span>
          </div>
        )}
      </div>

      {/* 2. Product Information */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 bg-transparent">
        {/* Title */}
        <h4
          id={`product-title-${product.id}`}
          className="text-xs sm:text-sm font-semibold text-white group-hover:text-amber-200 transition-colors line-clamp-2 mb-1.5 leading-snug"
        >
          {product.name}
        </h4>

        {/* Multi-Seller Tag */}
        {product.sellerName && (
          <div className="flex items-center gap-1 text-[11px] text-emerald-300 font-medium mb-1.5 truncate">
            <Store className="w-3 h-3 text-emerald-300 shrink-0" />
            <span className="truncate">{product.sellerName}</span>
          </div>
        )}

        {/* Social Proof (Ratings & Sales Count) */}
        {(product.rating != null || product.salesCount != null) && <div className="flex items-center gap-2 text-[11px] text-[#6D6A63] mb-2.5 font-medium">
          {product.rating != null && <span className="flex items-center gap-0.5 text-[#D97706] font-bold"><Star className="w-3 h-3 fill-current" />{product.rating}</span>}
          {product.salesCount != null && <span>Đã bán {product.salesCount.toLocaleString()}</span>}
        </div>}

        {/* Price & Action Row */}
        <div className="mt-auto pt-2.5 border-t border-black/8 flex items-center justify-between gap-1.5">
          {/* Price Box */}
          <div className="flex flex-col">
            <span className="font-serif text-base font-bold leading-none tracking-tight text-[#163f2b] sm:text-lg">
              {variants.length ? formatVnd(minPrice) : 'Liên hệ nhà bán'}
            </span>
            {product.originalPriceVnd && (
              <span className="text-[10px] text-[#8C948E] line-through">
                {formatVnd(product.originalPriceVnd)}
              </span>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            {product.sampleReadSlug && onReadSample && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onReadSample(product.sampleReadSlug!);
                }}
                className="w-8 h-8 rounded-xl border border-emerald-600/30 bg-emerald-50 text-[#08482D] hover:bg-[#08482D] hover:text-white dark:bg-white/10 dark:border-white/20 dark:text-white dark:hover:bg-white/20 transition-all duration-200 flex items-center justify-center shadow-xs cursor-pointer"
                title="Đọc thử sách online 3D KhoaVerse"
                aria-label={`Đọc thử sách ${product.name}`}
              >
                <BookOpen className="w-4 h-4" />
              </motion.button>
            )}

            {onOpenRunway && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenRunway(product);
                }}
                className="h-8 px-2.5 rounded-xl border border-emerald-600/35 bg-emerald-50 hover:bg-[#08482D] text-[#08482D] hover:text-white dark:bg-white/10 dark:border-white/20 dark:text-white dark:hover:bg-white/20 transition-all duration-200 flex items-center gap-1 shadow-xs cursor-pointer font-bold"
                title="Xem sàn diễn 3D Runway Lookbook"
                aria-label={`Xem sàn diễn 3D cho ${product.name}`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="text-[11px] font-bold tracking-tight">3D</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              disabled={isOutOfStock || product.isIllustrationOnly}
              whileHover={(!isOutOfStock && !product.isIllustrationOnly) ? { scale: 1.04 } : undefined}
              whileTap={(!isOutOfStock && !product.isIllustrationOnly) ? { scale: 0.94 } : undefined}
              transition={{ type: 'spring', stiffness: 550, damping: 30 }}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(product);
              }}
              className={`h-8 px-3.5 rounded-xl text-xs font-bold transition-colors duration-200 flex items-center gap-1 shadow-xs ${
                product.isIllustrationOnly
                  ? 'bg-amber-100 text-amber-800 border border-amber-300 cursor-not-allowed'
                  : isOutOfStock
                  ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed border border-zinc-300'
                  : 'bg-[#08482D] hover:bg-[#E84E25] text-white shadow-xs'
              }`}
              aria-label={product.isIllustrationOnly ? `Bản mẫu minh họa ${product.name}` : `Mua ngay ${product.name}`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-white" />
              <span className="text-white">{product.isIllustrationOnly ? 'Minh họa' : isOutOfStock ? 'Hết' : 'Mua'}</span>
            </motion.button>
          </div>
        </div>
      </div>
    </motion.article>
  );
};
