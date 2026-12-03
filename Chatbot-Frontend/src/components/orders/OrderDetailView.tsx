import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Package,
  Store,
  ExternalLink,
  Headphones,
  MessageSquare,
  Check,
  Truck,
  RotateCcw,
} from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { UserProfile } from '../../types';
import { api, getAuthToken } from '../../api';

interface OrderDetailViewProps {
  orderId?: string;
  onNavigate?: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  cartCount?: number;
  wishlistCount?: number;
}

export const OrderDetailView: React.FC<OrderDetailViewProps> = ({
  orderId = 'NK251208A01',
  onNavigate = () => {},
  currentUser = null,
  onOpenAuth = () => {},
  cartCount = 0,
  wishlistCount = 0,
}) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<'Đang xử lý' | 'Đã hủy' | 'Yêu cầu đổi trả'>('Đang xử lý');
  const [returnReason, setReturnReason] = useState('Sản phẩm lỗi / sai kích cỡ');
  const [showReturnBox, setShowReturnBox] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [shipments, setShipments] = useState<
    { id: string; warehouseCode?: string; warehouseName?: string; status: string; trackingCode?: string | null; history?: { toStatus: string; changedAt: string }[] }[]
  >([]);
  const [returnCases, setReturnCases] = useState<
    { id: string; status: string; reason: string; createdAt: string; decisionNote?: string | null }[]
  >([]);

  const isGuidOrder = /^[0-9a-f-]{36}$/i.test(orderId);

  useEffect(() => {
    if (!isGuidOrder || !getAuthToken()) return;
    let active = true;
    Promise.allSettled([api.getOrderShipments(orderId), api.getOrderReturns(orderId)]).then(([sRes, rRes]) => {
      if (!active) return;
      if (sRes.status === 'fulfilled') setShipments(sRes.value.items ?? []);
      if (rRes.status === 'fulfilled') setReturnCases(rRes.value.items ?? []);
    });
    return () => { active = false; };
  }, [orderId, isGuidOrder]);

  const handleCancelOrder = async () => {
    if (actionBusy) return;
    setActionError(null);
    if (isGuidOrder && getAuthToken()) {
      setActionBusy(true);
      try {
        await api.cancelOrder(orderId);
        setOrderStatus('Đã hủy');
        showToast(`Đã hủy đơn hàng #${orderId}`);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể hủy đơn hàng ở trạng thái hiện tại.');
      } finally {
        setActionBusy(false);
      }
      return;
    }
    setOrderStatus('Đã hủy');
    showToast(`Đã hủy đơn hàng #${orderId}`);
  };

  const handleSubmitReturn = async () => {
    if (actionBusy) return;
    setActionError(null);
    if (isGuidOrder && getAuthToken()) {
      setActionBusy(true);
      try {
        await api.requestOrderReturn(orderId, returnReason);
        const updated = await api.getOrderReturns(orderId);
        setReturnCases(updated.items ?? []);
        setOrderStatus('Yêu cầu đổi trả');
        setShowReturnBox(false);
        showToast(`Đã gửi yêu cầu đổi trả (${returnReason})`);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Không thể gửi yêu cầu đổi trả.');
      } finally {
        setActionBusy(false);
      }
      return;
    }
    setOrderStatus('Yêu cầu đổi trả');
    setShowReturnBox(false);
    showToast(`Đã gửi yêu cầu đổi trả (${returnReason})`);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#141414] flex flex-col font-sans select-none relative">
      {/* Dark Green Signature Header */}
      <DarkGreenHeader
        activeNav="store"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
      />

      {/* Main Content Area */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-zinc-500 mb-4 font-medium">
          <button
            type="button"
            onClick={() => onNavigate('/orders')}
            className="hover:text-[#0A3824] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>&lt; Đơn hàng</span>
          </button>
          <span>&gt;</span>
          <span className="text-[#141414] font-semibold">Chi tiết đơn</span>
        </div>

        {/* Header Row: Back button + Title */}
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/orders')}
              className="p-1.5 -ml-1.5 rounded-full hover:bg-black/5 text-[#141414] transition-colors cursor-pointer"
              title="Quay lại danh sách đơn hàng"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] tracking-tight">
              Chi tiết đơn hàng
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#4A4A4A] pl-8 sm:pl-9 mt-0.5">
            Theo dõi tình trạng xử lý, vận chuyển và hỗ trợ cho đơn hàng của bạn
          </p>
        </div>

        {/* 2-Column Grid (Matching Ảnh 3) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-6 items-start">
          {/* LEFT COLUMN: Order Items Card */}
          <div className="bg-white rounded-3xl border border-black/8 shadow-xs overflow-hidden">
            {/* Card Header */}
            <div className="p-4 sm:p-5 border-b border-black/6 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#F5EFE6] text-[#0A3824] flex items-center justify-center">
                  <Package className="w-4 h-4" />
                </div>
                <span className="font-serif font-bold text-sm sm:text-base text-[#141414]">
                  Đơn hàng #{orderId}
                </span>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  orderStatus === 'Đã hủy'
                    ? 'bg-rose-100 text-rose-800'
                    : orderStatus === 'Yêu cầu đổi trả'
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-[#FDF0D5] text-[#A66C1E]'
                }`}
              >
                {orderStatus}
              </span>
            </div>

            {/* Package Group 1: Nhà sách Khai Minh */}
            <div className="p-4 sm:p-5 border-b border-black/6">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600">
                    <Store className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-[#141414] flex items-center gap-1">
                      <span>Nhà bán: Nhà sách Khai Minh</span>
                      <ExternalLink className="w-3 h-3 text-zinc-400" />
                    </h3>
                    <p className="text-[11px] text-zinc-500">Kho xử lý: Kho Hà Nội</p>
                  </div>
                </div>
              </div>

              {/* Items in Group 1 */}
              <div className="space-y-3 pl-8">
                {/* Item 1.1 */}
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#FAF7F0] border border-black/6 shrink-0">
                    <img
                      src="/assets/utility/thumb_buoc_cham.jpg"
                      alt="Bước Chậm Giữa Thế Gian"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-serif font-bold text-xs sm:text-sm text-[#141414] truncate">
                      Bước Chậm Giữa Thế Gian
                    </h4>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Sách văn học • Bìa mềm</p>
                  </div>
                </div>

                {/* Item 1.2 */}
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#FAF7F0] border border-black/6 shrink-0">
                    <img
                      src="/assets/utility/thumb_nghe_thuat.jpg"
                      alt="Nghệ Thuật Ghi Chép Hiệu Quả"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-serif font-bold text-xs sm:text-sm text-[#141414] truncate">
                      Nghệ Thuật Ghi Chép Hiệu Quả
                    </h4>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Sách kỹ năng • Bìa mềm</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Package Group 2: Văn phòng phẩm GreenNote */}
            <div className="p-4 sm:p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600">
                    <Store className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-[#141414] flex items-center gap-1">
                      <span>Nhà bán: Văn phòng phẩm GreenNote</span>
                      <ExternalLink className="w-3 h-3 text-zinc-400" />
                    </h3>
                    <p className="text-[11px] text-zinc-500">Kho xử lý: Kho TP. Hồ Chí Minh</p>
                  </div>
                </div>
              </div>

              {/* Items in Group 2 */}
              <div className="space-y-3 pl-8">
                {/* Item 2.1 */}
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#FAF7F0] border border-black/6 shrink-0">
                    <img
                      src="/assets/utility/thumb_so_tay_dot.jpg"
                      alt="Sổ tay Dot A5"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-serif font-bold text-xs sm:text-sm text-[#141414] truncate">
                      Sổ tay Dot A5
                    </h4>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Sổ tay • Giấy chấm dot</p>
                  </div>
                </div>

                {/* Item 2.2 */}
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#FAF7F0] border border-black/6 shrink-0">
                    <img
                      src="/assets/utility/thumb_but_gel.jpg"
                      alt="Bút gel viết êm"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-serif font-bold text-xs sm:text-sm text-[#141414] truncate">
                      Bút gel viết êm
                    </h4>
                    <p className="text-[11px] text-zinc-500 mt-0.5">Bút viết • Mực gel</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Timeline & Support Cards */}
          <div className="space-y-5">
            {/* Card 1: Tiến trình đơn hàng */}
            <div className="bg-white rounded-3xl border border-black/8 shadow-xs p-5">
              <h3 className="font-serif font-bold text-base text-[#141414] mb-4">
                Tiến trình đơn hàng
              </h3>

              {/* Vertical Stepper Timeline (Matching Ảnh 3) */}
              <div className="space-y-4 relative pl-7 before:absolute before:left-[11px] before:top-2 before:bottom-3 before:w-[2px] before:bg-zinc-200">
                {/* Step 1: Đã tiếp nhận đơn */}
                <div className="relative">
                  <div className="absolute -left-7 top-0.5 w-[22px] h-[22px] rounded-full bg-[#0A3824] text-white flex items-center justify-center ring-4 ring-white shadow-xs">
                    <Check className="w-3 h-3" strokeWidth={2.5} />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[#141414]">
                      Đã tiếp nhận đơn
                    </h4>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Đơn hàng của bạn đã được ghi nhận.
                    </p>
                  </div>
                </div>

                {/* Step 2: Đang xử lý */}
                <div className="relative">
                  <div className="absolute -left-7 top-0.5 w-[22px] h-[22px] rounded-full bg-white border-2 border-[#0A3824] flex items-center justify-center ring-4 ring-white shadow-xs">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#0A3824]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[#0A3824]">
                      Đang xử lý
                    </h4>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Nhà bán đang chuẩn bị hàng.
                    </p>
                  </div>
                </div>

                {/* Step 3: Đang giao hàng */}
                <div className="relative">
                  <div className="absolute -left-7 top-0.5 w-[22px] h-[22px] rounded-full bg-white border-2 border-zinc-300 flex items-center justify-center ring-4 ring-white" />
                  <div>
                    <h4 className="font-medium text-xs sm:text-sm text-zinc-500">
                      Đang giao hàng
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Đơn hàng sẽ sớm được vận chuyển.
                    </p>
                  </div>
                </div>

                {/* Step 4: Đã giao */}
                <div className="relative">
                  <div className="absolute -left-7 top-0.5 w-[22px] h-[22px] rounded-full bg-white border-2 border-zinc-300 flex items-center justify-center ring-4 ring-white" />
                  <div>
                    <h4 className="font-medium text-xs sm:text-sm text-zinc-500">
                      Đã giao
                    </h4>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Bạn sẽ nhận được thông báo khi giao thành công.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Cần hỗ trợ? */}
            <div className="bg-white rounded-3xl border border-black/8 shadow-xs p-5">
              <div className="flex items-center gap-2 mb-2">
                <Headphones className="w-5 h-5 text-[#141414]" />
                <h3 className="font-serif font-bold text-base text-[#141414]">
                  Cần hỗ trợ?
                </h3>
              </div>
              <p className="text-xs text-zinc-600 mb-4 leading-relaxed">
                Liên hệ đội ngũ Net108Khai để được hỗ trợ về đơn hàng, giao hàng hoặc sản phẩm.
              </p>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => showToast('Đang kết nối nhân viên tư vấn...')}
                  className="w-full bg-[#0A3824] hover:bg-[#144D33] text-white py-2.5 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Liên hệ hỗ trợ</span>
                </button>
                <button
                  type="button"
                  onClick={() => showToast('Mở trung tâm trợ giúp')}
                  className="w-full bg-white hover:bg-zinc-50 border border-black/10 text-zinc-700 py-2.5 rounded-xl font-medium text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <span>Xem Trung tâm trợ giúp</span>
                  <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
                </button>

                {/* F05.2 & F05.3: Kiện hàng API & Trạng thái yêu cầu đổi trả */}
                {shipments.length > 0 && (
                  <div className="pt-2 border-t border-black/8 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#141414]">
                      <Truck className="w-3.5 h-3.5 text-[#0A3824]" />
                      <span>Kiện hàng giao vận ({shipments.length})</span>
                    </div>
                    {shipments.map((s) => (
                      <div key={s.id} className="rounded-xl border border-black/8 bg-[#FAF7F0] p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between font-semibold">
                          <span>{s.warehouseName || s.warehouseCode || 'Kho xuất hàng'}</span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-800">{s.status}</span>
                        </div>
                        {s.trackingCode && <div className="text-[11px] text-zinc-500">Mã vận đơn: {s.trackingCode}</div>}
                      </div>
                    ))}
                  </div>
                )}

                {returnCases.length > 0 && (
                  <div className="pt-2 border-t border-black/8 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#141414]">
                      <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                      <span>Yêu cầu đổi trả ({returnCases.length})</span>
                    </div>
                    {returnCases.map((rc) => {
                      const badge =
                        rc.status === 'approved'
                          ? { label: 'Đã chấp thuận', cls: 'bg-emerald-100 text-emerald-800' }
                          : rc.status === 'rejected'
                          ? { label: 'Bị từ chối', cls: 'bg-rose-100 text-rose-800' }
                          : { label: 'Đã yêu cầu (Chờ duyệt)', cls: 'bg-amber-100 text-amber-800' };
                      return (
                        <div key={rc.id} className="rounded-xl border border-black/8 bg-[#FAF7F0] p-2.5 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[#141414]">{rc.reason}</span>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}>{badge.label}</span>
                          </div>
                          {rc.decisionNote && <div className="text-[11px] text-zinc-600">Ghi chú: {rc.decisionNote}</div>}
                        </div>
                      );
                    })}
                  </div>
                )}

                {actionError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    {actionError}
                  </div>
                )}

                {/* F05.3: Hủy đơn & Yêu cầu đổi trả / hoàn tiền theo trạng thái */}
                {orderStatus === 'Đang xử lý' && (
                  <div className="pt-2 border-t border-black/8 space-y-2">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleCancelOrder()}
                      className="w-full border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 py-2 rounded-xl font-semibold text-xs transition-all cursor-pointer disabled:opacity-50"
                    >
                      {actionBusy ? 'Đang xử lý...' : 'Hủy đơn hàng'}
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => setShowReturnBox((prev) => !prev)}
                      className="w-full border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 py-2 rounded-xl font-semibold text-xs transition-all cursor-pointer disabled:opacity-50"
                    >
                      Yêu cầu đổi trả / hoàn tiền
                    </button>
                    {showReturnBox && (
                      <div className="rounded-xl border border-black/10 bg-[#FAF7F0] p-3 space-y-2">
                        <label className="block text-[11px] font-bold text-[#141414]">
                          Lý do đổi trả / hoàn tiền
                        </label>
                        <select
                          value={returnReason}
                          onChange={(e) => setReturnReason(e.target.value)}
                          className="w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option>Sản phẩm lỗi / sai kích cỡ</option>
                          <option>Giao thiếu sản phẩm</option>
                          <option>Không đúng mô tả trên sàn</option>
                        </select>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleSubmitReturn()}
                          className="w-full rounded-lg bg-[#0A3824] text-white py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {actionBusy ? 'Đang gửi...' : 'Xác nhận gửi yêu cầu'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#141414] text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
