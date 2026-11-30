import React, { useMemo } from "react";
import {
    AlertTriangle,
    ArrowRight,
    BarChart3,
    BookOpen,
    Calendar,
    CheckCircle2,
    ClipboardList,
    Package,
    Plus,
    RefreshCw,
    Warehouse,
    XCircle,
} from "lucide-react";
import type { AdminOverview, Product } from "../../types";

interface AdminOverviewDashboardProps {
    overview: AdminOverview | null;
    products: Product[];
    loading: boolean;
    onSync: () => void;
    onOpenCreateProduct: () => void;
    onNavigateSection: (section: "warehouses" | "reports" | "products" | "orders") => void;
}

const CATEGORY_VI: Record<string, string> = {
    fashion: "Quần áo",
    books: "Sách",
    stationery: "Văn phòng phẩm",
    tools: "Đồ dùng & Dụng cụ",
    gifts: "Quà tặng",
};

const MONTHLY_FLOW = [
    { month: "06/2026", inbound: 145, outbound: 98 },
    { month: "07/2026", inbound: 178, outbound: 132 },
    { month: "08/2026", inbound: 162, outbound: 149 },
    { month: "09/2026", inbound: 210, outbound: 174 },
    { month: "10/2026", inbound: 194, outbound: 168 },
    { month: "11/2026", inbound: 238, outbound: 195 },
];

