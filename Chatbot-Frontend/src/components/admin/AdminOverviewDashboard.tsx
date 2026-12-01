import { AlertTriangle, ArrowRight, BarChart3, Boxes, ClipboardList, Package, RefreshCw, Warehouse } from "lucide-react";
import type { AdminOverview } from "../../types";

interface Props {
    overview: AdminOverview | null;
    loading: boolean;
    onSync: () => void;
    onOpenCreateProduct: () => void;
    onNavigateSection: (section: "warehouses" | "products" | "orders") => void;
}

const categoryNames: Record<string, string> = {
    books: "Sách", fashion: "Quần áo", stationery: "Văn phòng phẩm", tools: "Đồ dùng", gifts: "Quà tặng",
};

export function AdminOverviewDashboard({ overview, loading, onSync, onOpenCreateProduct, onNavigateSection }: Props) {
    const flow = overview?.monthlyFlow ?? [];
    const maxFlow = Math.max(1, ...flow.map((item) => Math.max(item.inbound, item.outbound)));
    const metrics = [
        { label: "Sản phẩm", value: overview?.productCount, detail: `${overview?.skuCount ?? 0} SKU`, icon: Package },
        { label: "Danh mục", value: overview?.categoryCount, detail: "Nhóm hàng đang có sản phẩm", icon: Boxes },
        { label: "Đơn chờ xử lý", value: overview?.pendingOrderCount, detail: "Chờ xác nhận thanh toán", icon: ClipboardList },
        { label: "Tổng tồn", value: overview?.totalStock, detail: "Đơn vị hàng trên toàn sàn", icon: Warehouse },
    ];

    return <div className="space-y-5 text-[#14291D]">
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h1 className="font-serif text-2xl sm:text-3xl font-bold">Tổng quan kho hàng</h1><p className="mt-1 text-sm text-[#5B695E]">Sản phẩm, tồn kho và giao dịch nhập xuất lấy từ SQL Server.</p></div>
            <div className="flex flex-wrap gap-2">
                <button type="button" onClick={onSync} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D4DDD0] bg-white px-4 text-sm font-semibold disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Làm mới</button>
                <button type="button" onClick={onOpenCreateProduct} className="min-h-11 rounded-xl bg-[#0D4A2E] px-4 text-sm font-semibold text-white">+ Thêm sản phẩm</button>
            </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(({ label, value, detail, icon: Icon }) => <div key={label} className="rounded-2xl border border-[#DCE3D7] bg-white p-4"><div className="flex items-start justify-between"><p className="text-xs font-semibold text-[#5B695E]">{label}</p><Icon className="h-5 w-5 text-[#0D4A2E]" aria-hidden="true" /></div><p className="mt-2 text-3xl font-bold tabular-nums">{loading || value === undefined ? "—" : value.toLocaleString("vi-VN")}</p><p className="mt-1 text-xs text-[#617064]">{detail}</p></div>)}</div>

        <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => onNavigateSection("warehouses")} className="flex min-h-24 items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left"><span><strong className="block text-sm text-amber-900">SKU sắp hết hàng</strong><small className="text-amber-800">Tồn từ 1 đến 5</small></span><strong className="text-3xl tabular-nums text-amber-800">{overview?.lowStockCount ?? "—"}</strong></button>
            <button type="button" onClick={() => onNavigateSection("warehouses")} className="flex min-h-24 items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-left"><span><strong className="block text-sm text-rose-900">SKU hết hàng</strong><small className="text-rose-800">Tồn bằng 0</small></span><strong className="text-3xl tabular-nums text-rose-800">{overview?.outOfStockCount ?? "—"}</strong></button>
        </div>

        <section className="rounded-2xl border border-[#DCE3D7] bg-white p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-serif text-xl font-bold"><BarChart3 className="h-5 w-5 text-[#0D4A2E]" /> Biến động tồn sáu tháng gần nhất</h2><span className="text-xs text-[#617064]">Xanh: tăng tồn · Cam: giảm tồn</span></div><p className="mt-1 text-xs text-[#617064]">Tính từ sổ biến động SKU, gồm điều chỉnh và đơn hàng. Chưa phân tách theo kho vật lý.</p><div className="mt-5 grid h-48 grid-cols-6 items-end gap-2 border-b border-[#DCE3D7] pb-2 sm:gap-5">{flow.map((item) => <div key={item.month} className="flex h-full flex-col items-center justify-end gap-2"><div className="flex h-36 w-full items-end justify-center gap-1"><div title={`Tăng tồn ${item.month}: ${item.inbound}`} className="w-4 rounded-t bg-emerald-600 sm:w-7" style={{ height: `${Math.max(item.inbound ? 3 : 0, item.inbound / maxFlow * 100)}%` }} /><div title={`Giảm tồn ${item.month}: ${item.outbound}`} className="w-4 rounded-t bg-amber-500 sm:w-7" style={{ height: `${Math.max(item.outbound ? 3 : 0, item.outbound / maxFlow * 100)}%` }} /></div><span className="text-[10px] font-semibold text-[#5B695E] sm:text-xs">{item.month}</span></div>)}</div>{!overview && !loading && <p className="py-4 text-sm text-[#617064]">Chưa tải được dữ liệu biểu đồ. Bấm Làm mới để thử lại.</p>}</section>

        <section className="rounded-2xl border border-[#DCE3D7] bg-white p-4 sm:p-5"><div className="flex items-center justify-between gap-2"><h2 className="font-serif text-xl font-bold">5 SKU có tồn thấp nhất</h2><button type="button" onClick={() => onNavigateSection("warehouses")} className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-[#0D4A2E]">Xem tồn kho <ArrowRight className="h-4 w-4" /></button></div><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-[#EAF1E8] text-xs"><tr><th className="p-3">SKU</th><th className="p-3">Sản phẩm</th><th className="p-3">Danh mục</th><th className="p-3 text-right">Tồn</th></tr></thead><tbody>{overview?.lowStockItems.map((item) => <tr key={item.id} className="border-b border-[#EBEFE9]"><td className="p-3 font-semibold">{item.sku}</td><td className="p-3">{item.productName} · {item.variantName}</td><td className="p-3">{categoryNames[item.category ?? ""] ?? item.category ?? "—"}</td><td className="p-3 text-right font-bold tabular-nums">{item.stock}</td></tr>)}</tbody></table>{overview?.lowStockItems.length === 0 && <p className="py-8 text-center text-sm text-[#617064]">Chưa có SKU.</p>}</div></section>

        <div className="grid gap-3 lg:grid-cols-2"><section className="rounded-2xl border border-[#DCE3D7] bg-white p-4 sm:p-5"><h2 className="flex items-center gap-2 font-serif text-lg font-bold"><AlertTriangle className="h-5 w-5 text-amber-600" /> Cần kiểm tra tồn</h2><div className="mt-3 space-y-2">{overview?.alertItems.length ? overview.alertItems.map((item) => <div key={item.id} className="flex justify-between gap-3 border-b border-[#EBEFE9] py-2 text-sm"><span>{item.productName} · {item.sku}</span><strong className={item.stock === 0 ? "text-rose-700" : "text-amber-700"}>{item.stock === 0 ? "Hết hàng" : `Còn ${item.stock}`}</strong></div>) : <p className="py-4 text-sm text-[#617064]">Không có SKU tồn từ 0 đến 5.</p>}</div></section><section className="rounded-2xl border border-[#DCE3D7] bg-white p-4 sm:p-5"><h2 className="font-serif text-lg font-bold">Biến động tồn gần đây</h2><div className="mt-3 space-y-2">{overview?.recentMovements.length ? overview.recentMovements.map((item) => <div key={item.id} className="flex justify-between gap-3 border-b border-[#EBEFE9] py-2 text-sm"><span><strong>{item.sku ?? item.variantId.slice(0, 8)}</strong><small className="block text-[#617064]">{item.reason} · {new Date(item.createdAt).toLocaleString("vi-VN")}</small></span><strong className={item.delta > 0 ? "text-emerald-700" : "text-rose-700"}>{item.delta > 0 ? "+" : ""}{item.delta}</strong></div>) : <p className="py-4 text-sm text-[#617064]">Chưa có biến động tồn.</p>}</div></section></div>
    </div>;
}
