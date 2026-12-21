import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Bot,
    CheckSquare,
    ClipboardList,
    Download,
    Layers,
    PackageCheck,
    Play,
    Printer,
    RefreshCw,
    RotateCw,
    Search,
    Send,
    Square,
    Truck,
} from "lucide-react";
import { api, formatVnd } from "../../api";
import type { AdminOrderDetail, AdminOrderSummary, AdminScopedOrderItem } from "../../types";
import { OrderProductSnapshotsView } from "../orders/OrderProductSnapshotsView";

interface OrdersViewProps {
    initialOrderId?: string;
    refreshNonce?: number;
    onSelectOrder?: (orderId: string, orderCode?: string | null) => void;
    onAskCopilot?: (prompt: string) => void;
}

const statuses = [
    { id: "", label: "Tất cả" },
    { id: "pending_payment", label: "Chờ xác nhận" },
    { id: "preparing", label: "Chờ lấy hàng" },
    { id: "shipping", label: "Đang giao" },
    { id: "delivered", label: "Đã giao" },
    { id: "cancelled", label: "Đơn hủy" },
    { id: "expired", label: "Hết hạn" },
] as const;

const STATUS_BADGE: Record<string, string> = {
    pending_payment: "bg-amber-100 text-amber-800 border-amber-200",
    preparing: "bg-sky-100 text-sky-800 border-sky-200",
    shipping: "bg-indigo-100 text-indigo-800 border-indigo-200",
    delivered: "bg-emerald-100 text-emerald-800 border-emerald-200",
    cancelled: "bg-rose-100 text-rose-800 border-rose-200",
    expired: "bg-slate-100 text-slate-600 border-slate-200",
};

const statusName = (status: string) => statuses.find((item) => item.id === status)?.label ?? status;
const nextStatus: Record<string, string> = {
    pending_payment: "preparing",
    preparing: "shipping",
    shipping: "delivered",
};
const nextActionLabel: Record<string, string> = {
    pending_payment: "Xác nhận & Chuẩn bị hàng",
    preparing: "Bàn giao vận chuyển",
    shipping: "Xác nhận đã giao",
};

