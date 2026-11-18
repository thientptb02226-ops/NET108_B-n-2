import React, { useState } from "react";
import { Search, Plus, Warehouse, MoreHorizontal, ArrowRight, X } from "lucide-react";

interface StockRow {
    sku: string;
    title: string;
    category: string;
    warehouse: string;
    stock: number;
}

interface StockHistoryItem {
    time: string;
    sku: string;
    type: "Nhập" | "Xuất" | "Điều chỉnh";
    qty: string;
    note: string;
}

const INITIAL_STOCK: StockRow[] = [
    { sku: "BK-001", title: "Tư duy hiệu quả (Sách in & Ebook)", category: "Sách & Đọc online", warehouse: "Kho trung tâm", stock: 145 },
    { sku: "BK-002", title: "Đọc sâu, hiểu nhanh (Bản bìa cứng)", category: "Sách & Đọc online", warehouse: "Kho miền Bắc", stock: 4 },
    { sku: "BK-003", title: "Lãnh đạo trong kỷ nguyên AI", category: "Sách & Đọc online", warehouse: "Kho miền Nam", stock: 0 },
    { sku: "FS-101", title: "Áo Hoodie Nỉ Bông Net108 Studio (Size L)", category: "Quần áo", warehouse: "Kho trung tâm", stock: 68 },
    { sku: "FS-102", title: "Áo Thun Cotton Oversize Reader Club (Size M)", category: "Quần áo", warehouse: "Kho miền Nam", stock: 52 },
    { sku: "ST-201", title: "Sổ tay chấm Dot Grid A5 Định lượng 120gsm", category: "Văn phòng phẩm", warehouse: "Kho trung tâm", stock: 210 },
    { sku: "ST-202", title: "Bộ 5 Bút Gel Mực Đen Êm Tay 0.5mm", category: "Văn phòng phẩm", warehouse: "Kho miền Bắc", stock: 3 },
    { sku: "TL-301", title: "Giá Đỡ Đọc Sách Gỗ Sồi Tự Nhiên Đa Năng", category: "Đồ dùng & Dụng cụ", warehouse: "Kho trung tâm", stock: 34 },
    { sku: "TL-302", title: "Đèn Bàn Học Chống Cận Ánh Sáng Tự Nhiên", category: "Đồ dùng & Dụng cụ", warehouse: "Kho miền Nam", stock: 19 },
];

