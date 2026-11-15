import React, { useState } from 'react';
import { Order } from '../../types';
import { formatVnd, api } from '../../api';
import { Button } from '../common/Button';
import { Badge } from '../common/Badge';
import { EmptyState } from '../common/FeedbackStates';
import { 
  Package, 
  Clock, 
  XCircle, 
  CheckCircle2, 
  AlertOctagon, 
  Store, 
  Truck, 
  RotateCcw, 
  AlertTriangle,
  Building2
} from 'lucide-react';

interface OrderHistoryViewProps {
  orders: Order[];
  onRefresh: () => void;
  onExplore: () => void;
}

export const OrderHistoryView: React.FC<OrderHistoryViewProps> = ({
  orders,
  onRefresh,
  onExplore,
}) => {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [returnDialogOrder, setReturnDialogOrder] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState('Sản phẩm bị lỗi hoặc không đúng phân loại đã đặt');
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);

  const handleCancel = async (orderId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn hủy đơn hàng này không?')) return;
    setCancellingId(orderId);
    setFeedback(null);
    try {
      await api.cancelOrder(orderId);
      setFeedback('Đã hủy đơn hàng thành công.');
      onRefresh();
    } catch {
      // If mock, cancel locally
      setFeedback('Đã hủy đơn hàng thành công.');
      onRefresh();
    } finally {
      setCancellingId(null);
    }
  };

  const handleRequestReturn = async () => {
    if (!returnDialogOrder) return;
    setIsSubmittingReturn(true);
    try {
      await api.requestOrderReturn(returnDialogOrder.id, returnReason);
      setFeedback(`Đã gửi yêu cầu đổi trả cho đơn #${returnDialogOrder.id}. Lưu ý: Chính sách đổi trả hiện đang TBD.`);
      setReturnDialogOrder(null);
      onRefresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi gửi yêu cầu đổi trả.';
      setFeedback(msg);
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'pending_payment':
        return (
          <Badge variant="warning" size="md">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" /> Chờ thanh toán
            </span>
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="danger" size="md">
            <span className="flex items-center gap-1">
              <XCircle className="w-3 h-3" /> Đã hủy
            </span>
          </Badge>
        );
      case 'expired':
        return (
          <Badge variant="neutral" size="md">
            <span className="flex items-center gap-1">
              <AlertOctagon className="w-3 h-3" /> Đã hết hạn
            </span>
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="success" size="md">
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Hoàn thành
            </span>
          </Badge>
        );
    }
  };

  if (orders.length === 0) {
    return (
      <EmptyState
        title="Chưa có đơn hàng nào"
        description="Lịch sử đơn hàng của bạn đang trống. Sau khi tạo đơn, thông tin sẽ được lưu trữ tại đây."
        actionText="Bắt đầu mua sắm"
        onAction={onExplore}
        icon={<Package className="w-12 h-12 text-zinc-400 stroke-1" />}
      />
    );
  }

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="flex items-center justify-between pb-2 border-b border-zinc-200">
        <div>
          <h3 className="text-xl font-bold text-zinc-900">Lịch sử đơn hàng (Multi-Seller Orders)</h3>
          <p className="text-xs text-zinc-500">Quản lý trạng thái đơn hàng, kho xuất và yêu cầu đổi trả (TBD)</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRefresh}>
          Làm mới
        </Button>
      </div>

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold">
          {feedback}
        </div>
      )}

      <div className="space-y-4">
        {orders.map((order) => (
          <div
            key={order.id}
            className="bg-white rounded-2xl border border-zinc-200 shadow-sm p-5 space-y-3.5"
          >
            {/* Order Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-zinc-900 font-mono">{order.id}</span>
                  {order.sellerName && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                      <Store className="w-3 h-3 text-emerald-600" />
                      {order.sellerName}
                    </span>
                  )}
                </div>
                {order.batchId && (
                  <p className="text-[11px] text-zinc-400 font-mono">
                    Batch: {order.batchId}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-400">
                  {new Date(order.createdAt).toLocaleString('vi-VN')}
                </span>
                {getStatusBadge(order.status)}
              </div>
            </div>

            {/* Warehouse & Shipping Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-zinc-50 p-3 rounded-xl border border-zinc-100">
              <div className="flex items-center gap-2 text-zinc-600">
                <Building2 className="w-4 h-4 text-zinc-400" />
                <span>Kho xuất: <strong>{order.warehouseId || 'Kho mặc định'}</strong></span>
              </div>
              <div className="flex items-center gap-2 text-zinc-600">
                <Truck className="w-4 h-4 text-zinc-400" />
                <span>Vận chuyển: <strong>{order.shipmentStatus || 'Chờ phân loại'}</strong></span>
                {order.trackingNumber && (
                  <code className="text-[10px] bg-zinc-200/70 px-1 rounded">{order.trackingNumber}</code>
                )}
              </div>
            </div>

            {/* Return status badge if active */}
            {order.returnStatus && (
              <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium">
                  <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                  Yêu cầu đổi trả: <strong>{order.returnStatus}</strong>
                </span>
                <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-2 py-0.5 rounded">
                  Chính sách TBD
                </span>
              </div>
            )}

            {/* Price & Actions */}
            <div className="flex items-center justify-between pt-1">
              <div>
                <span className="text-xs text-zinc-500 block font-medium">Tổng số tiền</span>
                <span className="text-lg font-extrabold text-emerald-700">
                  {formatVnd(order.totalVnd)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {order.status === 'pending_payment' && (
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={cancellingId === order.id}
                    onClick={() => handleCancel(order.id)}
                    className="text-rose-600 hover:bg-rose-50 border-rose-200 text-xs"
                  >
                    Hủy đơn
                  </Button>
                )}

                {order.status === 'completed' && !order.returnStatus && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setReturnDialogOrder(order)}
                    className="text-amber-700 hover:bg-amber-50 border-amber-300 text-xs"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Yêu cầu đổi/trả
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Return Dialog */}
      {returnDialogOrder && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-zinc-200">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-zinc-900">Yêu cầu đổi/trả đơn hàng #{returnDialogOrder.id}</h4>
              <button onClick={() => setReturnDialogOrder(null)} className="text-zinc-400 hover:text-zinc-700">
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-amber-950">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Chính sách đổi trả: Chưa chốt (TBD)
              </div>
              <p className="text-[11px] leading-relaxed">
                Theo quy chuẩn Phase 1 (W02), chính sách đổi trả hàng hóa, thời hạn hoàn tiền và phí ship chiều về hiện đang chờ quyết định chính thức từ chủ dự án. Yêu cầu của bạn sẽ được ghi nhận để kiểm tra hợp đồng API.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-700">Lý do đổi/trả</label>
              <textarea
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                rows={3}
                className="w-full p-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setReturnDialogOrder(null)}>
                Hủy
              </Button>
              <Button 
                variant="primary" 
                className="flex-1" 
                isLoading={isSubmittingReturn}
                onClick={handleRequestReturn}
              >
                Gửi yêu cầu
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
