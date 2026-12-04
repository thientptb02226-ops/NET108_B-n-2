import { ProductMediaFields } from "./ProductMediaFields";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
    Activity,
    ArrowDownToLine,
    ArrowLeftRight,
    ArrowUpFromLine,
    BarChart3,
    Bell,
    BookOpen,
    BookOpenCheck,
    Boxes,
    Building2,
    ChevronDown,
    ChevronRight,
    ClipboardCheck,
    ClipboardList,
    DatabaseBackup,
    ExternalLink,
    FlaskConical,
    Gift,
    Headphones,
    Layers,
    LayoutDashboard,
    Loader2,
    LogOut,
    Megaphone,
    Package,
    PenTool,
    QrCode,
    Search,
    Settings2,
    ShieldCheck,
    Shirt,
    Sparkles,
    Store,
    TrendingUp,
    Users,
    Warehouse,
    Wrench,
} from "lucide-react";
import { api, formatVnd } from "../../api";
import type { AdminOverview, Product, UserProfile, WmsSeller } from "../../types";
import { AuthModal } from "../auth/AuthModal";
import { AdminModulePreview, type PendingSection } from "./AdminModulePreview";
import { AdminOverviewDashboard } from "./AdminOverviewDashboard";
import { AdminStockView } from "./AdminStockView";
import { AdminWarehouseOpsView, type WarehouseOpTab } from "./AdminWarehouseOpsView";
import { AdminSystemOpsView, type SystemOpTab } from "./AdminSystemOpsView";

type Section = "overview" | "products" | "stock" | PendingSection | WarehouseOpTab | SystemOpTab;

const WAREHOUSE_OP_TABS: WarehouseOpTab[] = [
    "categories",
    "lots",
    "suppliers",
    "inbound",
    "outbound",
    "stocktake",
    "scanner",
    "ledger",
    "turnover",
    "transfer",
    "stock-report",
    "warehouse-management",
];

const SYSTEM_OP_TABS: SystemOpTab[] = [
    "warehouse-perms",
    "audit-log",
    "backup-excel",
    "auto-test",
];

const WAREHOUSE_SUBMENU: { id: Section; label: string; icon: typeof Warehouse }[] = [
    { id: "warehouse-management", label: "Kho & Tồn kho", icon: Warehouse },
    { id: "lots", label: "Quản lý lô hàng", icon: Layers },
    { id: "suppliers", label: "Nhà cung cấp", icon: Building2 },
    { id: "inbound", label: "Nhập kho", icon: ArrowDownToLine },
    { id: "outbound", label: "Xuất kho", icon: ArrowUpFromLine },
    { id: "stocktake", label: "Kiểm kê kho", icon: ClipboardCheck },
    { id: "scanner", label: "Quét mã kho", icon: QrCode },
    { id: "ledger", label: "Thẻ kho (Sổ vật tư)", icon: BookOpenCheck },
    { id: "transfer", label: "Điều chuyển kho", icon: ArrowLeftRight },
];

const REPORT_SUBMENU: { id: Section; label: string; icon: typeof BarChart3 }[] = [
    { id: "reports", label: "Báo cáo doanh thu", icon: BarChart3 },
    { id: "turnover", label: "Phân tích & Vòng quay kho", icon: TrendingUp },
];

const SYSTEM_SUBMENU: { id: Section; label: string; icon: typeof Settings2 }[] = [
    { id: "users", label: "Tài khoản & Vai trò", icon: Users },
    { id: "warehouse-perms", label: "Phân quyền theo kho", icon: ShieldCheck },
    { id: "audit-log", label: "Nhật ký hoạt động", icon: Activity },
    { id: "backup-excel", label: "Import Excel & Sao lưu", icon: DatabaseBackup },
    { id: "auto-test", label: "Kiểm thử tự động", icon: FlaskConical },
    { id: "settings", label: "Cấu hình chung", icon: Settings2 },
];

const nav: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Tổng quan", icon: LayoutDashboard },
    { id: "orders", label: "Đơn hàng", icon: ClipboardList },
    { id: "products", label: "Sản phẩm", icon: Package },
    { id: "warehouses", label: "Nghiệp vụ kho", icon: Warehouse },
    { id: "sellers", label: "Người bán & Gian hàng", icon: Store },
    { id: "support", label: "Đổi trả & CSKH", icon: Headphones },
    { id: "advertisements", label: "Quảng cáo", icon: Megaphone },
    { id: "knowledge", label: "Trợ lý AI & Tri thức", icon: Sparkles },
    { id: "reports", label: "Báo cáo & Phân tích", icon: BarChart3 },
    { id: "settings", label: "Quản trị hệ thống", icon: Settings2 },
];

const CATEGORY_LABELS: Record<NonNullable<Product["category"]>, string> = {
    books: "Sách & Đọc online",
    fashion: "Quần áo",
    stationery: "Văn phòng phẩm",
    tools: "Đồ dùng & Dụng cụ",
    gifts: "Quà tặng",
};

const PRODUCT_SUBMENU: { key: "all" | NonNullable<Product["category"]>; label: string; icon: typeof Package }[] = [
    { key: "all", label: "Tất cả sản phẩm", icon: Boxes },
    { key: "fashion", label: "Quần áo", icon: Shirt },
    { key: "books", label: "Sách & Bản quyền", icon: BookOpen },
    { key: "stationery", label: "Văn phòng phẩm", icon: PenTool },
    { key: "tools", label: "Đồ dùng & Dụng cụ", icon: Wrench },
    { key: "gifts", label: "Quà tặng", icon: Gift },
];

interface Props {
    currentUser: UserProfile | null;
    onUserUpdated: (user: UserProfile) => void;
    onBack: () => void;
}