export const AdminStockView: React.FC = () => {
    const [activeTab, setActiveTab] = useState<"warehouses" | "sku" | "history" | "adjust">("sku");
    const [warehouseFilter, setWarehouseFilter] = useState("all");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [stockRows, setStockRows] = useState<StockRow[]>(INITIAL_STOCK);

    // Adjustment Drawer / Panel State
    const [selectedSku, setSelectedSku] = useState("BK-001");
    const [selectedWarehouse, setSelectedWarehouse] = useState("Kho trung tâm");
    const [adjustType, setAdjustType] = useState<"increase" | "decrease" | "reset">("increase");
    const [quantity, setQuantity] = useState("20");
    const [reason, setReason] = useState("Nhập thêm lô hàng mới từ nhà cung cấp");
    const [note, setNote] = useState("");
    const [notice, setNotice] = useState("");

    const [historyList, setHistoryList] = useState<StockHistoryItem[]>([
        { time: "Hôm nay 09:20", sku: "BK-001", type: "Nhập", qty: "+50", note: "Bổ sung từ NXB" },
        { time: "Hôm qua 14:05", sku: "FS-101", type: "Xuất", qty: "-12", note: "Giao đơn hàng Quần áo" },
        { time: "Hôm qua 10:11", sku: "TL-301", type: "Điều chỉnh", qty: "+15", note: "Kiểm kê dụng cụ học tập" },
    ]);

    const getStatusInfo = (stock: number) => {
        if (stock <= 0) return { label: "Hết hàng", color: "bg-[#FDE8E8] text-[#9B1C1C] border-[#F8B4B4]" };
        if (stock <= 5) return { label: "Sắp hết", color: "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]" };
        return { label: "Còn hàng", color: "bg-[#E1F3E8] text-[#0E5A36] border-[#B8E2C8]" };
    };

    const filteredRows = stockRows.filter((row) => {
        const matchWh = warehouseFilter === "all" || row.warehouse === warehouseFilter;
        const matchCat = categoryFilter === "all" || row.category === categoryFilter;
        const matchQ =
            !searchQuery.trim() ||
            row.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
            row.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            row.category.toLowerCase().includes(searchQuery.toLowerCase());
        return matchWh && matchCat && matchQ;
    });

    const handleConfirmAdjustment = (e: React.FormEvent) => {
        e.preventDefault();
        const num = parseInt(quantity, 10);
        if (isNaN(num) || num < 0) return;

        setStockRows((prev) =>
            prev.map((row) => {
                if (row.sku !== selectedSku) return row;
                let nextStock = row.stock;
                if (adjustType === "increase") nextStock = row.stock + num;
                else if (adjustType === "decrease") nextStock = Math.max(0, row.stock - num);
                else nextStock = num;
                return { ...row, stock: nextStock, warehouse: selectedWarehouse };
            }),
        );

        const sign = adjustType === "increase" ? `+${num}` : adjustType === "decrease" ? `-${num}` : `=${num}`;
        const typeLabel: StockHistoryItem["type"] = adjustType === "increase" ? "Nhập" : adjustType === "decrease" ? "Xuất" : "Điều chỉnh";

        setHistoryList((prev) => [
            {
                time: "Vừa xong",
                sku: selectedSku,
                type: typeLabel,
                qty: sign,
                note: note.trim() || reason,
            },
            ...prev,
        ]);

        setNotice(`Đã cập nhật tồn kho cho mã ${selectedSku} tại ${selectedWarehouse} (${sign} sản phẩm).`);
        setNote("");
    };

    return (
        <div className="space-y-6 text-[#1E2B22]">
            {/* Page Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Kho & Tồn</h1>
                    <p className="mt-1 text-sm text-[#5B695E]">Quản lý kho, tồn theo SKU cho Quần áo, Văn phòng phẩm, Đồ dùng & Dụng cụ, Sách in và lịch sử xuất nhập.</p>
                </div>
                <button
                    type="button"
                    onClick={() => document.getElementById("sku-adjust-select")?.focus()}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D4A2E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#093822] transition-colors cursor-pointer shadow-xs"
                >
                    <Plus className="h-4 w-4" />
                    <span>Điều chỉnh tồn</span>
                </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 overflow-x-auto border-b border-[#DCE3D7] text-sm font-semibold">
                {[
                    { id: "warehouses", label: "Kho" },
                    { id: "sku", label: "Tồn kho theo SKU" },
                    { id: "history", label: "Lịch sử xuất nhập" },
                    { id: "adjust", label: "Điều chỉnh tồn" },
                ].map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id as typeof activeTab)}
                        className={`pb-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                            activeTab === t.id ? "border-[#0D4A2E] text-[#0D4A2E]" : "border-transparent text-[#617064] hover:text-[#14291D]"
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {notice && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between">
                    <span>{notice}</span>
                    <button onClick={() => setNotice("")} className="text-xs font-semibold underline cursor-pointer">
                        Đóng
                    </button>
                </div>
            )}

            {/* Main Content Layout */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_330px]">
                {/* Left & Center Area */}
                <div className="space-y-5">
                    {/* Card 1: Tồn kho theo SKU */}
                    <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
                        <div className="flex flex-wrap gap-3">
                            <select
                                value={warehouseFilter}
                                onChange={(e) => setWarehouseFilter(e.target.value)}
                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm font-medium text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                            >
                                <option value="all">Kho: Tất cả kho</option>
                                <option value="Kho trung tâm">Kho trung tâm</option>
                                <option value="Kho miền Bắc">Kho miền Bắc</option>
                                <option value="Kho miền Nam">Kho miền Nam</option>
                            </select>

                            <select
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm font-medium text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                            >
                                <option value="all">Ngành hàng: Tất cả</option>
                                <option value="Quần áo">Quần áo</option>
                                <option value="Văn phòng phẩm">Văn phòng phẩm</option>
                                <option value="Đồ dùng & Dụng cụ">Đồ dùng & Dụng cụ</option>
                                <option value="Sách & Đọc online">Sách & Đọc online</option>
                            </select>

                            <div className="relative flex-1 min-w-[200px]">
                                <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#78867A]" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Tìm SKU, tên quần áo, văn phòng phẩm, dụng cụ, sách..."
                                    className="min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#0D4A2E]"
                                />
                            </div>
                        </div>

                        <div className="mt-4 overflow-x-auto">
                            <table className="w-full min-w-[640px] text-left text-sm">
                                <thead>
                                    <tr className="border-b border-[#E6ECE2] bg-[#F5F7F2] text-xs font-semibold text-[#5E6D60]">
                                        <th className="py-3 pl-3 pr-2 w-10">
                                            <input type="checkbox" aria-label="Chọn tất cả" className="rounded border-[#C2CEC0]" />
                                        </th>
                                        <th className="py-3 px-3">SKU</th>
                                        <th className="py-3 px-3">Tên mặt hàng & Ngành</th>
                                        <th className="py-3 px-3">Kho</th>
                                        <th className="py-3 px-3 text-center">Tồn hiện tại</th>
                                        <th className="py-3 px-3 text-right">Trạng thái</th>
                                        <th className="py-3 pl-2 pr-3 w-10"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#EEF2EB]">
                                    {filteredRows.map((row) => {
                                        const st = getStatusInfo(row.stock);
                                        return (
                                            <tr
                                                key={row.sku}
                                                onClick={() => {
                                                    setSelectedSku(row.sku);
                                                    setSelectedWarehouse(row.warehouse);
                                                }}
                                                className={`hover:bg-[#F7FAF5] transition-colors cursor-pointer ${selectedSku === row.sku ? "bg-[#EDF5EC]" : ""}`}
                                            >
                                                <td className="py-3.5 pl-3 pr-2">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedSku === row.sku}
                                                        onChange={() => setSelectedSku(row.sku)}
                                                        aria-label={`Chọn ${row.sku}`}
                                                        className="rounded border-[#C2CEC0]"
                                                    />
                                                </td>
                                                <td className="py-3.5 px-3 font-mono text-xs font-bold text-[#14291D]">{row.sku}</td>
                                                <td className="py-3.5 px-3">
                                                    <p className="font-semibold text-[#18281D]">{row.title}</p>
                                                    <span className="text-[11px] text-[#617064]">{row.category}</span>
                                                </td>
                                                <td className="py-3.5 px-3 text-[#49584C] text-xs">{row.warehouse}</td>
                                                <td className="py-3.5 px-3 text-center font-bold tabular-nums text-[#14291D]">{row.stock}</td>
                                                <td className="py-3.5 px-3 text-right">
                                                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.color}`}>{st.label}</span>
                                                </td>
                                                <td className="py-3.5 pl-2 pr-3 text-right text-[#6C7B6E]">
                                                    <MoreHorizontal className="h-4 w-4 inline" />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Bottom 2-column sub-grid: Danh sách kho (3) & Lịch sử xuất nhập */}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-[270px_1fr]">
                        {/* Card 2: Danh sách kho (3) */}
                        <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
                            <h2 className="text-base font-bold text-[#14291D]">Danh sách kho (3)</h2>
                            <div className="mt-4 space-y-3">
                                {[
                                    { name: "Kho trung tâm", desc: "Xử lý toàn quốc (Sách, Quần áo, VPP, Dụng cụ)", status: "Hoạt động" },
                                    { name: "Kho miền Bắc", desc: "Phủ khu vực phía Bắc (Hà Nội)", status: "Hoạt động" },
                                    { name: "Kho miền Nam", desc: "Phủ khu vực phía Nam (TP.HCM)", status: "Hoạt động" },
                                ].map((wh) => (
                                    <div
                                        key={wh.name}
                                        onClick={() => setWarehouseFilter(warehouseFilter === wh.name ? "all" : wh.name)}
                                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 cursor-pointer transition-colors ${
                                            warehouseFilter === wh.name ? "border-[#0D4A2E] bg-[#EDF5EC]" : "border-[#E6ECE2] bg-white hover:bg-[#F7FAF5]"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EAF2E8] text-[#175034]">
                                                <Warehouse className="h-4 w-4" />
                                            </span>
                                            <div>
                                                <p className="text-xs font-bold text-[#18281D]">{wh.name}</p>
                                                <p className="text-[11px] text-[#68776B]">{wh.desc}</p>
                                            </div>
                                        </div>
                                        <span className="rounded-full bg-[#E1F3E8] border border-[#B8E2C8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0E5A36] shrink-0">{wh.status}</span>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* Card 3: Lịch sử xuất nhập */}
                        <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs flex flex-col justify-between">
                            <div>
                                <h2 className="text-base font-bold text-[#14291D]">Lịch sử xuất nhập (SKU đang chọn: {selectedSku})</h2>
                                <div className="mt-4 overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-[#E6ECE2] bg-[#F5F7F2] font-semibold text-[#5E6D60]">
                                                <th className="py-2.5 px-3">Thời gian</th>
                                                <th className="py-2.5 px-3">Mã SKU</th>
                                                <th className="py-2.5 px-3">Loại</th>
                                                <th className="py-2.5 px-3 text-center">Số lượng</th>
                                                <th className="py-2.5 px-3">Ghi chú</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#EEF2EB]">
                                            {historyList.map((h, i) => (
                                                <tr key={i}>
                                                    <td className="py-3 px-3 text-[#49584C]">{h.time}</td>
                                                    <td className="py-3 px-3 font-mono font-bold text-[#14291D]">{h.sku}</td>
                                                    <td className="py-3 px-3 font-semibold text-[#18281D]">{h.type}</td>
                                                    <td className="py-3 px-3 text-center font-bold text-[#0D4A2E]">{h.qty}</td>
                                                    <td className="py-3 px-3 text-[#49584C]">{h.note}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setActiveTab("history")}
                                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5B37] hover:underline self-start cursor-pointer"
                            >
                                <span>Xem chi tiết toàn bộ lịch sử</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                        </section>
                    </div>
                </div>

                {/* Right Panel: Điều chỉnh tồn */}
                <aside className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs self-start">
                    <div className="flex items-center justify-between border-b border-[#E6ECE2] pb-3">
                        <h2 className="text-base font-bold text-[#14291D]">Điều chỉnh tồn</h2>
                        <button type="button" className="text-[#69776B] hover:text-[#14291D] cursor-pointer" aria-label="Đóng">
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <form onSubmit={handleConfirmAdjustment} className="mt-4 space-y-4 text-sm">
                        <div>
                            <label className="block text-xs font-semibold text-[#334236]">
                                SKU <span className="text-rose-600">*</span>
                            </label>
                            <select
                                id="sku-adjust-select"
                                value={selectedSku}
                                onChange={(e) => setSelectedSku(e.target.value)}
                                className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                            >
                                {stockRows.map((r) => (
                                    <option key={r.sku} value={r.sku}>
                                        {r.sku} - {r.title.slice(0, 28)}... ({r.stock} còn)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-[#334236]">
                                Kho <span className="text-rose-600">*</span>
                            </label>
                            <select
                                value={selectedWarehouse}
                                onChange={(e) => setSelectedWarehouse(e.target.value)}
                                className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                            >
                                <option value="Kho trung tâm">Kho trung tâm</option>
                                <option value="Kho miền Bắc">Kho miền Bắc</option>
                                <option value="Kho miền Nam">Kho miền Nam</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-[#334236]">
                                Loại điều chỉnh <span className="text-rose-600">*</span>
                            </label>
                            <div className="mt-2 space-y-2 text-xs font-medium text-[#2C3A2F]">
                                {[
                                    { id: "increase", label: "Tăng tồn (Nhập thêm hàng)" },
                                    { id: "decrease", label: "Giảm tồn (Xuất / Hư hao)" },
                                    { id: "reset", label: "Thiết lập lại tồn (Kiểm kê)" },
                                ].map((opt) => (
                                    <label key={opt.id} className="flex items-center gap-2.5 cursor-pointer">
                                        <input
                                            type="radio"
                                            name="adjustType"
                                            checked={adjustType === opt.id}
                                            onChange={() => setAdjustType(opt.id as typeof adjustType)}
                                            className="h-4 w-4 accent-[#0D4A2E]"
                                        />
                                        <span>{opt.label}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-[#334236]">
                                Số lượng <span className="text-rose-600">*</span>
                            </label>
                            <input
                                type="number"
                                min="0"
                                required
                                value={quantity}
                                onChange={(e) => setQuantity(e.target.value)}
                                placeholder="0"
                                className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm outline-none focus:border-[#0D4A2E]"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-[#334236]">
                                Lý do điều chỉnh <span className="text-rose-600">*</span>
                            </label>
                            <select
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                            >
                                <option value="Nhập thêm lô hàng mới từ nhà cung cấp">Nhập thêm lô hàng mới từ nhà cung cấp</option>
                                <option value="Kiểm kê định kỳ">Kiểm kê định kỳ</option>
                                <option value="Hàng lỗi / hư hỏng bao bì">Hàng lỗi / hư hỏng bao bì</option>
                                <option value="Hoàn trả từ đơn hàng">Hoàn trả từ đơn hàng</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-[#334236]">Ghi chú (tùy chọn)</label>
                            <textarea
                                rows={3}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Nhập ghi chú lô hàng, kích cỡ quần áo, màu sắc dụng cụ..."
                                className="mt-1.5 w-full rounded-xl border border-[#D4DDD0] bg-white p-3 text-sm outline-none focus:border-[#0D4A2E]"
                            />
                        </div>

                        <div className="pt-2 flex items-center gap-2.5">
                            <button
                                type="button"
                                onClick={() => {
                                    setQuantity("10");
                                    setNote("");
                                }}
                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-[#F5F7F2] px-4 text-xs font-semibold text-[#37473B] hover:bg-[#E8ECE4] cursor-pointer"
                            >
                                Hủy
                            </button>
                            <button type="submit" className="min-h-10 flex-1 rounded-xl bg-[#946624] px-4 text-xs font-semibold text-white hover:bg-[#7D541B] transition-colors cursor-pointer">
                                Xác nhận điều chỉnh
                            </button>
                        </div>
                    </form>
                </aside>
            </div>
        </div>
    );
};
