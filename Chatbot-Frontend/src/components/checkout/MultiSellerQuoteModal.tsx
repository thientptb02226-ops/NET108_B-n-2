import React, { useState, useEffect, useRef } from 'react';
import { CartLine, CheckoutBatchResponse, CheckoutQuote, CustomerAddress, Order } from '../../types';
import { api, formatVnd, getAuthToken } from '../../api';
import { type StoreNavigation } from '../common/StoreOverlayHeader';
import { DynamicVietQrCard } from './DynamicVietQrCard';
import {
  Store,
  CheckCircle2,
  Package,
  MapPin,
  CreditCard,
  Building2,
  FileText,
  Printer,
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  Receipt,
  ShieldCheck,
  QrCode,
  Truck,
} from 'lucide-react';

interface MultiSellerQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  lines: CartLine[];
  totalVnd: number;
  onOrderBatchSuccess?: (response: CheckoutBatchResponse) => void;
  navigation: StoreNavigation;
  onUpdateQuantity?: (variantId: string, delta: number) => void;
  onRemoveItem?: (variantId: string) => void;
}

export const MultiSellerQuoteModal: React.FC<MultiSellerQuoteModalProps> = ({
  isOpen,
  onClose,
  lines,
  totalVnd,
  onOrderBatchSuccess,
  onUpdateQuantity,
  onRemoveItem,
}) => {
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash_on_delivery' | 'bank_transfer' | 'card'>('cash_on_delivery');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState<{ paidAt: string | null; txId: string | null } | null>(null);
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [isQuoting, setIsQuoting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [placedLines, setPlacedLines] = useState<CartLine[]>([]);
  const cartIdRef = useRef<string | null>(null);
  const checkoutKeyRef = useRef<string | null>(null);
  const payloadSignatureRef = useRef<string | null>(null);
  const cartSyncedRef = useRef(false);
  const addressTouchedRef = useRef(false);
  const hasPlacedOrder = createdOrder !== null;

  const orderCode = createdOrder?.id || 'Chưa đặt';
  const orderDate = createdOrder?.createdAt ? new Date(createdOrder.createdAt).toLocaleString('vi-VN') : 'Chưa cập nhật';

  useEffect(() => {
    if (!isOpen) {
      setCreatedOrder(null);
      setPaymentConfirmed(null);
      setQuote(null);
      setSubmitError('');
      cartIdRef.current = null;
      checkoutKeyRef.current = null;
      payloadSignatureRef.current = null;
      cartSyncedRef.current = false;
      addressTouchedRef.current = false;
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting && !createdOrder) onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen, onClose, isSubmitting, createdOrder]);

  useEffect(() => {
    if (!isOpen || !getAuthToken()) return;
    let active = true;
    api.getAddresses().then((addresses) => {
      if (!active) return;
      setSavedAddresses(addresses);
      const preferred = addresses.find((address) => address.isDefault) || addresses[0];
      if (preferred && !addressTouchedRef.current) {
        setSelectedAddressId(preferred.id);
        setRecipientName(preferred.recipientName);
        setPhone(preferred.phone);
        setAddressLine(preferred.addressLine);
        setDistrict(preferred.district);
        setCity(preferred.city);
      }
    }).catch(() => { if (active) setSavedAddresses([]); });
    return () => { active = false; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !createdOrder || paymentMethod !== 'bank_transfer' || paymentConfirmed || !getAuthToken()) return;
    let active = true;
    const checkStatus = () => {
      api.getOrderPaymentStatus(createdOrder.id)
        .then((res) => {
          if (!active) return;
          if (res.paymentStatus === 'paid') {
            setPaymentConfirmed({ paidAt: res.paidAt, txId: res.paymentTransactionId });
          }
        })
        .catch(() => { /* silent retry */ });
    };
    checkStatus();
    const timer = window.setInterval(checkStatus, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isOpen, createdOrder, paymentMethod, paymentConfirmed]);

  if (!isOpen) return null;

  const displayLines = hasPlacedOrder && placedLines.length > 0 ? placedLines : lines;
  const computedTotalVnd = displayLines.reduce((sum, item) => sum + item.priceVnd * item.quantity, 0) || totalVnd;
  const totalQuantity = displayLines.reduce((sum, item) => sum + item.quantity, 0);

  const handleFetchQuote = async () => {
    if (isQuoting || isSubmitting) return;
    setSubmitError('');
    if (!getAuthToken()) { setSubmitError('Bạn cần đăng nhập trước khi lấy báo giá.'); return; }
    if (displayLines.length === 0) { setSubmitError('Giỏ hàng đang trống.'); return; }
    if (!addressLine.trim() || !district.trim() || !city.trim()) {
      setSubmitError('Vui lòng điền địa chỉ giao hàng trước khi lấy báo giá.');
      return;
    }
    setIsQuoting(true);
    try {
      if (!cartIdRef.current) cartIdRef.current = (await api.createCart()).id;
      for (const line of displayLines) await api.updateCartItem(cartIdRef.current, line.variantId, line.quantity);
      cartSyncedRef.current = true;
      const addressPayload = selectedAddressId
        ? { addressId: selectedAddressId }
        : {
            deliveryAddress: {
              recipientName: recipientName.trim() || 'Khách hàng',
              phone: phone.trim() || '0900000000',
              addressLine: addressLine.trim(),
              district: district.trim(),
              city: city.trim(),
            },
          };
      const q = await api.getCheckoutQuote(cartIdRef.current, addressPayload);
      setQuote(q);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Không thể lấy báo giá từ hệ thống.');
    } finally {
      setIsQuoting(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (isSubmitting) return;
    setSubmitError('');
    if (!getAuthToken()) { setSubmitError('Bạn cần đăng nhập trước khi đặt hàng.'); return; }
    if (displayLines.length === 0) { setSubmitError('Giỏ hàng đang trống.'); return; }
    if (displayLines.some((line) => !/^[0-9a-f-]{36}$/i.test(line.variantId) || line.quantity < 1 || line.quantity > 99)) {
      setSubmitError('Có sản phẩm chưa có mã hợp lệ trên hệ thống. Vui lòng chọn lại sản phẩm từ cửa hàng.');
      return;
    }
    if (!recipientName.trim() || !phone.trim() || !addressLine.trim() || !district.trim() || !city.trim()) {
      setSubmitError('Vui lòng điền đủ tên, số điện thoại và địa chỉ giao hàng.');
      return;
    }
    if (!/^\+?[0-9]{9,15}$/.test(phone.trim().replace(/[\s.-]/g, ''))) {
      setSubmitError('Số điện thoại cần có 9–15 chữ số.');
      return;
    }
    const deliveryAddress = { recipientName: recipientName.trim(), phone: phone.trim(),
      addressLine: addressLine.trim(), district: district.trim(), city: city.trim() };
    const checkoutInput = selectedAddressId
      ? { addressId: selectedAddressId, paymentMethod }
      : { deliveryAddress, paymentMethod };
    const signature = JSON.stringify({ lines: displayLines.map(({ variantId, quantity }) => ({ variantId, quantity })), checkoutInput });
    if (payloadSignatureRef.current !== signature) {
      payloadSignatureRef.current = signature;
      cartIdRef.current = null;
      cartSyncedRef.current = false;
      checkoutKeyRef.current = crypto.randomUUID();
    }
    if (quote && Date.parse(quote.expiresAt) <= Date.now()) {
      setSubmitError('Báo giá đã hết hạn. Vui lòng bấm "Cập nhật báo giá" trước khi đặt hàng.');
      return;
    }
    setIsSubmitting(true);
    try {
      if (!cartIdRef.current) cartIdRef.current = (await api.createCart()).id;
      if (!cartSyncedRef.current) {
        for (const line of displayLines) await api.updateCartItem(cartIdRef.current, line.variantId, line.quantity);
        cartSyncedRef.current = true;
      }
      if (quote) {
        const batch = await api.createCheckoutBatch(quote.quoteId, quote.version, checkoutKeyRef.current!, paymentMethod);
        setPlacedLines([...displayLines]);
        if (batch.orders && batch.orders.length > 0) {
          setCreatedOrder(batch.orders[0]);
        }
      } else {
        const placed = await api.checkout(cartIdRef.current, checkoutKeyRef.current!, checkoutInput);
        setPlacedLines([...displayLines]);
        setCreatedOrder(placed);
        try { setCreatedOrder(await api.getOrder(placed.id)); }
        catch { /* Checkout already succeeded; the order list can load details later. */ }
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Không đặt được hàng. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteAndClose = () => {
    if (createdOrder && onOrderBatchSuccess) {
      onOrderBatchSuccess({
        orders: [createdOrder],
        replayed: false,
      });
    } else {
      onClose();
    }
  };

  return (
    <div
      className="checkout-page fixed inset-0 z-50 overflow-y-auto bg-[#0f1411] text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Xác nhận đơn hàng"
    >
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        {/* Top Action Bar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleCompleteAndClose}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl border border-[#d6cfc0] bg-white px-4 py-2 text-xs font-bold text-[#1c3022] shadow-2xs hover:bg-[#f8f5ee] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại mua sắm</span>
            </button>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#0A5C36]">
                Net108Khai · AI Native Commerce
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14281b]">
                Xác nhận đơn hàng
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {!hasPlacedOrder && (
              <button
                type="button"
                disabled={isQuoting || isSubmitting}
                onClick={() => void handleFetchQuote()}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-600/30 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Receipt className="h-4 w-4 text-emerald-700" />
                <span>{isQuoting ? 'Đang tính báo giá...' : quote ? 'Cập nhật báo giá' : 'Lấy báo giá chính thức'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-[#d6cfc0] bg-white px-4 py-2 text-xs font-bold text-[#1c3022] hover:bg-[#f8f5ee] transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4 text-[#0A5C36]" />
              <span>In tóm tắt</span>
            </button>
          </div>
        </div>

        {/* Live Server Quote Breakdown (F04.2) */}
        {quote && !hasPlacedOrder && (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-white p-4 shadow-xs flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="font-bold text-emerald-900">
                Báo giá chính thức từ hệ thống (Phiên bản v{quote.version})
              </div>
              <div className="text-zinc-600">
                Hiệu lực đến: <span className="font-mono font-semibold text-zinc-900">{new Date(quote.expiresAt).toLocaleTimeString('vi-VN')}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-semibold">
              <span>Tạm tính: {formatVnd(quote.subtotalVnd ?? quote.totalVnd)}</span>
              <span>Phí giao: {formatVnd(quote.shippingFeeVnd ?? 0)}</span>
              <span className="text-sm text-emerald-800">Tổng: {formatVnd(quote.totalVnd)}</span>
            </div>
          </div>
        )}

        {/* Order confirmation from the API */}
        {hasPlacedOrder && (
          <div className="mb-6 rounded-2xl border-2 border-emerald-500 bg-emerald-50 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold text-emerald-950">
                    Đã đặt hàng; thanh toán chưa xác nhận
                  </h2>
                  <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-bold text-white uppercase">
                    Đã ghi nhận đơn
                  </span>
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Mã đơn <strong>#{orderCode}</strong> đã được ghi nhận. Bạn có thể theo dõi các mốc xử lý trong mục Đơn hàng.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCompleteAndClose}
              className="rounded-xl bg-[#0A3824] hover:bg-[#07291A] px-5 py-2.5 text-xs font-bold text-white transition-colors shrink-0 cursor-pointer"
            >
              Hoàn tất &amp; Xem đơn hàng →
            </button>
          </div>
        )}

        {/* Order summary */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_370px]">
          {/* LEFT: ORDER ITEMS */}
          <div className="rounded-3xl border border-[#dcd4c4] bg-white shadow-sm overflow-hidden">
            {/* Order summary header */}
            <div className="bg-[#0A3824] text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-white/15 flex items-center justify-center">
                  <Receipt className="h-6 w-6 text-amber-300" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-bold tracking-wide">
                    TÓM TẮT ĐƠN HÀNG
                  </h2>
                  <p className="text-xs text-emerald-200">
                    Sản phẩm, số lượng và giá tạm tính trước khi đặt
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[11px] uppercase tracking-wider text-emerald-200 block">
                  Mã đơn
                </span>
                <span className="font-mono text-base font-extrabold text-amber-300">
                  #{orderCode}
                </span>
              </div>
            </div>

            {/* Order metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#f9f6ef] px-6 py-3.5 border-b border-[#e8e2d5] text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#726d63] block">
                  Thời gian đặt
                </span>
                <strong className="text-[#1c3022]">{orderDate}</strong>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#726d63] block">
                  Khách hàng
                </span>
                <strong className="text-[#1c3022]">{recipientName || 'Khách mua lẻ'}</strong>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#726d63] block">
                  Trạng thái đơn
                </span>
                {hasPlacedOrder ? (
                  <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                    Đã đặt hàng; thanh toán chưa xác nhận
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                    Chưa đặt hàng
                  </span>
                )}
              </div>
            </div>

            {/* Items Purchased Table */}
            <div className="p-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1c3022] flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#0A5C36]" />
                  <span>Danh sách mặt hàng mua ({totalQuantity} sản phẩm)</span>
                </h3>
                <span className="text-xs text-[#6e6a61]">Đơn vị tiền tệ: VNĐ (₫)</span>
              </div>

              {displayLines.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d8d0c1] bg-[#fbf9f4] p-10 text-center space-y-3">
                  <p className="text-sm font-bold text-[#1c3022]">
                    Chưa có mặt hàng nào trong giỏ
                  </p>
                  <p className="text-xs text-[#6e6a61]">
                    Bạn hãy chọn sản phẩm rồi quay lại đặt hàng.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0A3824] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Quay lại chọn sản phẩm
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border border-[#e6e0d4]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#f5f1e7] border-b border-[#e6e0d4] text-[11px] font-extrabold uppercase tracking-wider text-[#5a564e]">
                        <th className="py-3 px-3.5 w-10 text-center">STT</th>
                        <th className="py-3 px-3.5">Mặt hàng mua</th>
                        <th className="py-3 px-3.5 text-right">Giá tiền từng cái</th>
                        <th className="py-3 px-3.5 text-center">Số lượng</th>
                        <th className="py-3 px-3.5 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#eee9de] text-xs sm:text-sm">
                      {displayLines.map((line, idx) => {
                        const lineTotal = line.priceVnd * line.quantity;
                        return (
                          <tr key={line.variantId} className="hover:bg-[#fcfaf5] transition-colors">
                            <td className="py-3.5 px-3.5 text-center font-mono font-bold text-[#757066]">
                              {String(idx + 1).padStart(2, '0')}
                            </td>
                            <td className="py-3.5 px-3.5">
                              <div className="font-bold text-[#16291c]">{line.name}</div>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#6d685f]">
                                <span className="rounded bg-[#f0ece1] px-2 py-0.5 font-mono font-semibold text-[#423f39]">
                                  SKU: {line.sku}
                                </span>
                                {line.sellerName && (
                                  <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                                    <Store className="h-3 w-3" /> {line.sellerName}
                                  </span>
                                )}
                                {line.warehouseId && (
                                  <span className="inline-flex items-center gap-1 text-zinc-500">
                                    <Building2 className="h-3 w-3" /> {line.warehouseId}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                              <div className="font-bold text-[#1c3022] tabular-nums">
                                {formatVnd(line.priceVnd)}
                              </div>
                              <div className="text-[10px] text-[#78736a]">/ 1 sản phẩm</div>
                            </td>
                            <td className="py-3.5 px-3.5 text-center whitespace-nowrap">
                              {!hasPlacedOrder && onUpdateQuantity ? (
                                <div className="inline-flex items-center gap-1 rounded-xl border border-[#ded8ca] bg-[#f9f7f2] p-1">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(line.variantId, -1)}
                                    className="h-7 w-7 rounded-lg flex items-center justify-center text-[#1c3022] hover:bg-white transition-colors cursor-pointer"
                                    title="Giảm số lượng"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="min-w-[26px] text-center font-extrabold text-xs text-[#1c3022]">
                                    {line.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQuantity(line.variantId, 1)}
                                    className="h-7 w-7 rounded-lg flex items-center justify-center text-[#1c3022] hover:bg-white transition-colors cursor-pointer"
                                    title="Tăng số lượng"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                  {onRemoveItem && (
                                    <button
                                      type="button"
                                      onClick={() => onRemoveItem(line.variantId)}
                                      className="ml-1 h-7 w-7 rounded-lg flex items-center justify-center text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                      title="Xóa mặt hàng này"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span className="inline-block rounded-lg bg-[#f3efe6] px-3 py-1 font-extrabold text-xs text-[#1c3022]">
                                  × {line.quantity}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                              <span className="font-extrabold text-[#0A5C36] tabular-nums text-sm sm:text-base">
                                {formatVnd(lineTotal)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Price summary */}
              {displayLines.length > 0 && (
                <div className="mt-6 rounded-2xl border-2 border-[#0A3824]/15 bg-[#f7f4ec] p-5 space-y-3">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#0A3824] border-b border-[#dfd9cb] pb-2">
                    Bảng kê chi tiết giá tiền từng mặt hàng &amp; Tổng cộng
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {displayLines.map((line, i) => (
                      <div key={line.variantId} className="flex items-center justify-between text-[#3e4a41]">
                        <span className="truncate pr-3">
                          {i + 1}. <strong>{line.name}</strong> ({formatVnd(line.priceVnd)} / cái × {line.quantity})
                        </span>
                        <span className="font-bold tabular-nums shrink-0 text-[#1c3022]">
                          {formatVnd(line.priceVnd * line.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-[#dfd9cb] pt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between text-[#5b645d]">
                      <span>Tổng số lượng mặt hàng:</span>
                      <strong className="text-[#1c3022]">{totalQuantity} món</strong>
                    </div>
                    <div className="flex justify-between text-[#5b645d]">
                      <span>Tạm tính tiền hàng:</span>
                      <strong className="tabular-nums text-[#1c3022]">{formatVnd(computedTotalVnd)}</strong>
                    </div>
                    <div className="flex justify-between text-[#5b645d]">
                      <span>Phí vận chuyển:</span>
                      <strong className="text-[#6a716b]">Chưa có báo phí</strong>
                    </div>
                  </div>

                  <div className="border-t-2 border-dashed border-[#0A3824]/25 pt-3.5 flex items-baseline justify-between">
                    <div>
                      <span className="text-sm sm:text-base font-extrabold text-[#0A3824] block">
                        {createdOrder ? 'TỔNG TIỀN ĐƠN HÀNG:' : 'TẠM TÍNH TIỀN HÀNG:'}
                      </span>
                      <span className="text-[11px] text-[#6a716b]">
                        {createdOrder ? 'Theo số tiền backend đã ghi nhận' : 'Giá và tồn được kiểm tra lại khi đặt hàng'}
                      </span>
                    </div>
                    <span className="text-2xl sm:text-3xl font-black text-[#0A5C36] tabular-nums">
                      {formatVnd(createdOrder?.totalVnd ?? computedTotalVnd)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: CUSTOMER INFO, PAYMENT METHOD & CONFIRM BUTTON */}
          <aside className="space-y-5">
            {/* Delivery Address Box */}
            <div className="rounded-3xl border border-[#dcd4c4] bg-white p-5 shadow-sm space-y-3.5">
              <div className="flex items-center gap-2 border-b border-[#eee9de] pb-3">
                <MapPin className="h-4 w-4 text-[#0A5C36]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1c3022]">
                  Địa chỉ giao hàng
                </h3>
              </div>

              <div className="space-y-3 text-xs">
                {savedAddresses.length > 0 && (
                  <div>
                    <label htmlFor="checkout-saved-address" className="text-[11px] font-semibold text-[#656159]">Địa chỉ đã lưu</label>
                    <select
                      id="checkout-saved-address"
                      value={selectedAddressId}
                      onChange={(event) => {
                        addressTouchedRef.current = true;
                        const id = event.target.value;
                        setSelectedAddressId(id);
                        const address = savedAddresses.find((item) => item.id === id);
                        if (address) {
                          setRecipientName(address.recipientName);
                          setPhone(address.phone);
                          setAddressLine(address.addressLine);
                          setDistrict(address.district);
                          setCity(address.city);
                        }
                      }}
                      disabled={hasPlacedOrder || isSubmitting}
                      className="mt-1 w-full rounded-xl border border-[#d8d2c5] bg-[#fcfbf8] px-3 py-2 text-[#1c3022] focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                    >
                      <option value="">Nhập địa chỉ khác cho đơn này</option>
                      {savedAddresses.map((address) => <option key={address.id} value={address.id}>{address.addressLine}, {address.district}, {address.city}</option>)}
                    </select>
                  </div>
                )}
                <div>
                  <label className="text-[11px] font-semibold text-[#656159]">Họ và tên người nhận</label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => { addressTouchedRef.current = true; setRecipientName(e.target.value); setSelectedAddressId(''); }}
                    disabled={hasPlacedOrder || isSubmitting}
                    className="mt-1 w-full rounded-xl border border-[#d8d2c5] bg-[#fcfbf8] px-3 py-2 font-semibold text-[#1c3022] focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#656159]">Số điện thoại liên hệ</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => { addressTouchedRef.current = true; setPhone(e.target.value); setSelectedAddressId(''); }}
                    disabled={hasPlacedOrder || isSubmitting}
                    className="mt-1 w-full rounded-xl border border-[#d8d2c5] bg-[#fcfbf8] px-3 py-2 font-semibold text-[#1c3022] focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#656159]">Địa chỉ giao hàng</label>
                  <input
                    type="text"
                    value={addressLine}
                    onChange={(e) => { addressTouchedRef.current = true; setAddressLine(e.target.value); setSelectedAddressId(''); }}
                    disabled={hasPlacedOrder || isSubmitting}
                    className="mt-1 w-full rounded-xl border border-[#d8d2c5] bg-[#fcfbf8] px-3 py-2 font-semibold text-[#1c3022] focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#656159]">Quận / Huyện</label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => { addressTouchedRef.current = true; setDistrict(e.target.value); setSelectedAddressId(''); }}
                    disabled={hasPlacedOrder || isSubmitting}
                    className="mt-1 w-full rounded-xl border border-[#d8d2c5] bg-[#fcfbf8] px-3 py-2 font-semibold text-[#1c3022] focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#656159]">Tỉnh / Thành phố</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => { addressTouchedRef.current = true; setCity(e.target.value); setSelectedAddressId(''); }}
                    disabled={hasPlacedOrder || isSubmitting}
                    className="mt-1 w-full rounded-xl border border-[#d8d2c5] bg-[#fcfbf8] px-3 py-2 font-semibold text-[#1c3022] focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="rounded-3xl border border-[#dcd4c4] bg-white p-5 shadow-sm space-y-3.5">
              <div className="flex items-center gap-2 border-b border-[#eee9de] pb-3">
                <CreditCard className="h-4 w-4 text-[#0A5C36]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1c3022]">
                  Phương thức thanh toán
                </h3>
              </div>

              <div className="space-y-2 text-xs">
                <label
                  className={`flex items-center gap-3 rounded-2xl border p-3 cursor-pointer transition-all ${
                    paymentMethod === 'cash_on_delivery'
                      ? 'border-[#0A5C36] bg-emerald-50/60 font-bold text-[#0A3824]'
                      : 'border-[#e5dfd3] hover:bg-[#faf8f3]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cash_on_delivery'}
                    onChange={() => setPaymentMethod('cash_on_delivery')}
                    disabled={hasPlacedOrder || isSubmitting}
                    className="accent-[#0A5C36]"
                  />
                  <Truck className="h-4 w-4 text-[#0A5C36] shrink-0" />
                  <div>
                    <div>Thanh toán khi nhận hàng (COD)</div>
                    <div className="text-[11px] font-normal text-[#6d685f]">
                      Trả tiền mặt khi nhận hàng
                    </div>
                  </div>
                </label>

                <label
                  className={`flex items-center gap-3 rounded-2xl border p-3 cursor-pointer transition-all ${
                    paymentMethod === 'bank_transfer'
                      ? 'border-[#0A5C36] bg-emerald-50/60 font-bold text-[#0A3824]'
                      : 'border-[#e5dfd3] hover:bg-[#faf8f3]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={() => setPaymentMethod('bank_transfer')}
                    disabled={hasPlacedOrder || isSubmitting}
                    className="accent-[#0A5C36]"
                  />
                  <QrCode className="h-4 w-4 text-[#0A5C36] shrink-0" />
                  <div>
                    <div>Chuyển khoản ngân hàng (VietQR)</div>
                    <div className="text-[11px] font-normal text-[#6d685f]">
                      Quét QR tự động điền đúng {formatVnd(createdOrder?.totalVnd ?? computedTotalVnd)}
                    </div>
                  </div>
                </label>

                {paymentMethod === 'bank_transfer' && (
                  <div className="pt-1">
                    <DynamicVietQrCard
                      compact
                      amountVnd={createdOrder?.totalVnd ?? computedTotalVnd}
                      description={`NET108KHAI ${
                        createdOrder ? createdOrder.id.slice(0, 8) : displayLines[0]?.sku || 'ORDER'
                      }`}
                    />
                  </div>
                )}

                <label
                  className={`flex items-center gap-3 rounded-2xl border p-3 cursor-pointer transition-all ${
                    paymentMethod === 'card'
                      ? 'border-[#0A5C36] bg-emerald-50/60 font-bold text-[#0A3824]'
                      : 'border-[#e5dfd3] hover:bg-[#faf8f3]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'card'}
                    onChange={() => setPaymentMethod('card')}
                    disabled={hasPlacedOrder || isSubmitting}
                    className="accent-[#0A5C36]"
                  />
                  <CreditCard className="h-4 w-4 text-[#0A5C36] shrink-0" />
                  <div>
                    <div>Thẻ</div>
                    <div className="text-[11px] font-normal text-[#6d685f]">
                      Chưa nhập thông tin thẻ hoặc thu tiền
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Final Payment Action Box */}
            <div className="rounded-3xl border-2 border-[#0A3824] bg-[#0A3824] text-white p-5 shadow-md space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <span className="text-xs text-emerald-200 font-medium">Tổng số mặt hàng</span>
                <strong className="text-sm font-bold">{totalQuantity} sản phẩm</strong>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-xs uppercase tracking-wider text-emerald-200 font-bold">
                  {createdOrder ? 'Tổng tiền đơn hàng:' : 'Tạm tính tiền hàng:'}
                </span>
                <span className="text-2xl font-black text-amber-300 tabular-nums">
                  {formatVnd(createdOrder?.totalVnd ?? computedTotalVnd)}
                </span>
              </div>

              {submitError && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-900">{submitError}</p>}

              {!hasPlacedOrder ? (
                <button
                  type="button"
                  disabled={displayLines.length === 0 || isSubmitting}
                  onClick={handlePlaceOrder}
                  className="w-full min-h-12 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-[#12261A] font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <FileText className="h-4 w-4" />
                  <span>{isSubmitting ? 'Đang đặt hàng…' : 'Đặt hàng'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCompleteAndClose}
                  className="w-full min-h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Đã đặt hàng · Xem đơn</span>
                </button>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-200/90">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>
                  {paymentConfirmed
                    ? `✓ Đã nhận thanh toán tự động${paymentConfirmed.txId ? ` (${paymentConfirmed.txId})` : ''}`
                    : createdOrder && paymentMethod === 'bank_transfer'
                    ? 'Đang chờ đối soát VietQR tự động...'
                    : 'Thanh toán chưa được xác nhận'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
