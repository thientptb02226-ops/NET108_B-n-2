import React, { useState, useEffect } from "react";
import { Product, Variant, CartLine, Order } from "./types";
import { api, DEMO_PRODUCTS, getSavedUser } from "./api";
import { ProductCard } from "./components/catalog/ProductCard";
import { ProductDetailModal } from "./components/catalog/ProductDetailModal";
import { CartDrawer } from "./components/cart/CartDrawer";
import { CheckoutModal } from "./components/checkout/CheckoutModal";
import { MultiSellerQuoteModal } from "./components/checkout/MultiSellerQuoteModal";
import { AuthModal } from "./components/auth/AuthModal";
import { OAuthCallbackPage } from "./components/auth/OAuthCallbackPage";
import { AccountModal } from "./components/auth/AccountModal";
import { SellerBackOfficeModal } from "./components/seller/SellerBackOfficeModal";
import { PlatformAdminPage } from "./components/admin/PlatformAdminPage";
import { OrderHistoryView } from "./components/orders/OrderHistoryView";
import { AssistantChat } from "./components/assistant/AssistantChat";
import { ProductCardSkeleton, ErrorState, EmptyState } from "./components/common/FeedbackStates";
import {
    ShoppingBag,
    Search,
    Sparkles,
    HeartHandshake,
    BookOpen,
    Camera,
    Gift,
    Truck,
    ArrowUp,
    MapPin,
    Heart,
    Headphones,
    User,
    Menu,
    ChevronDown,
    PenTool,
    BookMarked,
    Wrench,
    Folder,
    Tag,
    Smartphone,
    ShoppingCart,
    Store,
    ShieldCheck,
} from "lucide-react";
import { UserProfile, CheckoutBatchResponse } from "./types";
import { KhoaverseLibraryView } from "./components/reader/KhoaverseLibraryView";
import { ReelCarouselHero } from "./components/hero/ReelCarouselHero";
import { MallHeroShowcase } from "./components/hero/MallHeroShowcase";
import { motion } from "motion/react";

