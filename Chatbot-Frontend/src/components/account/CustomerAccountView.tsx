import React, { useState } from "react";
import { User, MapPin, Lock, Crown, Package, Bell, Sliders, LogOut, Edit2, Check, Search, Camera, ChevronRight, ShieldCheck } from "lucide-react";
import { DarkGreenHeader } from "../common/DarkGreenHeader";
import { UserProfile, Order } from "../../types";

export type AccountMenuTab = "account" | "profile" | "addresses" | "security" | "roles" | "orders" | "notifications" | "settings";

interface CustomerAccountViewProps {
    currentUser: UserProfile | null;
    onLogout: () => void;
    onBackToStore?: () => void;
    orders?: Order[];
    ordersError?: string;
    ordersLoading?: boolean;
    onOpenProductDetail?: (productId: string) => void;
    initialTab?: AccountMenuTab;
    onNavigate?: (path: string) => void;
}

export const CustomerAccountView: React.FC<CustomerAccountViewProps> = ({
    currentUser,
    onLogout,
    onBackToStore: _onBackToStore,
    orders: _orders = [],
    ordersError: _ordersError = '',
    ordersLoading: _ordersLoading = false,
    onOpenProductDetail: _onOpenProductDetail,
    initialTab = "account",
    onNavigate = () => {},
}) => {
    const [activeTab, setActiveTab] = useState<AccountMenuTab>(initialTab);
    const [orderFilterTab, setOrderFilterTab] = useState<"all" | "processing" | "shipping" | "delivered" | "cancelled">("all");
    const [orderSearchQuery, setOrderSearchQuery] = useState("");

    const displayName = currentUser?.email ? currentUser.email.split("@")[0] : "Nguyễn Minh Khai";
    const displayEmail = currentUser?.email || "minhkhai@gmail.com";

    const menuItems = [
        { id: "account" as AccountMenuTab, label: "Tài khoản của tôi", icon: User },
        { id: "profile" as AccountMenuTab, label: "Thông tin cá nhân", icon: User },
        { id: "addresses" as AccountMenuTab, label: "Số địa chỉ", icon: MapPin },
        { id: "security" as AccountMenuTab, label: "Bảo mật & đăng nhập", icon: Lock },
        { id: "roles" as AccountMenuTab, label: "Vai trò & quyền lợi", icon: Crown },
        { id: "orders" as AccountMenuTab, label: "Đơn hàng của tôi", icon: Package },
        { id: "notifications" as AccountMenuTab, label: "Thông báo", icon: Bell },
        { id: "settings" as AccountMenuTab, label: "Tùy chỉnh trải nghiệm", icon: Sliders },
    ];

    return (
        <div className="min-h-screen bg-[#FDFBF7] flex flex-col font-sans text-[#141414]">
            {/* Dark Green Signature Header */}
            <DarkGreenHeader activeNav="store" onNavigate={onNavigate} currentUser={currentUser} onOpenAuth={() => {}} />

            {/* Main Container */}
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
                <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8 items-start">
                    {/* Left Sidebar (Matching Ảnh 2 & Ảnh 3) */}
                    <aside className="relative bg-[#FAF7F0] rounded-3xl border border-black/8 p-4 sm:p-5 shadow-xs overflow-hidden flex flex-col justify-between min-h-[580px]">
                        {/* Pine forest watermark graphic in bottom-left */}
                        <div className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none opacity-40 overflow-hidden">
                            <img src="/assets/reading/sidebar_pines_hires.png" alt="" className="w-full h-full object-cover object-bottom" />
                        </div>

                        {/* Menu Links */}
                        <div className="relative z-10 space-y-1">
                            {menuItems.map((item) => {
                                const Icon = item.icon;
                                const isActive = activeTab === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => {
                                            if (item.id === "addresses") {
                                                onNavigate("/addresses");
                                                return;
                                            }
                                            if (item.id === "security") {
                                                onNavigate("/forgot-password");
                                                return;
                                            }
                                            setActiveTab(item.id);
                                        }}
                                        className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer text-left ${
                                            isActive ? "bg-[#0A5C36] text-white shadow-xs font-bold" : "text-[#525252] hover:text-[#0A5C36] hover:bg-emerald-50/60"
                                        }`}
                                    >
                                        <Icon className={`w-4 h-4 ${isActive ? "text-white" : "text-zinc-500"}`} />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Bottom Logout Button */}
                        <div className="relative z-10 pt-4 border-t border-black/8 mt-6">
                            <button
                                type="button"
                                onClick={onLogout}
                                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-xs font-semibold text-zinc-600 hover:text-red-600 hover:bg-red-50/80 transition-all cursor-pointer text-left"
                            >
                                <LogOut className="w-4 h-4" />
                                <span>Đăng xuất</span>
                            </button>
                        </div>
                    </aside>

                    {/* Right Main Pane */}
                    <main className="min-w-0">
                        {/* VIEW 1: TÀI KHOẢN CỦA TÔI (Matching Ảnh 2) */}
                        {activeTab === "account" && (
                            <div className="space-y-6">
                                <h1 className="font-serif text-3xl font-bold text-[#141414] tracking-tight">Tài khoản của tôi</h1>

                                {/* Profile Header Box */}
                                <div className="bg-white rounded-3xl border border-black/8 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="flex items-center gap-4">
                                        {/* Circular Nature Forest Avatar with Camera Badge */}
                                        <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-emerald-600 shadow-sm shrink-0">
                                            <img src="/assets/reading/nature_avatar_hires.jpg" alt="Avatar" className="w-full h-full object-cover" />
                                            <div className="absolute bottom-0 right-0 w-5 h-5 bg-[#0A5C36] text-white rounded-full flex items-center justify-center p-1 shadow-xs border border-white">
                                                <Camera className="w-3 h-3" />
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <h2 className="text-base sm:text-lg font-bold text-[#141414]">Xin chào, {displayName}</h2>
                                            <div className="inline-flex items-center px-3 py-0.5 rounded-full bg-[#EAF4EE] text-[#0A5C36] font-bold text-[11px]">Vai trò: Độc giả</div>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setActiveTab("profile")}
                                        className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-[#141414] flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                                    >
                                        <Edit2 className="w-3.5 h-3.5 text-zinc-500" />
                                        <span>Chỉnh sửa</span>
                                    </button>
                                </div>

                                {/* Personal Information Table Card */}
                                <div className="bg-white rounded-3xl border border-black/8 p-6 shadow-xs space-y-4">
                                    <h3 className="font-bold text-sm text-[#141414]">Thông tin cá nhân</h3>

                                    <div className="divide-y divide-zinc-100 text-xs">
                                        {/* Họ và tên */}
                                        <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <span className="text-zinc-500 w-36">Họ và tên</span>
                                            <span className="font-medium text-[#141414] flex-1">{displayName}</span>
                                        </div>

                                        {/* Email */}
                                        <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <span className="text-zinc-500 w-36">Email</span>
                                            <div className="flex-1 flex items-center gap-2">
                                                <span className="font-medium text-[#141414]">{displayEmail}</span>
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF4EE] text-[#0A5C36] text-[10px] font-bold">
                                                    <Check className="w-3 h-3 stroke-[2.5]" />
                                                    <span>Đã xác thực</span>
                                                </span>
                                            </div>
                                        </div>

                                        {/* Số điện thoại */}
                                        <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <span className="text-zinc-500 w-36">Số điện thoại</span>
                                            <div className="flex-1 flex items-center justify-between">
                                                <span className="text-zinc-400">Chưa cập nhật</span>
                                                <button
                                                    type="button"
                                                    className="px-3 py-1 rounded-lg bg-[#FAF7F0] hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-[#141414] transition-colors cursor-pointer"
                                                >
                                                    Thêm
                                                </button>
                                            </div>
                                        </div>

                                        {/* Ngày sinh */}
                                        <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <span className="text-zinc-500 w-36">Ngày sinh</span>
                                            <div className="flex-1 flex items-center justify-between">
                                                <span className="text-zinc-400">Chưa cập nhật</span>
                                                <button
                                                    type="button"
                                                    className="px-3 py-1 rounded-lg bg-[#FAF7F0] hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-[#141414] transition-colors cursor-pointer"
                                                >
                                                    Thêm
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* 3 Quick Navigation Cards (Matching Ảnh 2) */}
                                <div className="space-y-3">
                                    {/* Card 1: Sổ địa chỉ */}
                                    <button
                                        type="button"
                                        onClick={() => onNavigate("/addresses")}
                                        className="w-full bg-white hover:bg-[#FAF8F5] border border-black/8 hover:border-[#0A5C36]/30 rounded-2xl p-4.5 flex items-center justify-between transition-all shadow-xs group cursor-pointer text-left"
                                    >
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#0A5C36] flex items-center justify-center shrink-0">
                                                <MapPin className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-xs sm:text-sm text-[#141414] group-hover:text-[#0A5C36] transition-colors">Số địa chỉ</h4>
                                                <p className="text-[11px] text-zinc-500">Quản lý địa chỉ nhận hàng</p>
                                            </div>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-[#0A5C36] group-hover:translate-x-0.5 transition-transform" />
                                    </button>

                                    {/* Card 2: Bảo mật & đăng nhập */}
                                    <button
                                        type="button"
                                        onClick={() => onNavigate("/forgot-password")}
                                        className="w-full bg-white hover:bg-[#FAF8F5] border border-black/8 hover:border-[#0A5C36]/30 rounded-2xl p-4.5 flex items-center justify-between transition-all shadow-xs group cursor-pointer text-left"
                                    >
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                                                <ShieldCheck className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-xs sm:text-sm text-[#141414] group-hover:text-[#0A5C36] transition-colors">Bảo mật & đăng nhập</h4>
                                                <p className="text-[11px] text-zinc-500">Đổi mật khẩu, xác thực 2 bước</p>
                                            </div>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-[#0A5C36] group-hover:translate-x-0.5 transition-transform" />
                                    </button>

                                    {/* Card 3: Vai trò & quyền lợi */}
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab("roles")}
                                        className="w-full bg-white hover:bg-[#FAF8F5] border border-black/8 hover:border-[#0A5C36]/30 rounded-2xl p-4.5 flex items-center justify-between transition-all shadow-xs group cursor-pointer text-left"
                                    >
                                        <div className="flex items-center gap-3.5">
                                            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                                                <Crown className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-xs sm:text-sm text-[#141414] group-hover:text-[#0A5C36] transition-colors">Vai trò & quyền lợi</h4>
                                                <p className="text-[11px] text-zinc-500">Độc giả - Xem quyền lợi hiện có</p>
                                            </div>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-zinc-400 group-hover:text-[#0A5C36] group-hover:translate-x-0.5 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* VIEW 2: ĐƠN HÀNG CỦA TÔI (Matching Ảnh 3) */}
                        {activeTab === "orders" && (
                            <div className="space-y-6">
                                <div>
                                    <h1 className="font-serif text-3xl font-bold text-[#141414] tracking-tight">Đơn hàng của tôi</h1>
                                    <p className="text-xs text-zinc-500 mt-1">Theo dõi và quản lý các đơn mua sách trên Net108Khai.</p>
                                </div>

                                {/* Filter Tabs & Search Bar Row */}
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-zinc-200 pb-3">
                                    {/* Status Tabs */}
                                    <div className="flex items-center gap-5 sm:gap-6 text-xs font-semibold overflow-x-auto whitespace-nowrap">
                                        {[
                                            { id: "all", label: "Tất cả đơn" },
                                            { id: "processing", label: "Đang xử lý" },
                                            { id: "shipping", label: "Đang giao" },
                                            { id: "delivered", label: "Đã giao" },
                                            { id: "cancelled", label: "Đã hủy" },
                                        ].map((t) => {
                                            const isActive = orderFilterTab === t.id;
                                            return (
                                                <button
                                                    key={t.id}
                                                    type="button"
                                                    onClick={() => setOrderFilterTab(t.id as any)}
                                                    className={`pb-2 transition-colors cursor-pointer ${
                                                        isActive ? "text-[#0A5C36] font-bold border-b-2 border-[#0A5C36]" : "text-zinc-500 hover:text-zinc-900"
                                                    }`}
                                                >
                                                    {t.label}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Search Input */}
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={orderSearchQuery}
                                            onChange={(e) => setOrderSearchQuery(e.target.value)}
                                            placeholder="Tìm theo mã đơn, tên sách, nhà bán..."
                                            className="w-full sm:w-64 bg-white pl-3.5 pr-8 py-2 rounded-xl border border-zinc-200 text-xs text-[#141414] placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#0A5C36]"
                                        />
                                        <Search className="w-3.5 h-3.5 text-zinc-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    </div>
                                </div>

                                {/* Order Card 1: #NK2S1208A01 (Đang giao - Matching Ảnh 3) */}
                                <div className="bg-white rounded-3xl border border-black/8 p-6 shadow-xs space-y-5">
                                    {/* Header Row */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                                        <div className="space-y-0.5 text-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-[#141414]">Đơn hàng #NK2S1208A01</span>
                                            </div>
                                            <div className="text-zinc-500">
                                                <span>Đặt ngày: 08/12/2026</span>
                                                <span className="mx-2">•</span>
                                                <span>
                                                    Nhà bán: <b className="text-zinc-700">Nhà sách Phương Nam</b>
                                                </span>
                                            </div>
                                        </div>

                                        <span className="px-3 py-1 rounded-full bg-[#FEF3C7] text-[#D97706] font-bold text-[11px] self-start sm:self-auto">Đang giao</span>
                                    </div>

                                    {/* 4-Stage Stepper Timeline */}
                                    <div className="py-2">
                                        <div className="relative flex items-center justify-between max-w-lg mx-auto">
                                            {/* Connecting line */}
                                            <div className="absolute left-6 right-6 top-3 h-0.5 bg-zinc-200 z-0" />
                                            <div className="absolute left-6 w-[66%] top-3 h-0.5 bg-[#0A5C36] z-0" />

                                            {/* Step 1 */}
                                            <div className="relative z-10 flex flex-col items-center">
                                                <div className="w-6 h-6 rounded-full bg-[#0A5C36] text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                                                    <Check className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[10px] font-bold text-[#141414] mt-1.5">Đã đặt hàng</span>
                                                <span className="text-[9px] text-zinc-400">06/12</span>
                                            </div>

                                            {/* Step 2 */}
                                            <div className="relative z-10 flex flex-col items-center">
                                                <div className="w-6 h-6 rounded-full bg-[#0A5C36] text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                                                    <Check className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[10px] font-bold text-[#141414] mt-1.5">Đã xác nhận</span>
                                                <span className="text-[9px] text-zinc-400">06/12</span>
                                            </div>

                                            {/* Step 3 */}
                                            <div className="relative z-10 flex flex-col items-center">
                                                <div className="w-6 h-6 rounded-full bg-[#0A5C36] text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                                                    <Check className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[10px] font-bold text-[#0A5C36] mt-1.5">Đang giao</span>
                                                <span className="text-[9px] text-zinc-400">08/12</span>
                                            </div>

                                            {/* Step 4 */}
                                            <div className="relative z-10 flex flex-col items-center">
                                                <div className="w-6 h-6 rounded-full bg-white border-2 border-zinc-300 text-zinc-300 flex items-center justify-center text-[10px] font-bold">4</div>
                                                <span className="text-[10px] text-zinc-400 mt-1.5">Đã giao</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Book Item Row */}
                                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex items-center gap-3.5">
                                            <img
                                                src="/assets/reading/cover_rung_con_nguoi_hires.jpg"
                                                alt="Rừng và Con Người"
                                                className="w-14 h-18 object-cover rounded-lg border border-black/8 shadow-2xs"
                                            />
                                            <div className="space-y-0.5">
                                                <h4 className="font-bold text-xs sm:text-sm text-[#141414]">Rừng và Con Người</h4>
                                                <p className="text-[11px] text-zinc-500">Bìa cứng • Số lượng: 1</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onNavigate("/read/rung-va-con-nguoi")}
                                                className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                                            >
                                                Xem chi tiết
                                            </button>
                                            <button type="button" className="px-4 py-2 rounded-xl bg-[#0A5C36] hover:bg-[#08482D] text-white text-xs font-semibold transition-colors cursor-pointer">
                                                Theo dõi đơn hàng
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Order Card 2: #NK251205B77 (Đã giao - Matching Ảnh 3) */}
                                <div className="bg-white rounded-3xl border border-black/8 p-6 shadow-xs space-y-5">
                                    {/* Header Row */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                                        <div className="space-y-0.5 text-xs">
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold text-[#141414]">Đơn hàng #NK251205B77</span>
                                            </div>
                                            <div className="text-zinc-500">
                                                <span>Đặt ngày: 05/12/2026</span>
                                                <span className="mx-2">•</span>
                                                <span>
                                                    Nhà bán: <b className="text-zinc-700">Nhã Nam</b>
                                                </span>
                                            </div>
                                        </div>

                                        <span className="px-3 py-1 rounded-full bg-[#DEF7EC] text-[#03543F] font-bold text-[11px] self-start sm:self-auto flex items-center gap-1">
                                            <Check className="w-3 h-3 stroke-[2.5]" />
                                            <span>Đã giao</span>
                                        </span>
                                    </div>

                                    {/* 4-Stage Stepper Timeline (All 4 Completed) */}
                                    <div className="py-2">
                                        <div className="relative flex items-center justify-between max-w-lg mx-auto">
                                            {/* Connecting line */}
                                            <div className="absolute left-6 right-6 top-3 h-0.5 bg-[#0A5C36] z-0" />

                                            {/* Step 1 */}
                                            <div className="relative z-10 flex flex-col items-center">
                                                <div className="w-6 h-6 rounded-full bg-[#0A5C36] text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                                                    <Check className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[10px] font-bold text-[#141414] mt-1.5">Đã đặt hàng</span>
                                                <span className="text-[9px] text-zinc-400">05/12</span>
                                            </div>

                                            {/* Step 2 */}
                                            <div className="relative z-10 flex flex-col items-center">
                                                <div className="w-6 h-6 rounded-full bg-[#0A5C36] text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                                                    <Check className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[10px] font-bold text-[#141414] mt-1.5">Đã xác nhận</span>
                                                <span className="text-[9px] text-zinc-400">05/12</span>
                                            </div>

                                            {/* Step 3 */}
                                            <div className="relative z-10 flex flex-col items-center">
                                                <div className="w-6 h-6 rounded-full bg-[#0A5C36] text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                                                    <Check className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[10px] font-bold text-[#141414] mt-1.5">Đang giao</span>
                                                <span className="text-[9px] text-zinc-400">06/12</span>
                                            </div>

                                            {/* Step 4 */}
                                            <div className="relative z-10 flex flex-col items-center">
                                                <div className="w-6 h-6 rounded-full bg-[#0A5C36] text-white flex items-center justify-center text-[10px] font-bold shadow-xs">
                                                    <Check className="w-3.5 h-3.5" />
                                                </div>
                                                <span className="text-[10px] font-bold text-[#0A5C36] mt-1.5">Đã giao</span>
                                                <span className="text-[9px] text-zinc-400">08/12</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Book Item Row */}
                                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex items-center gap-3.5">
                                            <img
                                                src="/assets/reading/cover_nhung_dem_trong_rung_hires.jpg"
                                                alt="Những Đêm Trong Rừng"
                                                className="w-14 h-18 object-cover rounded-lg border border-black/8 shadow-2xs"
                                            />
                                            <div className="space-y-0.5">
                                                <h4 className="font-bold text-xs sm:text-sm text-[#141414]">Những Đêm Trong Rừng</h4>
                                                <p className="text-[11px] text-zinc-500">Bìa mềm • Số lượng: 1</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onNavigate("/read/nhung-dem-trong-rung")}
                                                className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
                                            >
                                                Xem chi tiết
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onNavigate("/")}
                                                className="px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-[#0A5C36] text-[#0A5C36] text-xs font-semibold transition-colors cursor-pointer"
                                            >
                                                Mua lại
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Other Tabs Fallback */}
                        {activeTab !== "account" && activeTab !== "orders" && (
                            <div className="bg-white rounded-3xl border border-black/8 p-8 shadow-xs text-center space-y-3">
                                <h2 className="font-serif text-2xl font-bold text-[#141414]">{menuItems.find((m) => m.id === activeTab)?.label}</h2>
                                <p className="text-xs text-zinc-500 max-w-md mx-auto">Cấu hình và dữ liệu chi tiết của phân hệ này đang được kết nối với tài khoản của bạn.</p>
                                <button type="button" onClick={() => setActiveTab("account")} className="px-4 py-2 rounded-xl bg-[#0A5C36] text-white text-xs font-semibold cursor-pointer">
                                    Quay lại Tổng quan
                                </button>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
};
