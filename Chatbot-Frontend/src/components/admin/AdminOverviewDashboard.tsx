import { AlertTriangle, ArrowRight, BarChart3, Boxes, CheckCircle2, ClipboardList, Clock, Database, Package, RefreshCw, Sparkles, Timer, Warehouse } from "lucide-react";
import type { AdminAutomationOverview, AdminOverview } from "../../types";

interface Props {
    overview: AdminOverview | null;
    automationOverview?: AdminAutomationOverview | null;
    loading: boolean;
    seedingSamples?: boolean;
    onSeedSamples?: () => void;
    onSync: () => void;
    onOpenCreateProduct: () => void;
    onNavigateSection: (section: "warehouses" | "products" | "orders" | "automation" | "exceptions" | "execution-logs" | "ai-commerce-ops") => void;
}

const categoryNames: Record<string, string> = {
    books: "Sách", fashion: "Quần áo", stationery: "Văn phòng phẩm", tools: "Đồ dùng", gifts: "Quà tặng",
};

export function AdminOverviewDashboard({ overview, automationOverview, loading, seedingSamples, onSeedSamples, onSync, onOpenCreateProduct, onNavigateSection }: Props) {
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
            <div>
                <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold">Tổng quan vận hành &amp; kho hàng</h1>
                    {automationOverview && (
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0A5C36]">
                            {automationOverview.adapterLabel}
                        </span>
                    )}
                </div>
                <p className="mt-1 text-sm text-[#5B695E]">Chỉ số tự động hóa đơn hàng, tồn kho và giao dịch thực tế trên SQL Server.</p>
            </div>
            <div className="flex flex-wrap gap-2">
                {onSeedSamples && (
                    <button
                        type="button"
                        onClick={onSeedSamples}
                        disabled={seedingSamples}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 text-sm font-bold text-[#0A5C36] hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                    >
                        <Database className="h-4 w-4" />
                        {seedingSamples ? "Đang nạp mẫu..." : "Nạp 3 đơn mẫu kiểm thử"}
                    </button>
                )}
                <button type="button" onClick={onSync} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#D4DDD0] bg-white px-4 text-sm font-semibold disabled:opacity-50 cursor-pointer"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Làm mới</button>
                <button type="button" onClick={onOpenCreateProduct} className="min-h-11 rounded-xl bg-[#0D4A2E] px-4 text-sm font-semibold text-white cursor-pointer">+ Thêm sản phẩm</button>
            </div>
        </div>

        {/* AI-Native Order Automation KPI Strip (Click any KPI to open corresponding list) */}
        <section className="rounded-2xl border border-[#C8D9C6] bg-[#F5FAF4] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#0A5C36]">
                    <Sparkles className="h-4 w-4" />
                    Tự động hóa “Đơn đã thanh toán → Vận đơn” (Bấm vào từng chỉ số để mở danh sách)
                </h2>
                <button
                    type="button"
                    onClick={() => onNavigateSection("automation")}
                    className="text-xs font-bold text-[#0A5C36] underline cursor-pointer"
                >
                    Cấu hình quy trình →
                </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <button
                    type="button"
                    onClick={() => onNavigateSection("orders")}
                    className="rounded-xl border border-[#DCE3D7] bg-white p-3.5 text-left hover:border-[#0A5C36] transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#5B695E]">
                        <span>Đơn đủ điều kiện</span>
                        <Clock className="h-4 w-4 text-sky-600" />
                    </div>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#14291D]">
                        {automationOverview ? automationOverview.eligibleCount : "—"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#617064]">Đã thanh toán, sẵn sàng tạo vận đơn</p>
                </button>
                <button
                    type="button"
                    onClick={() => onNavigateSection("execution-logs")}
                    className="rounded-xl border border-[#DCE3D7] bg-white p-3.5 text-left hover:border-[#0A5C36] transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#5B695E]">
                        <span>Đã tự xử lý</span>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    </div>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#0A5C36]">
                        {automationOverview ? automationOverview.autoProcessedCount : "—"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#617064]">Đã tạo vận đơn &amp; chuyển Chờ lấy hàng</p>
                </button>
                <button
                    type="button"
                    onClick={() => onNavigateSection("exceptions")}
                    className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-left hover:border-amber-500 transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
                        <span>Cần can thiệp</span>
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                    </div>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-900">
                        {automationOverview ? automationOverview.needsInterventionCount : "—"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-amber-800">Thiếu tồn / chờ đối soát / lỗi gửi tin</p>
                </button>
                <button
                    type="button"
                    onClick={() => onNavigateSection("execution-logs")}
                    className="rounded-xl border border-[#DCE3D7] bg-white p-3.5 text-left hover:border-[#0A5C36] transition-colors cursor-pointer"
                >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#5B695E]">
                        <span>Thời gian TT → Vận đơn</span>
                        <Timer className="h-4 w-4 text-[#0A5C36]" />
                    </div>
                    <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#14291D]">
                        {automationOverview ? `${automationOverview.avgPaymentToShipmentSeconds}s` : "—"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#617064]">Trung bình từ lúc nhận thanh toán</p>
                </button>
            </div>
        </section>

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
