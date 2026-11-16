import React, { useState, useEffect } from "react";
import { X, Store, Package, Warehouse, BookOpen, Sparkles, Headphones, CheckCircle2, AlertTriangle, Plus, ShieldAlert, Search } from "lucide-react";
import { UserProfile, SellerMembership, Product, SupportTicket } from "../../types";
import { api, formatVnd } from "../../api";

interface SellerBackOfficeModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentUser: UserProfile;
}

export const SellerBackOfficeModal: React.FC<SellerBackOfficeModalProps> = ({ isOpen, onClose, currentUser }) => {
    const [activeTab, setActiveTab] = useState<"catalog" | "inventory" | "books" | "knowledge" | "support">("catalog");
    const [memberships, setMemberships] = useState<SellerMembership[]>([]);
    const [selectedSellerId, setSelectedSellerId] = useState<string>("seller-tri-thuc");

    // Catalog tab state
    const [products, setProducts] = useState<Product[]>([]);
    const [catalogSearch, setCatalogSearch] = useState("");
    const [isAddingProduct, setIsAddingProduct] = useState(false);
    const [newProdName, setNewProdName] = useState("");

    // Inventory tab state
    const [stockAdjustment, setStockAdjustment] = useState<{ sku: string; delta: number; reason: string } | null>(null);

    // Book previews state
    const [sampleBooks] = useState([
        {
            slug: "hoang-tu-be",
            title: "Hoàng Tử Bé (Bản tiếng Việt)",
            author: "Antoine de Saint-Exupéry",
            chapters: 4,
            status: "PUBLISHED",
            licenseVerified: true,
        },
        {
            slug: "de-men-phieu-luu-ky",
            title: "Dế Mèn Phiêu Lưu Ký",
            author: "Tô Hoài",
            chapters: 3,
            status: "PUBLISHED",
            licenseVerified: true,
        },
        {
            slug: "sach-hoc-thong-minh",
            title: "Sổ tay Phương pháp Học tập Thông minh",
            author: "Net108Khai Editorial",
            chapters: 2,
            status: "DRAFT",
            licenseVerified: false,
        },
    ]);

    // Support handoff queue
    const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([
        {
            id: "TICK-9081",
            conversationId: "conv-user-guest-88",
            customerEmail: "khachhang1@gmail.com",
            subject: "Tư vấn chọn bút vẽ kỹ thuật",
            summary: "Khách hỏi bộ bút vẽ marker 36 màu có dùng được trên giấy can không, bot chưa có thông tin nên chuyển tiếp.",
            status: "open",
            createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
        },
        {
            id: "TICK-9082",
            conversationId: "conv-user-guest-92",
            customerEmail: "lethihuyen@outlook.com",
            subject: "Chính sách bảo hành sổ tay bìa da",
            summary: "Khách muốn biết chính sách đổi trả khi sổ bị cong mép. AI thông báo chính sách TBD và tạo ticket.",
            status: "open",
            createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
        },
    ]);

    // Check roles
    const canAccessCatalog = currentUser.roles.some((r) => ["Admin", "CatalogManager"].includes(r));
    const canAccessInventory = currentUser.roles.some((r) => ["Admin", "InventoryManager"].includes(r));
    const canAccessSupport = currentUser.roles.some((r) => ["Admin", "SupportAgent"].includes(r));
    const hasAnyAccess = canAccessCatalog || canAccessInventory || canAccessSupport;

    useEffect(() => {
        if (!isOpen) return;

        const loadData = async () => {
            try {
                const mems = await api.getSellerMembershipsMe();
                setMemberships(mems);
                if (mems.length > 0 && !selectedSellerId) {
                    setSelectedSellerId(mems[0].sellerId);
                }

                const prods = await api.getProducts();
                setProducts(prods.items);
            } catch (err) {
                console.error("Failed to load back office data", err);
            }
        };

        loadData();
    }, [isOpen]);

    if (!isOpen) return null;

    const currentMembership = memberships.find((m) => m.sellerId === selectedSellerId);

    const handleToggleProductStatus = (prodId: string) => {
        setProducts((prev) =>
            prev.map((p) => {
                if (p.id === prodId) {
                    // Toggle illustration or status
                    return { ...p, isIllustrationOnly: !p.isIllustrationOnly };
                }
                return p;
            }),
        );
    };

    const handleAdjustStock = () => {
        if (!stockAdjustment) return;
        setProducts((prev) =>
            prev.map((p) => {
                return {
                    ...p,
                    variants: p.variants.map((v) => {
                        if (v.sku === stockAdjustment.sku) {
                            return { ...v, stock: Math.max(0, v.stock + stockAdjustment.delta) };
                        }
                        return v;
                    }),
                };
            }),
        );
        setStockAdjustment(null);
    };

    const handleResolveTicket = (ticketId: string) => {
        setSupportTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status: "resolved" as const } : t)));
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm animate-fadeIn"
            role="dialog"
            aria-modal="true"
            aria-labelledby="backoffice-title"
            onKeyDown={(e) => e.key === "Escape" && onClose()}
        >
            <div className="bg-white rounded-3xl max-w-5xl w-full h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-scaleUp">
                {/* Top Bar */}
                <div className="bg-slate-900 px-6 py-4 text-white flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
                            <Store className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 id="backoffice-title" className="text-base font-bold text-white">
                                    Cổng Quản Trị Người Bán (Seller Back Office)
                                </h2>
                                <span className="text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded-full">W02 Prototype</span>
                            </div>
                            <p className="text-xs text-slate-400">
                                Đăng nhập bởi: <span className="text-slate-200 font-medium">{currentUser.email}</span> ({currentUser.roles.join(", ")})
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Seller Switcher */}
                        {memberships.length > 0 && (
                            <div className="flex items-center gap-1.5 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700 text-xs">
                                <span className="text-slate-400 text-[11px]">Người bán:</span>
                                <select
                                    value={selectedSellerId}
                                    onChange={(e) => setSelectedSellerId(e.target.value)}
                                    className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
                                >
                                    {memberships.map((m) => (
                                        <option key={m.sellerId} value={m.sellerId} className="bg-slate-900 text-white">
                                            {m.sellerName} ({m.role})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <button onClick={onClose} className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors" aria-label="Đóng cửa sổ">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Access Denied Guard if user is only Buyer */}
                {!hasAnyAccess ? (
                    <div className="flex-1 p-12 flex flex-col items-center justify-center text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                            <ShieldAlert className="w-8 h-8" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-900">403 Forbidden - Truy cập bị từ chối</h3>
                            <p className="text-sm text-slate-500 max-w-md mt-1">
                                Tài khoản của bạn đang có vai trò <strong>Khách mua hàng (Buyer)</strong>. Để xem hoặc thao tác trên Back Office, bạn cần quyền CatalogManager, InventoryManager,
                                SupportAgent hoặc Admin.
                            </p>
                        </div>
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900">
                            Mẹo: Mở menu <strong>Tài khoản</strong> và bấm <strong>Thử nghiệm vai trò</strong> để chuyển đổi vai trò kiểm thử.
                        </div>
                        <button onClick={onClose} className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800">
                            Quay lại cửa hàng
                        </button>
                    </div>
                ) : (
                    /* Normal Back Office Workspace */
                    <div className="flex-1 flex overflow-hidden">
                        {/* Sidebar Tabs */}
                        <div className="w-56 bg-slate-50 border-r border-slate-200 p-4 space-y-1.5 shrink-0">
                            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-3 mb-2">Phân hệ quản trị</div>

                            {canAccessCatalog && (
                                <button
                                    onClick={() => setActiveTab("catalog")}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                                        activeTab === "catalog" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-700 hover:bg-slate-200/70"
                                    }`}
                                >
                                    <Package className="w-4 h-4" />
                                    <span>Danh mục sản phẩm</span>
                                </button>
                            )}

                            {canAccessInventory && (
                                <button
                                    onClick={() => setActiveTab("inventory")}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                                        activeTab === "inventory" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-700 hover:bg-slate-200/70"
                                    }`}
                                >
                                    <Warehouse className="w-4 h-4" />
                                    <span>Kho hàng & Tồn kho</span>
                                </button>
                            )}

                            {canAccessCatalog && (
                                <button
                                    onClick={() => setActiveTab("books")}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                                        activeTab === "books" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-700 hover:bg-slate-200/70"
                                    }`}
                                >
                                    <BookOpen className="w-4 h-4" />
                                    <span>Đọc thử 3D & Bản quyền</span>
                                </button>
                            )}

                            {canAccessSupport && (
                                <button
                                    onClick={() => setActiveTab("knowledge")}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                                        activeTab === "knowledge" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-700 hover:bg-slate-200/70"
                                    }`}
                                >
                                    <Sparkles className="w-4 h-4" />
                                    <span>Tri thức AI RAG</span>
                                </button>
                            )}

                            {canAccessSupport && (
                                <button
                                    onClick={() => setActiveTab("support")}
                                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                                        activeTab === "support" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-700 hover:bg-slate-200/70"
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        <Headphones className="w-4 h-4" />
                                        <span>Handoff CSKH</span>
                                    </div>
                                    {supportTickets.filter((t) => t.status === "open").length > 0 && (
                                        <span className="w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                                            {supportTickets.filter((t) => t.status === "open").length}
                                        </span>
                                    )}
                                </button>
                            )}
                        </div>

                        {/* Content Tab Panel */}
                        <div className="flex-1 overflow-y-auto p-6 bg-white space-y-6">
                            {/* TAB 1: CATALOG */}
                            {activeTab === "catalog" && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-base font-bold text-slate-900">Quản lý sản phẩm người bán</h3>
                                            <p className="text-xs text-slate-500">Người bán đang chọn: {currentMembership?.sellerName}</p>
                                        </div>
                                        <button
                                            onClick={() => setIsAddingProduct(!isAddingProduct)}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-xs"
                                        >
                                            <Plus className="w-4 h-4" />
                                            {isAddingProduct ? "Đóng form thêm" : "Thêm sản phẩm mới"}
                                        </button>
                                    </div>

                                    {isAddingProduct && (
                                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-xs text-emerald-950">Khởi tạo sản phẩm mới (Catalog Manager)</span>
                                                <button onClick={() => setIsAddingProduct(false)} className="text-emerald-700">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={newProdName}
                                                    onChange={(e) => setNewProdName(e.target.value)}
                                                    placeholder="Nhập tên sản phẩm (ví dụ: Bút chì 2B phác thảo)..."
                                                    className="flex-1 p-2 bg-white border border-emerald-300 rounded-xl text-xs text-slate-900"
                                                />
                                                <button
                                                    onClick={() => {
                                                        if (!newProdName.trim()) return;
                                                        const newP: Product = {
                                                            id: "prod-" + Date.now(),
                                                            name: newProdName,
                                                            description: "Sản phẩm mới thêm bởi người bán " + (currentMembership?.sellerName || ""),
                                                            currency: "VND",
                                                            category: "stationery",
                                                            salesCount: 0,
                                                            rating: 5.0,
                                                            sellerId: selectedSellerId,
                                                            sellerName: currentMembership?.sellerName || "Người bán",
                                                            warehouseId: "WH-HCM-01",
                                                            warehouseName: "Kho Tổng TP.HCM",
                                                            variants: [{ id: "var-" + Date.now(), sku: "SKU-" + Date.now().toString().slice(-4), name: "Tiêu chuẩn", priceVnd: 45000, stock: 20 }],
                                                        };
                                                        setProducts([newP, ...products]);
                                                        setNewProdName("");
                                                        setIsAddingProduct(false);
                                                    }}
                                                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs"
                                                >
                                                    Lưu sản phẩm
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* Search bar */}
                                    <div className="relative">
                                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                        <input
                                            type="text"
                                            placeholder="Tìm theo tên sản phẩm, SKU hoặc phân loại..."
                                            value={catalogSearch}
                                            onChange={(e) => setCatalogSearch(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                        />
                                    </div>

                                    {/* Product table */}
                                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                                                <tr>
                                                    <th className="px-4 py-3">Sản phẩm</th>
                                                    <th className="px-4 py-3">Kho xuất</th>
                                                    <th className="px-4 py-3">Giá & Tồn</th>
                                                    <th className="px-4 py-3">Trạng thái W02</th>
                                                    <th className="px-4 py-3 text-right">Thao tác</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {products
                                                    .filter((p) => p.name.toLowerCase().includes(catalogSearch.toLowerCase()))
                                                    .map((prod) => (
                                                        <tr key={prod.id} className="hover:bg-slate-50/60">
                                                            <td className="px-4 py-3">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                                                                        {prod.imageUrl ? (
                                                                            <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover" />
                                                                        ) : (
                                                                            <Package className="w-5 h-5 text-slate-400 m-2.5" />
                                                                        )}
                                                                    </div>
                                                                    <div>
                                                                        <p className="font-semibold text-slate-900">{prod.name}</p>
                                                                        <p className="text-[11px] text-slate-400">ID: {prod.id}</p>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3 text-slate-600">{prod.warehouseName || prod.warehouseId || "Kho mặc định"}</td>
                                                            <td className="px-4 py-3">
                                                                <span className="font-bold text-slate-900">{formatVnd(prod.variants[0]?.priceVnd || 0)}</span>
                                                                <span className="block text-[11px] text-slate-500">Tồn: {prod.variants.reduce((s, v) => s + v.stock, 0)} cái</span>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                {prod.isIllustrationOnly ? (
                                                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                                                                        <AlertTriangle className="w-3 h-3" /> Minh họa (Chưa bán)
                                                                    </span>
                                                                ) : (
                                                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                                                                        <CheckCircle2 className="w-3 h-3" /> Đang phát hành
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-right">
                                                                <button
                                                                    onClick={() => handleToggleProductStatus(prod.id)}
                                                                    className="text-[11px] font-semibold text-slate-600 hover:text-emerald-700 bg-slate-100 px-2.5 py-1 rounded-lg hover:bg-slate-200 transition-colors"
                                                                >
                                                                    {prod.isIllustrationOnly ? "Chuyển Bán Thật" : "Gắn Minh Họa"}
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* TAB 2: INVENTORY */}
                            {activeTab === "inventory" && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-base font-bold text-slate-900">Quản lý tồn kho theo kho vật lý</h3>
                                            <p className="text-xs text-slate-500">Giám sát số lượng tồn khả dụng (Available) và ghi nhận biến động</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-xs text-slate-900">Kho TP.HCM (WH-HCM-01)</span>
                                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">Hoạt động</span>
                                            </div>
                                            <p className="text-xs text-slate-500">Vị trí: Quận 1, TP. Hồ Chí Minh • Phục vụ miền Nam & miền Trung</p>
                                        </div>

                                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-xs text-slate-900">Kho Hà Nội (WH-HN-01)</span>
                                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">Hoạt động</span>
                                            </div>
                                            <p className="text-xs text-slate-500">Vị trí: Cầu Giấy, Hà Nội • Phục vụ miền Bắc</p>
                                        </div>
                                    </div>

                                    {/* Stock table */}
                                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                                                <tr>
                                                    <th className="px-4 py-3">Mã SKU</th>
                                                    <th className="px-4 py-3">Tên sản phẩm</th>
                                                    <th className="px-4 py-3">Tồn kho hiện tại</th>
                                                    <th className="px-4 py-3 text-right">Điều chỉnh</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {products
                                                    .flatMap((p) => p.variants.map((v) => ({ product: p, variant: v })))
                                                    .map(({ product, variant }) => (
                                                        <tr key={variant.sku} className="hover:bg-slate-50/60">
                                                            <td className="px-4 py-3 font-mono font-bold text-slate-800">{variant.sku}</td>
                                                            <td className="px-4 py-3 text-slate-700">
                                                                {product.name} ({variant.name})
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <span className={`font-bold ${variant.stock > 0 ? "text-emerald-700" : "text-rose-600"}`}>{variant.stock} cái</span>
                                                            </td>
                                                            <td className="px-4 py-3 text-right">
                                                                <button
                                                                    onClick={() => setStockAdjustment({ sku: variant.sku, delta: 10, reason: "Nhập kho bổ sung" })}
                                                                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 hover:bg-emerald-100 transition-colors"
                                                                >
                                                                    +10 Tồn kho
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Stock Adjustment Dialog */}
                                    {stockAdjustment && (
                                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-xs text-emerald-950">Ghi nhận điều chỉnh kho SKU: {stockAdjustment.sku}</span>
                                                <button onClick={() => setStockAdjustment(null)} className="text-emerald-700">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="number"
                                                    value={stockAdjustment.delta}
                                                    onChange={(e) => setStockAdjustment({ ...stockAdjustment, delta: parseInt(e.target.value) || 0 })}
                                                    className="w-24 p-2 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-slate-900"
                                                />
                                                <input
                                                    type="text"
                                                    value={stockAdjustment.reason}
                                                    onChange={(e) => setStockAdjustment({ ...stockAdjustment, reason: e.target.value })}
                                                    placeholder="Lý do điều chỉnh (Kiểm kê, nhập hàng mới...)"
                                                    className="flex-1 p-2 bg-white border border-emerald-300 rounded-xl text-xs text-slate-900"
                                                />
                                                <button onClick={handleAdjustStock} className="px-4 py-2 bg-emerald-700 text-white font-bold rounded-xl text-xs hover:bg-emerald-800">
                                                    Lưu biến động
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* TAB 3: BOOK PREVIEWS & LICENSES */}
                            {activeTab === "books" && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-base font-bold text-slate-900">Bản đọc thử trực tuyến & Bản quyền (KhoaVerse 3D)</h3>
                                            <p className="text-xs text-slate-500">Kiểm duyệt trích đoạn đọc thử, mục lục chương và giấy phép phân phối số</p>
                                        </div>
                                    </div>

                                    <div className="border border-slate-200 rounded-2xl overflow-hidden">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                                                <tr>
                                                    <th className="px-4 py-3">Tác phẩm & Slug</th>
                                                    <th className="px-4 py-3">Tác giả</th>
                                                    <th className="px-4 py-3">Chương đọc thử</th>
                                                    <th className="px-4 py-3">Giấy phép</th>
                                                    <th className="px-4 py-3 text-right">Trạng thái</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {sampleBooks.map((b) => (
                                                    <tr key={b.slug} className="hover:bg-slate-50/60">
                                                        <td className="px-4 py-3">
                                                            <p className="font-semibold text-slate-900">{b.title}</p>
                                                            <code className="text-[11px] text-slate-400 font-mono">/read/{b.slug}</code>
                                                        </td>
                                                        <td className="px-4 py-3 text-slate-700">{b.author}</td>
                                                        <td className="px-4 py-3 text-slate-600">{b.chapters} chương mở</td>
                                                        <td className="px-4 py-3">
                                                            {b.licenseVerified ? (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                                                    <CheckCircle2 className="w-3.5 h-3.5" /> Bản quyền công cộng
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                                                                    <AlertTriangle className="w-3.5 h-3.5" /> Chờ xác nhận tác quyền
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 text-right">
                                                            <span className="text-[10px] font-bold bg-slate-100 text-slate-800 px-2 py-0.5 rounded">{b.status}</span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* TAB 4: KNOWLEDGE & AI RAG */}
                            {activeTab === "knowledge" && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-base font-bold text-slate-900">Cơ sở tri thức AI Assistant (RAG Grounding)</h3>
                                            <p className="text-xs text-slate-500">Tài liệu đã được xác thực dùng làm căn cứ trích dẫn cho câu trả lời của trợ lý AI</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-xs text-slate-900">Chính sách vận chuyển & Giao hàng (Draft TBD)</span>
                                                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded">Đang chờ duyệt</span>
                                            </div>
                                            <p className="text-xs text-slate-600 leading-relaxed">
                                                Quy định miễn phí ship cho đơn từ 250.000đ tại TP.HCM và Hà Nội. Đối với đơn hàng nhiều người bán, mỗi người bán sẽ tính phí ship riêng.
                                            </p>
                                        </div>

                                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="font-bold text-xs text-slate-900">Hướng dẫn sử dụng sổ tay & Bảo quản giấy</span>
                                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">Đã xác thực</span>
                                            </div>
                                            <p className="text-xs text-slate-600 leading-relaxed">Định lượng giấy 100gsm chống thấm mực gel, ngòi 0.5mm và 0.7mm. Bảo quản nơi khô ráo thoáng mát.</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* TAB 5: CSKH SUPPORT QUEUE */}
                            {activeTab === "support" && (
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h3 className="text-base font-bold text-slate-900">Hàng đợi chuyển tiếp tư vấn viên (Human Handoff)</h3>
                                            <p className="text-xs text-slate-500">Các phiên chat do trợ lý AI chuyển sang khi gặp câu hỏi ngoài phạm vi hoặc yêu cầu người thật</p>
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        {supportTickets.map((tk) => (
                                            <div key={tk.id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-mono font-bold text-xs text-slate-800">{tk.id}</span>
                                                        <span className="text-xs font-bold text-slate-900">{tk.subject}</span>
                                                    </div>
                                                    <span
                                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                            tk.status === "open" ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-700"
                                                        }`}
                                                    >
                                                        {tk.status === "open" ? "Chờ xử lý" : "Đã giải quyết"}
                                                    </span>
                                                </div>

                                                <div className="bg-slate-50 p-3 rounded-xl text-xs text-slate-600 space-y-1">
                                                    <p>
                                                        <strong className="text-slate-800">Email khách hàng:</strong> {tk.customerEmail}
                                                    </p>
                                                    <p>
                                                        <strong className="text-slate-800">Tóm tắt bối cảnh:</strong> {tk.summary}
                                                    </p>
                                                </div>

                                                {tk.status === "open" && (
                                                    <div className="flex justify-end gap-2">
                                                        <button
                                                            onClick={() => handleResolveTicket(tk.id)}
                                                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                                                        >
                                                            Tiếp nhận & Đóng ticket
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
