import { useEffect, useState } from 'react';
import { api, formatVnd } from '../../api';
import { OrderProductSnapshotsView } from './OrderProductSnapshotsView';
import type { Order } from '../../types';

type Filter = 'all' | 'processing' | 'shipping' | 'delivered' | 'cancelled';

const statusNames: Record<string, string> = {
  pending_payment: 'Đã đặt hàng',
  preparing: 'Đang chuẩn bị',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
  expired: 'Đã hết hạn',
};

const paymentNames: Record<string, string> = {
  cash_on_delivery: 'Tiền mặt khi nhận hàng',
  bank_transfer: 'Chuyển khoản ngân hàng',
  card: 'Thẻ',
};

export function OrderHistoryPanel({ initialOrders, initialLoading, initialError, filter, query }: {
  initialOrders: Order[];
  initialLoading: boolean;
  initialError: string;
  filter: Filter;
  query: string;
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [loading, setLoading] = useState(initialLoading);
  const [error, setError] = useState(initialError);
  const [detail, setDetail] = useState<Order | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    setLoading(true);
    setError('');
    try { setOrders(await api.getOrders()); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được đơn hàng.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { void refresh(); }, []);

  const openDetail = async (id: string) => {
    if (detail?.id === id) { setDetail(null); return; }
    setDetailLoading(true);
    setError('');
    try { setDetail(await api.getOrder(id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được chi tiết đơn.'); }
    finally { setDetailLoading(false); }
  };

  const cancel = async (id: string) => {
    if (!window.confirm('Bạn muốn hủy đơn này?')) return;
    setBusy(true);
    setError('');
    try {
      await api.cancelOrder(id);
      setDetail(await api.getOrder(id));
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không hủy được đơn.'); }
    finally { setBusy(false); }
  };

  const visible = orders.filter((order) => {
    if (filter === 'processing' && !['pending_payment', 'preparing'].includes(order.status)) return false;
    if (filter === 'cancelled' && !['cancelled', 'expired'].includes(order.status)) return false;
    if (['shipping', 'delivered'].includes(filter) && order.status !== filter) return false;
    return order.id.toLowerCase().includes(query.trim().toLowerCase());
  });

  return (
    <div className="space-y-4" aria-live="polite">
      <div className="flex justify-end">
        <button type="button" onClick={() => void refresh()} disabled={loading}
          className="min-h-11 rounded-xl border border-zinc-300 px-4 text-xs font-semibold text-[#0A5C36] disabled:opacity-50">
          {loading ? 'Đang tải…' : 'Làm mới đơn hàng'}
        </button>
      </div>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
      {!loading && visible.length === 0 && <p className="rounded-2xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600">Chưa có đơn hàng phù hợp.</p>}
      {visible.map((order) => (
        <article key={order.id} className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-bold text-zinc-800">Đơn #{order.id}</p>
              <p className="mt-1 text-xs text-zinc-500">{new Date(order.createdAt).toLocaleString('vi-VN')}</p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-[#0A5C36]">{statusNames[order.status] || order.status}</span>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-zinc-100 pt-3">
            <div>
              <p className="text-xs text-zinc-600">{order.paymentMethod ? paymentNames[order.paymentMethod] : 'Chưa chọn phương thức'} · Thanh toán chưa xác nhận</p>
              <strong className="text-lg text-[#0A5C36]">{formatVnd(order.totalVnd)}</strong>
            </div>
            <button type="button" onClick={() => void openDetail(order.id)} disabled={detailLoading}
              className="min-h-11 rounded-xl border border-[#0A5C36] px-4 text-xs font-semibold text-[#0A5C36] disabled:opacity-50">
              {detail?.id === order.id ? 'Đóng chi tiết' : 'Xem chi tiết và mốc xử lý'}
            </button>
          </div>
          {detail?.id === order.id && (
            <div className="space-y-3 rounded-2xl bg-[#f7f4ec] p-4 text-xs text-zinc-700">
              <div>
                <h3 className="font-bold text-zinc-900">Các mốc đã ghi nhận</h3>
                <ol className="mt-2 space-y-2 border-l-2 border-[#0A5C36] pl-4">
                  {(detail.timeline || []).map((event, index) => (
                    <li key={`${event.status}-${index}`}>
                      <strong>{statusNames[event.status] || event.status}</strong>
                      <span className="ml-2 text-zinc-500">{new Date(event.occurredAt).toLocaleString('vi-VN')}</span>
                    </li>
                  ))}
                </ol>
              </div>
              {detail.deliveryAddress && <p>Giao tới: {detail.deliveryAddress.recipientName}, {detail.deliveryAddress.addressLine}, {detail.deliveryAddress.district}, {detail.deliveryAddress.city}</p>}
              <OrderProductSnapshotsView orderId={detail.id} scope="buyer" />
              {detail.lines?.map((line) => <p key={line.variantId}>{line.productName} · {line.variantName} × {line.quantity} — {formatVnd(line.unitPriceVnd * line.quantity)}</p>)}
              {detail.status === 'pending_payment' && (
                <button type="button" onClick={() => void cancel(detail.id)} disabled={busy}
                  className="min-h-11 rounded-xl border border-rose-300 px-4 text-xs font-semibold text-rose-700 disabled:opacity-50">
                  {busy ? 'Đang hủy…' : 'Hủy đơn'}
                </button>
              )}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