export function PlatformAdminPage({ currentUser, onUserUpdated, onBack }: Props) {
    const [verified, setVerified] = useState<UserProfile | null>(currentUser?.roles.includes("Admin") ? currentUser : null);
    const [checking, setChecking] = useState(true);
    const [signInOpen, setSignInOpen] = useState(false);

    // Inline gate login form
    const [gateEmail, setGateEmail] = useState("");
    const [gatePassword, setGatePassword] = useState("");
    const [gateError, setGateError] = useState("");
    const [gateSubmitting, setGateSubmitting] = useState(false);

    const [section, setSection] = useState<Section>(() => {
        try {
            const params = new URLSearchParams(window.location.search);
            const tab = params.get("tab") as Section | null;
            if (tab && nav.some((n) => n.id === tab)) return tab;
        } catch (_) {}
        return "overview";
    });

    const [products, setProducts] = useState<Product[]>([]);
    const [sellers, setSellers] = useState<WmsSeller[]>([]);
    const [overview, setOverview] = useState<AdminOverview | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState<string>("all");
    const [productStatusFilter, setProductStatusFilter] = useState<"all" | "published" | "hidden">("all");
    const [productPage, setProductPage] = useState<number>(1);
    const PRODUCT_PAGE_SIZE = 8;
    const [productsMenuOpen, setProductsMenuOpen] = useState<boolean>(true);
    const [warehouseMenuOpen, setWarehouseMenuOpen] = useState<boolean>(true);
    const [reportMenuOpen, setReportMenuOpen] = useState<boolean>(false);
    const [systemMenuOpen, setSystemMenuOpen] = useState<boolean>(false);
    const quickSearchRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                quickSearchRef.current?.focus();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);
    const [page, setPage] = useState(1);
    const [busyId, setBusyId] = useState("");
    const [newProduct, setNewProduct] = useState<{
        name: string;
        description: string;
        sku: string;
        variantName: string;
        priceVnd: string;
        stock: string;
        category: NonNullable<Product["category"]>;
        imageUrl: string;
        model3dUrl: string;
        sellerId: string;
    }>({
        name: "",
        description: "",
        sku: "",
        variantName: "",
        priceVnd: "",
        stock: "20",
        category: "fashion",
        imageUrl: "",
        model3dUrl: "",
        sellerId: "",
    });
    const [editingProduct, setEditingProduct] = useState<{
        id: string;
        name: string;
        description: string;
        category?: Product["category"];
        imageUrl: string;
        model3dUrl: string;
    } | null>(null);
    const [mediaBusy, setMediaBusy] = useState(false);
    const [showCreateProduct, setShowCreateProduct] = useState(false);
    const [selectedProductId, setSelectedProductId] = useState("");

    useEffect(() => {
        let alive = true;
        setChecking(true);
        api.getMe()
            .then((user) => {
                if (!alive) return;
                setVerified(user.roles.includes("Admin") ? user : null);
                onUserUpdated(user);
            })
            .catch(() => {
                if (!alive) return;
                setVerified(null);
            })
            .finally(() => {
                if (alive) setChecking(false);
            });
        return () => {
            alive = false;
        };
    }, []);

    const loadProducts = useCallback(async (query: string, currentPage: number) => {
        setLoading(true);
        setError("");
        try {
            const result = await api.getAdminProducts(query, currentPage);
            setProducts(result.items);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không tải được sản phẩm quản trị.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (verified?.roles.includes("Admin")) void loadProducts(search, page);
    }, [verified, page, loadProducts]);

    const loadOverview = useCallback(async () => {
        try { setOverview(await api.getAdminOverview()); }
        catch (err) { setError(err instanceof Error ? err.message : "Không tải được tổng quan quản trị."); }
    }, []);

    useEffect(() => {
        if (verified?.roles.includes("Admin")) void loadOverview();
    }, [verified, loadOverview]);

    useEffect(() => {
        if (verified?.roles.includes("Admin"))
            void api.getWmsSellers().then((result) => setSellers(result.items)).catch(() => setSellers([]));
    }, [verified]);

    const handleGateLogin = async (e: FormEvent) => {
        e.preventDefault();
        if (gateSubmitting) return;
        setGateSubmitting(true);
        setGateError("");
        const normalizedEmail = gateEmail.trim().toLowerCase();
        try {
            await api.login(normalizedEmail, gatePassword);
            const me = await api.getMe();
            if (!me.roles.includes("Admin")) {
                await api.logout();
                setGateError("Tài khoản này không có quyền quản trị.");
                return;
            }
            setVerified(me);
            onUserUpdated(me);
            setGatePassword("");
            return;
        } catch (err) {
            setGateError(err instanceof Error ? err.message : "Không thể đăng nhập. Vui lòng thử lại.");
        } finally {
            setGateSubmitting(false);
        }
    };

    const handleLogoutAdmin = () => {
        void api.logout();
        setVerified(null);
    };

    const createProduct = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (mediaBusy) return;
        const price = Number(newProduct.priceVnd);
        const stock = Number(newProduct.stock);
        if (!Number.isSafeInteger(price) || price <= 0 || !Number.isSafeInteger(stock) || stock < 0) {
            setError("Giá phải là số nguyên VND lớn hơn 0; tồn kho là số nguyên không âm.");
            return;
        }
        setBusyId("create");
        setError("");
        setNotice("");
        try {
            await api.createAdminProduct({
                name: newProduct.name.trim(),
                description: newProduct.description.trim(),
                category: newProduct.category,
                imageUrl: newProduct.imageUrl.trim() || null,
                model3dUrl: newProduct.model3dUrl.trim() || null,
                sellerId: newProduct.sellerId || null,
                variants: [{ sku: newProduct.sku.trim(), name: newProduct.variantName.trim(), priceVnd: price, stock }],
            });
            await loadProducts(search, page);
            await loadOverview();
            setShowCreateProduct(false);
            setNewProduct({
                name: "",
                description: "",
                sku: "",
                variantName: "",
                priceVnd: "",
                stock: "20",
                category: newProduct.category,
                imageUrl: "",
                model3dUrl: "",
                sellerId: newProduct.sellerId,
            });
            setNotice(`Đã tạo bản nháp "${newProduct.name.trim()}" trong danh mục ${CATEGORY_LABELS[newProduct.category]}.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không tạo được sản phẩm.");
        } finally {
            setBusyId("");
        }
    };

    const updateProduct = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!editingProduct || mediaBusy) return;
        if (!editingProduct.name.trim() || !editingProduct.description.trim()) {
            setError("Tên và mô tả sản phẩm không được để trống.");
            return;
        }
        setBusyId(editingProduct.id);
        try {
            await api.updateAdminProduct(editingProduct.id, {
                name: editingProduct.name.trim(),
                description: editingProduct.description.trim(),
                category: editingProduct.category || undefined,
                imageUrl: editingProduct.imageUrl.trim(),
                model3dUrl: editingProduct.model3dUrl.trim(),
            });
            await loadProducts(search, page);
            await loadOverview();
            setEditingProduct(null);
            setNotice("Đã lưu cập nhật thông tin sản phẩm.");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không lưu được sản phẩm.");
        } finally {
            setBusyId("");
        }
    };

    const [deleteProductTarget, setDeleteProductTarget] = useState<Product | null>(null);

    const removeOrHideProduct = async (product: Product) => {
        setBusyId(product.id);
        try {
            await api.unpublishAdminProduct(product.id);
            await loadProducts(search, page);
            setNotice(`Đã ẩn mặt hàng "${product.name}" khỏi cửa hàng.`);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không ẩn được sản phẩm.");
        } finally {
            setBusyId("");
        }
    };

    const confirmDeleteProduct = async () => {
        if (!deleteProductTarget) return;
        setBusyId(deleteProductTarget.id);
        setError("");
        try {
            await api.deleteAdminProduct(deleteProductTarget.id);
            const nextPage = products.length <= 1 && page > 1 ? page - 1 : page;
            setPage(nextPage);
            await loadProducts(search, nextPage);
            await loadOverview();
            setNotice(`Đã xóa mềm sản phẩm "${deleteProductTarget.name}" (lịch sử đơn hàng cũ vẫn được giữ nguyên).`);
            setDeleteProductTarget(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Không thể xóa sản phẩm.");
        } finally {
            setBusyId("");
        }
    };

    if (checking)
        return (
            <main className="grid min-h-screen place-items-center bg-[#F4F1EA] text-[#14291D]">
                <div className="flex items-center gap-2 font-semibold">
                    <Loader2 className="h-5 w-5 animate-spin text-[#0D4A2E]" />
                    <span>Đang kiểm tra quyền quản trị…</span>
                </div>
            </main>
        );

    if (!verified?.roles.includes("Admin"))
        return (
            <main className="admin-gate grid min-h-screen place-items-center bg-[#072417] px-4 py-10">
                <div className="w-full max-w-lg rounded-3xl border border-[#DCE3D7] bg-[#FAF7F0] p-7 sm:p-10 shadow-2xl">
                    <div className="flex items-center gap-3">
                        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#0D4A2E] text-white">
                            <ShieldCheck className="h-6 w-6" />
                        </span>
                        <div>
                            <h1 className="font-serif text-2xl font-bold text-[#14291D]">Quản trị sàn Net108Khai</h1>
                            <p className="text-xs text-[#5B695E]">AI Native Commerce · Quần áo · VPP · Đồ dùng · Đọc sách online</p>
                        </div>
                    </div>

                    <p className="mt-5 text-sm text-[#526357]">Dùng tài khoản Admin đã được cấp trong cơ sở dữ liệu.</p>

                    <form onSubmit={handleGateLogin} className="mt-5 space-y-4">
                        {gateError && <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-800">{gateError}</div>}
                        <div>
                            <label className="block text-xs font-bold text-[#14291D]">Email Quản trị viên</label>
                            <input
                                type="email"
                                required
                                value={gateEmail}
                                onChange={(e) => setGateEmail(e.target.value)}
                                placeholder="admin@net108khai.vn"
                                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm outline-none focus:border-[#0D4A2E]"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-[#14291D]">Mật khẩu</label>
                            <input
                                type="password"
                                required
                                value={gatePassword}
                                onChange={(e) => setGatePassword(e.target.value)}
                                placeholder="Nhập mật khẩu"
                                className="mt-1.5 min-h-11 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm outline-none focus:border-[#0D4A2E]"
                            />
                        </div>
                        <div className="flex flex-wrap gap-3 pt-1">
                            <button type="submit" disabled={gateSubmitting} className="min-h-11 flex-1 rounded-xl bg-[#0D4A2E] px-5 text-sm font-semibold text-white hover:bg-[#093822] transition-colors cursor-pointer disabled:opacity-60">
                                {gateSubmitting ? "Đang đăng nhập…" : "Đăng nhập vào Trang Quản Trị"}
                            </button>
                            <button
                                type="button"
                                onClick={onBack}
                                className="min-h-11 rounded-xl border border-[#D4DDD0] bg-white px-4 text-sm font-semibold text-[#2C3A2F] hover:bg-[#F5F7F2] cursor-pointer"
                            >
                                Về cửa hàng
                            </button>
                        </div>
                    </form>
                </div>
                <AuthModal
                    isOpen={signInOpen}
                    onClose={() => setSignInOpen(false)}
                    onAuthSuccess={(user) => {
                        setSignInOpen(false);
                        setVerified(user);
                        onUserUpdated(user);
                    }}
                />
            </main>
        );

    const filteredProducts = products.filter((p) => {
        const matchCat = categoryFilter === "all" || p.category === categoryFilter;
        const matchStatus =
            productStatusFilter === "all" ||
            (productStatusFilter === "published" && p.isPublished) ||
            (productStatusFilter === "hidden" && !p.isPublished);
        const matchQ = !search.trim() || p.name.toLowerCase().includes(search.toLowerCase()) || p.variants.some((v) => v.sku.toLowerCase().includes(search.toLowerCase()));
        return matchCat && matchStatus && matchQ;
    });

    const lowStock = overview?.lowStockCount ?? 0;
    const selectedProduct = filteredProducts.find((product) => product.id === selectedProductId) ?? filteredProducts[0] ?? products[0];

    const handleSwitchSection = (id: Section) => {
        setSection(id);
        if (id === "overview") void loadOverview();
        setError("");
        setNotice("");
        try {
            const url = new URL(window.location.href);
            url.searchParams.set("tab", id);
            window.history.replaceState({}, "", url.toString());
        } catch (_) {}
    };

    return (
        <div className="admin-experience min-h-screen bg-[#0A3824] flex flex-col font-sans text-[#1E2B22]">
            {/* Unified Dark Forest Green Top Header */}
            <header className="h-16 border-b border-white/10 bg-[#0A3824] px-4 sm:px-6 flex items-center justify-between gap-4 text-white shrink-0">
                <div className="flex items-center gap-6">
                    <button type="button" onClick={onBack} className="flex flex-col text-left cursor-pointer group">
                        <span className="font-serif text-xl font-bold tracking-tight text-white group-hover:text-emerald-200 transition-colors">Net108Khai</span>
                        <span className="text-[10px] text-white/70 -mt-1">AI native Commerce · Back Office</span>
                    </button>
                </div>

                {/* Global Quick Search (Ctrl+K — adapted from localhost:5185) */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSwitchSection("products");
                        void loadProducts(search, 1);
                    }}
                    className="hidden md:flex flex-1 max-w-md items-center relative"
                >
                    <Search className="h-4 w-4 text-white/60 absolute left-3.5 pointer-events-none" />
                    <input
                        ref={quickSearchRef}
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Tìm nhanh phiếu, SKU, sản phẩm... (Ctrl+K)"
                        className="w-full rounded-xl border border-white/15 bg-white/10 pl-10 pr-4 py-1.5 text-xs text-white placeholder:text-white/55 outline-none focus:border-emerald-300 focus:bg-white/15 transition-colors"
                    />
                </form>

                <div className="flex items-center gap-2.5 text-white/85">
                    <button
                        type="button"
                        onClick={onBack}
                        className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                        <span>Về cửa hàng</span>
                        <ExternalLink className="h-3 w-3" />
                    </button>
                    <button type="button" onClick={() => handleSwitchSection("products")} className="p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer" aria-label="Tìm kiếm">
                        <Search className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => handleSwitchSection("support")} className="p-2 rounded-full hover:bg-white/10 transition-colors cursor-pointer" aria-label="Thông báo">
                        <Bell className="h-4 w-4" />
                    </button>
                    <div className="flex items-center gap-2 pl-1">
                        <span className="hidden lg:inline-block text-xs font-medium text-emerald-200 max-w-[170px] truncate" title={verified.email}>
                            {verified.email}
                        </span>
                        <button
                            type="button"
                            onClick={handleLogoutAdmin}
                            title="Đăng xuất khỏi trang Admin"
                            className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-600/80 hover:border-rose-400 transition-colors cursor-pointer"
                        >
                            <LogOut className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Thoát</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Body Container: Left Dark Green Sidebar + Right Cream Workspace */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)]">
                {/* Left Navigation Sidebar */}
                <nav aria-label="Quản trị" className="bg-[#0A3824] px-3 py-4 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto border-b lg:border-b-0 border-white/10">
                    {nav.map((item) => {
                        const isActive = section === item.id || (section === "stock" && item.id === "warehouses");
                        if (item.id === "products") {
                            return (
                                <div key={item.id} className="flex flex-col shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (section !== "products") {
                                                handleSwitchSection("products");
                                                setProductsMenuOpen(true);
                                            } else {
                                                setProductsMenuOpen((prev) => !prev);
                                            }
                                        }}
                                        aria-expanded={productsMenuOpen}
                                        aria-current={isActive ? "page" : undefined}
                                        className={`inline-flex min-h-10 w-full shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                            isActive
                                                ? "bg-[#215B3F] text-white font-semibold shadow-xs border border-white/15"
                                                : "text-white/75 hover:bg-white/10 hover:text-white"
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-3">
                                            <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span className="whitespace-nowrap">{item.label}</span>
                                        </span>
                                        {productsMenuOpen ? (
                                            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                        ) : (
                                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                        )}
                                    </button>
                                    {productsMenuOpen && (
                                        <div className="mt-1 ml-4 pl-2.5 border-l border-white/15 flex lg:flex-col gap-0.5">
                                            {PRODUCT_SUBMENU.map((sub) => {
                                                const subActive = section === "products" && categoryFilter === sub.key;
                                                const SubIcon = sub.icon;
                                                return (
                                                    <button
                                                        key={sub.key}
                                                        type="button"
                                                        onClick={() => {
                                                            handleSwitchSection("products");
                                                            setCategoryFilter(sub.key);
                                                            if (sub.key !== "all") {
                                                                const nextCat = sub.key;
                                                                setNewProduct((prev) => ({ ...prev, category: nextCat }));
                                                            }
                                                        }}
                                                        className={`inline-flex min-h-8 shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                                                            subActive
                                                                ? "bg-white/15 text-emerald-200 font-semibold"
                                                                : "text-white/65 hover:bg-white/10 hover:text-white"
                                                        }`}
                                                    >
                                                        <SubIcon className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
                                                        <span className="whitespace-nowrap">{sub.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        }
                        if (item.id === "warehouses") {
                            const whGroupActive =
                                section === "warehouses" ||
                                section === "stock" ||
                                WAREHOUSE_OP_TABS.includes(section as WarehouseOpTab);
                            return (
                                <div key={item.id} className="flex flex-col shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setWarehouseMenuOpen((prev) => !prev)}
                                        aria-expanded={warehouseMenuOpen}
                                        className={`inline-flex min-h-10 w-full shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                            whGroupActive
                                                ? "bg-[#215B3F] text-white font-semibold shadow-xs border border-white/15"
                                                : "text-white/75 hover:bg-white/10 hover:text-white"
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-3">
                                            <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span className="whitespace-nowrap">Nghiệp vụ kho</span>
                                        </span>
                                        {warehouseMenuOpen ? (
                                            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                        ) : (
                                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                        )}
                                    </button>
                                    {warehouseMenuOpen && (
                                        <div className="mt-1 ml-4 pl-2.5 border-l border-white/15 flex lg:flex-col gap-0.5">
                                            {WAREHOUSE_SUBMENU.map((sub) => {
                                                const subActive =
                                                    section === sub.id ||
                                                    (section === "stock" && sub.id === "warehouses");
                                                const SubIcon = sub.icon;
                                                return (
                                                    <button
                                                        key={sub.id}
                                                        type="button"
                                                        onClick={() => handleSwitchSection(sub.id)}
                                                        className={`inline-flex min-h-8 shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                                                            subActive
                                                                ? "bg-white/15 text-emerald-200 font-semibold"
                                                                : "text-white/65 hover:bg-white/10 hover:text-white"
                                                        }`}
                                                    >
                                                        <SubIcon className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
                                                        <span className="whitespace-nowrap">{sub.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        }
                        if (item.id === "reports") {
                            const repGroupActive = section === "reports" || section === "turnover";
                            return (
                                <div key={item.id} className="flex flex-col shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setReportMenuOpen((prev) => !prev)}
                                        aria-expanded={reportMenuOpen}
                                        className={`inline-flex min-h-10 w-full shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                            repGroupActive
                                                ? "bg-[#215B3F] text-white font-semibold shadow-xs border border-white/15"
                                                : "text-white/75 hover:bg-white/10 hover:text-white"
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-3">
                                            <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span className="whitespace-nowrap">Báo cáo &amp; Phân tích</span>
                                        </span>
                                        {reportMenuOpen ? (
                                            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                        ) : (
                                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                        )}
                                    </button>
                                    {reportMenuOpen && (
                                        <div className="mt-1 ml-4 pl-2.5 border-l border-white/15 flex lg:flex-col gap-0.5">
                                            {REPORT_SUBMENU.map((sub) => {
                                                const subActive = section === sub.id;
                                                const SubIcon = sub.icon;
                                                return (
                                                    <button
                                                        key={sub.id}
                                                        type="button"
                                                        onClick={() => handleSwitchSection(sub.id)}
                                                        className={`inline-flex min-h-8 shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                                                            subActive
                                                                ? "bg-white/15 text-emerald-200 font-semibold"
                                                                : "text-white/65 hover:bg-white/10 hover:text-white"
                                                        }`}
                                                    >
                                                        <SubIcon className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
                                                        <span className="whitespace-nowrap">{sub.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        }
                        if (item.id === "settings") {
                            const sysGroupActive =
                                section === "settings" ||
                                section === "users" ||
                                SYSTEM_OP_TABS.includes(section as SystemOpTab);
                            return (
                                <div key={item.id} className="flex flex-col shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setSystemMenuOpen((prev) => !prev)}
                                        aria-expanded={systemMenuOpen}
                                        className={`inline-flex min-h-10 w-full shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                            sysGroupActive
                                                ? "bg-[#215B3F] text-white font-semibold shadow-xs border border-white/15"
                                                : "text-white/75 hover:bg-white/10 hover:text-white"
                                        }`}
                                    >
                                        <span className="inline-flex items-center gap-3">
                                            <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                            <span className="whitespace-nowrap">Quản trị hệ thống</span>
                                        </span>
                                        {systemMenuOpen ? (
                                            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                        ) : (
                                            <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                        )}
                                    </button>
                                    {systemMenuOpen && (
                                        <div className="mt-1 ml-4 pl-2.5 border-l border-white/15 flex lg:flex-col gap-0.5">
                                            {SYSTEM_SUBMENU.map((sub) => {
                                                const subActive = section === sub.id;
                                                const SubIcon = sub.icon;
                                                return (
                                                    <button
                                                        key={sub.id}
                                                        type="button"
                                                        onClick={() => handleSwitchSection(sub.id)}
                                                        className={`inline-flex min-h-8 shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                                                            subActive
                                                                ? "bg-white/15 text-emerald-200 font-semibold"
                                                                : "text-white/65 hover:bg-white/10 hover:text-white"
                                                        }`}
                                                    >
                                                        <SubIcon className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true" />
                                                        <span className="whitespace-nowrap">{sub.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            );
                        }
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSwitchSection(item.id)}
                                aria-current={isActive ? "page" : undefined}
                                className={`inline-flex min-h-10 shrink-0 items-center gap-3 rounded-xl px-3.5 py-2 text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                    isActive ? "bg-[#215B3F] text-white font-semibold shadow-xs border border-white/15" : "text-white/75 hover:bg-white/10 hover:text-white"
                                }`}
                            >
                                <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span className=" whitespace-nowrap">{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Right Main Content Panel */}
                <main className="min-w-0 bg-[#F4F1EA] lg:rounded-tl-2xl p-5 sm:p-7 space-y-6">
                    {error && (
                        <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
                            {error}
                        </div>
                    )}
                    {notice && (
                        <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 flex items-center justify-between">
                            <span>{notice}</span>
                            <button onClick={() => setNotice("")} className="text-xs font-bold underline cursor-pointer">
                                Đóng
                            </button>
                        </div>
                    )}

                    {/* 1. TỔNG QUAN NỀN TẢNG */}
                    {section === "overview" && (
                        <>
                            <AdminOverviewDashboard
                                overview={overview}
                                loading={loading}
                                onSync={() => { void loadProducts(search, page); void loadOverview(); }}
                                onOpenCreateProduct={() => {
                                    handleSwitchSection("products");
                                    setShowCreateProduct(true);
                                }}
                                onNavigateSection={(target) => handleSwitchSection(target)}
                            />

                            {/* 5 Core Domain Pillars of User's Project */}
                            <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h2 className="font-serif text-xl font-bold text-[#14291D]">Ngành hàng chủ lực trên hệ thống</h2>
                                        <p className="text-xs text-[#5B695E]">Nhấn vào từng ngành hàng để quản lý danh sách mặt hàng, tồn kho hoặc trình đọc sách.</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSection("products");
                                            setShowCreateProduct(true);
                                        }}
                                        className="rounded-xl bg-[#0D4A2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#093822] cursor-pointer"
                                    >
                                        + Thêm mặt hàng mới
                                    </button>
                                </div>

                                <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                                    {[
                                        {
                                            cat: "fashion",
                                            title: "Quần áo & Thời trang",
                                            desc: "Áo Hoodie, Áo thun Cotton, Túi Tote Canvas, phụ kiện mặc hàng ngày.",
                                            icon: Shirt,
                                            badge: "Size S / M / L / XL",
                                        },
                                        {
                                            cat: "stationery",
                                            title: "Văn phòng phẩm",
                                            desc: "Sổ tay chấm dot A5, bút gel 0.5mm, giấy note, bìa hồ sơ, planner.",
                                            icon: PenTool,
                                            badge: "Bán chạy",
                                        },
                                        {
                                            cat: "tools",
                                            title: "Đồ dùng & Dụng cụ",
                                            desc: "Giá đỡ đọc sách gỗ sồi, đèn bàn học chống cận, bộ thước hợp kim.",
                                            icon: Wrench,
                                            badge: "Bảo hành 1 đổi 1",
                                        },
                                        {
                                            cat: "books",
                                            title: "Đọc sách online & Xem sách",
                                            desc: "Sách in, trích đoạn đọc thử miễn phí, trình đọc E-book & kệ sách 3D.",
                                            icon: BookOpen,
                                            badge: "Tích hợp 3D & E-Reader",
                                        },
                                    ].map((item) => (
                                        <div
                                            key={item.cat}
                                            onClick={() => {
                                                if (item.cat === "books") {
                                                    handleSwitchSection("books");
                                                } else {
                                                    setCategoryFilter(item.cat);
                                                    handleSwitchSection("products");
                                                }
                                            }}
                                            className="group rounded-2xl border border-[#E2E8DD] bg-white p-4 hover:border-[#0D4A2E] hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                                        >
                                            <div>
                                                <div className="flex items-center justify-between">
                                                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EDF5EC] text-[#0D4A2E]">
                                                        <item.icon className="h-5 w-5" />
                                                    </span>
                                                    <span className="rounded-full bg-[#FBF2DC] border border-[#DFC28B] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B4812]">{item.badge}</span>
                                                </div>
                                                <h3 className="mt-3 font-bold text-sm text-[#14291D] group-hover:text-[#0D4A2E]">{item.title}</h3>
                                                <p className="mt-1 text-xs leading-5 text-[#5B695E]">{item.desc}</p>
                                            </div>
                                            <span className="mt-3 inline-block text-xs font-bold text-[#0D4A2E] group-hover:underline">Quản lý ngành hàng →</span>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* Quick Navigation Grid */}
                            <div className="grid gap-4 lg:grid-cols-2">
                                <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5">
                                    <div className="flex items-center justify-between">
                                        <h2 className="font-serif text-xl font-semibold text-[#14291D]">Trợ lý AI gợi ý vận hành</h2>
                                        <span className="rounded-full bg-[#E1F3E8] px-3 py-1 text-xs font-semibold text-[#0E5A36]">AI Native</span>
                                    </div>
                                    <div className="mt-4 space-y-3 text-xs leading-5 text-[#2C3A2F]">
                                        <div className="rounded-xl border border-[#E6ECE2] bg-white p-3.5">
                                            <p className="font-bold text-[#0D4A2E]">Tình trạng danh mục</p>
                                            <p className="mt-1 text-[#5B695E]">{overview ? `${overview.productCount} sản phẩm và ${overview.skuCount} SKU trong hệ thống.` : "Đang tải dữ liệu vận hành."}</p>
                                        </div>
                                        <div className="rounded-xl border border-[#E6ECE2] bg-white p-3.5">
                                            <p className="font-bold text-[#946624]">2. Cảnh báo tồn kho thấp ({lowStock} SKU)</p>
                                            <p className="mt-1 text-[#5B695E]">{overview ? `${lowStock} SKU còn từ 1 đến 5; ${overview.outOfStockCount} SKU đã hết hàng. Mở Kho & Tồn để xem chi tiết.` : "Đang tải cảnh báo tồn kho."}</p>
                                        </div>
                                    </div>
                                </section>

                                <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5">
                                    <h2 className="font-serif text-xl font-semibold text-[#14291D]">Cần xử lý ngay</h2>
                                    <p className="mt-1 text-xs text-[#5B695E]">Mở nhanh các phân hệ quản trị để duyệt yêu cầu.</p>
                                    <div className="mt-4 divide-y divide-[#E5E9DE]">
                                        {[
                                            { label: "Xem đơn hàng đang chờ", id: "orders" as Section, badge: `${overview?.pendingOrderCount ?? "—"} đơn`, icon: ClipboardList },
                                            { label: "Mở quản lý sách", id: "books" as Section, badge: "Mở", icon: BookOpen },
                                            { label: "Điều chỉnh tồn kho SKU sắp hết", id: "warehouses" as Section, badge: `${lowStock} SKU`, icon: Boxes },
                                            { label: "Mở hỗ trợ khách hàng", id: "support" as Section, badge: "Mở", icon: Headphones },
                                        ].map((item) => (
                                            <button
                                                key={item.id}
                                                onClick={() => handleSwitchSection(item.id)}
                                                className="flex min-h-12 w-full items-center justify-between gap-3 text-left text-sm hover:text-[#0D4A2E] cursor-pointer"
                                            >
                                                <span className="flex items-center gap-3 font-medium">
                                                    <item.icon className="h-4 w-4 text-[#946624]" />
                                                    {item.label}
                                                </span>
                                                <span className="rounded-full bg-[#FBF2DC] border border-[#DFC28B] px-2.5 py-0.5 text-xs font-semibold text-[#6B4812]">{item.badge}</span>
                                            </button>
                                        ))}
                                    </div>
                                </section>
                            </div>
                        </>
                    )}

                    {/* 2. QUẢN LÝ SẢN PHẨM ĐA NGÀNH HÀNG (SCREEN 14) */}
                    {section === "products" && (
                        <>
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5D8] bg-[#FFFDF8] p-5">
                                <div>
                                    <h2 className="font-serif text-2xl font-bold text-[#14291D]">Quản lý sản phẩm đa ngành hàng</h2>
                                    <p className="mt-1 text-sm text-[#5B695E]">Quản lý danh mục Quần áo, Văn phòng phẩm, Đồ dùng & Dụng cụ, Sách in & Sách đọc online 3D.</p>
                                </div>
                                <button
                                    onClick={() => setShowCreateProduct(!showCreateProduct)}
                                    className="min-h-11 rounded-xl bg-[#0D4A2E] px-5 text-sm font-semibold text-white hover:bg-[#093822] cursor-pointer"
                                >
                                    {showCreateProduct ? "Đóng biểu mẫu" : "+ Thêm sản phẩm mới"}
                                </button>

                                {/* Category & Publish Status Filter Tabs */}
                                <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-[#E3E9DF] pt-4 text-xs font-semibold">
                                    <div className="flex flex-wrap gap-2">
                                        {[
                                            { id: "all", label: `Tất cả (${products.length})` },
                                            { id: "fashion", label: "Quần áo" },
                                            { id: "stationery", label: "Văn phòng phẩm" },
                                            { id: "tools", label: "Đồ dùng & Dụng cụ" },
                                            { id: "books", label: "Sách & Đọc online" },
                                            { id: "gifts", label: "Quà tặng" },
                                        ].map((cat) => (
                                            <button
                                                key={cat.id}
                                                type="button"
                                                onClick={() => setCategoryFilter(cat.id)}
                                                className={`rounded-full px-3.5 py-1.5 transition-colors cursor-pointer ${
                                                    categoryFilter === cat.id ? "bg-[#0D4A2E] text-white" : "bg-[#EEF2EB] text-[#3E4E42] hover:bg-[#DCE5D8]"
                                                }`}
                                            >
                                                {cat.label}
                                            </button>
                                        ))}
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {(
                                            [
                                                { id: "all", label: "Mọi trạng thái" },
                                                { id: "published", label: `Đã đăng (${products.filter((p) => p.isPublished).length})` },
                                                { id: "hidden", label: `Đã ẩn / Bản nháp (${products.filter((p) => !p.isPublished).length})` },
                                            ] as const
                                        ).map((st) => (
                                            <button
                                                key={st.id}
                                                type="button"
                                                onClick={() => setProductStatusFilter(st.id)}
                                                className={`rounded-full px-3 py-1.5 transition-colors cursor-pointer border ${
                                                    productStatusFilter === st.id
                                                        ? "bg-[#946624] border-[#946624] text-white"
                                                        : "bg-white border-[#D4DDD0] text-[#4A5A4E] hover:bg-[#F5F7F2]"
                                                }`}
                                            >
                                                {st.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    setPage(1);
                                    void loadProducts(search, 1);
                                }}
                                className="flex flex-wrap gap-2"
                            >
                                <input
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    maxLength={100}
                                    placeholder="Tìm theo tên quần áo, văn phòng phẩm, dụng cụ, sách hoặc mã SKU..."
                                    className="min-h-11 min-w-[220px] flex-1 rounded-xl border border-[#D4DDD0] bg-white px-4 text-sm outline-none focus:border-[#0D4A2E]"
                                />
                                <button className="min-h-11 rounded-xl bg-[#0D4A2E] px-5 text-sm font-semibold text-white hover:bg-[#093822] cursor-pointer">Tìm kiếm</button>
                            </form>

                            {showCreateProduct && (
                                <div className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 sm:p-6 shadow-md">
                                    <h2 className="text-lg font-bold text-[#14291D]">Thêm sản phẩm mới lên sàn</h2>
                                    <p className="mt-1 text-xs text-[#5B695E]">Hỗ trợ đầy đủ các ngành: Quần áo (size/màu), Văn phòng phẩm, Đồ dùng & Dụng cụ, Sách & Mô hình 3D.</p>
                                    <form onSubmit={createProduct} className="mt-4 grid gap-4 sm:grid-cols-2">
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Tên sản phẩm *
                                            <input
                                                required
                                                maxLength={200}
                                                value={newProduct.name}
                                                onChange={(event) => setNewProduct({ ...newProduct, name: event.target.value })}
                                                placeholder="VD: Áo Khoác Cardigan Len Học Đường / Bút Máy..."
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal"
                                            />
                                        </label>
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Danh mục ngành hàng *
                                            <select
                                                required
                                                value={newProduct.category}
                                                onChange={(event) => setNewProduct({ ...newProduct, category: event.target.value as NonNullable<Product["category"]> })}
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal"
                                            >
                                                <option value="fashion">Quần áo & Thời trang</option>
                                                <option value="stationery">Văn phòng phẩm</option>
                                                <option value="tools">Đồ dùng & Dụng cụ học tập / làm việc</option>
                                                <option value="books">Sách in & Đọc sách online</option>
                                                <option value="gifts">Quà tặng</option>
                                            </select>
                                        </label>
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Người bán *
                                            <select value={newProduct.sellerId} onChange={(event) => setNewProduct({ ...newProduct, sellerId: event.target.value })} className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal">
                                                <option value="">Net108Khai</option>
                                                {sellers.filter((seller) => seller.isActive && seller.name !== "Net108Khai").map((seller) => <option key={seller.id} value={seller.id}>{seller.name}</option>)}
                                            </select>
                                        </label>
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Mã SKU *
                                            <input
                                                required
                                                maxLength={80}
                                                value={newProduct.sku}
                                                onChange={(event) => setNewProduct({ ...newProduct, sku: event.target.value })}
                                                placeholder="VD: FS-205-L hoặc ST-301"
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal"
                                            />
                                        </label>
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Tên biến thể (Size / Màu / Phiên bản) *
                                            <input
                                                required
                                                maxLength={150}
                                                value={newProduct.variantName}
                                                onChange={(event) => setNewProduct({ ...newProduct, variantName: event.target.value })}
                                                placeholder="VD: Size L · Màu Xanh Rêu (hoặc Bìa cứng)"
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal"
                                            />
                                        </label>
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Giá bán (VNĐ) *
                                            <input
                                                required
                                                type="number"
                                                min="1000"
                                                step="1000"
                                                value={newProduct.priceVnd}
                                                onChange={(event) => setNewProduct({ ...newProduct, priceVnd: event.target.value })}
                                                placeholder="VD: 249000"
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal"
                                            />
                                        </label>
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Tồn kho ban đầu *
                                            <input
                                                required
                                                type="number"
                                                min="0"
                                                step="1"
                                                value={newProduct.stock}
                                                onChange={(event) => setNewProduct({ ...newProduct, stock: event.target.value })}
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal"
                                            />
                                        </label>
                                        <div className="sm:col-span-2">
                                            <ProductMediaFields key="new-product-media" imageUrl={newProduct.imageUrl} model3dUrl={newProduct.model3dUrl}
                                                onImageChange={url => setNewProduct(previous => ({ ...previous, imageUrl: url }))}
                                                onModelChange={url => setNewProduct(previous => ({ ...previous, model3dUrl: url }))}
                                                onBusyChange={setMediaBusy} />
                                        </div>
                                        <label className="grid gap-1 text-xs font-semibold sm:col-span-2">
                                            Mô tả chi tiết sản phẩm *
                                            <textarea
                                                required
                                                maxLength={4000}
                                                rows={3}
                                                value={newProduct.description}
                                                onChange={(event) => setNewProduct({ ...newProduct, description: event.target.value })}
                                                placeholder="Mô tả chất liệu quần áo, thông số văn phòng phẩm, công năng dụng cụ hoặc tóm tắt nội dung sách..."
                                                className="rounded-xl border border-[#D4DDD0] bg-white p-3 text-sm font-normal"
                                            />
                                        </label>
                                        <div className="sm:col-span-2 flex gap-2.5">
                                            <button
                                                disabled={busyId === "create" || mediaBusy}
                                                className="min-h-10 rounded-xl bg-[#0D4A2E] px-5 text-xs font-semibold text-white hover:bg-[#093822] disabled:opacity-50 cursor-pointer"
                                            >
                                                {busyId === "create" ? "Đang lưu…" : "Lưu & Xuất bản sản phẩm"}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setShowCreateProduct(false)}
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] px-4 text-xs font-semibold cursor-pointer"
                                            >
                                                Hủy
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            )}

                            {editingProduct && (
                                <form onSubmit={updateProduct} className="rounded-2xl border border-[#0D4A2E]/30 bg-[#FFFDF9] p-5 sm:p-6 shadow-md">
                                    <h2 className="text-lg font-bold text-[#14291D]">Chỉnh sửa thông tin sản phẩm</h2>
                                    <div className="mt-4 grid gap-3">
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Tên sản phẩm
                                            <input
                                                required
                                                maxLength={200}
                                                value={editingProduct.name}
                                                onChange={(event) => setEditingProduct({ ...editingProduct, name: event.target.value })}
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal"
                                            />
                                        </label>
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Danh mục ngành hàng
                                            <select
                                                value={editingProduct.category ?? "books"}
                                                onChange={(event) => setEditingProduct({ ...editingProduct, category: event.target.value as Product["category"] })}
                                                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3 text-sm font-normal"
                                            >
                                                <option value="fashion">Quần áo & Thời trang</option>
                                                <option value="stationery">Văn phòng phẩm</option>
                                                <option value="tools">Đồ dùng & Dụng cụ</option>
                                                <option value="books">Sách & Đọc online</option>
                                                <option value="gifts">Quà tặng</option>
                                            </select>
                                        </label>
                                        <label className="grid gap-1 text-xs font-semibold">
                                            Mô tả
                                            <textarea
                                                required
                                                maxLength={4000}
                                                rows={3}
                                                value={editingProduct.description}
                                                onChange={(event) => setEditingProduct({ ...editingProduct, description: event.target.value })}
                                                className="rounded-xl border border-[#D4DDD0] bg-white p-3 text-sm font-normal"
                                            />
                                        </label>
                                    </div>
                                    <div className="mt-4">
                                        <ProductMediaFields key={editingProduct.id} imageUrl={editingProduct.imageUrl} model3dUrl={editingProduct.model3dUrl}
                                            onImageChange={url => setEditingProduct(previous => previous ? { ...previous, imageUrl: url } : null)}
                                            onModelChange={url => setEditingProduct(previous => previous ? { ...previous, model3dUrl: url } : null)}
                                            onBusyChange={setMediaBusy} />
                                    </div>
                                    <div className="mt-4 flex gap-2">
                                        <button disabled={busyId === editingProduct.id || mediaBusy} className="min-h-10 rounded-xl bg-[#0D4A2E] px-5 text-xs font-semibold text-white cursor-pointer">
                                            Lưu thay đổi
                                        </button>
                                        <button type="button" onClick={() => setEditingProduct(null)} className="min-h-10 rounded-xl border border-[#D4DDD0] px-4 text-xs font-medium cursor-pointer">
                                            Hủy
                                        </button>
                                    </div>
                                </form>
                            )}

                            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
                                <div className="overflow-x-auto rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] shadow-2xs">
                                    <div className="border-b border-[#E6ECE2] p-5 flex items-center justify-between">
                                        <div>
                                            <h2 className="font-bold text-[#14291D]">Danh sách sản phẩm ({filteredProducts.length})</h2>
                                            <p className="text-xs text-[#5B695E]">Chọn một mặt hàng để xem biến thể SKU, tồn kho và chỉnh sửa.</p>
                                        </div>
                                    </div>
                                    {filteredProducts.length ? (
                                        <table className="w-full min-w-[640px] text-left text-sm">
                                            <thead className="bg-[#F5F7F2] text-xs font-semibold text-[#5E6D60]">
                                                <tr>
                                                    <th className="px-5 py-3">Sản phẩm</th>
                                                    <th className="px-3 py-3">Ngành hàng</th>
                                                    <th className="px-3 py-3">SKU</th>
                                                    <th className="px-3 py-3">Giá từ</th>
                                                    <th className="px-5 py-3 text-right">Thao tác</th>
                                                </tr>
                                            </thead>
                                             <tbody className="divide-y divide-[#EEF2EB]">
                                                 {filteredProducts
                                                     .slice((productPage - 1) * PRODUCT_PAGE_SIZE, productPage * PRODUCT_PAGE_SIZE)
                                                     .map((product) => (
                                                    <tr
                                                        key={product.id}
                                                        onClick={() => setSelectedProductId(product.id)}
                                                        className={`cursor-pointer transition-colors ${selectedProduct?.id === product.id ? "bg-[#EDF5EC]" : "hover:bg-[#F7FAF5]"}`}
                                                    >
                                                        <td className="px-5 py-3.5 font-bold text-[#14291D]">{product.name}</td>
                                                        <td className="px-3 py-3.5">
                                                            <span className="rounded-full bg-[#FBF2DC] border border-[#DFC28B] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B4812]">
                                                                {product.category ? CATEGORY_LABELS[product.category] : "Đa ngành"}
                                                            </span>
                                                        </td>
                                                        <td className="px-3 py-3.5 font-mono text-xs text-[#49584C]">{product.variants.map((v) => v.sku).join(", ")}</td>
                                                        <td className="px-3 py-3.5 font-bold tabular-nums text-[#0D4A2E]">
                                                            {product.variants.length ? formatVnd(Math.min(...product.variants.map((v) => v.priceVnd))) : "—"}
                                                        </td>
                                                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedProductId(product.id);
                                                                    setEditingProduct({
                                                                        id: product.id,
                                                                        name: product.name,
                                                                        description: product.description,
                                                                        category: product.category,
                                                                        imageUrl: product.imageUrl ?? "",
                                                                        model3dUrl: product.model3dUrl ?? "",
                                                                    });
                                                                }}
                                                                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0D4A2E] hover:bg-[#E1F3E8] cursor-pointer"
                                                            >
                                                                Sửa
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    void removeOrHideProduct(product);
                                                                }}
                                                                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-50 cursor-pointer"
                                                            >
                                                                Ẩn
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setDeleteProductTarget(product);
                                                                }}
                                                                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                                                            >
                                                                Xóa
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    ) : (
                                        <p className="p-6 text-sm text-[#5B695E]">Không tìm thấy sản phẩm phù hợp với bộ lọc.</p>
                                    )}
                                    {filteredProducts.length > PRODUCT_PAGE_SIZE && (() => {
                                        const totalPages = Math.ceil(filteredProducts.length / PRODUCT_PAGE_SIZE);
                                        const safePage = Math.min(productPage, totalPages);
                                        const pages: (number | "...")[] = [];
                                        if (totalPages <= 7) {
                                            for (let i = 1; i <= totalPages; i++) pages.push(i);
                                        } else if (safePage <= 4) {
                                            pages.push(1, 2, 3, 4, 5, "...", totalPages);
                                        } else if (safePage >= totalPages - 3) {
                                            pages.push(1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
                                        } else {
                                            pages.push(1, "...", safePage - 1, safePage, safePage + 1, "...", totalPages);
                                        }
                                        return (
                                            <div className="px-5 py-3 border-t border-[#E6ECE2] bg-[#FAF8F3] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                                                <span className="text-[#5B695E]">
                                                    Hiển thị {(safePage - 1) * PRODUCT_PAGE_SIZE + 1}–{Math.min(safePage * PRODUCT_PAGE_SIZE, filteredProducts.length)} / {filteredProducts.length} sản phẩm
                                                </span>
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <div className="flex items-center gap-1.5 mr-2">
                                                        <span className="text-[#5B695E]">Đến trang</span>
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            max={totalPages}
                                                            value={safePage}
                                                            onChange={(e) => {
                                                                const val = parseInt(e.target.value, 10);
                                                                if (!Number.isNaN(val)) {
                                                                    setProductPage(Math.min(totalPages, Math.max(1, val)));
                                                                }
                                                            }}
                                                            aria-label="Nhập số trang sản phẩm"
                                                            className="w-12 h-7 rounded-lg border border-[#D4DDD0] bg-white px-1.5 text-center text-xs font-bold text-[#14291D] outline-none focus:border-[#0D4A2E]"
                                                        />
                                                    </div>
                                                    <button
                                                        type="button"
                                                        disabled={safePage <= 1}
                                                        onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                                                        className="w-7 h-7 rounded-full font-semibold text-[#14291D] hover:bg-[#E5ECE2] disabled:opacity-35 cursor-pointer"
                                                    >
                                                        ‹
                                                    </button>
                                                    {pages.map((p, idx) =>
                                                        p === "..." ? (
                                                            <span key={`p-dots-${idx}`} className="px-1 text-[#6B7A70] select-none">
                                                                …
                                                            </span>
                                                        ) : (
                                                            <button
                                                                key={p}
                                                                type="button"
                                                                onClick={() => setProductPage(p)}
                                                                className={`min-w-[28px] h-7 rounded-full px-2 font-bold transition-colors cursor-pointer ${
                                                                    safePage === p
                                                                        ? "bg-[#0D4A2E] text-white"
                                                                        : "text-[#14291D] hover:bg-[#E5ECE2]"
                                                                }`}
                                                            >
                                                                {p}
                                                            </button>
                                                        )
                                                    )}
                                                    <button
                                                        type="button"
                                                        disabled={safePage >= totalPages}
                                                        onClick={() => setProductPage((p) => Math.min(totalPages, p + 1))}
                                                        className="w-7 h-7 rounded-full font-semibold text-[#14291D] hover:bg-[#E5ECE2] disabled:opacity-35 cursor-pointer"
                                                    >
                                                        ›
                                                    </button>
                                                </div>
                                                <span className="hidden sm:inline-block w-24" />
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* Right Product Inspector */}
                                <aside className="rounded-2xl border border-[#DCE5D8] bg-[#FFFDF8] p-5 self-start shadow-2xs">
                                    <h3 className="font-serif text-xl font-bold text-[#14291D]">Chi tiết sản phẩm</h3>
                                    {selectedProduct ? (
                                        <>
                                            <p className="mt-4 font-bold text-[#14291D]">{selectedProduct.name}</p>
                                            <div className="mt-2 flex flex-wrap gap-2">
                                                <span className="inline-block rounded-full bg-[#E1F3E8] border border-[#B8E2C8] px-3 py-0.5 text-xs font-semibold text-[#0E5A36]">{selectedProduct.isPublished ? "Đã đăng" : "Bản nháp"}</span>
                                                {selectedProduct.category && (
                                                    <span className="inline-block rounded-full bg-[#FBF2DC] border border-[#DFC28B] px-3 py-0.5 text-xs font-semibold text-[#6B4812]">
                                                        {CATEGORY_LABELS[selectedProduct.category]}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-3 text-xs leading-5 text-[#49584C]">{selectedProduct.description}</p>
                                            <div className="mt-4 border-t border-[#E1E9DF] pt-3">
                                                <p className="text-xs font-bold text-[#14291D] mb-2">Biến thể & Tồn kho ({selectedProduct.variants.length})</p>
                                                <div className="divide-y divide-[#EEF2EB]">
                                                    {selectedProduct.variants.map((variant) => (
                                                        <div key={variant.id} className="flex justify-between gap-2 py-2.5 text-xs">
                                                            <div>
                                                                <p className="font-semibold text-[#18281D]">{variant.name}</p>
                                                                <p className="font-mono text-[11px] text-[#617064]">
                                                                    {variant.sku} · {formatVnd(variant.priceVnd)}
                                                                </p>
                                                            </div>
                                                            <strong className="text-[#0D4A2E] shrink-0 self-center">{variant.stock} còn</strong>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="mt-4 space-y-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setEditingProduct({
                                                            id: selectedProduct.id,
                                                            name: selectedProduct.name,
                                                            description: selectedProduct.description,
                                                            category: selectedProduct.category,
                                                            imageUrl: selectedProduct.imageUrl ?? "",
                                                            model3dUrl: selectedProduct.model3dUrl ?? "",
                                                        })
                                                    }
                                                    className="min-h-10 w-full rounded-xl border border-[#0D4A2E] text-xs font-semibold text-[#0D4A2E] hover:bg-[#EDF5EC] cursor-pointer"
                                                >
                                                    Chỉnh sửa thông tin
                                                </button>
                                                {selectedProduct.category === "books" && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSwitchSection("books")}
                                                        className="min-h-10 w-full rounded-xl bg-[#0D4A2E] text-xs font-semibold text-white hover:bg-[#093822] cursor-pointer"
                                                    >
                                                        Quản lý Đọc sách online & 3D
                                                    </button>
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <p className="mt-4 text-sm text-[#677769]">Chọn một sản phẩm để xem chi tiết.</p>
                                    )}
                                </aside>
                            </div>
                        </>
                    )}

                    {/* 3. KHO & TỒN */}
                    {section === "stock" && <AdminStockView />}

                    {/* 3B. NGHIỆP VỤ KHO CHUYÊN SÂU (TỪ LOCALHOST:5185) */}
                    {WAREHOUSE_OP_TABS.includes(section as WarehouseOpTab) && (
                        <AdminWarehouseOpsView
                            activeTab={section as WarehouseOpTab}
                        />
                    )}

                    {/* 3C. QUẢN TRỊ HỆ THỐNG CHUYÊN SÂU (TỪ LOCALHOST:5185) */}
                    {SYSTEM_OP_TABS.includes(section as SystemOpTab) && (
                        <AdminSystemOpsView
                            activeTab={section as SystemOpTab}
                            products={products}
                        />
                    )}

                    {/* 4. CÁC PHÂN HỆ CHUYÊN SÂU KHÁC */}
                    {section !== "overview" &&
                        section !== "products" &&
                        section !== "stock" &&
                        !WAREHOUSE_OP_TABS.includes(section as WarehouseOpTab) &&
                        !SYSTEM_OP_TABS.includes(section as SystemOpTab) && (
                            <AdminModulePreview section={section as PendingSection} />
                        )}
                </main>
            </div>

            {deleteProductTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
                        <h3 className="text-base font-bold text-slate-900">Xác nhận xóa mềm sản phẩm</h3>
                        <p className="mt-2 text-sm text-slate-600">
                            Sản phẩm "{deleteProductTarget.name}" sẽ bị xóa mềm khỏi danh mục và không thể xuất bản lại. Lịch sử đơn hàng cũ vẫn được giữ nguyên.
                        </p>
                        <div className="mt-5 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setDeleteProductTarget(null)}
                                className="min-h-[40px] rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                                Hủy
                            </button>
                            <button
                                type="button"
                                disabled={busyId !== ""}
                                onClick={() => void confirmDeleteProduct()}
                                className="min-h-[40px] rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                                {busyId ? "Đang xóa..." : "Xác nhận xóa"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