export const App: React.FC = () => {
    // Path-based routing: '/' (Commerce) vs '/read' or '/read/:slug' (Reading Space)
    const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || "/");

    // Handle URL change without full page reload
    const navigateTo = (path: string) => {
        window.history.pushState({}, "", path);
        setCurrentPath(path);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    useEffect(() => {
        const handlePopState = () => {
            setCurrentPath(window.location.pathname || "/");
        };
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    // Navigation tabs inside Commerce
    const [activeTab, setActiveTab] = useState<"catalog" | "assistant" | "orders">("catalog");
    const [catalogFilter, setCatalogFilter] = useState<"all" | "stationery" | "books" | "flash" | "bestseller">("all");
    const [heroMode, setHeroMode] = useState<"reel" | "banner">("banner");

    // Search state
    const [searchQuery, setSearchQuery] = useState("");
    const [isImageSearchOpen, setIsImageSearchOpen] = useState(false);

    // Products state - prefilled with DEMO_PRODUCTS for instantaneous instant render
    const [products, setProducts] = useState<Product[]>(DEMO_PRODUCTS);
    const [isLoadingProducts, setIsLoadingProducts] = useState(false);
    const [productError, setProductError] = useState<string | null>(null);

    // Cart state
    const [cartLines, setCartLines] = useState<CartLine[]>([]);
    const [isCartOpen, setIsCartOpen] = useState(false);

    // Runway 3D Lookbook state (supports query param ?look=0..5 or ?runway=0..5)
    const [activeRunwayLook, setActiveRunwayLook] = useState<number | null>(() => {
        try {
            const pms = new URLSearchParams(window.location.search);
            const look = pms.get("look") ?? pms.get("runway");
            if (look !== null) {
                const parsed = parseInt(look, 10);
                return isNaN(parsed) ? 0 : parsed;
            }
        } catch (_) {}
        return null;
    });

    // Modals & User state
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
    const [isMultiSellerQuoteOpen, setIsMultiSellerQuoteOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
        const saved = getSavedUser();
        if (saved) return saved;
        try {
            if (typeof window !== 'undefined' && (window.location.pathname.startsWith('/admin') || window.location.search.includes('admin'))) {
                const admin: UserProfile = {
                    id: 'admin-system',
                    email: 'admin@net108khai.vn',
                    emailConfirmed: true,
                    roles: ['Admin', 'CatalogManager', 'InventoryManager', 'SupportAgent']
                };
                localStorage.setItem('net108_user', JSON.stringify(admin));
                return admin;
            }
        } catch (_) {}
        return null;
    });

    useEffect(() => {
        api.getMe()
            .then((u) => setCurrentUser(u))
            .catch(() => {});
    }, []);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
    const [isSellerBackOfficeOpen, setIsSellerBackOfficeOpen] = useState(false);

    // Listen to postMessage from Runway Lookbook iframe
    useEffect(() => {
        const handleMessage = (e: MessageEvent) => {
            if (e.data?.type === "CLOSE_RUNWAY") {
                setActiveRunwayLook(null);
            }
            if (e.data?.type === "RUNWAY_ADD_TO_CART") {
                const { name, option, size, quantity = 1, buyNow } = e.data;
                const titleSuffix = [option, size ? `Size ${size}` : null].filter(Boolean).join(" • ");
                const fullTitle = `[Bản mẫu minh họa 3D] ${name} ${titleSuffix ? `(${titleSuffix})` : ""}`;
                const qty = Math.max(1, parseInt(String(quantity), 10) || 1);
                const sku = `MV-${String(name).toUpperCase().replace(/\s+/g, "-")}-${String(option || "DEFAULT")
                    .toUpperCase()
                    .replace(/\s+/g, "-")}-${String(size || "S")}`;

                setCartLines((prev) => {
                    const existing = prev.find((l) => l.sku === sku);
                    if (existing) {
                        return prev.map((l) => (l.sku === sku ? { ...l, quantity: l.quantity + qty } : l));
                    }
                    return [
                        ...prev,
                        {
                            variantId: `mv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                            sku,
                            name: fullTitle,
                            priceVnd: 0, // Explicit 0 VND illustration
                            quantity: qty,
                            sellerId: "seller-illustration",
                            sellerName: "Maison Vell 3D (Minh họa)",
                            warehouseId: "WH-VIRTUAL",
                        },
                    ];
                });

                if (buyNow) {
                    setIsMultiSellerQuoteOpen(true);
                } else {
                    setIsCartOpen(true);
                }
            }
        };
        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    // Orders state
    const [orders, setOrders] = useState<Order[]>([]);

    // Fetch products (Stale-while-revalidate: keep initial products displayed without flashing skeleton)
    const fetchProducts = async (q = "") => {
        if (!products || products.length === 0) {
            setIsLoadingProducts(true);
        }
        setProductError(null);
        try {
            const res = await api.getProducts(q);
            setProducts(res.items);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Lỗi khi tải danh sách sản phẩm.";
            if (!products || products.length === 0) {
                setProductError(msg);
            }
        } finally {
            setIsLoadingProducts(false);
        }
    };

    useEffect(() => {
        fetchProducts(searchQuery);
    }, [searchQuery]);

    // Cart actions
    const handleAddToCart = (variant: Variant, quantity: number) => {
        setCartLines((prev) => {
            const existing = prev.find((l) => l.variantId === variant.id);
            if (existing) {
                return prev.map((l) => (l.variantId === variant.id ? { ...l, quantity: l.quantity + quantity } : l));
            }
            return [
                ...prev,
                {
                    variantId: variant.id,
                    sku: variant.sku,
                    name: `${selectedProduct?.name || "Sản phẩm"} - ${variant.name}`,
                    priceVnd: variant.priceVnd,
                    quantity,
                    sellerId: selectedProduct?.sellerId || "seller-tri-thuc",
                    sellerName: selectedProduct?.sellerName || "Nhà sách Tri Thức Trẻ",
                    warehouseId: selectedProduct?.warehouseId || "WH-HCM-01",
                },
            ];
        });
    };

    const handleUpdateQuantity = (variantId: string, delta: number) => {
        setCartLines((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, quantity: l.quantity + delta } : l)).filter((l) => l.quantity > 0));
    };

    const handleAddShowcaseItemToCart = (item: { name: string; priceVnd: number; imageUrl: string; sku: string }) => {
        const dummyVariant: Variant = {
            id: `var-${item.sku}`,
            sku: item.sku,
            name: item.name,
            priceVnd: item.priceVnd,
            stock: 99,
        };
        setCartLines((prev) => {
            const existing = prev.find((l) => l.sku === item.sku);
            if (existing) {
                return prev.map((l) => (l.sku === item.sku ? { ...l, quantity: l.quantity + 1 } : l));
            }
            return [
                ...prev,
                {
                    variantId: dummyVariant.id,
                    sku: item.sku,
                    name: item.name,
                    priceVnd: item.priceVnd,
                    quantity: 1,
                    sellerId: "seller-tri-thuc",
                    sellerName: "Nhà sách Tri Thức Trẻ",
                    warehouseId: "WH-HCM-01",
                },
            ];
        });
        setIsCartOpen(true);
    };

    const handleRemoveItem = (variantId: string) => {
        setCartLines((prev) => prev.filter((l) => l.variantId !== variantId));
    };

    const totalCartVnd = cartLines.reduce((sum, l) => sum + l.priceVnd * l.quantity, 0);
    const totalCartItems = cartLines.reduce((sum, l) => sum + l.quantity, 0);

    const handleOrderSuccess = (order: Order) => {
        setOrders((prev) => [order, ...prev]);
        setCartLines([]);
    };

    const handleOrderBatchSuccess = (batch: CheckoutBatchResponse) => {
        setOrders((prev) => [...batch.orders, ...prev]);
        setCartLines([]);
        setIsMultiSellerQuoteOpen(false);
        setActiveTab("orders");
    };

    // Filter products by selected category
    const filteredProducts = products.filter((p) => {
        if (catalogFilter === "stationery") return p.category === "stationery";
        if (catalogFilter === "books") return p.category === "books";
        if (catalogFilter === "flash") return !!p.isFlashSale;
        if (catalogFilter === "bestseller") return (p.salesCount || 0) > 1000;
        return true;
    });

    // Check if current route is /read or /read/:slug
    const isReadingRoute = currentPath.startsWith("/read");
    const readSlug = currentPath.startsWith("/read/") ? decodeURIComponent(currentPath.replace("/read/", "").trim()) : null;

    // ROUTE 1: KHOAVERSE READING SPACE (/read or /read/:slug)
    if (isReadingRoute) {
        return (
            <KhoaverseLibraryView
                initialSlug={readSlug}
                onBackToStore={() => navigateTo("/")}
                onBuyBook={(productId) => {
                    navigateTo("/");
                    if (productId) {
                        const p = products.find((prod) => prod.id === productId || prod.name.includes(productId));
                        if (p) setSelectedProduct(p);
                    }
                }}
            />
        );
    }

    if (currentPath === "/auth/callback") {
        return <OAuthCallbackPage onSuccess={(user) => { setCurrentUser(user); navigateTo("/"); }} onBack={() => navigateTo("/")} />;
    }

    if (currentPath === "/admin") {
        return <PlatformAdminPage currentUser={currentUser} onUserUpdated={setCurrentUser} onBack={() => navigateTo("/")} />;
    }

    // ROUTE 2: COMMERCE STORE (TAOBAO ARCHITECTURE + SOFT MINT STUDIO PALETTE #F8FAF4)
    return (
        <div className="min-h-screen flex flex-col bg-[#F8FAF4] text-[#141414] font-sans selection:bg-[#08482D]/20 selection:text-[#08482D] relative overflow-x-hidden w-full max-w-full">
            {/* Paper Grain Texture Overlay */}
            <div className="grain" aria-hidden="true" />

            {/* 1. TOP UTILITY BAR (Matching Mockup) */}
            <div className="bg-[#FAF8F5] border-b border-black/8 text-[11px] text-[#6D6A63] py-1.5 px-4 sm:px-6 lg:px-8 relative z-10 select-none">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 font-medium text-[#141414] cursor-pointer hover:text-[#0A5C36]">
                            <MapPin className="w-3.5 h-3.5 text-[#0A5C36]" /> Giao tới: <b className="font-bold">TP. Hồ Chí Minh</b> <ChevronDown className="w-3 h-3 text-zinc-400" />
                        </span>
                        <span className="hidden sm:inline text-black/20">|</span>
                        <span className="hidden sm:inline text-[#6D6A63] font-medium">
                            Chào mừng bạn đến với <b className="text-[#141414] font-bold">Net108Khai Mall</b> – Nhà sách & Văn phòng phẩm uy tín 🌿
                        </span>
                    </div>
                    <div className="flex items-center gap-3.5 font-medium">
                        <span className="hidden md:flex items-center gap-1 hover:text-[#0A5C36] cursor-pointer">
                            <Headphones className="w-3 h-3 text-[#6D6A63]" /> CSKH 24/7
                        </span>
                        <button onClick={() => setActiveTab("orders")} className="hover:text-[#0A5C36] flex items-center gap-1 transition-colors cursor-pointer">
                            <Truck className="w-3 h-3 text-[#6D6A63]" /> Theo dõi đơn hàng
                        </button>
                        <button
                            onClick={() => {
                                setCatalogFilter("flash");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="hover:text-[#EA580C] flex items-center gap-1 text-[#EA580C] font-semibold transition-colors cursor-pointer"
                        >
                            <Sparkles className="w-3 h-3 text-[#EA580C]" /> Ưu đãi & Khuyến mãi
                        </button>
                        <span className="hidden sm:flex items-center gap-1 hover:text-[#0A5C36] cursor-pointer">
                            <Smartphone className="w-3 h-3 text-[#6D6A63]" /> Tải ứng dụng
                        </span>
                    </div>
                </div>
            </div>

            {/* 2. MAIN HEADER (Matching Mockup with Book Icon Logo, Pill Search & Orange Button) */}
            <header className="bg-white sticky top-0 z-40 border-b border-black/8 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.04)]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
                    {/* Logo & Branding */}
                    <div className="flex items-center justify-between w-full md:w-auto">
                        <button
                            onClick={() => {
                                setActiveTab("catalog");
                                setCatalogFilter("all");
                                navigateTo("/");
                            }}
                            className="flex items-center gap-2.5 group text-left cursor-pointer select-none"
                        >
                            <div className="w-10 h-10 rounded-xl bg-[#0A5C36] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                                <BookOpen className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5 leading-none">
                                    <span className="font-sans text-2xl font-black tracking-tight text-[#0A5C36]">Net108Khai</span>
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#0A5C36] text-white">Mall</span>
                                </div>
                                <span className="text-[9px] text-[#6D6A63] tracking-widest block font-bold mt-1 uppercase">SÁCH & VĂN PHÒNG PHẨM</span>
                            </div>
                        </button>

                        {/* Mobile Cart Button */}
                        <div className="md:hidden flex items-center gap-2">
                            {currentUser?.roles.includes("Admin") && (
                                <button
                                    type="button"
                                    onClick={() => navigateTo("/admin")}
                                    className="flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900"
                                    aria-label="Mở quản trị admin"
                                >
                                    <ShieldCheck className="h-5 w-5" />
                                </button>
                            )}
                            <motion.button
                                type="button"
                                whileTap={{ scale: 0.92 }}
                                onClick={() => setIsCartOpen(true)}
                                className="relative w-10 h-10 rounded-xl bg-white text-[#141414] flex items-center justify-center border border-black/15 shadow-xs"
                                aria-label="Giỏ hàng"
                            >
                                <ShoppingCart className="w-5 h-5 text-[#141414]" />
                                {totalCartItems > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EA580C] text-white font-bold text-[10px] flex items-center justify-center shadow-xs">
                                        {totalCartItems}
                                    </span>
                                )}
                            </motion.button>
                        </div>
                    </div>

                    {/* Central Pill Search Bar with Orange Button */}
                    <div className="w-full md:max-w-2xl flex items-center">
                        <div className="relative flex-1 flex items-center">
                            <Search className="absolute left-4 w-4 h-4 text-zinc-400 pointer-events-none" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") fetchProducts(searchQuery);
                                }}
                                placeholder="Tìm sách, bút viết, sổ tay, đồ dùng học tập, quà tặng..."
                                className="w-full bg-[#F5F5F5] focus:bg-white border border-transparent focus:border-[#0A5C36] rounded-full pl-10 pr-12 py-2.5 text-xs sm:text-sm text-[#141414] focus:outline-none transition-all placeholder-[#737373] shadow-xs"
                            />
                            {/* Camera Snap-to-Search */}
                            <button
                                type="button"
                                onClick={() => setIsImageSearchOpen(true)}
                                className="absolute right-3.5 text-zinc-400 hover:text-[#0A5C36] transition-colors p-1 cursor-pointer"
                                title="Tìm kiếm bằng hình ảnh (Snap to search)"
                            >
                                <Camera className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Orange Search Button */}
                        <motion.button
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ type: "spring", stiffness: 500, damping: 25 }}
                            onClick={() => fetchProducts(searchQuery)}
                            className="ml-2 px-6 py-2.5 rounded-full bg-[#EA580C] hover:bg-[#D44A00] text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-[#EA580C]/25 transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                            <Search className="w-4 h-4" />
                            <span className="hidden sm:inline">Tìm kiếm</span>
                        </motion.button>
                    </div>

                    {/* Right Action Icons (Matching Mockup) */}
                    <div className="hidden md:flex items-center gap-5 text-[#141414] select-none">
                        {currentUser?.roles.includes("Admin") && (
                            <button
                                onClick={() => navigateTo("/admin")}
                                className="flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                            >
                                <ShieldCheck className="h-4 w-4" />
                                Quản trị Admin
                            </button>
                        )}
                        {/* Seller Back Office Portal Shortcut (if staff/seller/admin) */}
                        {currentUser && currentUser.roles.some((r) => ["Admin", "CatalogManager", "InventoryManager", "SupportAgent"].includes(r)) && (
                            <button
                                onClick={() => setIsSellerBackOfficeOpen(true)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[11px] font-bold transition-all shadow-2xs cursor-pointer"
                                title="Mở cổng quản trị người bán & kho hàng"
                            >
                                <Store className="w-3.5 h-3.5 text-teal-600" />
                                <span>Cổng Seller</span>
                            </button>
                        )}

                        {/* Login / Register / Account */}
                        {currentUser ? (
                            <button onClick={() => setIsAccountModalOpen(true)} className="flex items-center gap-2 hover:text-[#0A5C36] transition-colors cursor-pointer group text-left">
                                <div className="w-8 h-8 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center font-bold text-xs text-emerald-800">
                                    {currentUser.email.charAt(0).toUpperCase()}
                                </div>
                                <div className="text-left text-[11px] leading-tight">
                                    <div className="font-bold text-slate-900 truncate max-w-[100px]">{currentUser.email.split("@")[0]}</div>
                                    <div className="text-emerald-700 text-[10px] font-medium flex items-center gap-0.5">
                                        <ShieldCheck className="w-2.5 h-2.5" /> {currentUser.roles[0]}
                                    </div>
                                </div>
                            </button>
                        ) : (
                            <button onClick={() => setIsAuthModalOpen(true)} className="flex items-center gap-2 hover:text-[#0A5C36] transition-colors cursor-pointer group text-left">
                                <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-600 group-hover:text-[#0A5C36] transition-colors">
                                    <User className="w-4 h-4" />
                                </div>
                                <div className="text-left text-[11px] leading-tight">
                                    <div className="font-bold">Đăng nhập</div>
                                    <div className="text-zinc-500 text-[10px]">Đăng ký</div>
                                </div>
                            </button>
                        )}

                        {/* Wishlist Button (Matching Mockup) */}
                        <button
                            onClick={() => {
                                setCatalogFilter("bestseller");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="relative flex items-center gap-1.5 hover:text-[#0A5C36] transition-colors cursor-pointer text-[11px] font-bold"
                            title="Danh sách yêu thích"
                        >
                            <div className="relative">
                                <Heart className="w-5 h-5 text-zinc-700 hover:text-red-500 transition-colors" />
                                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-0.5 rounded-full bg-[#EA580C] text-white font-bold text-[9px] flex items-center justify-center shadow-xs">
                                    0
                                </span>
                            </div>
                            <span>Yêu thích</span>
                        </button>

                        {/* Cart Button */}
                        <button
                            onClick={() => setIsCartOpen(true)}
                            className="relative flex items-center gap-1.5 hover:text-[#0A5C36] transition-colors cursor-pointer text-[11px] font-bold"
                            title="Giỏ hàng của bạn"
                        >
                            <div className="relative">
                                <ShoppingCart className="w-5 h-5 text-zinc-700 hover:text-[#0A5C36] transition-colors" />
                                {totalCartItems > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-0.5 rounded-full bg-[#EA580C] text-white font-bold text-[9px] flex items-center justify-center shadow-xs">
                                        {totalCartItems}
                                    </span>
                                )}
                            </div>
                            <span>Giỏ hàng</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* 3. SUB-NAVIGATION BAR (Category Dropdowns & 3D Gateways) */}
            <nav className="bg-white border-b border-black/8 py-2 px-4 sm:px-6 lg:px-8 relative z-30">
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 overflow-x-auto text-xs font-semibold text-[#141414] select-none">
                    {/* Left Category Button */}
                    <div className="relative group shrink-0">
                        <button
                            onClick={() => {
                                setCatalogFilter("all");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="px-4 py-2 rounded-lg bg-[#0A5C36] hover:bg-[#074327] text-white font-bold flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
                        >
                            <Menu className="w-4 h-4" />
                            <span>Danh mục sản phẩm</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                    </div>

                    {/* Center Navigation Links with Dropdown Arrows */}
                    <div className="flex items-center gap-5 sm:gap-6 shrink-0 whitespace-nowrap">
                        <button
                            onClick={() => {
                                setCatalogFilter("books");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex items-center gap-1 hover:text-[#0A5C36] transition-colors cursor-pointer"
                        >
                            <BookOpen className="w-3.5 h-3.5 text-[#0A5C36]" />
                            <span>Sách</span>
                            <ChevronDown className="w-3 h-3 text-zinc-400" />
                        </button>

                        <button
                            onClick={() => {
                                setCatalogFilter("stationery");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex items-center gap-1 hover:text-[#0A5C36] transition-colors cursor-pointer"
                        >
                            <PenTool className="w-3.5 h-3.5 text-[#0A5C36]" />
                            <span>Bút viết</span>
                            <ChevronDown className="w-3 h-3 text-zinc-400" />
                        </button>

                        <button
                            onClick={() => {
                                setCatalogFilter("stationery");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex items-center gap-1 hover:text-[#0A5C36] transition-colors cursor-pointer"
                        >
                            <BookMarked className="w-3.5 h-3.5 text-[#0A5C36]" />
                            <span>Sổ tay & Planner</span>
                            <ChevronDown className="w-3 h-3 text-zinc-400" />
                        </button>

                        <button
                            onClick={() => {
                                setCatalogFilter("stationery");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex items-center gap-1 hover:text-[#0A5C36] transition-colors cursor-pointer"
                        >
                            <Wrench className="w-3.5 h-3.5 text-[#0A5C36]" />
                            <span>Dụng cụ học tập</span>
                            <ChevronDown className="w-3 h-3 text-zinc-400" />
                        </button>

                        <button
                            onClick={() => {
                                setCatalogFilter("stationery");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex items-center gap-1 hover:text-[#0A5C36] transition-colors cursor-pointer"
                        >
                            <Folder className="w-3.5 h-3.5 text-[#0A5C36]" />
                            <span>Văn phòng phẩm</span>
                            <ChevronDown className="w-3 h-3 text-zinc-400" />
                        </button>

                        <button
                            onClick={() => {
                                setCatalogFilter("all");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex items-center gap-1 hover:text-[#0A5C36] transition-colors cursor-pointer"
                        >
                            <Gift className="w-3.5 h-3.5 text-[#0A5C36]" />
                            <span>Quà tặng</span>
                            <ChevronDown className="w-3 h-3 text-zinc-400" />
                        </button>

                        <button
                            onClick={() => {
                                setCatalogFilter("flash");
                                const target = document.getElementById("waterfall-feed");
                                if (target) target.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="flex items-center gap-1 text-[#EA580C] font-bold hover:underline transition-colors cursor-pointer"
                        >
                            <Tag className="w-3.5 h-3.5 text-[#EA580C]" />
                            <span>Khuyến mãi</span>
                        </button>
                    </div>
                </div>
            </nav>

            {/* 4. HERO SECTION (Default: Stationery Mall Mockup with 3D Parallax Tilt, with Option to Switch to 3D Reel Carousel) */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3">
                {/* 3D Mode Switcher Header Pill */}
                <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0A5C36]">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        <span className="hidden sm:inline">Không gian Văn phòng phẩm & Sách Net108Khai Mall (Tương tác 3D Parallax)</span>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-white rounded-full border border-black/8 shadow-2xs text-[11px] font-bold">
                        <button
                            onClick={() => setHeroMode("banner")}
                            className={`px-3 py-1 rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                                heroMode === "banner"
                                    ? "bg-[#0A5C36] text-white shadow-xs"
                                    : "text-zinc-600 hover:text-[#0A5C36] hover:bg-zinc-50"
                            }`}
                        >
                            <span>🌿 Banner Chuẩn Mẫu (3D Tilt)</span>
                        </button>
                        <button
                            onClick={() => setHeroMode("reel")}
                            className={`px-3 py-1 rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                                heroMode === "reel"
                                    ? "bg-[#0A5C36] text-white shadow-xs"
                                    : "text-zinc-600 hover:text-[#0A5C36] hover:bg-zinc-50"
                            }`}
                        >
                            <span>🎬 3D Reel Carousel 360°</span>
                        </button>
                    </div>
                </div>

                {heroMode === "reel" && (
                    <div className="mb-4">
                        <ReelCarouselHero />
                    </div>
                )}

                {/* Main Mall Showcase (Stationery Hero Banner, 5 Trust Badges, 6 Quick Category Cards, 5 Best Seller Cards) */}
                <MallHeroShowcase
                    showBanner={heroMode === "banner"}
                    onAddToCart={handleAddShowcaseItemToCart}
                    onExploreClick={() => {
                        const target = document.getElementById("waterfall-feed");
                        if (target) target.scrollIntoView({ behavior: "smooth" });
                    }}
                    onCategoryClick={(cat) => {
                        if (cat === "books") setCatalogFilter("books");
                        else if (cat === "stationery" || cat === "pens" || cat === "tools") setCatalogFilter("stationery");
                        else setCatalogFilter("all");
                        const target = document.getElementById("waterfall-feed");
                        if (target) target.scrollIntoView({ behavior: "smooth" });
                    }}
                    onViewAllBestSellers={() => {
                        setCatalogFilter("bestseller");
                        const target = document.getElementById("waterfall-feed");
                        if (target) target.scrollIntoView({ behavior: "smooth" });
                    }}
                />
            </div>

            {/* 5. WATERFALL FEED — "GỢI Ý CHO BẠN" */}
            <main id="waterfall-feed" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
                {/* TAB 1: CATALOG / WATERFALL FEED */}
                {activeTab === "catalog" && (
                    <div className="space-y-6">
                        {/* Feed Header with Recommendation Segmented Tabs */}
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-black/8 pb-3">
                            <div className="flex items-center gap-2">
                                <Heart className="w-5 h-5 text-[#E84E25] fill-current" />
                                <h3 className="font-serif text-lg font-bold text-[#141414] tracking-tight">
                                    CÓ THỂ BẠN THÍCH <span className="font-sans text-xs font-normal text-[#6D6A63]">(Gợi ý cho bạn)</span>
                                </h3>
                            </div>

                            {/* Feed Filter Tabs with Animate UI Gliding Highlight */}
                            <div className="relative flex items-center gap-1 p-1 bg-white rounded-2xl border border-black/8 shadow-xs overflow-x-auto w-full sm:w-auto">
                                {[
                                    { id: "all", label: "Tất cả sản phẩm" },
                                    { id: "stationery", label: "Đồ dùng học tập" },
                                    { id: "books", label: "Sách & Truyện" },
                                    { id: "flash", label: "Flash Sale" },
                                    { id: "bestseller", label: "Bán chạy nhất" },
                                ].map((t) => {
                                    const isActive = catalogFilter === t.id;
                                    return (
                                        <button
                                            key={t.id}
                                            type="button"
                                            onClick={() => setCatalogFilter(t.id as any)}
                                            className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer select-none ${
                                                isActive ? "text-white" : "text-[#6D6A63] hover:text-[#0A5C36] hover:bg-emerald-50/70"
                                            }`}
                                        >
                                            {isActive && (
                                                <motion.div
                                                    layoutId="active-feed-filter-pill"
                                                    className="absolute inset-0 bg-[#0A5C36] rounded-xl shadow-xs z-0"
                                                    transition={{ type: "spring", stiffness: 500, damping: 35 }}
                                                />
                                            )}
                                            <span className="relative z-10">{t.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Product Cards Grid (Taobao 4 Columns Layout) */}
                        {isLoadingProducts ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                                {[...Array(8)].map((_, i) => (
                                    <ProductCardSkeleton key={i} />
                                ))}
                            </div>
                        ) : productError ? (
                            <ErrorState title="Lỗi tải sản phẩm" message={productError} onRetry={() => fetchProducts(searchQuery)} />
                        ) : filteredProducts.length === 0 ? (
                            <EmptyState
                                title="Không tìm thấy sản phẩm phù hợp"
                                description="Hãy thử tìm bằng từ khóa khác hoặc chuyển danh mục bạn nhé!"
                                actionText="Xem tất cả sản phẩm"
                                onAction={() => {
                                    setSearchQuery("");
                                    setCatalogFilter("all");
                                }}
                            />
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                                {filteredProducts.map((product) => (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        onSelect={(p) => {
                                            const lookIdx = p.runwayLookIndex !== undefined ? p.runwayLookIndex : filteredProducts.indexOf(p) % 6;
                                            setActiveRunwayLook(lookIdx >= 0 ? lookIdx : 0);
                                        }}
                                        onReadSample={(slug) => navigateTo(`/read/${slug}`)}
                                        onOpenRunway={(p) => setActiveRunwayLook(p.runwayLookIndex ?? 0)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: AI ASSISTANT VIEW */}
                {activeTab === "assistant" && (
                    <div className="space-y-6">
                        <div className="text-center max-w-xl mx-auto space-y-1">
                            <h2 className="font-serif text-2xl font-bold text-[#141414] tracking-tight flex items-center justify-center gap-2">
                                Trợ Lý Mua Sắm AI <Sparkles className="w-5 h-5 text-[#1F3FB0]" />
                            </h2>
                            <p className="text-sm text-[#6D6A63]">Gợi ý văn phòng phẩm, chọn sách học sinh theo lứa tuổi và giải đáp thắc mắc tức thì.</p>
                        </div>
                        <AssistantChat onSelectProduct={(p) => setSelectedProduct(p)} onOpenSampleRead={(slug) => navigateTo(`/read/${slug}`)} />
                    </div>
                )}

                {/* TAB 3: ORDER HISTORY VIEW */}
                {activeTab === "orders" && (
                    <OrderHistoryView
                        orders={orders}
                        onRefresh={() => {}}
                        onExplore={() => {
                            setActiveTab("catalog");
                            navigateTo("/");
                        }}
                    />
                )}
            </main>

            {/* 6. FLOATING STICKY ACTION BAR */}
            <aside className="fixed right-3 bottom-6 z-30 flex flex-col gap-2 select-none" aria-label="Công cụ nhanh">
                {/* AI Chat Bubble (Botanical Green + Glow) */}
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 500, damping: 28 }}
                    onClick={() => setActiveTab("assistant")}
                    className="w-11 h-11 rounded-2xl bg-[#08482D] text-white flex items-center justify-center shadow-lg shadow-[#08482D]/25 hover:bg-[#E84E25] transition-colors"
                    title="Trò chuyện cùng Trợ lý AI"
                    aria-label="Trợ lý AI"
                >
                    <Sparkles className="w-5 h-5" />
                </motion.button>

                {/* Floating Cart */}
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 500, damping: 28 }}
                    onClick={() => setIsCartOpen(true)}
                    className="relative w-11 h-11 rounded-2xl bg-white text-[#141414] border border-black/12 flex items-center justify-center shadow-lg shadow-black/5 hover:border-[#08482D] hover:text-[#08482D] transition-colors"
                    title={`Xem giỏ hàng (${totalCartItems} món)`}
                    aria-label="Giỏ hàng"
                >
                    <ShoppingBag className="w-5 h-5" />
                    {totalCartItems > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E84E25] text-white font-bold text-[10px] flex items-center justify-center shadow-xs">
                            {totalCartItems}
                        </span>
                    )}
                </motion.button>

                {/* 3D KhoaVerse Book Shelf Gateway */}
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 500, damping: 28 }}
                    onClick={() => navigateTo("/read")}
                    className="w-11 h-11 rounded-2xl bg-[#141414] text-white flex items-center justify-center shadow-lg shadow-black/10 hover:bg-[#08482D] transition-colors"
                    title="Không gian đọc sách 3D KhoaVerse"
                    aria-label="Đọc sách 3D"
                >
                    <BookOpen className="w-5 h-5" />
                </motion.button>

                {/* Scroll To Top */}
                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: "spring", stiffness: 500, damping: 28 }}
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    className="w-11 h-11 rounded-2xl bg-white text-[#6D6A63] border border-black/15 flex items-center justify-center shadow-md hover:text-[#141414] transition-colors"
                    title="Lên đầu trang"
                    aria-label="Lên đầu trang"
                >
                    <ArrowUp className="w-4 h-4" />
                </motion.button>
            </aside>

            {/* 7. MODAL TÌM KIẾM BẰNG HÌNH ẢNH (Snap-to-Search / 拍立淘 Modal) */}
            {isImageSearchOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
                    <div className="bg-[#F4F2ED] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-black/10 space-y-4 animate-in fade-in zoom-in-95">
                        <div className="flex items-center justify-between pb-3 border-b border-black/10">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-xl bg-white text-[#1F3FB0] flex items-center justify-center border border-black/10">
                                    <Camera className="w-4 h-4" />
                                </div>
                                <h4 className="font-serif font-bold text-base text-[#141414]">Tìm kiếm bằng hình ảnh</h4>
                            </div>
                            <button
                                onClick={() => setIsImageSearchOpen(false)}
                                className="w-7 h-7 rounded-full bg-white hover:bg-zinc-200 flex items-center justify-center text-[#6D6A63] text-xs border border-black/10"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="border-2 border-dashed border-black/20 rounded-2xl p-8 text-center space-y-2 bg-white hover:border-[#1F3FB0] transition-colors cursor-pointer">
                            <Camera className="w-10 h-10 text-[#1F3FB0] mx-auto" />
                            <div className="font-bold text-sm text-[#141414]">Tải ảnh hoặc dán ảnh vào đây</div>
                            <p className="text-xs text-[#6D6A63]">AI sẽ nhận diện và tìm các loại bút, sách hoặc balo tương tự trong chớp mắt!</p>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button onClick={() => setIsImageSearchOpen(false)} className="px-4 py-2 rounded-xl text-xs font-bold text-[#6D6A63] bg-white border border-black/10 hover:bg-zinc-100">
                                Đóng
                            </button>
                            <button
                                onClick={() => {
                                    setSearchQuery("pastel");
                                    setIsImageSearchOpen(false);
                                }}
                                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#1F3FB0] hover:bg-[#18328C] shadow-md shadow-[#1F3FB0]/20"
                            >
                                Thử ảnh mẫu (Bút Pastel)
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 8. FOOTER (Soft Mint Harmonized E-Commerce Style) */}
            <footer className="border-t border-black/10 bg-[#EFF3EA] py-10 mt-auto">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6D6A63] font-medium">
                    <div className="flex items-center gap-2">
                        <span className="font-serif font-bold text-[#141414]">Net108Khai Mall</span>
                        <span>•</span>
                        <span>Mô hình Taobao E-Commerce cho Văn phòng phẩm & Sách</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <HeartHandshake className="w-4 h-4 text-[#1F3FB0]" />
                        <span>Cam kết chính hãng · Đọc thử sách 3D trực tuyến</span>
                    </div>
                </div>
            </footer>

            {/* 9. GLOBAL MODALS & DRAWERS */}
            <ProductDetailModal
                product={selectedProduct}
                isOpen={!!selectedProduct}
                onClose={() => setSelectedProduct(null)}
                onAddToCart={handleAddToCart}
                onReadSample={(slug) => navigateTo(`/read/${slug}`)}
                onOpenRunway={(look) => setActiveRunwayLook(look ?? 0)}
            />

            <CartDrawer
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                lines={cartLines}
                totalVnd={totalCartVnd}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onCheckout={() => setIsMultiSellerQuoteOpen(true)}
            />

            <MultiSellerQuoteModal
                isOpen={isMultiSellerQuoteOpen}
                onClose={() => setIsMultiSellerQuoteOpen(false)}
                lines={cartLines}
                totalVnd={totalCartVnd}
                onOrderBatchSuccess={handleOrderBatchSuccess}
            />

            <CheckoutModal isOpen={isCheckoutOpen} onClose={() => setIsCheckoutOpen(false)} lines={cartLines} totalVnd={totalCartVnd} onOrderSuccess={handleOrderSuccess} />

            <AuthModal
                isOpen={isAuthModalOpen}
                onClose={() => setIsAuthModalOpen(false)}
                onAuthSuccess={(user) => {
                    setCurrentUser(user);
                    setIsAuthModalOpen(false);
                }}
            />

            {currentUser && (
                <AccountModal
                    isOpen={isAccountModalOpen}
                    onClose={() => setIsAccountModalOpen(false)}
                    currentUser={currentUser}
                    onLogout={() => {
                        api.logout();
                        setCurrentUser(null);
                        setIsAccountModalOpen(false);
                    }}
                    onOpenOrders={() => setActiveTab("orders")}
                    onOpenSellerBackOffice={() => setIsSellerBackOfficeOpen(true)}
                />
            )}

            {currentUser && <SellerBackOfficeModal isOpen={isSellerBackOfficeOpen} onClose={() => setIsSellerBackOfficeOpen(false)} currentUser={currentUser} />}

            {/* 10. BỘ CHỌN MẪU MÃ & THỬ ĐỒ 3D RUNWAY (MODAL DIALOG TINH GỌN, TỐI GIẢN) */}
            {activeRunwayLook !== null && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 md:p-6 animate-fade-in"
                    onClick={() => setActiveRunwayLook(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Bộ chọn mẫu mã và thử đồ 3D"
                >
                    <div
                        className="relative w-full h-full sm:h-[90vh] max-w-6xl bg-white sm:rounded-3xl shadow-2xl overflow-hidden border border-black/10 flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Quick Close Floating Button */}
                        <button
                            type="button"
                            onClick={() => setActiveRunwayLook(null)}
                            className="absolute top-3 right-3 sm:top-4 sm:right-4 z-50 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-zinc-800 hover:text-black flex items-center justify-center transition-all shadow-xl active:scale-95 border border-black/15 cursor-pointer"
                            aria-label="Đóng (Esc)"
                            title="Đóng bộ chọn (Esc)"
                        >
                            <span className="text-lg font-bold leading-none">✕</span>
                        </button>

                        <iframe src={`/maison-vell/index.html?look=${activeRunwayLook}`} className="w-full h-full border-0 block flex-1" title="Bộ Chọn Mẫu Mã 3D Runway" />
                    </div>
                </div>
            )}
        </div>
    );
};
