import React, { useState } from "react";
import { Lock, Check, Info, AlertCircle, CheckCircle2 } from "lucide-react";

export const AdminSettingsView: React.FC = () => {
    const [activeTab, setActiveTab] = useState<"general" | "shipping" | "tax" | "payment" | "approval" | "logs">("general");
    const [conditionText, setConditionText] = useState("Có giấy phép kinh doanh hoặc xác thực danh tính đối với gian hàng Quần áo, Văn phòng phẩm, Đồ dùng & Nhà xuất bản sách.");
    const [listingRuleText, setListingRuleText] = useState("Hình ảnh rõ nét, mô tả đúng chất liệu quần áo/dụng cụ, sách phải có ISBN hoặc xác nhận bản quyền đọc online.");
    const [violationPolicyText, setViolationPolicyText] = useState("Cảnh cáo lần 1, tạm ẩn sản phẩm lần 2, khóa gian hàng nếu vi phạm bản quyền sách hoặc hàng giả.");
    const [requireApproval, setRequireApproval] = useState(true);
    const [logChanges, setLogChanges] = useState(true);
    const [seniorApproved, setSeniorApproved] = useState(false);
    const [savedBanner, setSavedBanner] = useState("");

    const [serviceStatuses, setServiceStatuses] = useState<{
        shipping: string;
        tax: string;
        payment: string;
    }>({
        shipping: "Chưa chốt",
        tax: "Chưa chốt",
        payment: "Chưa chốt",
    });

    const toggleService = (key: keyof typeof serviceStatuses) => {
        setServiceStatuses((prev) => ({
            ...prev,
            [key]: prev[key] === "Chưa chốt" ? "Đã cấu hình" : "Chưa chốt",
        }));
    };

    const handleSave = () => {
        setSavedBanner("Đã lưu cấu hình chính sách sàn AI Native Commerce thành công!");
    };

    return (
        <div className="space-y-6 text-[#1E2B22]">
            {/* Page Header */}
            <div>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Cấu hình</h1>
                <p className="mt-1 text-sm text-[#5B695E]">
                    Thiết lập chính sách bán hàng đa ngành (Quần áo, Văn phòng phẩm, Đồ dùng, Sách online), vận chuyển, thuế, thanh toán, kiểm soát phê duyệt và nhật ký.
                </p>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex gap-6 overflow-x-auto border-b border-[#DCE3D7] text-sm font-semibold">
                {[
                    { id: "general", label: "Chung" },
                    { id: "shipping", label: "Vận chuyển" },
                    { id: "tax", label: "Thuế" },
                    { id: "payment", label: "Thanh toán" },
                    { id: "approval", label: "Phê duyệt & Kiểm soát" },
                    { id: "logs", label: "Nhật ký thay đổi" },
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

            {savedBanner && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between">
                    <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        {savedBanner}
                    </span>
                    <button onClick={() => setSavedBanner("")} className="text-xs font-semibold underline cursor-pointer">
                        Đóng
                    </button>
                </div>
            )}

            {/* Main Two-Column Grid */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_360px]">
                {/* Left Column */}
                <div className="space-y-5">
                    {/* Card 1: Chính sách người bán (Seller Policy) */}
                    <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="text-base font-bold text-[#14291D]">Chính sách người bán (Seller Policy)</h2>
                            <span className="rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-3 py-0.5 text-xs font-semibold text-[#92400E]">{seniorApproved ? "Đã phê duyệt" : "Chưa chốt"}</span>
                        </div>

                        <div className="mt-4 space-y-4 text-sm">
                            <div>
                                <label className="block text-xs font-semibold text-[#334236]">
                                    Điều kiện tham gia bán hàng <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={conditionText}
                                    onChange={(e) => setConditionText(e.target.value)}
                                    placeholder="Nhập điều kiện (vd: giấy tờ, loại sản phẩm...)"
                                    className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm outline-none focus:border-[#0D4A2E]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#334236]">
                                    Quy định niêm yết sản phẩm <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={listingRuleText}
                                    onChange={(e) => setListingRuleText(e.target.value)}
                                    placeholder="Nhập quy định (vd: nội dung, hình ảnh, bản quyền...)"
                                    className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm outline-none focus:border-[#0D4A2E]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#334236]">
                                    Chính sách xử lý vi phạm <span className="text-rose-600">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={violationPolicyText}
                                    onChange={(e) => setViolationPolicyText(e.target.value)}
                                    placeholder="Nhập quy định xử lý..."
                                    className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm outline-none focus:border-[#0D4A2E]"
                                />
                            </div>
                        </div>
                    </section>

                    {/* Card 2: Tích hợp & dịch vụ */}
                    <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
                        <h2 className="text-base font-bold text-[#14291D]">Tích hợp & dịch vụ</h2>
                        <div className="mt-4 divide-y divide-[#EEF2EB]">
                            {(
                                [
                                    { key: "shipping", label: "Vận chuyển (Giao nhanh Quần áo, Sách, Dụng cụ)" },
                                    { key: "tax", label: "Thuế (VAT 8% - 10% theo nhóm ngành hàng)" },
                                    { key: "payment", label: "Thanh toán (COD, Chuyển khoản QR, Ví điện tử)" },
                                ] as const
                            ).map((item) => {
                                const st = serviceStatuses[item.key];
                                return (
                                    <div key={item.key} className="flex items-center justify-between py-3.5 first:pt-1 last:pb-1">
                                        <div className="flex items-center gap-1.5 text-sm font-bold text-[#18281D]">
                                            <span>{item.label}</span>
                                            <Info className="h-4 w-4 text-[#69776B]" />
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span
                                                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${
                                                    st === "Đã cấu hình" ? "border-[#B8E2C8] bg-[#E1F3E8] text-[#0E5A36]" : "border-[#FDE68A] bg-[#FEF3C7] text-[#92400E]"
                                                }`}
                                            >
                                                {st}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => toggleService(item.key)}
                                                className="min-h-9 rounded-xl border border-[#D4DDD0] bg-[#F5F7F2] px-3.5 text-xs font-semibold text-[#2C3A2F] hover:bg-[#E8ECE4] cursor-pointer"
                                            >
                                                Thiết lập
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>

                {/* Right Column */}
                <div className="space-y-5">
                    {/* Card 3: Giới hạn quyền & phê duyệt */}
                    <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
                        <h2 className="text-base font-bold text-[#14291D]">Giới hạn quyền & phê duyệt</h2>
                        <div className="mt-4 space-y-4">
                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EFF4EC] text-[#23533A]">
                                    <Lock className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-xs font-bold text-[#18281D]">Ai được thay đổi cấu hình?</p>
                                    <p className="mt-0.5 text-xs text-[#5B695E]">Chỉ Quản trị viên (admin@net108khai.vn).</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EFF4EC] text-[#23533A]">
                                    <Check className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-xs font-bold text-[#18281D]">Ai phê duyệt để áp dụng?</p>
                                    <p className="mt-0.5 text-xs text-[#5B695E]">Quản trị viên cấp cao (Phê duyệt bắt buộc).</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EFF4EC] text-[#23533A]">
                                    <Info className="h-4 w-4" />
                                </span>
                                <div>
                                    <p className="text-xs font-bold text-[#18281D]">Phạm vi tác động</p>
                                    <p className="mt-0.5 text-xs text-[#5B695E]">Toàn sàn (ảnh hưởng đến tất cả người bán và đơn hàng).</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Card 4: Thiết lập kiểm soát & nhật ký */}
                    <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
                        <h2 className="text-base font-bold text-[#14291D]">Thiết lập kiểm soát & nhật ký</h2>
                        <div className="mt-4 space-y-4">
                            <label className="flex items-center justify-between gap-3 cursor-pointer">
                                <span className="text-xs font-medium leading-5 text-[#2C3A2F]">Bật phê duyệt bắt buộc khi thay đổi cấu hình quan trọng</span>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={requireApproval}
                                    onClick={() => setRequireApproval(!requireApproval)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${requireApproval ? "bg-[#13633E]" : "bg-[#CBD2C6]"}`}
                                >
                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${requireApproval ? "translate-x-6" : "translate-x-1"}`} />
                                </button>
                            </label>

                            <label className="flex items-center justify-between gap-3 cursor-pointer">
                                <span className="text-xs font-medium leading-5 text-[#2C3A2F]">Ghi nhật ký thay đổi cấu hình</span>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={logChanges}
                                    onClick={() => setLogChanges(!logChanges)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${logChanges ? "bg-[#13633E]" : "bg-[#CBD2C6]"}`}
                                >
                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${logChanges ? "translate-x-6" : "translate-x-1"}`} />
                                </button>
                            </label>

                            <label className="flex items-center justify-between gap-3 cursor-pointer pt-2 border-t border-[#EEF2EB]">
                                <span className="text-xs font-bold leading-5 text-[#0D4A2E]">Xác nhận quyền Quản trị viên cấp cao (Cho phép lưu)</span>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={seniorApproved}
                                    onClick={() => setSeniorApproved(!seniorApproved)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${seniorApproved ? "bg-[#0D4A2E]" : "bg-[#CBD2C6]"}`}
                                >
                                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${seniorApproved ? "translate-x-6" : "translate-x-1"}`} />
                                </button>
                            </label>
                        </div>
                    </section>
                </div>
            </div>

            {/* Bottom Warning & Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex-1 min-w-[280px] rounded-xl border border-[#F3D99B] bg-[#FDF5E2] px-4 py-3 text-xs text-[#6B4812] flex items-center gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#B7791F]" />
                    <span>
                        {seniorApproved ? (
                            <>
                                <strong>Đã mở khóa quyền Quản trị viên cấp cao:</strong> Bạn có thể lưu và áp dụng thay đổi cấu hình ngay lập tức.
                            </>
                        ) : (
                            <>
                                <strong>Không thể lưu thay đổi:</strong> Cần được phê duyệt bởi Quản trị viên cấp cao (Hoặc bật nút xác nhận bên phải).
                            </>
                        )}
                    </span>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => setSavedBanner("")}
                        className="min-h-10 rounded-xl border border-[#D4DDD0] bg-[#F5F7F2] px-5 text-xs font-semibold text-[#37473B] hover:bg-[#E8ECE4] cursor-pointer"
                    >
                        Hủy
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        className={`min-h-10 rounded-xl px-5 text-xs font-semibold transition-colors cursor-pointer ${
                            seniorApproved ? "bg-[#0D4A2E] text-white hover:bg-[#093822]" : "bg-[#D0D5CC] text-[#6E786F] hover:bg-[#C2C9BE]"
                        }`}
                    >
                        {seniorApproved ? "Lưu thay đổi" : "Lưu thay đổi (Chưa cho phép)"}
                    </button>
                </div>
            </div>
        </div>
    );
};
