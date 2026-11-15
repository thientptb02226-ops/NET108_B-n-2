import React, { useState } from 'react';
import { Product, Variant } from '../../types';
import { formatVnd } from '../../api';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { Check, ShoppingBag, Plus, Minus, BookOpen, Store, Building2, AlertTriangle } from 'lucide-react';

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (variant: Variant, quantity: number) => void;
  onReadSample?: (slug: string) => void;
  onOpenRunway?: (lookIndex?: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
  onReadSample,
  onOpenRunway,
}) => {
  if (!product) return null;

  const [selectedVariant, setSelectedVariant] = useState<Variant>(
    product.variants[0] || { id: '', sku: '', name: '', priceVnd: 0, stock: 0 }
  );
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);

  const handleAddToCart = () => {
    if (selectedVariant.stock <= 0) return;
    onAddToCart(selectedVariant, quantity);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 800);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Chi tiết sản phẩm" maxWidth="max-w-xl">
      <div className="space-y-6">
        {/* Top Product Summary */}
        <div className="flex gap-4">
          <div className="w-28 h-28 rounded-2xl bg-zinc-100 overflow-hidden shrink-0 border border-zinc-200">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-400">
                <ShoppingBag className="w-8 h-8" />
              </div>
            )}
          </div>
          <div className="space-y-1">
            <h4 className="font-serif text-xl font-bold text-[#141414] leading-snug">{product.name}</h4>
            <p className="text-xs text-[#6D6A63] line-clamp-2">{product.description}</p>
            <div className="pt-1 flex items-center gap-2">
              <span className="font-serif text-2xl font-bold text-[#141414]">
                {formatVnd(selectedVariant.priceVnd)}
              </span>
              <Badge variant={selectedVariant.stock > 0 ? 'success' : 'danger'} size="sm">
                {selectedVariant.stock > 0 ? `Còn ${selectedVariant.stock} sản phẩm` : 'Hết hàng'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Multi-Seller & Warehouse Card */}
        {product.sellerName && (
          <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-2xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-emerald-700" />
              <div>
                <span className="font-bold text-zinc-900 block">{product.sellerName}</span>
                <span className="text-[11px] text-zinc-500">Mã nhà bán: {product.sellerId}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-zinc-600 bg-white px-2.5 py-1 rounded-xl border border-zinc-200/80">
              <Building2 className="w-3.5 h-3.5 text-zinc-500" />
              <span>Kho: <strong className="text-zinc-800">{product.warehouseName || product.warehouseId || 'Kho mặc định'}</strong></span>
            </div>
          </div>
        )}

        {/* Illustration Alert Banner */}
        {product.isIllustrationOnly && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl space-y-1.5 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Sản phẩm minh họa công nghệ 3D (Không bán)</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-800">
              Mặt hàng này nằm trong bản thử nghiệm công nghệ 3D Runway Lookbook. Đây <strong>không</strong> thuộc danh mục bán lẻ chính thức của Net108Khai (Sách & Dụng cụ học tập) và nút đặt hàng bị vô hiệu hóa.
            </p>
          </div>
        )}

        {/* Variant Selection */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-zinc-700 tracking-wide uppercase">
            Phiên bản / Phân loại
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {product.variants.map((v) => {
              const isSelected = selectedVariant.id === v.id;
              const isOut = v.stock <= 0;
              return (
                <button
                  key={v.id}
                  disabled={isOut}
                  onClick={() => {
                    setSelectedVariant(v);
                    setQuantity(1);
                  }}
                  className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all min-h-[44px] ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-600/20'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  } ${isOut ? 'opacity-40 cursor-not-allowed bg-zinc-50' : 'cursor-pointer'}`}
                >
                  <div>
                    <div className="text-sm font-semibold text-zinc-900">{v.name}</div>
                    <div className="text-xs text-zinc-500">{formatVnd(v.priceVnd)}</div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-emerald-600" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quantity Controls */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-sm font-semibold text-zinc-700">Số lượng mua</span>
          <div className="flex items-center gap-2 border border-zinc-200 rounded-xl p-1 bg-zinc-50">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1 || selectedVariant.stock <= 0}
              className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 transition-colors shadow-sm"
              aria-label="Giảm số lượng"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-10 text-center font-bold text-zinc-900 text-sm">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => Math.min(selectedVariant.stock, q + 1))}
              disabled={quantity >= selectedVariant.stock || selectedVariant.stock <= 0}
              className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-zinc-600 hover:bg-zinc-100 disabled:opacity-40 transition-colors shadow-sm"
              aria-label="Tăng số lượng"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sample Read Banner if available */}
        {product.sampleReadSlug && onReadSample && (
          <div className="p-3.5 bg-[#1F3FB0]/5 border border-[#1F3FB0]/25 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-[#1F3FB0] shrink-0" />
              <div>
                <div className="lbl-khoa text-[#1F3FB0]">Bản đọc thử trực tuyến</div>
                <div className="text-xs text-[#6D6A63]">Khám phá mục lục và đọc trước trích đoạn miễn phí</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onReadSample(product.sampleReadSlug!);
              }}
              className="lbl-khoa h-8 px-3 rounded-lg border border-[#1F3FB0] text-[#1F3FB0] hover:bg-[#1F3FB0] hover:text-white transition-all shrink-0 bg-white shadow-xs"
            >
              Đọc thử ngay
            </button>
          </div>
        )}

        {/* Runway 3D Lookbook Showcase Banner */}
        {onOpenRunway && (
          <div className="p-3.5 bg-gradient-to-r from-zinc-900/5 via-zinc-800/10 to-zinc-900/5 border border-zinc-900/15 rounded-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#16191f] text-white flex items-center justify-center font-['Michroma',sans-serif] text-[10px] font-bold shrink-0 shadow-xs">
                3D
              </div>
              <div>
                <div className="font-['Michroma',sans-serif] text-xs font-bold text-[#16191f] tracking-wide uppercase">
                  Sàn Diễn 3D Runway Lookbook
                </div>
                <div className="text-[11px] text-[#6D6A63]">
                  Xem người mẫu trình diễn chiều sâu 3D & phối đồ tương tác
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRunway(product.runwayLookIndex ?? 0);
              }}
              className="h-8 px-3 rounded-lg bg-[#16191f] text-white text-xs font-medium hover:bg-black transition-all shrink-0 shadow-xs flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <span>Xem Sàn Diễn</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-4 border-t border-zinc-100 flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Đóng
          </Button>
          <Button
            variant="primary"
            disabled={selectedVariant.stock <= 0 || isAdded || product.isIllustrationOnly}
            onClick={handleAddToCart}
            className={`flex-1 ${product.isIllustrationOnly ? 'opacity-60 cursor-not-allowed bg-zinc-400 hover:bg-zinc-400' : ''}`}
            icon={isAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
          >
            {product.isIllustrationOnly 
              ? 'Sản phẩm minh họa (Không bán)' 
              : isAdded 
              ? 'Đã thêm thành công!' 
              : 'Thêm vào giỏ hàng'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
