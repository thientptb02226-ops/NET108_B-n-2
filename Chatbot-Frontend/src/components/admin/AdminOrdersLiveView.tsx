import { useCallback, useEffect, useState } from "react";
import { ClipboardList, RefreshCw, Truck } from "lucide-react";
import { api, formatVnd } from "../../api";
import type { AdminOrderDetail, AdminOrderSummary } from "../../types";

const statuses = [
    { id: "", label: "Tất cả" },
    { id: "pending_payment", label: "Chờ xác nhận" },
    { id: "preparing", label: "Đang chuẩn bị" },
    { id: "shipping", label: "Đang giao" },
    { id: "delivered", label: "Đã giao" },
    { id: "cancelled", label: "Đã hủy" },
    { id: "expired", label: "Hết hạn" },
] as const;

const statusName = (status: string) => statuses.find((item) => item.id === status)?.label ?? status;
const nextStatus: Record<string, string> = {
    pending_payment: "preparing", preparing: "shipping", shipping: "delivered",
};

export function AdminOrdersLiveView() {
    const [rows, setRows] = useState<AdminOrderSummary[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("");
    const [selectedId, setSelectedId] = useState("");
    const [detail, setDetail] = useState<AdminOrderDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const data = await api.getAdminOrders(status, page);
            setRows(data.items);
            setTotal(data.total);
            setSelectedId((id) => data.items.some((row) => row.id === id) ? id : data.items[0]?.id ?? "");
        } catch (err) {
            setRows([]);
            setError(err instanceof Error ? err.message : "Không tải được đơn hàng.");
        } finally { setLoading(false); }
    }, [status, page]);

    useEffect(() => { void load(); }, [load]);
    useEffect(() => {
        if (!selectedId) { setDetail(null); return; }
        let active = true;
        api.getAdminOrder(selectedId).then((item) => { if (active) setDetail(item); })
            .catch((err) => { if (active) setError(err instanceof Error ? err.message : "Không tải được chi tiết đơn."); });
        return () => { active = false; };
    }, [selectedId, notice]);

    const advance = async () => {
        if (!detail || !nextStatus[detail.status]) return;
        setBusy(true);
        setError("");
        try {
            await api.updateAdminOrderStatus(detail.id, nextStatus[detail.status]);
            await load();
            setNotice(`Đã chuyển đơn ${detail.id.slice(0, 8)} sang ${statusName(nextStatus[detail.status])}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không chuyển được trạng thái đơn.");
        } finally { setBusy(false); }
    };

    return <div className="space-y-5 text-[#1E2B22]">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="font-serif text-3xl font-bold text-[#14291D]">Quản lý đơn hàng</h1><p className="mt-1 text-sm text-[#5B695E]">Đơn và mốc giao hàng lấy trực tiếp từ SQL Server.</p></div><button type="button" onClick={() => void load()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D4DDD0] bg-white px-4 text-sm font-semibold"><RefreshCw className="h-4 w-4" /> Làm mới</button></div>
        {error && <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">{error}</div>}
        {notice && <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</div>}
        <div className="flex flex-wrap gap-2">{statuses.map((item) => <button key={item.id} type="button" onClick={() => { setStatus(item.id); setPage(1); }} className={`min-h-10 rounded-full px-4 text-xs font-semibold ${status === item.id ? 'bg-[#0D4A2E] text-white' : 'border border-[#D4DDD0] bg-white text-[#3E4E42]'}`}>{item.label}</button>)}</div>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <section className="min-w-0 rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><ClipboardList className="h-5 w-5 text-[#0D4A2E]" /><strong>{total} đơn hàng</strong></div>{loading ? <p role="status" className="py-10 text-center text-sm">Đang tải đơn hàng…</p> : rows.length === 0 ? <p className="py-10 text-center text-sm text-[#617064]">Chưa có đơn trong trạng thái này.</p> : <div className="space-y-2">{rows.map((row) => <button key={row.id} type="button" onClick={() => setSelectedId(row.id)} className={`flex min-h-20 w-full flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-left ${selectedId === row.id ? 'border-[#0D4A2E] bg-[#EAF4E9]' : 'border-[#DCE3D7] bg-white'}`}><span><strong className="block font-mono text-sm">#{row.id.slice(0, 8)}</strong><small>{new Date(row.createdAt).toLocaleString("vi-VN")} · {row.itemCount} sản phẩm</small></span><span className="text-right"><strong className="block">{formatVnd(row.totalVnd)}</strong><small>{statusName(row.status)}</small></span></button>)}</div>}<div className="mt-4 flex items-center gap-2 text-sm"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Trước</button><span>Trang {page}</span><button type="button" disabled={page * 20 >= total} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-2 disabled:opacity-40">Sau</button></div></section>
            <aside className="h-fit rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5"><div className="flex items-center gap-2"><Truck className="h-5 w-5 text-[#0D4A2E]" /><h2 className="font-serif text-xl font-bold">Chi tiết đơn</h2></div>{!detail ? <p className="mt-4 text-sm text-[#617064]">Chọn đơn để xem.</p> : <div className="mt-4 space-y-4 text-sm"><div><strong className="break-all">{detail.id}</strong><p className="text-[#617064]">{statusName(detail.status)} · Thanh toán chưa xác nhận</p></div><div className="border-t pt-3"><strong>Sản phẩm</strong>{detail.lines.map((line) => <p key={line.variantId} className="mt-2">{line.productName} · {line.variantName} × {line.quantity}<br /><small className="text-[#617064]">{line.sku} · {formatVnd(line.unitPriceVnd)}</small></p>)}<p className="mt-3 font-bold">Tổng: {formatVnd(detail.totalVnd)}</p></div><div className="border-t pt-3"><strong>Địa chỉ giao</strong><p className="mt-1 text-[#617064]">{detail.deliveryAddress ? `${detail.deliveryAddress.recipientName}, ${detail.deliveryAddress.phone} · ${detail.deliveryAddress.addressLine}, ${detail.deliveryAddress.district}, ${detail.deliveryAddress.city}` : 'Chưa có địa chỉ giao'}</p></div><div className="border-t pt-3"><strong>Tiến trình</strong>{detail.timeline.map((event, index) => <p key={`${event.status}-${index}`} className="mt-2 text-[#617064]">{statusName(event.status)} · {new Date(event.occurredAt).toLocaleString('vi-VN')}</p>)}</div>{nextStatus[detail.status] && <button type="button" disabled={busy || (detail.status === 'preparing' && !detail.deliveryAddress)} onClick={() => void advance()} className="min-h-11 w-full rounded-xl bg-[#0D4A2E] px-4 font-semibold text-white disabled:opacity-40">{busy ? 'Đang lưu…' : `Chuyển sang ${statusName(nextStatus[detail.status])}`}</button>}</div>}</aside>
        </div>
    </div>;
}