export function AdminOrdersLiveView({ initialOrderId, refreshNonce, onSelectOrder, onAskCopilot }: OrdersViewProps = {}) {
    const [viewMode, setViewMode] = useState<"all" | "mass_ship">("all");
    const [massSubTab, setMassSubTab] = useState<"to_process" | "print_labels">("to_process");
    const [rows, setRows] = useState<AdminOrderSummary[]>([]);
    const [scopedOrders, setScopedOrders] = useState<Record<string, AdminScopedOrderItem>>({});
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState("");
    const [searchText, setSearchText] = useState("");
    const [sortBy, setSortBy] = useState<"newest" | "total_desc" | "total_asc">("newest");
    const [selectedId, setSelectedId] = useState(initialOrderId ?? "");
    const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
    const [detail, setDetail] = useState<AdminOrderDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const effectiveStatus = viewMode === "mass_ship" ? (massSubTab === "to_process" ? "preparing" : "") : status;
            const [data, autoData] = await Promise.all([
                api.getAdminOrders(effectiveStatus, page),
                api.getAutomationOrders().catch(() => ({ items: [] as AdminScopedOrderItem[] })),
            ]);
            const map: Record<string, AdminScopedOrderItem> = {};
            for (const item of autoData.items) map[item.id] = item;
            setScopedOrders(map);
            setRows(data.items);
            setTotal(data.total);
            setSelectedId((id) => {
                if (initialOrderId && data.items.some((r) => r.id === initialOrderId)) return initialOrderId;
                return data.items.some((row) => row.id === id) ? id : data.items[0]?.id ?? "";
            });
            setSelectedBulkIds([]);
        } catch (err) {
            setRows([]);
            setError(err instanceof Error ? err.message : "Không tải được đơn hàng.");
        } finally {
            setLoading(false);
        }
    }, [status, page, viewMode, massSubTab, initialOrderId]);

    useEffect(() => {
        void load();
    }, [load, refreshNonce]);

    useEffect(() => {
        if (initialOrderId) setSelectedId(initialOrderId);
    }, [initialOrderId]);

    useEffect(() => {
        if (selectedId) {
            onSelectOrder?.(selectedId, scopedOrders[selectedId]?.orderCode);
        }
    }, [selectedId, scopedOrders, onSelectOrder]);

    useEffect(() => {
        if (!selectedId) {
            setDetail(null);
            return;
        }
        let active = true;
        api.getAdminOrder(selectedId)
            .then((item) => {
                if (active) setDetail(item);
            })
            .catch((err) => {
                if (active) setError(err instanceof Error ? err.message : "Không tải được chi tiết đơn.");
            });
        return () => {
            active = false;
        };
    }, [selectedId, notice]);

    const filteredRows = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        let list = rows.filter((row) => {
            if (!q) return true;
            return row.id.toLowerCase().includes(q) || statusName(row.status).toLowerCase().includes(q);
        });
        if (sortBy === "total_desc") list = [...list].sort((a, b) => b.totalVnd - a.totalVnd);
        else if (sortBy === "total_asc") list = [...list].sort((a, b) => a.totalVnd - b.totalVnd);
        else list = [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
        return list;
    }, [rows, searchText, sortBy]);

    const advance = async (orderId: string, currentStatus: string) => {
        const target = nextStatus[currentStatus];
        if (!target) return;
        setBusy(true);
        setError("");
        try {
            await api.updateAdminOrderStatus(orderId, target);
            await load();
            setNotice(`Đã chuyển đơn #${orderId.slice(0, 8)} sang "${statusName(target)}".`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không chuyển được trạng thái đơn.");
        } finally {
            setBusy(false);
        }
    };

    const handleBulkAdvance = async () => {
        if (selectedBulkIds.length === 0) return;
        setBusy(true);
        setError("");
        let okCount = 0;
        for (const id of selectedBulkIds) {
            const row = rows.find((r) => r.id === id);
            if (!row || !nextStatus[row.status]) continue;
            try {
                await api.updateAdminOrderStatus(id, nextStatus[row.status]);
                okCount++;
            } catch {
                // continue remaining orders
            }
        }
        await load();
        setBusy(false);
        setNotice(`Đã xử lý giao hàng loạt thành công ${okCount}/${selectedBulkIds.length} đơn hàng.`);
    };

    const exportCsv = () => {
        const header = "MaDon,NgayTao,SoSanPham,TongTienVND,TrangThai\n";
        const body = filteredRows
            .map((r) => `${r.id},${new Date(r.createdAt).toISOString()},${r.itemCount},${r.totalVnd},"${statusName(r.status)}"`)
            .join("\n");
        const blob = new Blob(["\uFEFF" + header + body], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `don-hang-net108khai-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const toggleBulkAll = () => {
        if (selectedBulkIds.length === filteredRows.length) setSelectedBulkIds([]);
        else setSelectedBulkIds(filteredRows.map((r) => r.id));
    };

    const toggleBulkOne = (id: string) => {
        setSelectedBulkIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    return (
        <div className="space-y-4 text-[#1E2B22]">
            {/* Top Mode Switcher: Tất cả vs Giao Hàng Loạt (Shopee Seller Center style) */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE3D7] bg-white px-5 py-4 shadow-2xs">
                <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-serif text-2xl font-bold text-[#14291D]">Quản Lý Đơn Hàng</h1>
                    <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
                        <button
                            type="button"
                            onClick={() => {
                                setViewMode("all");
                                setPage(1);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                                viewMode === "all"
                                    ? "bg-[#0A5C36] text-white shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            <ClipboardList className="h-3.5 w-3.5" />
                            Tất cả
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setViewMode("mass_ship");
                                setPage(1);
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                                viewMode === "mass_ship"
                                    ? "bg-[#0A5C36] text-white shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            <Layers className="h-3.5 w-3.5" />
                            Giao Hàng Loạt
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={exportCsv}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        <Download className="h-3.5 w-3.5" />
                        Xuất CSV
                    </button>
                    <button
                        type="button"
                        onClick={() => void load()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Làm mới
                    </button>
                </div>
            </div>

            {error && (
                <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
                    {error}
                </div>
            )}
            {notice && (
                <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                    {notice}
                </div>
            )}

            {/* MODE 1: TẤT CẢ (ALL ORDERS) */}
            {viewMode === "all" ? (
                <div className="space-y-4">
                    {/* Shopee-style Horizontal Status Tabs */}
                    <div className="overflow-x-auto rounded-2xl border border-[#DCE3D7] bg-white px-3 pt-2 shadow-2xs">
                        <div className="flex items-center gap-1 border-b border-slate-100">
                            {statuses.map((item) => {
                                const active = status === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => {
                                            setStatus(item.id);
                                            setPage(1);
                                        }}
                                        className={`relative shrink-0 px-4 py-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                            active ? "text-[#0A5C36]" : "text-slate-600 hover:text-slate-900"
                                        }`}
                                    >
                                        {item.label}
                                        {active && (
                                            <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#0A5C36]" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Filter & Search Row */}
                        <div className="flex flex-wrap items-center gap-3 py-3.5 px-2">
                            <div className="relative flex-1 min-w-[240px]">
                                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder="Tìm theo mã đơn hàng hoặc trạng thái..."
                                    className="min-h-[38px] w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 text-xs sm:text-sm focus:border-[#0A5C36] focus:bg-white focus:outline-none"
                                />
                            </div>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as "newest" | "total_desc" | "total_asc")}
                                className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700"
                            >
                                <option value="newest">Sắp xếp: Mới nhất</option>
                                <option value="total_desc">Tổng tiền: Cao → Thấp</option>
                                <option value="total_asc">Tổng tiền: Thấp → Cao</option>
                            </select>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchText("");
                                    setSortBy("newest");
                                    setStatus("");
                                    setPage(1);
                                }}
                                className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                            >
                                Đặt lại
                            </button>
                        </div>
                    </div>

                    {/* Orders List + Detail Drawer */}
                    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
                        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#DCE3D7] bg-white shadow-2xs">
                            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                                <span className="text-sm font-bold text-slate-900">
                                    {filteredRows.length} / {total} Đơn hàng
                                </span>
                                <span className="text-xs text-slate-500">Trang {page}</span>
                            </div>

                            {loading ? (
                                <p role="status" className="py-14 text-center text-sm text-slate-500">
                                    Đang tải danh sách đơn hàng…
                                </p>
                            ) : filteredRows.length === 0 ? (
                                <p className="py-14 text-center text-sm text-slate-500">
                                    Chưa có đơn hàng nào khớp bộ lọc.
                                </p>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {filteredRows.map((row) => {
                                        const active = selectedId === row.id;
                                        const auto = scopedOrders[row.id];
                                        const displayCode = auto?.orderCode || `#${row.id.slice(0, 8).toUpperCase()}`;
                                        return (
                                            <div
                                                key={row.id}
                                                onClick={() => setSelectedId(row.id)}
                                                className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition-colors cursor-pointer ${
                                                    active ? "bg-emerald-50/70" : "hover:bg-slate-50"
                                                }`}
                                            >
                                                <div className="min-w-0 space-y-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-mono text-sm font-bold text-slate-900">
                                                            {displayCode}
                                                        </span>
                                                        <span
                                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                                STATUS_BADGE[row.status] ?? "bg-slate-100 text-slate-700"
                                                            }`}
                                                        >
                                                            {statusName(row.status)}
                                                        </span>
                                                        {auto?.shipment?.trackingCode && (
                                                            <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
                                                                {auto.shipment.trackingCode}
                                                            </span>
                                                        )}
                                                        {auto?.latestRun?.status === "waiting_reconciliation" && (
                                                            <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                                                Chờ đối soát
                                                            </span>
                                                        )}
                                                        {auto?.latestRun?.status === "needs_intervention" && (
                                                            <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                                                                Cần xử lý
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-slate-500">
                                                        {new Date(row.createdAt).toLocaleString("vi-VN")} · {row.itemCount} sản phẩm
                                                        {auto?.sellerName ? ` · ${auto.sellerName}` : ""}
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <div className="text-right">
                                                        <div className="text-sm font-bold text-[#0A5C36]">
                                                            {formatVnd(row.totalVnd)}
                                                        </div>
                                                        <div className="text-[11px] text-slate-400">VietQR / COD</div>
                                                    </div>
                                                    {nextStatus[row.status] && (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                void advance(row.id, row.status);
                                                            }}
                                                            className="rounded-lg bg-[#0A5C36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#08492A] disabled:opacity-50 cursor-pointer"
                                                        >
                                                            {row.status === "pending_payment"
                                                                ? "Chuẩn bị hàng"
                                                                : row.status === "preparing"
                                                                ? "Giao hàng"
                                                                : "Hoàn tất"}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => setPage(page - 1)}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40 cursor-pointer"
                                >
                                    ← Trang trước
                                </button>
                                <span className="font-semibold text-slate-600">Trang {page}</span>
                                <button
                                    type="button"
                                    disabled={page * 20 >= total}
                                    onClick={() => setPage(page + 1)}
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold disabled:opacity-40 cursor-pointer"
                                >
                                    Trang sau →
                                </button>
                            </div>
                        </section>

                        {/* Order Detail Side Panel */}
                        <aside className="h-fit rounded-2xl border border-[#DCE3D7] bg-white p-5 shadow-2xs">
                            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                                <Truck className="h-5 w-5 text-[#0A5C36]" />
                                <h2 className="font-serif text-lg font-bold text-[#14291D]">Chi tiết đơn hàng</h2>
                            </div>
                            {!detail ? (
                                <p className="mt-4 text-sm text-slate-500">Chọn một đơn hàng bên trái để xem chi tiết.</p>
                            ) : (
                                <div className="mt-4 space-y-4 text-xs sm:text-sm">
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-sm font-bold text-slate-900">
                                                {scopedOrders[detail.id]?.orderCode ?? `#${detail.id.slice(0, 8).toUpperCase()}`}
                                            </span>
                                            {onAskCopilot && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onAskCopilot(
                                                            `Vì sao đơn ${scopedOrders[detail.id]?.orderCode ?? detail.id} đang ở trạng thái này hoặc chưa giao?`
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-[#0A5C36] hover:bg-emerald-100 cursor-pointer"
                                                >
                                                    <Bot className="h-3.5 w-3.5" />
                                                    Hỏi AI
                                                </button>
                                            )}
                                        </div>
                                        <div className="font-mono text-[11px] break-all text-slate-500 mt-0.5">{detail.id}</div>
                                        <div className="mt-1 text-xs font-semibold text-slate-700">{statusName(detail.status)}</div>
                                    </div>
                                    {scopedOrders[detail.id] && (() => {
                                        const auto = scopedOrders[detail.id];
                                        const run = auto.latestRun;
                                        return (
                                            <div className="rounded-xl border border-[#DCE3D7] bg-[#F7FAF6] p-3 space-y-2 text-xs">
                                                <div className="font-bold text-[#0A5C36]">Vận đơn &amp; Tự động hóa</div>
                                                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                                                    <span className="text-slate-500">Mã GD thanh toán:</span>
                                                    <span className="font-mono font-semibold text-right">{auto.paymentTransactionId ?? "Chưa có"}</span>
                                                    <span className="text-slate-500">Mã vận đơn:</span>
                                                    <span className="font-mono font-bold text-[#0A5C36] text-right">{auto.shipment?.trackingCode ?? "Chưa tạo"}</span>
                                                    <span className="text-slate-500">Tham chiếu VC:</span>
                                                    <span className="font-mono text-right">{auto.shipment?.carrierReference ?? run?.carrierReference ?? "—"}</span>
                                                    <span className="text-slate-500">Gửi thông báo:</span>
                                                    <span className="font-semibold text-right">{run?.notificationStatus ?? "—"}</span>
                                                </div>
                                                {run?.interventionReason && (
                                                    <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-900">
                                                        {run.interventionReason}
                                                    </div>
                                                )}
                                                <div className="flex flex-wrap gap-1.5 pt-1">
                                                    {auto.status === "pending_payment" && (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={async () => {
                                                                setBusy(true);
                                                                try {
                                                                    const res = await api.sendPaymentWebhook({
                                                                        orderId: auto.id,
                                                                        paymentTransactionId: auto.paymentTransactionId || `TXN-${Date.now()}`,
                                                                        amountVnd: auto.totalVnd,
                                                                        overrideMode: "auto_execute",
                                                                    });
                                                                    setNotice(res.message ?? "Đã chạy tạo vận đơn.");
                                                                    await load();
                                                                } catch (err) {
                                                                    setError(err instanceof Error ? err.message : "Lỗi tạo vận đơn.");
                                                                } finally {
                                                                    setBusy(false);
                                                                }
                                                            }}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-[#0A5C36] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#08492A] cursor-pointer"
                                                        >
                                                            <Play className="h-3 w-3" />
                                                            Tạo vận đơn tự động
                                                        </button>
                                                    )}
                                                    {run?.status === "waiting_reconciliation" && (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={async () => {
                                                                setBusy(true);
                                                                try {
                                                                    const res = await api.retryAutomationRun(run.id, "reconcile_shipment");
                                                                    setNotice(res.message ?? "Đã đối soát vận đơn.");
                                                                    await load();
                                                                } catch (err) {
                                                                    setError(err instanceof Error ? err.message : "Lỗi đối soát.");
                                                                } finally {
                                                                    setBusy(false);
                                                                }
                                                            }}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-amber-700 cursor-pointer"
                                                        >
                                                            <RotateCw className="h-3 w-3" />
                                                            Đối soát mã vận đơn
                                                        </button>
                                                    )}
                                                    {run?.status === "needs_intervention" && run.interventionStep === "send_notification" && (
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={async () => {
                                                                setBusy(true);
                                                                try {
                                                                    const res = await api.retryAutomationRun(run.id, "send_notification");
                                                                    setNotice(res.message ?? "Đã gửi lại tin.");
                                                                    await load();
                                                                } catch (err) {
                                                                    setError(err instanceof Error ? err.message : "Lỗi gửi lại tin.");
                                                                } finally {
                                                                    setBusy(false);
                                                                }
                                                            }}
                                                            className="inline-flex items-center gap-1 rounded-lg bg-[#0A5C36] px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                                                        >
                                                            <Send className="h-3 w-3" />
                                                            Thử lại gửi tin
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })()}
                                    <div className="border-t border-slate-100 pt-3">
                                        <strong className="text-xs uppercase tracking-wide text-slate-400">Sản phẩm</strong>
                                        {detail.lines.map((line) => (
                                            <div key={line.variantId} className="mt-2 flex justify-between gap-2">
                                                <div>
                                                    <div className="font-semibold text-slate-900">{line.productName}</div>
                                                    <div className="text-xs text-slate-500">
                                                        {line.variantName} · {line.sku} × {line.quantity}
                                                    </div>
                                                </div>
                                                <div className="font-semibold text-slate-800">{formatVnd(line.unitPriceVnd)}</div>
                                            </div>
                                        ))}
                                        <div className="mt-3 flex justify-between border-t border-dashed pt-2 font-bold text-[#0A5C36]">
                                            <span>Tổng thanh toán</span>
                                            <span>{formatVnd(detail.totalVnd)}</span>
                                        </div>
                                    </div>
                                    <div className="border-t border-slate-100 pt-3">
                                        <OrderProductSnapshotsView orderId={detail.id} scope="admin" />
                                    </div>
                                    <div className="border-t border-slate-100 pt-3">
                                        <strong className="text-xs uppercase tracking-wide text-slate-400">Địa chỉ giao hàng</strong>
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                            {detail.deliveryAddress
                                                ? `${detail.deliveryAddress.recipientName} (${detail.deliveryAddress.phone}) — ${detail.deliveryAddress.addressLine}, ${detail.deliveryAddress.district}, ${detail.deliveryAddress.city}`
                                                : "Chưa có địa chỉ giao hàng"}
                                        </p>
                                    </div>
                                    <div className="border-t border-slate-100 pt-3">
                                        <strong className="text-xs uppercase tracking-wide text-slate-400">Lịch sử trạng thái</strong>
                                        <div className="mt-2 space-y-1.5">
                                            {detail.timeline.map((ev, i) => (
                                                <div key={`${ev.status}-${i}`} className="flex justify-between text-xs text-slate-600">
                                                    <span>{statusName(ev.status)}</span>
                                                    <span className="text-slate-400">{new Date(ev.occurredAt).toLocaleString("vi-VN")}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    {nextStatus[detail.status] && (
                                        <button
                                            type="button"
                                            disabled={busy || (detail.status === "preparing" && !detail.deliveryAddress)}
                                            onClick={() => void advance(detail.id, detail.status)}
                                            className="min-h-11 w-full rounded-xl bg-[#0A5C36] px-4 text-sm font-bold text-white hover:bg-[#08492A] disabled:opacity-40 cursor-pointer"
                                        >
                                            {busy ? "Đang xử lý…" : nextActionLabel[detail.status]}
                                        </button>
                                    )}
                                </div>
                            )}
                        </aside>
                    </div>
                </div>
            ) : (
                /* MODE 2: GIAO HÀNG LOẠT (MASS SHIP) */
                <div className="space-y-4">
                    <div className="rounded-2xl border border-[#DCE3D7] bg-white p-4 shadow-2xs space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setMassSubTab("to_process")}
                                    className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                                        massSubTab === "to_process"
                                            ? "bg-emerald-50 text-[#0A5C36] border border-emerald-200"
                                            : "text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    1. Chờ giao hàng loạt
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMassSubTab("print_labels")}
                                    className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                                        massSubTab === "print_labels"
                                            ? "bg-emerald-50 text-[#0A5C36] border border-emerald-200"
                                            : "text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    2. Tạo phiếu &amp; In vận đơn
                                </button>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={selectedBulkIds.length === 0 || busy}
                                    onClick={() => void handleBulkAdvance()}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#0A5C36] px-4 text-xs font-bold text-white hover:bg-[#08492A] disabled:opacity-40 cursor-pointer"
                                >
                                    <PackageCheck className="h-4 w-4" />
                                    Giao hàng loạt ({selectedBulkIds.length})
                                </button>
                                <button
                                    type="button"
                                    disabled={selectedBulkIds.length === 0}
                                    onClick={() => window.print()}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                >
                                    <Printer className="h-4 w-4" />
                                    In phiếu giao ({selectedBulkIds.length})
                                </button>
                            </div>
                        </div>

                        {loading ? (
                            <p className="py-12 text-center text-sm text-slate-500">Đang tải đơn chờ giao hàng loạt…</p>
                        ) : filteredRows.length === 0 ? (
                            <p className="py-12 text-center text-sm text-slate-500">
                                Hiện không có đơn hàng nào ở trạng thái chờ giao hàng loạt.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs sm:text-sm">
                                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                        <tr>
                                            <th className="px-3 py-3 w-10">
                                                <button type="button" onClick={toggleBulkAll} className="cursor-pointer" aria-label="Chọn tất cả">
                                                    {selectedBulkIds.length === filteredRows.length && filteredRows.length > 0 ? (
                                                        <CheckSquare className="h-4 w-4 text-[#0A5C36]" />
                                                    ) : (
                                                        <Square className="h-4 w-4 text-slate-400" />
                                                    )}
                                                </button>
                                            </th>
                                            <th className="px-3 py-3">Mã đơn</th>
                                            <th className="px-3 py-3">Ngày xác nhận</th>
                                            <th className="px-3 py-3">Số SP</th>
                                            <th className="px-3 py-3">Tổng tiền</th>
                                            <th className="px-3 py-3">Trạng thái</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredRows.map((row) => {
                                            const checked = selectedBulkIds.includes(row.id);
                                            return (
                                                <tr
                                                    key={row.id}
                                                    onClick={() => toggleBulkOne(row.id)}
                                                    className={`cursor-pointer ${checked ? "bg-emerald-50/60" : "hover:bg-slate-50"}`}
                                                >
                                                    <td className="px-3 py-3">
                                                        {checked ? (
                                                            <CheckSquare className="h-4 w-4 text-[#0A5C36]" />
                                                        ) : (
                                                            <Square className="h-4 w-4 text-slate-400" />
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-3 font-mono font-bold text-slate-900">
                                                        #{row.id.slice(0, 8).toUpperCase()}
                                                    </td>
                                                    <td className="px-3 py-3 text-slate-600">
                                                        {new Date(row.createdAt).toLocaleString("vi-VN")}
                                                    </td>
                                                    <td className="px-3 py-3">{row.itemCount}</td>
                                                    <td className="px-3 py-3 font-bold text-[#0A5C36]">{formatVnd(row.totalVnd)}</td>
                                                    <td className="px-3 py-3">
                                                        <span
                                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                                                STATUS_BADGE[row.status] ?? "bg-slate-100 text-slate-700"
                                                            }`}
                                                        >
                                                            {statusName(row.status)}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