export const AdminOverviewDashboard: React.FC<AdminOverviewDashboardProps> = ({
    overview,
    products,
    loading,
    onSync,
    onOpenCreateProduct,
    onNavigateSection,
}) => {
    const skuRows = useMemo(() => {
        const list: {
            sku: string;
            productName: string;
            variantName: string;
            category: string;
            stock: number;
        }[] = [];
        for (const p of products) {
            const cat = CATEGORY_VI[p.category ?? ""] || "Sản phẩm";
            if (p.variants && p.variants.length > 0) {
                for (const v of p.variants) {
                    list.push({
                        sku: v.sku || p.id.slice(0, 8).toUpperCase(),
                        productName: p.name,
                        variantName: v.name,
                        category: cat,
                        stock: v.stock ?? 0,
                    });
                }
            }
        }
        return list.sort((a, b) => a.stock - b.stock);
    }, [products]);

    const totalStock = useMemo(() => skuRows.reduce((sum, r) => sum + r.stock, 0), [skuRows]);
    const lowStockItems = useMemo(() => skuRows.filter((r) => r.stock >= 1 && r.stock <= 5), [skuRows]);
    const outOfStockItems = useMemo(() => skuRows.filter((r) => r.stock <= 0), [skuRows]);
    const top5LowStock = useMemo(() => skuRows.slice(0, 5), [skuRows]);

    const variantCount = overview?.skuCount ?? skuRows.length;
    const todayStr = new Date().toLocaleDateString("vi-VN");
    const maxFlow = Math.max(...MONTHLY_FLOW.map((m) => Math.max(m.inbound, m.outbound)), 1);

    return (
        <div className="space-y-6">
            {/* 1. HEADER ROW + QUICK ACTIONS (Adapted from localhost:5185) */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">
                            Tổng quan hệ thống &amp; Kho hàng
                        </h1>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            ONLINE
                        </span>
                    </div>
                    <p className="mt-1 text-sm text-[#5B695E] flex items-center gap-2">
                        <span>Quản trị tập trung Quần áo, Sách, Văn phòng phẩm, Đồ dùng &amp; Quà tặng</span>
                        <span className="hidden sm:inline text-[#C2CCBF]">•</span>
                        <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#46574B]">
                            <Calendar className="h-3.5 w-3.5" />
                            {todayStr}
                        </span>
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => onNavigateSection("warehouses")}
                        className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                    >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>Cảnh báo kho ({lowStockItems.length + outOfStockItems.length})</span>
                    </button>
                    <button
                        type="button"
                        onClick={onOpenCreateProduct}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0D4A2E] hover:bg-[#093822] px-4 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Thêm sản phẩm</span>
                    </button>
                    <button
                        type="button"
                        onClick={onSync}
                        disabled={loading}
                        className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-xs font-semibold text-[#14291D] hover:bg-[#F5F7F2] disabled:opacity-50 cursor-pointer"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                        <span>Đồng bộ</span>
                    </button>
                </div>
            </div>

            {/* 2. ROW 1 — 4 PRIMARY KPI CARDS (Top Colored Accent Border) */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    {
                        label: "Tổng sản phẩm (SKU)",
                        value: overview?.productCount ?? products.length,
                        note: `${variantCount} biến thể SKU đang quản lý`,
                        icon: Package,
                        topBorder: "border-t-[#0D4A2E]",
                        valueColor: "text-[#0D4A2E]",
                        iconBg: "bg-emerald-50 text-[#0D4A2E]",
                    },
                    {
                        label: "Đơn chờ xử lý",
                        value: overview?.pendingOrderCount ?? 0,
                        note: "Đơn hàng chờ xác nhận thanh toán",
                        icon: ClipboardList,
                        topBorder: "border-t-amber-500",
                        valueColor: "text-amber-700",
                        iconBg: "bg-amber-50 text-amber-600",
                    },
                    {
                        label: "Sách & Đọc online",
                        value: overview?.bookCount ?? 0,
                        note: "Đầu sách tích hợp đọc thử & 3D",
                        icon: BookOpen,
                        topBorder: "border-t-sky-600",
                        valueColor: "text-sky-700",
                        iconBg: "bg-sky-50 text-sky-600",
                    },
                    {
                        label: "Tổng số lượng tồn",
                        value: totalStock.toLocaleString("vi-VN"),
                        note: `${overview?.warehouseLabelCount ?? 0} nhãn kho đang hoạt động`,
                        icon: Warehouse,
                        topBorder: "border-t-emerald-600",
                        valueColor: "text-emerald-700",
                        iconBg: "bg-emerald-50 text-emerald-600",
                    },
                ].map((card) => (
                    <div
                        key={card.label}
                        className={`rounded-2xl border border-[#DCE3D7] border-t-4 ${card.topBorder} bg-white p-5 shadow-2xs flex items-start justify-between gap-3`}
                    >
                        <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#5B695E]">
                                {card.label}
                            </p>
                            <p className={`mt-2 text-3xl font-bold tabular-nums ${card.valueColor}`}>
                                {loading ? "…" : card.value}
                            </p>
                            <p className="mt-1.5 text-xs text-[#6B7A70]">{card.note}</p>
                        </div>
                        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${card.iconBg}`}>
                            <card.icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                    </div>
                ))}
            </div>

            {/* 3. ROW 2 — 2 ALERT KPI CARDS (Left Colored Accent Border) */}
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#DCE3D7] border-l-4 border-l-amber-500 bg-white p-5 shadow-2xs flex items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                            Sản phẩm sắp hết hàng (1–5)
                        </p>
                        <p className="mt-1.5 text-3xl font-bold tabular-nums text-amber-600">
                            {loading ? "…" : lowStockItems.length}
                        </p>
                        <p className="mt-1 text-xs text-[#6B7A70]">
                            Cần lên kế hoạch nhập bổ sung sớm để tránh gián đoạn đơn hàng
                        </p>
                    </div>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-500">
                        <AlertTriangle className="h-6 w-6" />
                    </span>
                </div>

                <div className="rounded-2xl border border-[#DCE3D7] border-l-4 border-l-rose-600 bg-white p-5 shadow-2xs flex items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                            Sản phẩm đã hết hàng (0)
                        </p>
                        <p className="mt-1.5 text-3xl font-bold tabular-nums text-rose-600">
                            {loading ? "…" : outOfStockItems.length}
                        </p>
                        <p className="mt-1 text-xs text-[#6B7A70]">
                            Các mã SKU đã về 0, tạm ngưng bán cho đến khi nhập kho mới
                        </p>
                    </div>
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-rose-50 text-rose-600">
                        <XCircle className="h-6 w-6" />
                    </span>
                </div>
            </div>

            {/* 4. ROW 3 — ANALYTICS CHART CARD (6-Month Inbound / Outbound Flow) */}
            <section className="rounded-2xl border border-[#DCE3D7] bg-white p-5 sm:p-6 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                        <h2 className="flex items-center gap-2 font-serif text-lg sm:text-xl font-bold text-[#14291D]">
                            <BarChart3 className="h-5 w-5 text-[#0D4A2E]" />
                            <span>Biểu đồ lưu lượng Nhập – Xuất kho (6 tháng gần nhất)</span>
                        </h2>
                        <p className="mt-0.5 text-xs text-[#617064]">
                            So sánh sản lượng nhập bổ sung và đơn xuất bán theo từng tháng
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-3 text-xs font-semibold">
                            <span className="inline-flex items-center gap-1.5 text-emerald-700">
                                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                                Nhập kho
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-rose-600">
                                <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
                                Xuất kho
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={() => onNavigateSection("reports")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D4A2E]/30 bg-emerald-50/60 px-3.5 py-1.5 text-xs font-semibold text-[#0D4A2E] hover:bg-emerald-100/70 transition-colors cursor-pointer"
                        >
                            <span>Phân tích chi tiết</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-6 gap-3 sm:gap-6 items-end h-48 pt-4 border-b border-[#E5ECE2] pb-2">
                    {MONTHLY_FLOW.map((m) => {
                        const inPct = Math.round((m.inbound / maxFlow) * 100);
                        const outPct = Math.round((m.outbound / maxFlow) * 100);
                        return (
                            <div key={m.month} className="flex flex-col items-center h-full justify-end gap-2">
                                <div className="flex items-end justify-center gap-1.5 sm:gap-2 w-full h-36">
                                    <div
                                        title={`Nhập kho ${m.month}: ${m.inbound}`}
                                        style={{ height: `${inPct}%` }}
                                        className="w-4 sm:w-7 rounded-t-md bg-emerald-500/90 hover:bg-emerald-600 transition-all"
                                    />
                                    <div
                                        title={`Xuất kho ${m.month}: ${m.outbound}`}
                                        style={{ height: `${outPct}%` }}
                                        className="w-4 sm:w-7 rounded-t-md bg-rose-400/90 hover:bg-rose-500 transition-all"
                                    />
                                </div>
                                <span className="text-[11px] font-semibold text-[#5B695E]">{m.month}</span>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* 5. ROW 4 — TOP 5 LOWEST STOCK PRIORITY TABLE */}
            <section className="rounded-2xl border border-[#DCE3D7] bg-white p-5 sm:p-6 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                        <h2 className="font-serif text-lg sm:text-xl font-bold text-[#14291D]">
                            Top 5 sản phẩm tồn kho thấp nhất
                        </h2>
                        <p className="mt-0.5 text-xs text-[#617064]">
                            Ưu tiên kiểm tra và nhập hàng bổ sung cho các mã SKU có số lượng thấp
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => onNavigateSection("warehouses")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
                    >
                        <span>Xem trung tâm kho</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                            <tr className="border-b border-[#E5ECE2] text-[11px] font-bold uppercase tracking-wider text-[#617064]">
                                <th className="py-2.5 pr-3">STT</th>
                                <th className="py-2.5 px-3">Mã SKU</th>
                                <th className="py-2.5 px-3">Tên sản phẩm</th>
                                <th className="py-2.5 px-3">Danh mục</th>
                                <th className="py-2.5 px-3 text-right">Số lượng tồn</th>
                                <th className="py-2.5 pl-3 text-right">Tình trạng</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EEF2EC]">
                            {top5LowStock.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-8 text-center text-xs text-[#6B7A70]">
                                        Chưa có dữ liệu tồn kho sản phẩm.
                                    </td>
                                </tr>
                            ) : (
                                top5LowStock.map((row, idx) => (
                                    <tr key={`${row.sku}-${idx}`} className="hover:bg-[#FAF8F3] transition-colors">
                                        <td className="py-3 pr-3 font-semibold text-[#5B695E]">{idx + 1}</td>
                                        <td className="py-3 px-3">
                                            <span className="inline-block rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                                                {row.sku}
                                            </span>
                                        </td>
                                        <td className="py-3 px-3 font-semibold text-[#14291D]">
                                            {row.productName}
                                            {row.variantName && (
                                                <span className="ml-1.5 text-xs font-normal text-[#6B7A70]">
                                                    ({row.variantName})
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-3 text-xs text-[#5B695E]">{row.category}</td>
                                        <td className="py-3 px-3 text-right font-bold tabular-nums text-[#14291D]">
                                            {row.stock}
                                        </td>
                                        <td className="py-3 pl-3 text-right">
                                            {row.stock <= 0 ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                                                    <XCircle className="h-3 w-3" />
                                                    Hết hàng
                                                </span>
                                            ) : row.stock <= 5 ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                                                    <AlertTriangle className="h-3 w-3" />
                                                    Sắp hết
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                                    <CheckCircle2 className="h-3 w-3" />
                                                    An toàn
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* 6. ROW 5 — SPLIT ALERT SUMMARY CARDS (2-Column) */}
            <div className="grid gap-4 lg:grid-cols-2">
                <section className="rounded-2xl border border-[#DCE3D7] bg-white p-5 shadow-2xs">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-amber-800 mb-3">
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                        <span>Sản phẩm sắp hết hàng (1–5)</span>
                    </h3>
                    {lowStockItems.length === 0 ? (
                        <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>Không có sản phẩm sắp hết hàng. Tồn kho đang ổn định.</span>
                        </div>
                    ) : (
                        <ul className="divide-y divide-[#EEF2EC] text-xs">
                            {lowStockItems.slice(0, 5).map((item, i) => (
                                <li key={`${item.sku}-${i}`} className="py-2 flex items-center justify-between gap-2">
                                    <span className="font-medium text-[#14291D] truncate">{item.productName}</span>
                                    <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800">
                                        Còn {item.stock}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="rounded-2xl border border-[#DCE3D7] bg-white p-5 shadow-2xs">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-rose-800 mb-3">
                        <XCircle className="h-4 w-4 text-rose-500" />
                        <span>Sản phẩm đã hết hàng (0)</span>
                    </h3>
                    {outOfStockItems.length === 0 ? (
                        <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>Không có sản phẩm nào hết hàng.</span>
                        </div>
                    ) : (
                        <ul className="divide-y divide-[#EEF2EC] text-xs">
                            {outOfStockItems.slice(0, 5).map((item, i) => (
                                <li key={`${item.sku}-${i}`} className="py-2 flex items-center justify-between gap-2">
                                    <span className="font-medium text-[#14291D] truncate">{item.productName}</span>
                                    <span className="shrink-0 rounded-full bg-rose-600 px-2.5 py-0.5 font-bold text-white">
                                        Hết hàng
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    );
};
