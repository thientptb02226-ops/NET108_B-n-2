import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Boxes, History, RefreshCw, Search, Warehouse } from "lucide-react";
import { api } from "../../api";
import type { AdminInventoryMovement, AdminInventoryRow } from "../../types";

const categoryNames: Record<string, string> = {
    books: "Sách", fashion: "Quần áo", stationery: "Văn phòng phẩm", tools: "Đồ dùng", gifts: "Quà tặng",
};

export function AdminStockView() {
    const [rows, setRows] = useState<AdminInventoryRow[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [warehouse, setWarehouse] = useState("");
    const [tab, setTab] = useState<"stock" | "warehouses" | "history">("stock");
    const [selectedId, setSelectedId] = useState("");
    const [movements, setMovements] = useState<AdminInventoryMovement[]>([]);
    const [direction, setDirection] = useState<"in" | "out">("in");
    const [quantity, setQuantity] = useState("");
    const [reason, setReason] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const result = await api.getAdminInventory(search, page);
            setRows(result.items);
            setTotal(result.total);
            setSelectedId((id) => result.items.some((item) => item.id === id) ? id : result.items[0]?.id ?? "");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không tải được dữ liệu tồn kho.");
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [search, page]);

    useEffect(() => { void load(); }, [load]);
    useEffect(() => {
        if (!selectedId) { setMovements([]); return; }
        let active = true;
        api.getAdminInventoryMovements(selectedId)
            .then((result) => { if (active) setMovements(result.items); })
            .catch((err) => { if (active) setError(err instanceof Error ? err.message : "Không tải được lịch sử tồn."); });
        return () => { active = false; };
    }, [selectedId]);

    const selected = rows.find((row) => row.id === selectedId);
    const warehouseNames = useMemo(() => [...new Set(rows.map((row) => row.warehouseName || "Chưa gán kho"))].sort(), [rows]);
    const filteredRows = rows.filter((row) => !warehouse || (row.warehouseName || "Chưa gán kho") === warehouse);
    const lowStock = rows.filter((row) => row.stock > 0 && row.stock <= 5).length;
    const outOfStock = rows.filter((row) => row.stock === 0).length;

    const adjust = async (event: FormEvent) => {
        event.preventDefault();
        const amount = Number(quantity);
        if (!selected || !Number.isSafeInteger(amount) || amount < 1 || amount > 100000 || !reason.trim()) {
            setError("Chọn SKU, nhập số lượng từ 1 đến 100.000 và lý do điều chỉnh.");
            return;
        }
        if (direction === "out" && amount > selected.stock) {
            setError("Số lượng xuất lớn hơn tồn hiện có.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            await api.adjustAdminStock(selected.id, direction === "in" ? amount : -amount, reason.trim());
            await load();
            const history = await api.getAdminInventoryMovements(selected.id);
            setMovements(history.items);
            setQuantity("");
            setReason("");
            setNotice(`Đã ghi ${direction === "in" ? "nhập" : "xuất"} ${amount} đơn vị cho ${selected.sku}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không thể điều chỉnh tồn kho.");
        } finally {
            setBusy(false);
        }
    };

    return <div className="space-y-5 text-[#1E2B22]">
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h1 className="font-serif text-3xl font-bold text-[#14291D]">Kho & Tồn</h1>
                <p className="mt-1 text-sm text-[#5B695E]">Theo dõi SKU, cảnh báo tồn và nhật ký nhập xuất từ SQL Server.</p></div>
            <button type="button" onClick={() => void load()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#C9D5C9] bg-white px-4 text-sm font-semibold hover:bg-[#F3F7F1]"><RefreshCw className="h-4 w-4" /> Làm mới</button>
        </div>
        {error && <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">{error}</div>}
        {notice && <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</div>}
        <div className="grid gap-3 sm:grid-cols-3">
            {[
                { icon: Boxes, label: "SKU trong trang", value: rows.length, detail: `${total} SKU toàn hệ thống` },
                { icon: AlertTriangle, label: "Sắp hết trong trang", value: lowStock, detail: "Còn từ 1 đến 5" },
                { icon: Warehouse, label: "Hết hàng trong trang", value: outOfStock, detail: "Tồn bằng 0" },
            ].map(({ icon: Icon, label, value, detail }) => <div key={label} className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-4"><Icon className="h-5 w-5 text-[#0D4A2E]" /><p className="mt-2 text-xs text-[#617064]">{label}</p><strong className="text-2xl">{value}</strong><p className="text-xs text-[#617064]">{detail}</p></div>)}
        </div>
        <div className="flex gap-5 overflow-x-auto border-b border-[#DCE3D7] text-sm font-semibold">
            {([['stock', 'Tồn theo SKU'], ['warehouses', 'Theo kho'], ['history', 'Lịch sử nhập xuất']] as const).map(([id, label]) =>
                <button key={id} type="button" onClick={() => setTab(id)} className={`min-h-11 whitespace-nowrap border-b-2 px-1 ${tab === id ? 'border-[#0D4A2E] text-[#0D4A2E]' : 'border-transparent text-[#617064]'}`}>{label}</button>)}
        </div>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <section className="min-w-0 rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-4 sm:p-5">
                <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(query.trim()); }} className="mb-4 flex flex-wrap gap-2">
                    <label className="relative min-w-[180px] flex-1"><span className="sr-only">Tìm SKU hoặc tên sản phẩm</span><Search className="absolute left-3 top-3 h-4 w-4 text-[#617064]" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm SKU hoặc sản phẩm" className="min-h-11 w-full rounded-xl border border-[#D4DDD0] bg-white pl-10 pr-3 text-sm" /></label>
                    <button className="min-h-11 rounded-xl bg-[#0D4A2E] px-4 text-sm font-semibold text-white" type="submit">Tìm</button>
                    <label><span className="sr-only">Lọc kho</span><select value={warehouse} onChange={(event) => setWarehouse(event.target.value)} className="min-h-11 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm"><option value="">Tất cả nhãn kho</option>{warehouseNames.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
                </form>
                {loading ? <p role="status" className="py-12 text-center text-sm text-[#617064]">Đang tải dữ liệu kho…</p> : tab === "warehouses" ?
                    <div className="space-y-2">{warehouseNames.length === 0 ? <p className="py-10 text-center text-sm">Chưa có SKU.</p> : warehouseNames.map((name) => {
                        const items = rows.filter((row) => (row.warehouseName || "Chưa gán kho") === name);
                        return <button key={name} type="button" onClick={() => { setWarehouse(name); setTab("stock"); }} className="flex min-h-16 w-full items-center justify-between rounded-xl border border-[#DCE3D7] bg-white px-4 text-left hover:border-[#0D4A2E]"><span className="font-semibold">{name}</span><span className="text-sm text-[#617064]">{items.length} SKU · {items.reduce((sum, row) => sum + row.stock, 0)} đơn vị</span></button>;
                    })}<p className="text-xs text-[#617064]">Kho hiện là nhãn gắn với sản phẩm. Số liệu tổng hợp theo trang đang xem.</p></div> : tab === "history" ?
                    <div className="space-y-2">{movements.length === 0 ? <p className="py-10 text-center text-sm">SKU này chưa có lịch sử điều chỉnh.</p> : movements.map((item) => <div key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-[#DCE3D7] bg-white p-3 text-sm"><div><p className="font-semibold">{item.reason}</p><p className="text-xs text-[#617064]">{new Date(item.createdAt).toLocaleString("vi-VN")}{item.orderId ? ` · Đơn ${item.orderId.slice(0, 8)}` : ""}{item.actorUserId ? ` · Người thao tác ${item.actorUserId}` : ""}</p></div><span className={`font-bold ${item.delta > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{item.delta > 0 ? '+' : ''}{item.delta}</span></div>)}</div> :
                    <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[#EAF1E8] text-xs text-[#405246]"><tr><th className="p-3">SKU / Sản phẩm</th><th className="p-3">Ngành hàng</th><th className="p-3">Kho</th><th className="p-3 text-right">Tồn</th><th className="p-3">Trạng thái</th></tr></thead><tbody>{filteredRows.map((row) => <tr key={row.id} onClick={() => setSelectedId(row.id)} className={`cursor-pointer border-b border-[#EBEFE9] hover:bg-[#F5F8F2] ${selectedId === row.id ? 'bg-[#EAF4E9]' : ''}`}><td className="p-3"><strong>{row.sku}</strong><div className="text-xs text-[#617064]">{row.productName} · {row.variantName}</div></td><td className="p-3">{categoryNames[row.category || ""] || row.category || "—"}</td><td className="p-3">{row.warehouseName || "Chưa gán"}</td><td className="p-3 text-right font-bold">{row.stock}</td><td className="p-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${row.stock === 0 ? 'bg-rose-100 text-rose-800' : row.stock <= 5 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{row.stock === 0 ? 'Hết hàng' : row.stock <= 5 ? 'Sắp hết' : 'Còn hàng'}</span></td></tr>)}</tbody></table>{filteredRows.length === 0 && <p className="py-10 text-center text-sm text-[#617064]">Không có SKU phù hợp.</p>}</div>}
                <div className="mt-4 flex items-center justify-between text-xs text-[#617064]"><span>Trang {page} · {total} SKU</span><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="min-h-9 rounded-lg border px-3 disabled:opacity-40">Trước</button><button type="button" disabled={page * 50 >= total} onClick={() => setPage(page + 1)} className="min-h-9 rounded-lg border px-3 disabled:opacity-40">Sau</button></div></div>
            </section>
            <aside className="h-fit rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5"><div className="flex items-center gap-2"><History className="h-5 w-5 text-[#0D4A2E]" /><h2 className="font-serif text-xl font-bold">Ghi nhận nhập xuất</h2></div><p className="mt-1 text-xs text-[#617064]">Điều chỉnh trực tiếp tồn SKU và lưu lịch sử trong SQL Server.</p>
                <form onSubmit={adjust} className="mt-5 space-y-3"><label className="block text-sm font-semibold">SKU<select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm">{rows.map((row) => <option key={row.id} value={row.id}>{row.sku} · {row.variantName}</option>)}</select></label>
                    <div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => setDirection("in")} className={`min-h-11 rounded-xl border text-sm font-semibold ${direction === 'in' ? 'border-[#0D4A2E] bg-[#E1F3E8]' : 'border-[#D4DDD0]'}`}><ArrowDownRight className="mr-1 inline h-4 w-4" />Nhập</button><button type="button" onClick={() => setDirection("out")} className={`min-h-11 rounded-xl border text-sm font-semibold ${direction === 'out' ? 'border-[#0D4A2E] bg-[#E1F3E8]' : 'border-[#D4DDD0]'}`}><ArrowUpRight className="mr-1 inline h-4 w-4" />Xuất</button></div>
                    <label className="block text-sm font-semibold">Số lượng<input type="number" min="1" max="100000" required value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-[#D4DDD0] bg-white px-3" /></label>
                    <label className="block text-sm font-semibold">Lý do<textarea required maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Ví dụ: Bổ sung sau kiểm kê" className="mt-1 min-h-24 w-full rounded-xl border border-[#D4DDD0] bg-white p-3 text-sm" /></label>
                    {selected && <p className="text-xs text-[#617064]">Tồn hiện tại: <strong>{selected.stock}</strong> · Kho: {selected.warehouseName || "Chưa gán"}</p>}
                    <button type="submit" disabled={busy || !selected} className="min-h-11 w-full rounded-xl bg-[#0D4A2E] px-4 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Đang lưu…" : "Xác nhận điều chỉnh"}</button>
                </form>
            </aside>
        </div>
    </div>;
}
