import React from 'react';
import { CartLine } from '../../types';
import { formatVnd } from '../../api';
import { Button } from '../common/Button';
import { EmptyState } from '../common/FeedbackStates';
import { 
  X, 
  Trash2, 
  Plus, 
  Minus, 
  ArrowRight, 
  ShieldCheck, 
  Store, 
  Building2, 
  AlertTriangle 
} from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  lines: CartLine[];
  totalVnd: number;
  onUpdateQuantity: (variantId: string, delta: number) => void;
  onRemoveItem: (variantId: string) => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  lines,
  totalVnd,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}) => {
  if (!isOpen) return null;

  // Group lines by seller
  const sellerGroups = lines.reduce<Record<string, { sellerName: string; warehouseId: string; items: CartLine[] }>>((acc, line) => {
    const sId = line.sellerId || 'seller-tri-thuc';
    const sName = line.sellerName || (sId === 'seller-tri-thuc' ? 'Nhà sách Tri Thức Trẻ' : 'Văn phòng phẩm Ánh Dương');
    const wId = line.warehouseId || (sId === 'seller-tri-thuc' ? 'WH-HCM-01' : 'WH-HN-01');

    if (!acc[sId]) {
      acc[sId] = { sellerName: sName, warehouseId: wId, items: [] };
    }
    acc[sId].items.push(line);
    return acc;
  }, {});

  const totalItemCount = lines.reduce((s, l) => s + l.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-zinc-900/40 backdrop-blur-sm transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-6 sm:pl-10">
        <div className="w-screen max-w-md bg-white border-l border-zinc-200 shadow-2xl flex flex-col">
          {/* Header */}
          <div className="px-6 py-5 border-b border-zinc-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 id="cart-drawer-title" className="text-lg font-bold text-zinc-900">Giỏ hàng đa người bán</h3>
              <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                {totalItemCount} món
              </span>
            </div>
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
              aria-label="Đóng giỏ hàng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {lines.length === 0 ? (
              <EmptyState
                title="Giỏ hàng trống"
                description="Bạn chưa thêm sản phẩm nào vào giỏ. Hãy dạo một vòng xem các sản phẩm nhé!"
                actionText="Khám phá ngay"
                onAction={onClose}
              />
            ) : (
              <div className="space-y-4">
                {Object.entries(sellerGroups).map(([sellerId, group]) => {
                  const groupSubtotal = group.items.reduce((sum, item) => sum + item.priceVnd * item.quantity, 0);
                  return (
                    <div key={sellerId} className="border border-zinc-200 rounded-2xl overflow-hidden bg-white shadow-2xs">
                      {/* Seller Header */}
                      <div className="bg-zinc-50/80 px-4 py-2.5 border-b border-zinc-100 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Store className="w-4 h-4 text-emerald-700" />
                          <span className="text-xs font-bold text-zinc-900">{group.sellerName}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] text-zinc-500">
                          <Building2 className="w-3.5 h-3.5" />
                          <span>Kho: {group.warehouseId}</span>
                        </div>
                      </div>

                      {/* Item list */}
                      <div className="p-3.5 divide-y divide-zinc-100 space-y-3">
                        {group.items.map((line) => (
                          <div key={line.variantId} className="pt-3 first:pt-0 flex gap-3">
                            <div className="flex-1 space-y-1">
                              <h4 className="text-xs sm:text-sm font-semibold text-zinc-900 line-clamp-1">{line.name}</h4>
                              <p className="text-[11px] text-zinc-400">SKU: {line.sku}</p>
                              <div className="text-xs font-bold text-emerald-700">
                                {formatVnd(line.priceVnd)}
                              </div>

                              {/* Quantity adjustment */}
                              <div className="flex items-center gap-2 pt-1.5">
                                <div className="flex items-center border border-zinc-200 rounded-lg p-0.5 bg-zinc-50">
                                  <button
                                    onClick={() => onUpdateQuantity(line.variantId, -1)}
                                    className="w-6 h-6 rounded flex items-center justify-center text-zinc-600 hover:bg-white transition-colors"
                                    aria-label="Giảm 1"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-7 text-center text-xs font-bold text-zinc-800">
                                    {line.quantity}
                                  </span>
                                  <button
                                    onClick={() => onUpdateQuantity(line.variantId, 1)}
                                    className="w-6 h-6 rounded flex items-center justify-center text-zinc-600 hover:bg-white transition-colors"
                                    aria-label="Tăng 1"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                </div>

                                <button
                                  onClick={() => onRemoveItem(line.variantId)}
                                  className="text-zinc-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors"
                                  aria-label="Xóa sản phẩm"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="text-right">
                              <span className="text-xs sm:text-sm font-extrabold text-zinc-900">
                                {formatVnd(line.priceVnd * line.quantity)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Group Subtotal Footer */}
                      <div className="bg-zinc-50 px-3.5 py-2 border-t border-zinc-100 flex items-center justify-between text-[11px]">
                        <span className="text-zinc-500">Tạm tính người bán:</span>
                        <span className="font-bold text-zinc-900">{formatVnd(groupSubtotal)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer with Total and Checkout */}
          {lines.length > 0 && (
            <div className="p-4 sm:p-6 border-t border-zinc-100 bg-zinc-50 space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-zinc-500 font-medium block">Tổng tiền hàng tạm tính</span>
                  <span className="text-xl font-extrabold text-zinc-900">{formatVnd(totalVnd)}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full font-semibold border border-emerald-200">
                  <ShieldCheck className="w-4 h-4" /> Báo giá minh bạch
                </div>
              </div>

              {/* TBD Shipping & VAT Notice */}
              <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Phí vận chuyển và thuế VAT sẽ được tính toán riêng theo từng người bán & kho hàng tại bước báo giá (Chính sách TBD).
                </span>
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-full"
                icon={<ArrowRight className="w-5 h-5" />}
                onClick={() => {
                  onClose();
                  onCheckout();
                }}
              >
                Nhận báo giá & Phân tách đơn
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
