import React, { useState } from "react";
import { Calendar, RefreshCw, Info, BarChart3 } from "lucide-react";

export const AdminReportsView: React.FC = () => {
    const [activeTab, setActiveTab] = useState<"overview" | "orders" | "products" | "stock" | "support">("overview");
    const [dateRange, setDateRange] = useState("30days");
    const [scope, setScope] = useState("all");
    const [reportGroup, setReportGroup] = useState("activity");
    const [showLiveStats, setShowLiveStats] = useState(true);

    return (
        <div className="space-y-6 text-[#1E2B22]">
            {/* Page Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Báo cáo</h1>
                    <p className="mt-1 text-sm text-[#5B695E]">Phân tích hoạt động sàn AI Native Commerce: đơn hàng, quần áo, văn phòng phẩm, đồ dùng dụng cụ, đọc sách online, kho và CSKH.</p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowLiveStats(!showLiveStats)}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#0D4A2E] bg-white px-4 py-2 text-xs font-semibold text-[#0D4A2E] hover:bg-[#EDF5EC] cursor-pointer"
                >
                    <BarChart3 className="h-4 w-4" />
                    <span>{showLiveStats ? "Chuyển chế độ Trống (Mockup)" : "Xem số liệu 5 ngành hàng"}</span>
                </button>
            </div>

            {/* Filter Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                    <label className="block text-xs font-semibold text-[#334236]">Khoảng thời gian</label>
                    <div className="mt-1.5 flex items-center justify-between min-h-10 rounded-xl border border-[#D4DDD0] bg-[#FFFDF9] px-3.5 text-xs text-[#2C3A2F]">
                        <span className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-[#69776B]" />
                            <select value={dateRange} onChange={(e) => setDateRange(e.target.value)} className="bg-transparent font-medium outline-none cursor-pointer">
                                <option value="custom">Tùy chọn khoảng thời gian</option>
                                <option value="7days">7 ngày qua</option>
                                <option value="30days">30 ngày qua</option>
                                <option value="quarter">Quý này (Q4/2026)</option>
                            </select>
                        </span>
                        <RefreshCw className="h-3.5 w-3.5 text-[#69776B]" />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-[#334236]">Phạm vi</label>
                    <select
                        value={scope}
                        onChange={(e) => setScope(e.target.value)}
                        className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-[#FFFDF9] px-3.5 text-xs font-medium text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                    >
                        <option value="all">Toàn sàn (Tất cả ngành hàng)</option>
                        <option value="books">Ngành Sách & Đọc sách online</option>
                        <option value="fashion">Ngành Quần áo & Thời trang</option>
                        <option value="stationery">Ngành Văn phòng phẩm</option>
                        <option value="tools">Ngành Đồ dùng & Dụng cụ</option>
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-[#334236]">Nhóm báo cáo</label>
                    <select
                        value={reportGroup}
                        onChange={(e) => setReportGroup(e.target.value)}
                        className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-[#FFFDF9] px-3.5 text-xs font-medium text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                    >
                        <option value="activity">Tổng quan hoạt động</option>
                        <option value="revenue">Doanh thu & Đơn hàng</option>
                        <option value="inventory">Tồn kho & Luân chuyển</option>
                        <option value="reader">Lượt đọc sách online & Xem 3D</option>
                    </select>
                </div>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex gap-6 overflow-x-auto border-b border-[#DCE3D7] text-sm font-semibold">
                {[
                    { id: "overview", label: "Tổng quan" },
                    { id: "orders", label: "Đơn hàng" },
                    { id: "products", label: "Sản phẩm" },
                    { id: "stock", label: "Kho & Tồn" },
                    { id: "support", label: "Đổi trả & CSKH" },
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

            {/* 2x2 Chart Cards Grid */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {/* Card 1: Xu hướng đơn hàng */}
                <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs min-h-[250px] flex flex-col">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                            <h2 className="text-base font-bold text-[#14291D]">Xu hướng đơn hàng</h2>
                            <Info className="h-4 w-4 text-[#69776B]" />
                        </div>
                        {showLiveStats && <span className="text-xs font-bold text-[#0D4A2E]">+24,5% so với tháng trước</span>}
                    </div>

                    {showLiveStats ? (
                        <div className="flex-1 flex flex-col justify-end pt-6">
                            <div className="grid grid-cols-7 gap-2 items-end h-32 px-2">
                                {[
                                    { day: "T2", val: 45, count: "42 đơn" },
                                    { day: "T3", val: 62, count: "58 đơn" },
                                    { day: "T4", val: 55, count: "51 đơn" },
                                    { day: "T5", val: 78, count: "74 đơn" },
                                    { day: "T6", val: 85, count: "82 đơn" },
                                    { day: "T7", val: 100, count: "96 đơn" },
                                    { day: "CN", val: 92, count: "89 đơn" },
                                ].map((bar) => (
                                    <div key={bar.day} className="flex flex-col items-center gap-1.5">
                                        <span className="text-[10px] font-semibold text-[#5B695E]">{bar.count}</span>
                                        <div className="w-full max-w-[34px] rounded-t-lg bg-[#0D4A2E]" style={{ height: `${bar.val}%` }} />
                                        <span className="text-xs font-bold text-[#14291D]">{bar.day}</span>
                                    </div>
                                ))}
                            </div>
                            <p className="mt-3 text-xs text-[#5B695E] text-center">Tổng cộng 492 đơn hàng hoàn tất trong tuần qua</p>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                            <div className="flex items-end gap-1.5 h-12 mb-3">
                                <span className="w-2.5 h-5 rounded-t bg-[#CBD2C6]" />
                                <span className="w-2.5 h-8 rounded-t bg-[#CBD2C6]" />
                                <span className="w-2.5 h-11 rounded-t bg-[#B8C1B2]" />
                            </div>
                            <p className="text-sm font-bold text-[#18281D]">Chưa có dữ liệu</p>
                            <p className="mt-1 text-xs text-[#68776B]">Chọn khoảng thời gian và phạm vi để hiển thị.</p>
                        </div>
                    )}
                </section>

                {/* Card 2: Cơ cấu sản phẩm */}
                <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs min-h-[250px] flex flex-col">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                            <h2 className="text-base font-bold text-[#14291D]">Cơ cấu sản phẩm theo ngành hàng</h2>
                            <Info className="h-4 w-4 text-[#69776B]" />
                        </div>
                        {showLiveStats && <span className="text-xs font-semibold text-[#5B695E]">5 nhóm chủ lực</span>}
                    </div>

                    {showLiveStats ? (
                        <div className="mt-4 space-y-3">
                            {[
                                { label: "Sách in, Đọc sách online & Xem sách 3D", pct: 36, color: "bg-[#0D4A2E]" },
                                { label: "Quần áo & Thời trang học đường", pct: 24, color: "bg-[#1D6F42]" },
                                { label: "Văn phòng phẩm (Sổ tay, bút viết)", pct: 20, color: "bg-[#946624]" },
                                { label: "Đồ dùng & Dụng cụ học tập / làm việc", pct: 14, color: "bg-[#C28B38]" },
                                { label: "Quà tặng & Phụ kiện đọc sách", pct: 6, color: "bg-[#688B72]" },
                            ].map((item) => (
                                <div key={item.label} className="space-y-1">
                                    <div className="flex justify-between text-xs">
                                        <span className="font-semibold text-[#18281D]">{item.label}</span>
                                        <span className="font-bold text-[#0D4A2E]">{item.pct}%</span>
                                    </div>
                                    <div className="h-2 w-full rounded-full bg-[#E9EFE6] overflow-hidden">
                                        <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                            <div className="h-12 w-12 rounded-full border-[6px] border-[#CBD2C6] border-t-[#B0B9AA] mb-3" />
                            <p className="text-sm font-bold text-[#18281D]">Chưa có dữ liệu</p>
                            <p className="mt-1 text-xs text-[#68776B]">Chưa có dữ liệu trong khoảng thời gian đã chọn.</p>
                        </div>
                    )}
                </section>

                {/* Card 3: Tình trạng kho */}
                <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs min-h-[250px] flex flex-col">
                    <div className="flex items-center gap-1.5">
                        <h2 className="text-base font-bold text-[#14291D]">Tình trạng kho</h2>
                        <Info className="h-4 w-4 text-[#69776B]" />
                    </div>

                    {showLiveStats ? (
                        <div className="mt-4 grid grid-cols-3 gap-3 flex-1 items-center">
                            <div className="rounded-xl border border-[#B8E2C8] bg-[#E1F3E8]/50 p-4 text-center">
                                <p className="text-2xl font-bold text-[#0E5A36]">86%</p>
                                <p className="mt-1 text-xs font-semibold text-[#18281D]">Đủ tồn kho</p>
                                <p className="text-[11px] text-[#5B695E]">Sẵn sàng giao ngay</p>
                            </div>
                            <div className="rounded-xl border border-[#FDE68A] bg-[#FEF3C7]/50 p-4 text-center">
                                <p className="text-2xl font-bold text-[#92400E]">11%</p>
                                <p className="mt-1 text-xs font-semibold text-[#18281D]">Sắp hết hàng</p>
                                <p className="text-[11px] text-[#5B695E]">Cần nhập bổ sung</p>
                            </div>
                            <div className="rounded-xl border border-[#F8B4B4] bg-[#FDE8E8]/50 p-4 text-center">
                                <p className="text-2xl font-bold text-[#9B1C1C]">3%</p>
                                <p className="mt-1 text-xs font-semibold text-[#18281D]">Tạm hết hàng</p>
                                <p className="text-[11px] text-[#5B695E]">Đang chờ lô mới</p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                            <div className="flex items-end gap-1.5 h-12 mb-3">
                                <span className="w-2.5 h-4 rounded-t bg-[#CBD2C6]" />
                                <span className="w-2.5 h-7 rounded-t bg-[#CBD2C6]" />
                                <span className="w-2.5 h-11 rounded-t bg-[#B8C1B2]" />
                            </div>
                            <p className="text-sm font-bold text-[#18281D]">Chưa có dữ liệu</p>
                            <p className="mt-1 text-xs text-[#68776B]">Chưa có dữ liệu để hiển thị.</p>
                        </div>
                    )}
                </section>

                {/* Card 4: Tỷ lệ yêu cầu hỗ trợ */}
                <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs min-h-[250px] flex flex-col">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                            <h2 className="text-base font-bold text-[#14291D]">Tỷ lệ yêu cầu hỗ trợ & AI giải quyết</h2>
                            <Info className="h-4 w-4 text-[#69776B]" />
                        </div>
                        {showLiveStats && <span className="text-xs font-bold text-[#0E5A36]">94,2% hài lòng</span>}
                    </div>

                    {showLiveStats ? (
                        <div className="mt-4 space-y-3">
                            {[
                                { label: "Trợ lý AI tự động tư vấn thành công (chọn size áo, gợi ý sách, VPP)", val: "72%" },
                                { label: "Yêu cầu đổi size Quần áo / Đổi trả sách lỗi in (Đã xử lý trong 24h)", val: "18%" },
                                { label: "Hỗ trợ xuất hóa đơn VAT & Hướng dẫn lắp đặt dụng cụ", val: "10%" },
                            ].map((r) => (
                                <div key={r.label} className="flex items-center justify-between rounded-xl border border-[#E6ECE2] bg-white px-3.5 py-2.5 text-xs">
                                    <span className="text-[#2C3A2F] font-medium">{r.label}</span>
                                    <strong className="text-sm font-bold text-[#0D4A2E] ml-3 shrink-0">{r.val}</strong>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
                            <div className="h-12 w-12 rounded-full border-[6px] border-[#CBD2C6] border-r-[#B0B9AA] mb-3" />
                            <p className="text-sm font-bold text-[#18281D]">Chưa có dữ liệu</p>
                            <p className="mt-1 text-xs text-[#68776B]">Chưa có dữ liệu để hiển thị.</p>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};
