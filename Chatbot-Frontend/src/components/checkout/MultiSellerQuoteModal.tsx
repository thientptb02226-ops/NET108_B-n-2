import React, { useState, useEffect } from 'react';
import { CartLine, CheckoutQuote, CheckoutBatchResponse } from '../../types';
import { formatVnd, api } from '../../api';
import { Button } from '../common/Button';
import { StoreOverlayHeader, type StoreNavigation } from '../common/StoreOverlayHeader';
import { 
  Store, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Package, 
  MapPin, 
  Info, 
  CreditCard, 
  Building2, 
  FileText
} from 'lucide-react';

interface MultiSellerQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  lines: CartLine[];
  totalVnd: number;
  onOrderBatchSuccess?: (response: CheckoutBatchResponse) => void;
  navigation: StoreNavigation;
}

export const MultiSellerQuoteModal: React.FC<MultiSellerQuoteModalProps> = ({
  isOpen,
  onClose,
  lines,
  totalVnd,
  onOrderBatchSuccess,
  navigation
}) => {
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [isSubmittingBatch, setIsSubmittingBatch] = useState(false);
  const [batchResponse, setBatchResponse] = useState<CheckoutBatchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Address inputs
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');

  // Countdown timer for quote TTL
  const [secondsRemaining, setSecondsRemaining] = useState<number>(900); // 15 mins default

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') (batchResponse ? handleFinish : onClose)(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', closeOnEscape); };
  }, [isOpen, batchResponse, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setBatchResponse(null);
      setError(null);
      return;
    }
    if (!addressLine.trim() || !city.trim()) { setQuote(null); setIsLoadingQuote(false); return; }
    let active = true;

    const fetchQuote = async () => {
      setIsLoadingQuote(true);
      setError(null);
      try {
        const fullAddress = `${addressLine}, ${city}`;
        const q = await api.getCheckoutQuote('cart-session-current', fullAddress);
        if (!active) return;
        setQuote(q);

        // calculate remaining seconds
        const expireMs = new Date(q.expiresAt).getTime() - Date.now();
        setSecondsRemaining(Math.max(0, Math.floor(expireMs / 1000)));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Không thể lấy báo giá đơn hàng.';
        if (active) setError(msg);
      } finally {
        if (active) setIsLoadingQuote(false);
      }
    };

    const timer = window.setTimeout(fetchQuote, 400);
    return () => { active = false; window.clearTimeout(timer); };
  }, [isOpen, addressLine, city]);

  // Timer tick
  useEffect(() => {
    if (!isOpen || secondsRemaining <= 0) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, secondsRemaining]);

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleCreateBatchOrder = async () => {
    if (!quote?.canCheckout || secondsRemaining <= 0) return;
    setIsSubmittingBatch(true);
    setError(null);
    try {
      const idempotencyKey = 'idemp-batch-' + Math.random().toString(36).substring(2) + '-' + Date.now();
      const res = await api.createCheckoutBatch(quote.quoteId, quote.version, idempotencyKey);
      setBatchResponse(res);
      if (onOrderBatchSuccess) {
        onOrderBatchSuccess(res);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi tạo đơn hàng theo batch.';
      setError(msg);
    } finally {
      setIsSubmittingBatch(false);
    }
  };

  const handleFinish = () => {
    setBatchResponse(null);
    onClose();
  };

  return (
    isOpen && <div className="checkout-page fixed inset-0 z-50 overflow-y-auto bg-[#f8f4eb] text-[#1d3023]" role="dialog" aria-modal="true" aria-label="Thanh toán">
      <StoreOverlayHeader navigation={navigation} />
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8"><h1 className="mb-6 font-serif text-4xl font-semibold">Thanh toán</h1>
      {/* 1. SUCCESS / BATCH CREATED VIEW */}
      {batchResponse ? (
        <div className="space-y-5 py-2">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">Đã khởi tạo đơn hàng theo nhóm người bán</h3>
            <p className="text-xs text-slate-500">
              Mã giao dịch đợt (Batch ID): <code className="bg-slate-100 font-bold px-2 py-0.5 rounded text-slate-800">{batchResponse.batchId}</code>
            </p>
          </div>

          {/* Payment & Policy Warning */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-bold text-amber-950">
              <CreditCard className="w-4 h-4 text-amber-700" />
              <span>Trạng thái: Chưa thanh toán</span>
            </div>
            <p className="leading-relaxed">
              Phương thức thanh toán đang được tích hợp. Đơn hàng chỉ được ghi nhận khi máy chủ trả về mã đơn hợp lệ.
            </p>
          </div>

          {/* Orders split by seller */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
              <Package className="w-4 h-4 text-emerald-600" />
              Các đơn hàng riêng biệt được phân bổ ({batchResponse.orders.length} đơn):
            </h4>

            <div className="space-y-2.5">
              {batchResponse.orders.map((ord) => (
                <div key={ord.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-slate-900">{ord.id}</span>
                      <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                        {ord.sellerName || ord.sellerId}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Kho xuất: {ord.sellerId || 'Kho mặc định'} • Số món: {ord.items ? ord.items.length : 1}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-extrabold text-slate-900">{formatVnd(ord.totalVnd)}</span>
                    <span className="block text-[11px] text-amber-700 font-medium">{ord.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <Button variant="primary" className="w-full" onClick={handleFinish}>
              Hoàn tất & Đóng cửa sổ
            </Button>
          </div>
        </div>
      ) : (
        /* 2. QUOTE REVIEW & CHECKOUT GATE VIEW */
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          {/* Top Info Banner on Phase 1 Decision */}
          <div className="p-3.5 bg-blue-50/80 border border-blue-200/90 rounded-2xl text-xs text-blue-900 flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-blue-950">Đơn hàng từ nhiều người bán</p>
              <p className="mt-0.5 leading-relaxed text-blue-800">
                Mỗi người bán có phần hàng riêng. Phí giao hàng và thuế sẽ được xác nhận trước khi đặt đơn khi chính sách được công bố.
              </p>
            </div>
          </div>

          {/* Delivery Address Preview */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-600" />
                Địa chỉ nhận hàng (Giao hàng dự kiến)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[11px] text-slate-500 font-medium">Người nhận</label>
                <input 
                  type="text" 
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full mt-1 p-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 font-medium">Số điện thoại</label>
                <input 
                  type="text" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full mt-1 p-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] text-slate-500 font-medium">Địa chỉ chi tiết</label>
                <input 
                  type="text" 
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full mt-1 p-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" 
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] text-slate-500 font-medium">Tỉnh / thành phố</label>
                <input type="text" value={city} onChange={event => setCity(event.target.value)} className="w-full mt-1 p-2 bg-white border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              </div>
            </div>
          </div>

          {/* Loading Quote State */}
          {isLoadingQuote ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-xs text-slate-500">Đang phân tích tồn kho và tính toán báo giá theo từng người bán...</p>
            </div>
          ) : quote ? (
            <div className="space-y-4">
              {/* Quote Header & Timer */}
              <div className="flex items-center justify-between text-xs px-1">
                <span className="text-slate-500">
                  Mã báo giá: <code className="font-mono font-bold text-slate-800">{quote.quoteId}</code>
                </span>
                <span className={`inline-flex items-center gap-1 font-semibold px-2.5 py-1 rounded-full ${
                  secondsRemaining < 180 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                }`}>
                  <Clock className="w-3.5 h-3.5" />
                  Hiệu lực báo giá: {formatCountdown(secondsRemaining)}
                </span>
              </div>

              {/* Seller Groups */}
              <div className="space-y-3">
                {quote.sellerGroups.map((grp) => (
                  <div key={grp.sellerId} className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                    {/* Seller Banner */}
                    <div className="bg-slate-100/80 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <Store className="w-4 h-4 text-emerald-700" />
                        <span className="font-bold text-slate-900">{grp.sellerName}</span>
                        <span className="text-[11px] text-slate-500">({grp.sellerId})</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                        <Building2 className="w-3.5 h-3.5 text-slate-500" />
                        Kho: <span className="font-medium">{grp.warehouseName || grp.warehouseId}</span>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="p-3.5 space-y-2 divide-y divide-slate-100 text-xs">
                      {grp.lines.map((it) => (
                        <div key={it.variantId} className="pt-2 first:pt-0 flex items-center justify-between">
                          <div>
                            <p className="font-medium text-slate-900">{it.name}</p>
                            <p className="text-[11px] text-slate-400">SL: {it.quantity} × {formatVnd(it.priceVnd)}</p>
                          </div>
                          <span className="font-bold text-slate-800">{formatVnd(it.priceVnd * it.quantity)}</span>
                        </div>
                      ))}
                    </div>

                    {/* Group Subtotal & Policy Notice */}
                    <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-slate-500">
                        <span>Phí vận chuyển kho này:</span>
                        <span className="font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded text-[10px]">
                          Chưa có chính sách (TBD)
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 text-[11px]">Tiền hàng: </span>
                        <span className="font-extrabold text-slate-900">{formatVnd(grp.subtotalVnd)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total Quote Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Tổng tiền hàng (Subtotal):</span>
                  <span className="font-semibold text-slate-900">{formatVnd(quote.totalVnd)}</span>
                </div>
                <div className="flex justify-between text-slate-600 items-center">
                  <span>Thuế VAT:</span>
                  <span className="text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded font-medium text-[11px]">
                    Chính sách thuế TBD
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 items-center">
                  <span>Tổng phí vận chuyển (Tất cả người bán):</span>
                  <span className="text-amber-700 bg-amber-100/70 px-2 py-0.5 rounded font-medium text-[11px]">
                    Chính sách ship TBD
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm font-bold text-slate-900">
                  <span>Tổng thanh toán tạm tính:</span>
                  <span className="text-lg font-black text-emerald-700">{formatVnd(quote.totalVnd)}</span>
                </div>
              </div>

              {/* UNAVAILABLE REASON BOX */}
              {!quote.canCheckout && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl space-y-2 text-xs text-rose-900">
                  <div className="flex items-center gap-2 font-bold text-rose-950">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Chưa đủ điều kiện chốt đơn mua hàng thật:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-rose-800 text-[11px] pl-1">
                    {quote.unavailableReasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600">Nhập địa chỉ và tỉnh/thành phố để lấy báo giá.</p>}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex gap-3">
            <Button variant="outline" className="flex-1" onClick={onClose} disabled={isSubmittingBatch}>
              Quay lại giỏ hàng
            </Button>

            {(!quote?.canCheckout || secondsRemaining <= 0) ? (
              <Button
                variant="primary"
                className="flex-1 opacity-60 cursor-not-allowed bg-slate-400 hover:bg-slate-400"
                disabled={true}
                title="Không thể đặt hàng do chính sách TBD"
              >
                Chờ duyệt chính sách (TBD)
              </Button>
            ) : (
              <Button
                variant="primary"
                className="flex-1"
                isLoading={isSubmittingBatch}
                onClick={handleCreateBatchOrder}
                icon={<FileText className="w-4 h-4" />}
              >
                Xác nhận tạo đơn
              </Button>
            )}
          </div>
        </div>
        <aside className="h-fit rounded-2xl border border-[#ded7c9] bg-[#f8f4eb] p-5 lg:sticky lg:top-0">
          <h3 className="font-serif text-2xl font-semibold text-[#1b3323]">Tóm tắt đơn hàng</h3>
          <p className="mt-1 text-xs text-[#657267]">{lines.length} dòng sản phẩm từ giỏ hàng</p>
          <div className="mt-4 max-h-72 space-y-3 overflow-y-auto border-y border-[#ded7c9] py-4">{lines.map(line => <div key={line.variantId} className="flex justify-between gap-3 text-xs"><span className="min-w-0 flex-1 text-[#283f2f]">{line.name} <span className="text-[#7c877e]">× {line.quantity}</span></span><strong className="shrink-0 tabular-nums">{formatVnd(line.priceVnd * line.quantity)}</strong></div>)}</div>
          <div className="mt-4 flex justify-between gap-3 text-sm"><span>Tiền hàng tạm tính</span><strong className="tabular-nums text-[#145036]">{formatVnd(quote?.totalVnd ?? totalVnd)}</strong></div>
          <p className="mt-4 rounded-xl border border-[#ead6a9] bg-[#fff4dd] p-3 text-xs leading-5 text-[#715322]">Phí giao hàng, thuế và phương thức thanh toán sẽ được xác nhận khi chính sách được công bố.</p>
        </aside>
        </div>
      )}
      </div>
    </div>
  );
};
