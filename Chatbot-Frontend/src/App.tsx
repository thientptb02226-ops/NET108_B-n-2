import React, { useState, useEffect } from "react";
import { Product, Variant, CartLine, Order } from "./types";
import { api } from "./api";
import { getWishlist } from "./wishlist";
import { ProductCard } from "./components/catalog/ProductCard";
import { ProductDetailModal } from "./components/catalog/ProductDetailModal";
import { ProductDetailPage } from "./components/catalog/ProductDetailPage";
import { CartDrawer } from "./components/cart/CartDrawer";
import { AdvertisementRails } from "./components/common/AdvertisementRails";
import { MultiSellerQuoteModal } from "./components/checkout/MultiSellerQuoteModal";
import { ShopeeCheckoutPage } from "./components/checkout/ShopeeCheckoutPage";
import { AuthModal } from "./components/auth/AuthModal";
import { OAuthCallbackPage } from "./components/auth/OAuthCallbackPage";
import { QrLoginApprovePage } from "./components/auth/QrLoginApprovePage";
import { QrTreeWidget } from "./components/auth/QrTreeWidget";
import { AccountModal } from "./components/auth/AccountModal";
import { SellerBackOfficeModal } from "./components/seller/SellerBackOfficeModal";
import { PlatformAdminPage } from "./components/admin/PlatformAdminPage";
import { AssistantChat } from "./components/assistant/AssistantChat";
import { ProductCardSkeleton, ErrorState, EmptyState } from "./components/common/FeedbackStates";
import {
    ShoppingBag,
    Sparkles,
    HeartHandshake,
    BookOpen,
    ArrowUp,
    Heart,
} from "lucide-react";
import { UserProfile, CheckoutBatchResponse } from "./types";
import { KhoaverseLibraryView } from "./components/reader/KhoaverseLibraryView";
import { BookReaderView } from "./components/reader/BookReaderView";
import { LoginPageView } from "./components/auth/LoginPageView";
import { MallHeroShowcase } from "./components/hero/MallHeroShowcase";
import { ReelCarouselHero } from "./components/hero/ReelCarouselHero";
import { CategoryGatewayLanding } from "./components/hero/CategoryGatewayLanding";
import { STORE_CATALOG_PRODUCTS } from "./data/storeCatalogData";
import { WishlistView } from "./components/wishlist/WishlistView";
import { CustomerAccountView } from "./components/account/CustomerAccountView";
import { CatalogCategoryView } from "./components/catalog/CatalogCategoryView";
import { FashionSectionView } from "./components/catalog/FashionSectionView";
import { StationerySectionView } from "./components/catalog/StationerySectionView";
import { GiftsSectionView } from "./components/catalog/GiftsSectionView";
import { PromotionsSectionView } from "./components/catalog/PromotionsSectionView";
import { FashionTryOnModal, type TryOnStudioMode } from "./components/catalog/FashionTryOnModal";
import { BooksSectionView } from "./components/catalog/BooksSectionView";
import { StudyAndStationery3DModal } from "./components/catalog/StudyAndStationery3DModal";
import { AssistantPageView } from "./components/assistant/AssistantPageView";
import { SearchProductView } from "./components/catalog/SearchProductView";
import { OrderDetailView } from "./components/orders/OrderDetailView";
import { AddressBookView } from "./components/account/AddressBookView";
import { ForgotPasswordPageView } from "./components/auth/ForgotPasswordPageView";
import { ErrorStatusGalleryView } from "./components/common/ErrorStatusGalleryView";
import { ContactPageView } from "./components/contact/ContactPageView";
import { StoreOverlayHeader, type StoreNavigation } from "./components/common/StoreOverlayHeader";
import { StoreFooter } from "./components/common/StoreFooter";
import { HandVoucherEventPage } from "./components/events/HandVoucherEventPage";
import { SeasonalSpotlightSection } from "./components/catalog/SeasonalSpotlightSection";
import { SkinToneStyleModal } from "./components/catalog/SkinToneStyleModal";
import { DynamicIntentStudio } from "./components/catalog/DynamicIntentStudio";
import { TryOn2DPosePage } from "./components/catalog/TryOn2DPosePage";
import { AgentNegotiationSection } from "./components/catalog/AgentNegotiationSection";
import type { SkinToneKey } from "./data/skinToneStyleEngine";
import { motion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrollToElementSmooth } from "./components/motion/SmoothScrollProvider";

gsap.registerPlugin(ScrollTrigger);

const CATEGORY_PAGES = {
    fashion: '1. Quần áo',
    books: '4. Sách',
    tools: '2. Đồ dùng học tập',
    stationery: '2. Văn phòng phẩm & Học cụ',
    all: '5. Tất cả sản phẩm',
    gifts: '3. Quà tặng & Đồ cá nhân hóa',
    flash: 'Khuyến mãi',
    promotions: 'Khuyến mãi',
    deals: 'Khuyến mãi',
} as const;
type CategoryPage = keyof typeof CATEGORY_PAGES;
const categoryFromPath = (path: string): CategoryPage | null => {
    const slug = path.match(/^\/categories\/([a-z]+)\/?$/)?.[1];
    return slug && slug in CATEGORY_PAGES ? slug as CategoryPage : null;
};

export const App: React.FC = () => {
    const [heroMode, setHeroMode] = useState<"banner" | "reel">("reel");
    // Path-based routing: '/' (Commerce) vs '/read' or '/read/:slug' (Reading Space)
    const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || "/");
    // Chỉ hiện trang chọn 5 chuyên mục (Gateway) lần đầu; khi đã chọn rồi thì ấn Trang chủ sẽ vào thẳng Trang chủ cửa hàng
    const [hasPassedGateway, setHasPassedGateway] = useState<boolean>(() => {
        try {
            if (sessionStorage.getItem("net108_gateway_passed") === "1") return true;
        } catch (_) {}
        const p = window.location.pathname || "/";
        return p !== "/" && p !== "";
    });
    const markGatewayPassed = () => {
        setHasPassedGateway(true);
        try {
            sessionStorage.setItem("net108_gateway_passed", "1");
        } catch (_) {}
    };

    // Navigation tabs inside Commerce (Matching Concept Boards 01 - 06)
    const [activeTab, setActiveTab] = useState<
        "catalog" | "category" | "wishlist" | "account" | "assistant" | "orders" | "search" | "order-detail" | "addresses" | "forgot-password" | "errors"
    >(() => {
        const initCat = categoryFromPath(window.location.pathname);
        if (initCat && initCat !== 'all') return 'category';
        try {
            const p = new URLSearchParams(window.location.search).get("tab");
            if (p && ["catalog", "category", "wishlist", "account", "assistant", "orders", "search", "order-detail", "addresses", "forgot-password", "errors"].includes(p)) {
                return p as any;
            }
        } catch (_) {}
        return "catalog";
    });
    useEffect(() => { window.scrollTo(0, 0); }, [activeTab]);

    // Handle URL change without full page reload
    const navigateTo = (path: string) => {
        if (path === '/read' || path === '/read/') {
            path = '/categories/books';
        }
        if (path === '/categories/all' || path === '/store') {
            markGatewayPassed();
        }
        if (path === '/' || path === '/categories/all' || path === '/store') {
            window.history.pushState({}, "", "/");
            setActiveTab('catalog');
            setCatalogFilter('all');
            setCurrentPath('/');
            window.scrollTo(0, 0);
            return;
        }
        markGatewayPassed();
        window.history.pushState({}, "", path);
        const category = categoryFromPath(path);
        if (category) {
            setSelectedCategoryName(CATEGORY_PAGES[category]);
            setSelectedCategorySlug(category);
            setActiveTab('category');
            setCurrentPath(path);
            // Văn phòng phẩm mở trang DANH SÁCH sản phẩm trước; chỉ mở sân khấu 3D khi bấm vào một sản phẩm
            setStudy3DProduct(null);
            window.scrollTo(0, 0);
            return;
        }
        if (path === '/') {
            setActiveTab('catalog');
            setCurrentPath('/');
            window.scrollTo(0, 0);
            return;
        }
        if (path.startsWith("/?tab=")) {
            const tab = path.replace("/?tab=", "");
            if (["catalog", "category", "wishlist", "account", "assistant", "orders", "search", "order-detail", "addresses", "forgot-password", "errors"].includes(tab)) {
                setActiveTab(tab as any);
                setCurrentPath("/");
                window.scrollTo({ top: 0, behavior: "smooth" });
                return;
            }
        }
        if (path === "/category" || path.startsWith("/category?")) {
            setActiveTab("category");
            setCurrentPath("/category");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/assistant") {
            setActiveTab("assistant");
            setCurrentPath("/assistant");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/product" || path.startsWith("/product/")) {
            setCurrentPath(path);
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/search") {
            setActiveTab("search");
            setCurrentPath("/search");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/wishlist") {
            setActiveTab("wishlist");
            setCurrentPath("/wishlist");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/order-detail" || path.startsWith("/orders/")) {
            setActiveTab("order-detail");
            setCurrentPath("/order-detail");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/addresses" || path === "/account/addresses") {
            setActiveTab("addresses");
            setCurrentPath("/addresses");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/forgot-password") {
            setActiveTab("forgot-password");
            setCurrentPath("/forgot-password");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/errors") {
            setActiveTab("errors");
            setCurrentPath("/errors");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/account") {
            setActiveTab("account");
            setCurrentPath("/");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        if (path === "/orders") {
            setActiveTab("orders");
            setCurrentPath("/");
            window.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        setCurrentPath(path);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    useEffect(() => {
        const handlePopState = () => {
            const path = window.location.pathname || "/";
            const category = categoryFromPath(path);
            if (category) {
                setSelectedCategoryName(CATEGORY_PAGES[category]);
                setSelectedCategorySlug(category);
                setActiveTab('category');
            } else if (path === '/' && !window.location.search) {
                setActiveTab('catalog');
            }
            const tabParam = new URLSearchParams(window.location.search).get("tab");
            if (tabParam && ["catalog", "category", "wishlist", "account", "assistant", "orders", "search", "order-detail", "addresses", "forgot-password", "errors"].includes(tabParam)) {
                setActiveTab(tabParam as any);
            }
            setCurrentPath(path);
        };
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);
    const [catalogFilter, setCatalogFilter] = useState<"all" | "stationery" | "books" | "flash" | "bestseller">("all");
    const [selectedCategoryName, setSelectedCategoryName] = useState<string>(() => CATEGORY_PAGES[categoryFromPath(window.location.pathname) ?? 'books']);
    const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>(() => categoryFromPath(window.location.pathname) ?? 'books');
    useEffect(() => {
        if (activeTab !== 'category' || (currentPath !== '/' && currentPath !== '/category') || !(selectedCategorySlug in CATEGORY_PAGES)) return;
        const path = `/categories/${selectedCategorySlug}`;
        window.history.pushState({}, '', path);
        setCurrentPath(path);
    }, [activeTab, selectedCategorySlug, currentPath]);
    const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(() => {
        try {
            return new URLSearchParams(window.location.search).get("modal") === "forgot-password";
        } catch (_) {}
        return false;
    });

    // Search state
    const [searchQuery, setSearchQuery] = useState("");

    const [products, setProducts] = useState<Product[]>(STORE_CATALOG_PRODUCTS);
    const [isLoadingProducts, setIsLoadingProducts] = useState(false);
    const [productError, setProductError] = useState<string | null>(null);

    // Cart state
    const [cartLines, setCartLines] = useState<CartLine[]>([]);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [wishlistCount, setWishlistCount] = useState(() => getWishlist().length);
    useEffect(() => {
        const sync = () => setWishlistCount(getWishlist().length);
        window.addEventListener('storage', sync);
        window.addEventListener('net108:wishlist', sync);
        return () => { window.removeEventListener('storage', sync); window.removeEventListener('net108:wishlist', sync); };
    }, []);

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
    const [routeProductEntry, setRouteProductEntry] = useState<{ key: string; product: Product | null } | null>(null);
    const [routeProductLoading, setRouteProductLoading] = useState(false);
    const [shopeeCheckoutItems, setShopeeCheckoutItems] = useState<CartLine[] | null>(null);
    const [tryOnFashionProduct, setTryOnFashionProduct] = useState<{ product: Product | null; mode: TryOnStudioMode } | null>(null);
    const [study3DProduct, setStudy3DProduct] = useState<Product | null>(null);
    const [isMultiSellerQuoteOpen, setIsMultiSellerQuoteOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

    useEffect(() => {
        if (!currentPath.startsWith("/product/")) {
            setRouteProductLoading(false);
            return;
        }
        const rawId = decodeURIComponent(currentPath.replace("/product/", "").replace("/product", "").trim());
        if (!rawId) {
            setRouteProductEntry(null);
            setRouteProductLoading(false);
            return;
        }
        if (selectedProduct?.id === rawId || products.some((p) => p.id === rawId)) {
            setRouteProductEntry(null);
            setRouteProductLoading(false);
            return;
        }
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawId);
        let active = true;
        setRouteProductLoading(true);
        if (isUuid) {
            api.getProduct(rawId)
                .then((p) => { if (active) setRouteProductEntry({ key: rawId, product: p }); })
                .catch(() => { if (active) setRouteProductEntry({ key: rawId, product: null }); })
                .finally(() => { if (active) setRouteProductLoading(false); });
        } else {
            const fallback = STORE_CATALOG_PRODUCTS.find((p) => p.id === rawId) || null;
            if (!fallback) {
                setRouteProductEntry({ key: rawId, product: null });
                setRouteProductLoading(false);
                return;
            }
            api.getProducts(fallback.name, 1, 5)
                .then((res) => {
                    if (!active) return;
                    const normalizedTarget = fallback.name.trim().toLowerCase();
                    const skuSet = new Set((fallback.variants || []).map((v) => v.sku.toLowerCase()));
                    const matched =
                        res.items.find((p) => p.name.trim().toLowerCase() === normalizedTarget) ||
                        res.items.find((p) => (p.variants || []).some((v) => skuSet.has(v.sku.toLowerCase()))) ||
                        null;
                    setRouteProductEntry({ key: rawId, product: matched || fallback });
                })
                .catch(() => { if (active) setRouteProductEntry({ key: rawId, product: fallback }); })
                .finally(() => { if (active) setRouteProductLoading(false); });
        }
        return () => { active = false; };
    }, [currentPath, selectedProduct, products]);

    useEffect(() => {
        api.getMe()
            .then((u) => setCurrentUser(u))
            .catch(() => setCurrentUser(null));
    }, []);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
    const [isSkinAdvisorOpen, setIsSkinAdvisorOpen] = useState(false);
    const [skinAdvisorInitialTone, setSkinAdvisorInitialTone] = useState<SkinToneKey | undefined>(undefined);
    const [sellerReturnPath, setSellerReturnPath] = useState('/');

    // Listen to postMessage from Runway Lookbook iframe
    useEffect(() => {
        const handleMessage = (e: MessageEvent) => {
            if (e.data?.type === "CLOSE_RUNWAY") {
                setActiveRunwayLook(null);
            }
        };
        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    // Orders state
    const [orders, setOrders] = useState<Order[]>([]);
    const [ordersError, setOrdersError] = useState('');
    const [ordersLoading, setOrdersLoading] = useState(false);
    useEffect(() => {
        if (!currentUser) { setOrders([]); setOrdersError(''); return; }
        let active = true;
        setOrdersLoading(true);
        api.getOrders().then(data => { if (active) { setOrders(data); setOrdersError(''); } })
            .catch(error => { if (active) setOrdersError(error instanceof Error ? error.message : 'Không tải được đơn hàng.'); })
            .finally(() => { if (active) setOrdersLoading(false); });
        return () => { active = false; };
    }, [currentUser]);

    // Fetch products (Stale-while-revalidate: keep initial products displayed without flashing skeleton)
    const fetchProducts = async (q = "") => {
        setIsLoadingProducts(true);
        setProductError(null);
        try {
            const res = await api.getProducts(q);
            if (res.items.length > 0) {
                setProducts(res.items);
            } else {
                setProducts(STORE_CATALOG_PRODUCTS);
            }
        } catch (_err: unknown) {
            setProducts(STORE_CATALOG_PRODUCTS);
            setProductError(null);
        } finally {
            setIsLoadingProducts(false);
        }
    };

    useEffect(() => {
        fetchProducts(searchQuery);
    }, [searchQuery]);

    // Cart actions
    const handleAddToCart = (variant: Variant, quantity: number, prodOverride?: Product) => {
        const targetProduct = prodOverride || selectedProduct;
        setCartLines((prev) => {
            const existing = prev.find((l) => l.variantId === variant.id);
            if (existing) {
                return prev.map((l) => (l.variantId === variant.id ? { ...l, quantity: l.quantity + quantity } : l));
            }
            return [
                ...prev,
                {
                    productId: targetProduct?.id,
                    variantId: variant.id,
                    sku: variant.sku,
                    name: `${targetProduct?.name || "Sản phẩm"} - ${variant.name}`,
                    priceVnd: variant.priceVnd,
                    quantity,
                    sellerId: targetProduct?.sellerId,
                    sellerName: targetProduct?.sellerName,
                    warehouseId: targetProduct?.warehouseId,
                },
            ];
        });
    };

    const handleAddCustomLines = (newLines: CartLine[]) => {
        setCartLines((prev) => {
            let next = [...prev];
            for (const item of newLines) {
                const idx = next.findIndex((l) => l.variantId === item.variantId);
                if (idx >= 0) {
                    next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
                } else {
                    next.push(item);
                }
            }
            return next;
        });
    };

    const handleUpdateQuantity = (variantId: string, delta: number) => {
        setCartLines((prev) => prev.map((l) => (l.variantId === variantId ? { ...l, quantity: l.quantity + delta } : l)).filter((l) => l.quantity > 0));
    };

    const handleRemoveItem = (variantId: string) => {
        setCartLines((prev) => prev.filter((l) => l.variantId !== variantId));
    };

    const totalCartVnd = cartLines.reduce((sum, l) => sum + l.priceVnd * l.quantity, 0);
    const totalCartItems = cartLines.reduce((sum, l) => sum + l.quantity, 0);

    const handleOrderBatchSuccess = (batch: CheckoutBatchResponse) => {
        setOrders((prev) => [...batch.orders, ...prev]);
        setCartLines([]);
        setIsMultiSellerQuoteOpen(false);
        setActiveTab("orders");
        navigateTo("/orders");
    };

    // Filter products by selected category
    const filteredProducts = products.filter((p) => {
        if (catalogFilter === "stationery") return p.category === "stationery";
        if (catalogFilter === "books") return p.category === "books";
        if (catalogFilter === "flash") return !!p.isFlashSale;
        if (catalogFilter === "bestseller") return (p.salesCount || 0) > 1000;
        return true;
    });

    const closeShoppingPages = () => {
        setSelectedProduct(null);
        setShopeeCheckoutItems(null);
        setIsCartOpen(false);
        setIsMultiSellerQuoteOpen(false);
    };
    const openSellerPortal = () => {
        setSellerReturnPath(currentPath === '/seller' ? '/' : currentPath);
        navigateTo('/seller');
    };
    const storeNavigation: StoreNavigation = {
        home: () => { markGatewayPassed(); closeShoppingPages(); setCatalogFilter("all"); navigateTo('/'); },
        contact: () => { closeShoppingPages(); navigateTo('/contact'); },
        search: (query) => { closeShoppingPages(); setSearchQuery(query); setSelectedCategoryName(`Tìm kiếm: "${query}"`); setSelectedCategorySlug("search"); navigateTo('/category'); void fetchProducts(query); },
        category: (key) => {
            closeShoppingPages();
            if (key in CATEGORY_PAGES) { navigateTo(`/categories/${key}`); return; }
            const names: Record<string, string> = { all: "Tất cả sản phẩm", books: "Sách in", stationery: "Văn phòng phẩm", tools: "Dụng cụ học tập", sellers: "Sản phẩm theo nhà bán" };
            setSelectedCategoryName(names[key] || "Sản phẩm");
            setSelectedCategorySlug(key === "sellers" ? "all" : key);
            navigateTo('/category');
        },
        assistant: () => { closeShoppingPages(); setActiveTab("assistant"); },
        wishlist: () => { closeShoppingPages(); setActiveTab("wishlist"); },
        cart: () => { setIsMultiSellerQuoteOpen(false); setIsCartOpen(true); },
        account: () => { closeShoppingPages(); if (currentUser) navigateTo("/account"); else setIsAuthModalOpen(true); },
        admin: () => { closeShoppingPages(); navigateTo('/admin/overview'); },
        seller: openSellerPortal,
        orders: () => { closeShoppingPages(); setActiveTab("orders"); navigateTo('/orders'); },
        flash: () => {
            closeShoppingPages();
            setCatalogFilter("flash");
            navigateTo('/categories/flash');
            window.scrollTo({ top: 0 });
        },
        events: () => {
            closeShoppingPages();
            navigateTo('/events/voucher-hunt');
        },
    };

    if (currentPath === '/seller') {
        const closeSellerPortal = () => navigateTo(sellerReturnPath);
        return currentUser ? (
            <SellerBackOfficeModal isOpen onClose={closeSellerPortal} currentUser={currentUser} />
        ) : (
            <AuthModal isOpen onClose={closeSellerPortal} onAuthSuccess={setCurrentUser} />
        );
    }

    // ROUTE 1: LOGIN PAGE (Ảnh 1)
    if (currentPath === "/login") {
        return (
            <LoginPageView
                currentUser={currentUser}
                onSuccess={(user) => {
                    setCurrentUser(user);
                    navigateTo("/?tab=account");
                }}
                onNavigate={navigateTo}
                onOpenForgotPassword={() => navigateTo("/forgot-password")}
                onOpenRegister={() => setIsAuthModalOpen(true)}
            />
        );
    }

    // ROUTE 2: READING BOOK DETAILS / READER (Ảnh 5)
    if (currentPath.startsWith("/read/")) {
        const readSlug = decodeURIComponent(currentPath.replace("/read/", "").trim()) || "rung-va-con-nguoi";
        return (
            <BookReaderView
                slug={readSlug}
                currentUser={currentUser}
                onNavigate={navigateTo}
                onOpenAuth={() => navigateTo("/login")}
                onBackToLibrary={() => navigateTo("/categories/books")}
                onBuyPhysicalBook={(bookTitle) => {
                    navigateTo("/");
                    const found = products.find((prod) => prod.name.toLowerCase().includes(bookTitle.toLowerCase()));
                    if (found) setSelectedProduct(found);
                }}
            />
        );
    }

    // Redirect legacy /read directly to /categories/books
    if (currentPath === "/read" || currentPath === "/read/") {
        window.history.replaceState({}, "", "/categories/books");
        setSelectedCategoryName(CATEGORY_PAGES.books);
        setSelectedCategorySlug("books");
        setActiveTab("category");
        setCurrentPath("/categories/books");
        return null;
    }

    // ROUTE 4: 3D KHOAVERSE READING EXPERIENCE
    if (currentPath === "/read3d") {
        return (
            <KhoaverseLibraryView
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

    if (currentPath === '/fashion-studio') {
        return <main className="flex min-h-screen flex-col bg-[#f8f4eb]"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce5d8] px-5 py-3"><button onClick={() => navigateTo('/categories/fashion')} className="min-h-11 rounded-xl bg-[#165438] px-4 font-semibold text-white">← Về Quần áo</button><p className="text-sm text-[#59685d]">Mẫu tham khảo chọn trang phục · chưa gắn với sản phẩm bán thật</p></div><iframe src="/maison-vell/index.html" title="Mẫu chọn trang phục 3D" className="min-h-[760px] flex-1 border-0" /></main>;
    }

    // ROUTE 5: CUSTOMER ACCOUNT (Ảnh 2)
    if (currentPath === "/account" || (currentPath === "/" && activeTab === "account")) {
        return (
            <CustomerAccountView
                currentUser={currentUser}
                onLogout={() => {
                    api.logout();
                    setCurrentUser(null);
                    setActiveTab("catalog");
                    navigateTo("/");
                }}
                onBackToStore={() => {
                    setActiveTab("catalog");
                    navigateTo("/");
                }}
                onNavigate={navigateTo}
                orders={orders}
                ordersError={ordersError}
                ordersLoading={ordersLoading}
                initialTab="account"
                onOpenProductDetail={(prodId: string) => {
                    const found = products.find((p) => p.id === prodId);
                    if (found) setSelectedProduct(found);
                }}
            />
        );
    }

    // ROUTE 6: CUSTOMER ORDERS (Ảnh 3)
    if (currentPath === "/orders" || (currentPath === "/" && activeTab === "orders")) {
        return (
            <CustomerAccountView
                currentUser={currentUser}
                onLogout={() => {
                    api.logout();
                    setCurrentUser(null);
                    setActiveTab("catalog");
                    navigateTo("/");
                }}
                onBackToStore={() => {
                    setActiveTab("catalog");
                    navigateTo("/");
                }}
                onNavigate={navigateTo}
                orders={orders}
                ordersError={ordersError}
                ordersLoading={ordersLoading}
                initialTab="orders"
                onOpenProductDetail={(prodId: string) => {
                    const found = products.find((p) => p.id === prodId);
                    if (found) setSelectedProduct(found);
                }}
            />
        );
    }

    // UTILITY ROUTE 1: TÌM KIẾM SẢN PHẨM (Ảnh 1 - Mockup 19)
    if (currentPath === "/search" || (currentPath === "/" && activeTab === "search")) {
        const initialSearchParam = (() => {
            try {
                return new URLSearchParams(window.location.search).get("q") || searchQuery || "";
            } catch {
                return searchQuery || "";
            }
        })();
        return (
            <SearchProductView
                initialQuery={initialSearchParam}
                products={products}
                onSelectProduct={(p) => {
                    setSelectedProduct(p);
                    navigateTo(`/product/${p.id}`);
                }}
                onAddToCart={handleAddToCart}
                onNavigate={navigateTo}
                currentUser={currentUser}
                onOpenAuth={() => navigateTo("/login")}
                cartCount={totalCartItems}
                wishlistCount={wishlistCount}
            />
        );
    }

    // UTILITY ROUTE 2: SẢN PHẨM YÊU THÍCH (Ảnh 2 - Mockup 20)
    if (currentPath === "/wishlist" || (currentPath === "/" && activeTab === "wishlist")) {
        return (
            <WishlistView
                onBackToShopping={() => navigateTo("/")}
                onSelectProduct={(product) => setSelectedProduct(product)}
                onNavigate={navigateTo}
                currentUser={currentUser}
                onOpenAuth={() => navigateTo("/login")}
                cartCount={totalCartItems}
                wishlistCount={wishlistCount}
            />
        );
    }

    // UTILITY ROUTE 3: CHI TIẾT ĐƠN HÀNG (Ảnh 3 - Mockup 21)
    if (currentPath === "/order-detail" || currentPath.startsWith("/orders/") || (currentPath === "/" && activeTab === "order-detail")) {
        return (
            <OrderDetailView
                onNavigate={navigateTo}
                currentUser={currentUser}
                onOpenAuth={() => navigateTo("/login")}
                cartCount={totalCartItems}
                wishlistCount={wishlistCount}
            />
        );
    }

    // UTILITY ROUTE 4: SỔ ĐỊA CHỈ (Ảnh 4 - Mockup 22)
    if (currentPath === "/addresses" || currentPath === "/account/addresses" || (currentPath === "/" && activeTab === "addresses")) {
        return (
            <AddressBookView
                onNavigate={navigateTo}
                currentUser={currentUser}
                onOpenAuth={() => navigateTo("/login")}
                cartCount={totalCartItems}
                wishlistCount={wishlistCount}
            />
        );
    }

    // UTILITY ROUTE 5: QUÊN MẬT KHẨU (Ảnh 5 - Mockup 23)
    if (currentPath === "/forgot-password" || (currentPath === "/" && activeTab === "forgot-password")) {
        return (
            <ForgotPasswordPageView
                onNavigate={navigateTo}
                currentUser={currentUser}
                onOpenAuth={() => navigateTo("/login")}
                cartCount={totalCartItems}
                wishlistCount={wishlistCount}
            />
        );
    }

    // UTILITY ROUTE 6: TRẠNG THÁI LỖI (Ảnh 6 - Mockup 24)
    if (currentPath === "/contact") {
        return (
            <div className="commerce-store min-h-screen flex flex-col bg-[#f8f4eb] text-[#1d2b20] font-sans">
                <StoreOverlayHeader
                    navigation={storeNavigation}
                    activeNav="contact"
                    cartCount={totalCartItems}
                    wishlistCount={wishlistCount}
                    currentUser={currentUser}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                    onOpenAdmin={() => navigateTo("/admin/overview")}
                    onOpenOrders={() => { closeShoppingPages(); navigateTo("/account"); }}
                    onOpenFlashSale={() => storeNavigation.category("flash")}
                />
                <ContactPageView
                    onOpenAssistant={() => storeNavigation.assistant()}
                    onGoOrders={() => { closeShoppingPages(); navigateTo("/account"); }}
                />
            </div>
        );
    }

    if (
        currentPath === "/events/voucher-hunt" ||
        currentPath === "/san-voucher" ||
        currentPath === "/su-kien/san-voucher"
    ) {
        return (
            <div className="commerce-store min-h-screen flex flex-col bg-[#f8f4eb] text-[#1d2b20] font-sans">
                <StoreOverlayHeader
                    navigation={storeNavigation}
                    activeNav="events"
                    cartCount={totalCartItems}
                    wishlistCount={wishlistCount}
                    currentUser={currentUser}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                    onOpenAdmin={() => navigateTo("/admin/overview")}
                    onOpenOrders={() => { setActiveTab("orders"); navigateTo("/orders"); }}
                    onOpenFlashSale={() => storeNavigation.category("flash")}
                    products={products}
                    onOpenPen3D={() => {
                        const penProd = products.find((p) => p.id === 'tool-pen-01') || STORE_CATALOG_PRODUCTS.find((p) => p.id === 'tool-pen-01') || null;
                        setStudy3DProduct(penProd);
                    }}
                    onOpenSellerPortal={openSellerPortal}
                    searchQuery={searchQuery}
                    onSearchChange={(q) => setSearchQuery(q)}
                    onSearchSubmit={(q) => {
                        if (q.trim()) {
                            storeNavigation.search(q.trim());
                        } else {
                            fetchProducts("");
                        }
                    }}
                />
                <div className="flex-1">
                    <HandVoucherEventPage
                        currentUser={currentUser}
                        onGoHome={() => navigateTo("/")}
                        onGoCheckout={() => {
                            if (cartLines.length > 0) {
                                setShopeeCheckoutItems(cartLines);
                                navigateTo("/");
                            } else {
                                navigateTo("/categories/all");
                            }
                        }}
                    />
                </div>
                <StoreFooter onNavigate={navigateTo} />
                <CartDrawer
                    isOpen={isCartOpen}
                    onClose={() => setIsCartOpen(false)}
                    lines={cartLines}
                    totalVnd={totalCartVnd}
                    navigation={storeNavigation}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                    onCheckout={() => {
                        setIsCartOpen(false);
                        setIsMultiSellerQuoteOpen(true);
                    }}
                />
                <MultiSellerQuoteModal
                    navigation={storeNavigation}
                    isOpen={isMultiSellerQuoteOpen}
                    onClose={() => setIsMultiSellerQuoteOpen(false)}
                    lines={cartLines}
                    totalVnd={totalCartVnd}
                    onOrderBatchSuccess={handleOrderBatchSuccess}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                />
                <AuthModal
                    isOpen={isAuthModalOpen}
                    onClose={() => setIsAuthModalOpen(false)}
                    onAuthSuccess={(user) => {
                        setCurrentUser(user);
                        setIsAuthModalOpen(false);
                    }}
                />
            </div>
        );
    }

    if (currentPath === "/tryon-2d" || currentPath === "/thu-do-2d") {
        return (
            <div className="commerce-store min-h-screen flex flex-col bg-[#FAF8F3] text-[#1D2B20] font-sans">
                <StoreOverlayHeader
                    navigation={storeNavigation}
                    activeNav="fashion"
                    cartCount={totalCartItems}
                    wishlistCount={wishlistCount}
                    currentUser={currentUser}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                    onOpenAdmin={() => navigateTo("/admin/overview")}
                    onOpenOrders={() => { setActiveTab("orders"); navigateTo("/orders"); }}
                    onOpenFlashSale={() => storeNavigation.category("flash")}
                    products={products}
                    onOpenPen3D={() => {
                        const penProd = products.find((p) => p.id === 'tool-pen-01') || STORE_CATALOG_PRODUCTS.find((p) => p.id === 'tool-pen-01') || null;
                        setStudy3DProduct(penProd);
                    }}
                    onOpenSellerPortal={openSellerPortal}
                    searchQuery={searchQuery}
                    onSearchChange={(q) => setSearchQuery(q)}
                    onSearchSubmit={(q) => {
                        if (q.trim()) {
                            storeNavigation.search(q.trim());
                        } else {
                            fetchProducts("");
                        }
                    }}
                />
                <TryOn2DPosePage
                    products={products}
                    onBack={() => navigateTo("/categories/fashion")}
                    onSelectProduct={(p) => {
                        setSelectedProduct(p);
                        navigateTo(`/product/${p.id}`);
                    }}
                    onAddToCart={(variant, qty, prod) => {
                        setSelectedProduct(prod);
                        handleAddToCart(variant, qty, prod);
                    }}
                />
            </div>
        );
    }

    if (currentPath === "/errors" || (currentPath === "/" && activeTab === "errors")) {
        return (
            <ErrorStatusGalleryView
                onNavigate={navigateTo}
                currentUser={currentUser}
                onOpenAuth={() => navigateTo("/login")}
                cartCount={totalCartItems}
                wishlistCount={wishlistCount}
            />
        );
    }

    // BOARD 01 ROUTE 2: 4 TRANG CHUYÊN MỤC RIÊNG (1. Quần áo, 2. Sách, 3. Đồ dùng học tập, 4. Văn phòng phẩm)
    // Còn mục "5. Tất cả" (/categories/all) sẽ hiển thị nguyên Trang Chủ đầy đủ bên dưới!
    if ((categoryFromPath(currentPath) && categoryFromPath(currentPath) !== "all") || currentPath === "/category" || (currentPath === "/" && activeTab === "category")) {
        const activeCatSlug = categoryFromPath(currentPath) ?? selectedCategorySlug;

        // TRANG 2: SÁCH (Chia 2 chế độ: 1. Đọc sách online sach3d | 2. Mua sách Glassmorphism + Xoay 360 độ)
        if (activeCatSlug === "books") {
            return (
                <>
                    <BooksSectionView
                        onBackToGateway={() => {
                            setActiveTab("catalog");
                            setCatalogFilter("all");
                            navigateTo("/");
                        }}
                        onSwitchCategory={(slug) => navigateTo(`/categories/${slug}`)}
                        onAddToCart={(variant, qty, prod) => {
                            if (prod) setSelectedProduct(prod);
                            handleAddToCart(variant, qty, prod);
                        }}
                        onOpenCart={() => setIsCartOpen(true)}
                        navigation={storeNavigation}
                        cartCount={totalCartItems}
                        wishlistCount={wishlistCount}
                        currentUser={currentUser}
                        onOpenAuth={() => setIsAuthModalOpen(true)}
                        onOpenAdmin={() => navigateTo("/admin/overview")}
                        onOpenOrders={() => { setActiveTab("orders"); navigateTo("/orders"); }}
                        onOpenProduct={(p) => {
                            setSelectedProduct(p);
                            navigateTo(`/product/${p.id}`);
                        }}
                    />
                    <AdvertisementRails />

            <CartDrawer
                        isOpen={isCartOpen}
                        onClose={() => setIsCartOpen(false)}
                        lines={cartLines}
                        totalVnd={totalCartVnd}
                        navigation={storeNavigation}
                        onUpdateQuantity={handleUpdateQuantity}
                        onRemoveItem={handleRemoveItem}
                        onCheckout={() => {
                            setIsCartOpen(false);
                            setIsMultiSellerQuoteOpen(true);
                        }}
                    />
                    <MultiSellerQuoteModal
                        navigation={storeNavigation}
                        isOpen={isMultiSellerQuoteOpen}
                        onClose={() => setIsMultiSellerQuoteOpen(false)}
                        lines={cartLines}
                        totalVnd={totalCartVnd}
                        onOrderBatchSuccess={handleOrderBatchSuccess}
                        onUpdateQuantity={handleUpdateQuantity}
                        onRemoveItem={handleRemoveItem}
                    />
                    <AuthModal
                        isOpen={isAuthModalOpen}
                        onClose={() => setIsAuthModalOpen(false)}
                        onAuthSuccess={(user) => {
                            setCurrentUser(user);
                            setIsAuthModalOpen(false);
                        }}
                    />
                </>
            );
        }

        const categoryProductsList = (products.length > 0 ? products : STORE_CATALOG_PRODUCTS).filter(
            (p) => p.category === activeCatSlug
        );

        return (
            <div className="min-h-screen bg-[#FAF7F0] flex flex-col">
                <StoreOverlayHeader
                    navigation={storeNavigation}
                    activeNav={activeCatSlug === 'all' ? 'category' : (activeCatSlug as any)}
                    cartCount={totalCartItems}
                    wishlistCount={wishlistCount}
                    currentUser={currentUser}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                    onOpenAdmin={() => navigateTo("/admin/overview")}
                    onOpenOrders={() => { setActiveTab("orders"); navigateTo("/orders"); }}
                    onOpenFlashSale={() => { setCatalogFilter("flash"); navigateTo('/categories/flash'); }}
                    products={products}
                    onOpenPen3D={() => {
                        const penProd = products.find((p) => p.id === 'tool-pen-01') || STORE_CATALOG_PRODUCTS.find((p) => p.id === 'tool-pen-01') || null;
                        setStudy3DProduct(penProd);
                    }}
                    onOpenSellerPortal={openSellerPortal}
                    searchQuery={searchQuery}
                    onSearchChange={(q) => setSearchQuery(q)}
                    onSearchSubmit={(q) => {
                        if (q.trim()) {
                            storeNavigation.search(q.trim());
                        } else {
                            fetchProducts("");
                        }
                    }}
                />
                {activeCatSlug === "fashion" ? (
                    <FashionSectionView
                        products={products}
                        onSelectProduct={(p) => {
                            setSelectedProduct(p);
                            navigateTo(`/product/${p.id}`);
                        }}
                        onAddToCart={(variant, qty, prod) => {
                            setSelectedProduct(prod);
                            handleAddToCart(variant, qty, prod);
                        }}
                        onBackToHome={() => {
                            setActiveTab("catalog");
                            setCatalogFilter("all");
                            navigateTo("/");
                        }}
                        onOpenTryOnStudio={(prod) =>
                            setTryOnFashionProduct({
                                product: prod || products.find((p) => p.category === "fashion") || null,
                                mode: "maison-edit",
                            })
                        }
                        onOpenCart={() => setIsCartOpen(true)}
                        onOpenWishlist={() => navigateTo("/wishlist")}
                        onOpenSkinAdvisor={(tone) => {
                            setSkinAdvisorInitialTone(tone);
                            setIsSkinAdvisorOpen(true);
                        }}
                        onOpenTryOn2D={() => navigateTo('/tryon-2d')}
                        cartCount={totalCartItems}
                        wishlistCount={wishlistCount}
                    />
                ) : activeCatSlug === "stationery" || activeCatSlug === "tools" ? (
                    <StationerySectionView
                        products={products}
                        onSelectProduct={(p) => {
                            setSelectedProduct(p);
                            navigateTo(`/product/${p.id}`);
                        }}
                        onAddToCart={(variant, qty, prod) => {
                            setSelectedProduct(prod);
                            handleAddToCart(variant, qty, prod);
                        }}
                        onBackToHome={() => {
                            setActiveTab("catalog");
                            setCatalogFilter("all");
                            navigateTo("/");
                        }}
                    />
                ) : activeCatSlug === "gifts" ? (
                    <GiftsSectionView
                        products={products}
                        onSelectProduct={(p) => {
                            setSelectedProduct(p);
                            navigateTo(`/product/${p.id}`);
                        }}
                        onAddToCart={(variant, qty, prod) => {
                            setSelectedProduct(prod);
                            handleAddToCart(variant, qty, prod);
                        }}
                        onBackToHome={() => {
                            setActiveTab("catalog");
                            setCatalogFilter("all");
                            navigateTo("/");
                        }}
                    />
                ) : activeCatSlug === "flash" || activeCatSlug === "promotions" || activeCatSlug === "deals" ? (
                    <PromotionsSectionView
                        products={products}
                        onSelectProduct={(p) => {
                            setSelectedProduct(p);
                            navigateTo(`/product/${p.id}`);
                        }}
                        onAddToCart={(variant, qty, prod) => {
                            setSelectedProduct(prod);
                            handleAddToCart(variant, qty, prod);
                        }}
                        onBackToHome={() => {
                            setActiveTab("catalog");
                            setCatalogFilter("all");
                            navigateTo("/");
                        }}
                        onNavigateCategory={(slug) => navigateTo(`/categories/${slug}`)}
                        onOpenVoucherEvent={storeNavigation.events}
                    />
                ) : (
                    <CatalogCategoryView
                        categoryName={selectedCategoryName}
                        categorySlug={activeCatSlug}
                        products={products}
                        onSelectProduct={(p) => {
                            // Mọi sản phẩm -> trang chi tiết (có khung 3D, mô tả người bán, mua ngay)
                            setSelectedProduct(p);
                            navigateTo(`/product/${p.id}`);
                        }}
                        onBackToHome={() => {
                            setActiveTab("catalog");
                            setCatalogFilter("all");
                            navigateTo("/");
                        }}
                        onSwitchCategory={(slug) => navigateTo(`/categories/${slug}`)}
                        searchQuery={searchQuery}
                        onSearchChange={(q) => setSearchQuery(q)}
                        onOpenReading={() => navigateTo('/categories/books')}
                        onOpenFashionSample={() =>
                            setTryOnFashionProduct({
                                product: products.find((p) => p.category === "fashion") || null,
                                mode: "maison-edit",
                            })
                        }
                        onAddToCart={(prodName) => {
                            const found = products.find((p) => p.name === prodName);
                            if (found && found.variants[0]) {
                                handleAddToCart(found.variants[0], 1);
                            }
                        }}
                    />
                )}
                <SkinToneStyleModal
                    isOpen={isSkinAdvisorOpen}
                    onClose={() => setIsSkinAdvisorOpen(false)}
                    products={products}
                    initialTone={skinAdvisorInitialTone}
                    onSelectProduct={(p) => {
                        setSelectedProduct(p);
                        setIsSkinAdvisorOpen(false);
                        navigateTo(`/product/${p.id}`);
                    }}
                    onAddToCart={(variant, qty, prod) => {
                        setSelectedProduct(prod);
                        handleAddToCart(variant, qty, prod);
                    }}
                />
                {tryOnFashionProduct && (
                    <FashionTryOnModal
                        product={tryOnFashionProduct.product}
                        initialMode={tryOnFashionProduct.mode}
                        onClose={() => setTryOnFashionProduct(null)}
                        onAddToCart={(variant, qty, prod) => {
                            setSelectedProduct(prod);
                            handleAddToCart(variant, qty, prod);
                        }}
                        onAddCustomLines={handleAddCustomLines}
                        onOpenCheckout={() => setIsMultiSellerQuoteOpen(true)}
                        cartCount={totalCartItems}
                    />
                )}
                {study3DProduct && (
                    <StudyAndStationery3DModal
                        initialProduct={study3DProduct}
                        allCategoryProducts={
                            categoryProductsList.length > 0
                                ? categoryProductsList
                                : STORE_CATALOG_PRODUCTS.filter((p) => p.category === (study3DProduct.category ?? "tools"))
                        }
                        categoryTitle={
                            (study3DProduct.category ?? activeCatSlug) === "stationery"
                                ? "4. Văn phòng phẩm 3D"
                                : "3. Đồ dùng học tập 3D"
                        }
                        onClose={() => setStudy3DProduct(null)}
                        onAddToCart={(variant, qty, prod) => {
                            setSelectedProduct(prod);
                            handleAddToCart(variant, qty, prod);
                        }}
                        onOpenCart={() => setIsCartOpen(true)}
                        cartCount={totalCartItems}
                    />
                )}
                <AdvertisementRails />

            <CartDrawer
                    isOpen={isCartOpen}
                    onClose={() => setIsCartOpen(false)}
                    lines={cartLines}
                    totalVnd={totalCartVnd}
                    navigation={storeNavigation}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                    onCheckout={() => {
                        setIsCartOpen(false);
                        setIsMultiSellerQuoteOpen(true);
                    }}
                />
                <MultiSellerQuoteModal
                    navigation={storeNavigation}
                    isOpen={isMultiSellerQuoteOpen}
                    onClose={() => setIsMultiSellerQuoteOpen(false)}
                    lines={cartLines}
                    totalVnd={totalCartVnd}
                    onOrderBatchSuccess={handleOrderBatchSuccess}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                />
                <AuthModal
                    isOpen={isAuthModalOpen}
                    onClose={() => setIsAuthModalOpen(false)}
                    onAuthSuccess={(user) => {
                        setCurrentUser(user);
                        setIsAuthModalOpen(false);
                    }}
                />
            </div>
        );
    }

    // BOARD 01 ROUTE 3: CHI TIẾT SẢN PHẨM (Ảnh 2 - Mockup 3)
    if (currentPath === "/product" || currentPath.startsWith("/product/")) {
        const pathId = decodeURIComponent(currentPath.replace("/product/", "").replace("/product", "").trim());
        const detailProduct =
            (selectedProduct && selectedProduct.id === pathId ? selectedProduct : null) ||
            products.find((p) => p.id === pathId) ||
            (routeProductEntry && routeProductEntry.key === pathId ? routeProductEntry.product : null) ||
            STORE_CATALOG_PRODUCTS.find((p) => p.id === pathId) ||
            null;
        return (
            <div className="min-h-screen flex flex-col">
                <StoreOverlayHeader
                    navigation={storeNavigation}
                    activeNav={(detailProduct?.category as any) ?? "category"}
                    cartCount={totalCartItems}
                    wishlistCount={wishlistCount}
                    currentUser={currentUser}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                    onOpenAdmin={() => navigateTo("/admin/overview")}
                    onOpenOrders={() => { setActiveTab("orders"); navigateTo("/orders"); }}
                    onOpenFlashSale={() => { setCatalogFilter("flash"); navigateTo('/categories/flash'); }}
                    products={products}
                    onOpenPen3D={() => {
                        const penProd = products.find((p) => p.id === 'tool-pen-01') || STORE_CATALOG_PRODUCTS.find((p) => p.id === 'tool-pen-01') || null;
                        setStudy3DProduct(penProd);
                    }}
                    onOpenSellerPortal={openSellerPortal}
                    searchQuery={searchQuery}
                    onSearchChange={(q) => setSearchQuery(q)}
                    onSearchSubmit={(q) => {
                        if (q.trim()) {
                            storeNavigation.search(q.trim());
                        } else {
                            fetchProducts("");
                        }
                    }}
                />
                {shopeeCheckoutItems ? (
                    <ShopeeCheckoutPage
                        items={shopeeCheckoutItems}
                        recipientName={currentUser?.email ? currentUser.email.split("@")[0] : ""}
                        onBack={() => setShopeeCheckoutItems(null)}
                        onRequireAuth={() => setIsAuthModalOpen(true)}
                        onPlaceOrder={(payload) => {
                            const created = payload.orders?.length ? payload.orders : [payload.order];
                            const ids = new Set(created.map((o) => o.id));
                            setOrders((prev) => [...created, ...prev.filter((o) => !ids.has(o.id))]);
                            void api.getOrders().then(setOrders).catch(() => {});
                            setShopeeCheckoutItems(null);
                            setSelectedProduct(null);
                            setActiveTab("orders");
                            navigateTo("/orders");
                        }}
                    />
                ) : routeProductLoading && !detailProduct ? (
                    <main className="mx-auto max-w-3xl p-10 text-center text-white/85">Đang tải sản phẩm...</main>
                ) : detailProduct ? (
                    <ProductDetailPage
                        product={detailProduct}
                        relatedProducts={(products.length > 0 ? products : STORE_CATALOG_PRODUCTS).filter(
                            (p) => p.id !== detailProduct.id && p.category === detailProduct.category
                        )}
                        onBack={() => {
                            setSelectedProduct(null);
                            navigateTo(detailProduct.category ? `/categories/${detailProduct.category}` : "/categories/all");
                        }}
                        onAddToCart={(prod, variant, qty) => handleAddToCart(variant, qty, prod)}
                        onBuyNow={(prod, variant, qty) =>
                            setShopeeCheckoutItems([
                                {
                                    variantId: variant.id,
                                    sku: variant.sku,
                                    name: `${prod.name} - ${variant.name}`,
                                    priceVnd: variant.priceVnd,
                                    quantity: qty,
                                    sellerId: prod.sellerId,
                                    sellerName: prod.sellerName,
                                    warehouseId: prod.warehouseId,
                                },
                            ])
                        }
                        onOpenAssistant={() => storeNavigation.assistant()}
                        onSelectRelated={(rp) => {
                            setSelectedProduct(rp);
                            navigateTo(`/product/${rp.id}`);
                            window.scrollTo({ top: 0 });
                        }}
                        onOpen3DRoom={(prod) => {
                            if (prod.category === "fashion") setTryOnFashionProduct({ product: prod, mode: "maison-edit" });
                            else if (prod.category === "tools" || prod.category === "stationery") setStudy3DProduct(prod);
                            else if (prod.category === "books") navigateTo("/categories/books");
                        }}
                    />
                ) : (
                    <main className="mx-auto max-w-3xl p-10 text-center text-white">Không tìm thấy sản phẩm.</main>
                )}
                {tryOnFashionProduct && (
                    <FashionTryOnModal
                        product={tryOnFashionProduct.product}
                        initialMode={tryOnFashionProduct.mode}
                        onClose={() => setTryOnFashionProduct(null)}
                        onAddToCart={(variant, qty, prod) => handleAddToCart(variant, qty, prod)}
                        onAddCustomLines={handleAddCustomLines}
                        onOpenCheckout={() => setIsMultiSellerQuoteOpen(true)}
                        cartCount={totalCartItems}
                    />
                )}
                {study3DProduct && (
                    <StudyAndStationery3DModal
                        initialProduct={study3DProduct}
                        allCategoryProducts={STORE_CATALOG_PRODUCTS.filter((p) => p.category === (study3DProduct.category ?? "tools"))}
                        categoryTitle={study3DProduct.category === "stationery" ? "4. Văn phòng phẩm 3D" : "3. Đồ dùng học tập 3D"}
                        onClose={() => setStudy3DProduct(null)}
                        onAddToCart={(variant, qty, prod) => handleAddToCart(variant, qty, prod)}
                        onOpenCart={() => setIsCartOpen(true)}
                        cartCount={totalCartItems}
                    />
                )}
                <AdvertisementRails />

            <CartDrawer
                    isOpen={isCartOpen}
                    onClose={() => setIsCartOpen(false)}
                    lines={cartLines}
                    totalVnd={totalCartVnd}
                    navigation={storeNavigation}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                    onCheckout={() => {
                        setIsCartOpen(false);
                        setIsMultiSellerQuoteOpen(true);
                    }}
                />
                <MultiSellerQuoteModal
                    navigation={storeNavigation}
                    isOpen={isMultiSellerQuoteOpen}
                    onClose={() => setIsMultiSellerQuoteOpen(false)}
                    lines={cartLines}
                    totalVnd={totalCartVnd}
                    onOrderBatchSuccess={handleOrderBatchSuccess}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                />
                <AuthModal
                    isOpen={isAuthModalOpen}
                    onClose={() => setIsAuthModalOpen(false)}
                    onAuthSuccess={(user) => {
                        setCurrentUser(user);
                        setIsAuthModalOpen(false);
                    }}
                />
            </div>
        );
    }

    // BOARD 01 ROUTE 6: TRỢ LÝ AI (Ảnh 3 - Mockup 6)
    if (currentPath === "/assistant" || (currentPath === "/" && activeTab === "assistant")) {
        return (
            <AssistantPageView
                onNavigate={navigateTo}
                onSelectProduct={(p) => {
                    setSelectedProduct(p);
                    navigateTo(`/product/${p.id}`);
                }}
                currentUser={currentUser}
                cartCount={totalCartItems}
            />
        );
    }

    if (currentPath === "/auth/callback") {
        return <OAuthCallbackPage onSuccess={(user) => { setCurrentUser(user); navigateTo("/"); }} onBack={() => navigateTo("/")} />;
    }

    if (currentPath === "/qr-login") {
        return <QrLoginApprovePage onGoHome={() => navigateTo("/")} />;
    }

    if (currentPath === "/admin" || currentPath === "/admin/" || currentPath === "/admin/overview") {
        if (currentPath !== "/admin/overview") {
            const target = `/admin/overview${window.location.search}`;
            window.history.replaceState({}, "", target);
        }
        return (
            <div className="min-h-screen flex flex-col bg-[#F9FAFB] dark:bg-[#121212]">
                <StoreOverlayHeader
                    navigation={storeNavigation}
                    activeNav="home"
                    cartCount={totalCartItems}
                    wishlistCount={wishlistCount}
                    currentUser={currentUser}
                    onOpenAuth={() => setIsAuthModalOpen(true)}
                    onOpenAdmin={() => navigateTo("/admin/overview")}
                    onOpenOrders={() => { setActiveTab("orders"); navigateTo("/orders"); }}
                    onOpenFlashSale={() => { setCatalogFilter("flash"); navigateTo('/categories/flash'); }}
                    products={products}
                    onOpenPen3D={() => {
                        const penProd = products.find((p) => p.id === 'tool-pen-01') || STORE_CATALOG_PRODUCTS.find((p) => p.id === 'tool-pen-01') || null;
                        setStudy3DProduct(penProd);
                    }}
                    onOpenSellerPortal={openSellerPortal}
                    searchQuery={searchQuery}
                    onSearchChange={(q) => setSearchQuery(q)}
                    onSearchSubmit={(q) => {
                        if (q.trim()) {
                            storeNavigation.search(q.trim());
                        } else {
                            fetchProducts("");
                        }
                    }}
                />
                <div className="flex-1">
                    <PlatformAdminPage currentUser={currentUser} onUserUpdated={setCurrentUser} onBack={() => navigateTo("/")} />
                </div>
            </div>
        );
    }

    // ENTRY GATEWAY ROUTE: KHI MỚI VÀO TRANG WEB (5 LỰA CHỌN ĐỂ KHÁCH HÀNG ẤN VÀO)
    if (!hasPassedGateway && (currentPath === "/" || currentPath === "/categories/all" || currentPath === "/store") && activeTab === "catalog") {
        return (
            <>
                <CategoryGatewayLanding
                    onSelectGateway={(selection) => {
                        markGatewayPassed();
                        navigateTo(`/categories/${selection}`);
                    }}
                    onNavigate={(path) => {
                        markGatewayPassed();
                        navigateTo(path);
                    }}
                    onSearch={(q) => {
                        markGatewayPassed();
                        storeNavigation.search(q);
                    }}
                    onOpenCart={() => setIsCartOpen(true)}
                    onOpenAuth={() => (currentUser ? setActiveTab("account") : setIsAuthModalOpen(true))}
                    currentUser={currentUser}
                    cartCount={totalCartItems}
                    wishlistCount={wishlistCount}
                />
                <AdvertisementRails />

            <CartDrawer
                    isOpen={isCartOpen}
                    onClose={() => setIsCartOpen(false)}
                    lines={cartLines}
                    totalVnd={totalCartVnd}
                    navigation={storeNavigation}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                    onCheckout={() => {
                        setIsCartOpen(false);
                        setIsMultiSellerQuoteOpen(true);
                    }}
                />
                <MultiSellerQuoteModal
                    navigation={storeNavigation}
                    isOpen={isMultiSellerQuoteOpen}
                    onClose={() => setIsMultiSellerQuoteOpen(false)}
                    lines={cartLines}
                    totalVnd={totalCartVnd}
                    onOrderBatchSuccess={handleOrderBatchSuccess}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemoveItem={handleRemoveItem}
                />
                <AuthModal
                    isOpen={isAuthModalOpen}
                    onClose={() => setIsAuthModalOpen(false)}
                    onAuthSuccess={(user) => {
                        setCurrentUser(user);
                        setIsAuthModalOpen(false);
                    }}
                />
                <QrTreeWidget
                    currentUser={currentUser}
                    onAuthSuccess={(user) => setCurrentUser(user)}
                />
            </>
        );
    }

    // ROUTE 2: COMMERCE STORE (TAOBAO ARCHITECTURE + SOFT MINT STUDIO PALETTE #F8FAF4)
    return (
        <div className="commerce-store min-h-screen flex flex-col bg-[#f8f4eb] text-[#1d2b20] font-sans selection:bg-[#174d32]/20 selection:text-[#174d32] relative overflow-x-hidden w-full max-w-full">
            <StoreOverlayHeader
                navigation={storeNavigation}
                activeNav={catalogFilter === "all" ? "home" : catalogFilter}
                cartCount={totalCartItems}
                wishlistCount={wishlistCount}
                currentUser={currentUser}
                onOpenAuth={() => setIsAuthModalOpen(true)}
                onOpenAdmin={() => navigateTo("/admin")}
                onOpenOrders={() => { setActiveTab("orders"); navigateTo("/orders"); }}
                onOpenFlashSale={() => {
                    setCatalogFilter("flash");
                    navigateTo('/categories/flash');
                    window.scrollTo({ top: 0 });
                }}
                products={products}
                onOpenPen3D={() => {
                    const penProd = products.find((p) => p.id === 'tool-pen-01') || STORE_CATALOG_PRODUCTS.find((p) => p.id === 'tool-pen-01') || null;
                    setStudy3DProduct(penProd);
                }}
                onOpenSellerPortal={openSellerPortal}
                searchQuery={searchQuery}
                onSearchChange={(q) => setSearchQuery(q)}
                onSearchSubmit={(q) => {
                    if (q.trim()) {
                        storeNavigation.search(q.trim());
                    } else {
                        fetchProducts("");
                    }
                }}
            />

            {/* 4. HERO SECTION (Only displayed on Home/Catalog tab) */}
            {activeTab === "catalog" && (
                <>
                    {heroMode === "reel" && <ReelCarouselHero />}
                    <div className="relative z-20 mx-auto mb-2 flex w-full max-w-7xl justify-end px-4 sm:px-6 lg:px-8">
                        <button
                            type="button"
                            onClick={() => setHeroMode(heroMode === "reel" ? "banner" : "reel")}
                            className="min-h-11 rounded-full border border-[#0A5C36]/20 bg-white px-3 text-xs font-semibold text-[#0A5C36] hover:bg-emerald-50"
                        >
                            {heroMode === "reel" ? "Xem Banner Nhà sách" : "Xem 3D Reel Carousel (Chạy qua ngang)"} ›
                        </button>
                    </div>
                    <section className="mx-auto w-full max-w-7xl px-4 pb-6 pt-2 sm:px-6 lg:px-8">
                        <MallHeroShowcase
                            showBanner={heroMode === "banner"}
                            onExploreClick={() => scrollToElementSmooth("#waterfall-feed")}
                            onCategoryClick={(cat) => storeNavigation.category(cat === "pens" ? "stationery" : cat === "gift" ? "gifts" : cat)}
                        />
                    </section>
                </>
            )}

            {/* 5. MAIN CONTENT AREA */}
            <main id="waterfall-feed" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
                {shopeeCheckoutItems ? (
                    <ShopeeCheckoutPage
                        items={shopeeCheckoutItems}
                        recipientName={currentUser?.email ? currentUser.email.split("@")[0] : ""}
                        onBack={() => setShopeeCheckoutItems(null)}
                        onRequireAuth={() => setIsAuthModalOpen(true)}
                        onPlaceOrder={(payload) => {
                            const created = payload.orders?.length ? payload.orders : [payload.order];
                            const ids = new Set(created.map((o) => o.id));
                            setOrders((prev) => [...created, ...prev.filter((o) => !ids.has(o.id))]);
                            void api.getOrders().then(setOrders).catch(() => {});
                            setShopeeCheckoutItems(null);
                            setSelectedProduct(null);
                            setActiveTab("orders");
                            navigateTo("/orders");
                        }}
                    />
                ) : selectedProduct ? (
                    <ProductDetailPage
                        product={selectedProduct}
                        relatedProducts={products.filter((p) => p.id !== selectedProduct.id && p.category === selectedProduct.category)}
                        onBack={() => setSelectedProduct(null)}
                        onAddToCart={(prod, variant, qty) => {
                            setCartLines((prev) => {
                                const existing = prev.find((l) => l.variantId === variant.id);
                                if (existing) {
                                    return prev.map((l) => l.variantId === variant.id ? { ...l, quantity: l.quantity + qty } : l);
                                }
                                return [...prev, {
                                    productId: prod.id,
                                    variantId: variant.id,
                                    sku: variant.sku,
                                    name: `${prod.name} (${variant.name})`,
                                    priceVnd: variant.priceVnd,
                                    quantity: qty,
                                    sellerId: prod.sellerId,
                                    sellerName: prod.sellerName,
                                    warehouseId: prod.warehouseId,
                                }];
                            });
                        }}
                        onBuyNow={(prod, variant, qty) => {
                            setShopeeCheckoutItems([
                                {
                                    productId: prod.id,
                                    variantId: variant.id,
                                    sku: variant.sku,
                                    name: `${prod.name} (${variant.name})`,
                                    priceVnd: variant.priceVnd,
                                    quantity: qty,
                                    sellerId: prod.sellerId,
                                    sellerName: prod.sellerName,
                                    warehouseId: prod.warehouseId,
                                },
                            ]);
                        }}
                        onOpenAssistant={() => setActiveTab("assistant")}
                        onSelectRelated={(rp) => {
                            setSelectedProduct(rp);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        onOpen3DRoom={(prod) => {
                            if (prod.category === "fashion") {
                                setTryOnFashionProduct({ product: prod, mode: "maison-edit" });
                            } else if (prod.category === "tools" || prod.category === "stationery") {
                                setStudy3DProduct(prod);
                            } else if (prod.category === "books") {
                                navigateTo("/categories/books");
                            }
                        }}
                    />
                ) : (
                <>
                {/* TAB 1: CATALOG / WATERFALL FEED */}
                {activeTab === "catalog" && (
                    <div
                        ref={(el) => {
                            if (!el || el.dataset.gsapBound === "1" || typeof window === "undefined") return;
                            const reduced =
                                window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
                                Boolean(window.navigator?.webdriver);
                            el.dataset.gsapBound = "1";
                            if (reduced) return;
                            const blocks = el.querySelectorAll(":scope > section, :scope > div");
                            blocks.forEach((blk) => {
                                gsap.from(blk, {
                                    y: 16,
                                    duration: 0.55,
                                    ease: "power2.out",
                                    clearProps: "transform",
                                    scrollTrigger: {
                                        trigger: blk,
                                        start: "top 90%",
                                        once: true,
                                    },
                                });
                            });
                        }}
                        className="space-y-6"
                    >
                        <DynamicIntentStudio
                            products={products}
                            onSelectProduct={(p) => {
                                setSelectedProduct(p);
                                navigateTo(`/product/${p.id}`);
                            }}
                            onAddToCart={(variant, qty, prod) => {
                                setSelectedProduct(prod);
                                handleAddToCart(variant, qty, prod);
                            }}
                            onOpenSampleRead={(slug) => navigateTo(`/read/${slug}`)}
                        />
                        <SeasonalSpotlightSection
                            products={products}
                            onSelectProduct={(p) => {
                                setSelectedProduct(p);
                                navigateTo(`/product/${p.id}`);
                            }}
                            onAddToCart={(variant, qty, prod) => {
                                setSelectedProduct(prod);
                                handleAddToCart(variant, qty, prod);
                            }}
                            onNavigateCategory={(slug) => navigateTo(`/categories/${slug}`)}
                            onOpenSkinAdvisor={() => {
                                setSkinAdvisorInitialTone(undefined);
                                setIsSkinAdvisorOpen(true);
                            }}
                        />
                        <AgentNegotiationSection
                            products={products}
                            onSelectProduct={(p) => {
                                setSelectedProduct(p);
                                navigateTo(`/product/${p.id}`);
                            }}
                            onAddToCart={(variant, qty, prod) => {
                                setSelectedProduct(prod);
                                handleAddToCart(variant, qty, prod);
                            }}
                        />
                        {/* Feed Header with Recommendation Segmented Tabs */}
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-black/8 pb-3">
                            <div className="flex items-center gap-2">
                                <Heart className="w-5 h-5 text-[#E84E25] fill-current" />
                                <h3 className="font-serif text-2xl font-bold text-[#1d3023] tracking-tight">
                                    Sách và đồ dùng cho bạn <span className="font-sans text-xs font-normal text-[#6D6A63]">(từ các nhà bán)</span>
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
                                            setSelectedProduct(p);
                                            window.scrollTo({ top: 0, behavior: "smooth" });
                                        }}
                                        onReadSample={(slug) => navigateTo(`/read/${slug}`)}
                                        onOpenRunway={product.category === 'fashion' ? (p) => setActiveRunwayLook(p.runwayLookIndex ?? 0) : undefined}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 2: CATEGORY VIEW (Screens 2 & 19 - Breadcrumb, Filter Sidebar, Sort, Product Grid, Empty State) */}
                {activeTab === "category" && (
                    <CatalogCategoryView
                        categoryName={selectedCategoryName}
                        categorySlug={selectedCategorySlug}
                        products={products}
                        onSelectProduct={(p) => setSelectedProduct(p)}
                        onBackToHome={() => {
                            setActiveTab("catalog");
                            setCatalogFilter("all");
                        }}
                        searchQuery={searchQuery}
                        onSearchChange={(q) => setSearchQuery(q)}
                        onOpenReading={() => navigateTo('/read3d')}
                        onOpenFashionSample={() => navigateTo('/fashion-studio')}
                    />
                )}

                {/* TAB 3: WISHLIST VIEW (Screen 20 - Tabs, Bulk Actions, Selection, Quick Cart) */}
                {activeTab === "wishlist" && (
                    <WishlistView
                        onBackToShopping={() => {
                            setActiveTab("catalog");
                            setCatalogFilter("all");
                        }}
                        onSelectProduct={(product) => setSelectedProduct(product)}
                    />
                )}

                {/* TAB 4: CUSTOMER ACCOUNT VIEW (Screens 9, 10, 21, 22) */}
                {activeTab === "account" && (
                    <CustomerAccountView
                        currentUser={currentUser}
                        onLogout={() => {
                            api.logout();
                            setCurrentUser(null);
                            setActiveTab("catalog");
                        }}
                        onBackToStore={() => setActiveTab("catalog")}
                        onNavigate={navigateTo}
                        orders={orders}
                        ordersError={ordersError}
                        ordersLoading={ordersLoading}
                        initialTab="account"
                        onOpenProductDetail={(prodId: string) => {
                            const found = products.find((p) => p.id === prodId);
                            if (found) setSelectedProduct(found);
                        }}
                    />
                )}

                {/* TAB 5: ORDERS TRACKING (Screens 10 & 21 - Multi-Warehouse Orders & Timelines) */}
                {activeTab === "orders" && (
                    <CustomerAccountView
                        currentUser={currentUser}
                        onLogout={() => {
                            api.logout();
                            setCurrentUser(null);
                            setActiveTab("catalog");
                        }}
                        onBackToStore={() => setActiveTab("catalog")}
                        onNavigate={navigateTo}
                        orders={orders}
                        ordersError={ordersError}
                        ordersLoading={ordersLoading}
                        initialTab="orders"
                        onOpenProductDetail={(prodId: string) => {
                            const found = products.find((p) => p.id === prodId);
                            if (found) setSelectedProduct(found);
                        }}
                    />
                )}

                {/* TAB 6: AI ASSISTANT VIEW (Screen 6) */}
                {activeTab === "assistant" && (
                    <div className="py-5">
                        <AssistantChat featuredProducts={products} onSelectProduct={(p) => setSelectedProduct(p)} onOpenSampleRead={(slug) => navigateTo(`/read/${slug}`)} />
                    </div>
                )}
                </>
                )}
            </main>

            {/* 6. FLOATING STICKY ACTION BAR */}
            <aside className="mobile-tool-dock fixed right-3 bottom-6 z-30 flex flex-col gap-2 select-none" aria-label="Công cụ nhanh">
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
                    onClick={() => navigateTo("/categories/books")}
                    className="w-11 h-11 rounded-2xl bg-[#141414] text-white flex items-center justify-center shadow-lg shadow-black/10 hover:bg-[#08482D] transition-colors"
                    title="Thư viện sách 3D Net108Khai"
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

            {/* 8. FOOTER (Soft Mint Harmonized E-Commerce Style) */}
            <footer className="border-t border-[#ded7c9] bg-[#f3eee3] py-10 mt-auto">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6D6A63] font-medium">
                    <div className="flex items-center gap-2">
                        <span className="font-serif font-bold text-[#1b3b29]">Net108Khai</span>
                        <span>•</span>
                        <span>Sách giấy · Đồ dùng học tập · Đọc mẫu miễn phí</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <HeartHandshake className="w-4 h-4 text-[#1b5536]" />
                        <span>Khám phá sách và văn phòng phẩm từ nhiều nhà bán</span>
                    </div>
                </div>
            </footer>

            {/* 9. GLOBAL MODALS & DRAWERS */}
            <ProductDetailModal
                navigation={storeNavigation}
                product={selectedProduct}
                isOpen={!!selectedProduct}
                onClose={() => setSelectedProduct(null)}
                onAddToCart={handleAddToCart}
                onReadSample={(slug) => navigateTo(`/read/${slug}`)}
                onOpenRunway={(look) => setActiveRunwayLook(look ?? 0)}
            />

            <AdvertisementRails />

            <CartDrawer
                navigation={storeNavigation}
                isOpen={isCartOpen}
                onClose={() => setIsCartOpen(false)}
                lines={cartLines}
                totalVnd={totalCartVnd}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onCheckout={() => setIsMultiSellerQuoteOpen(true)}
            />

            <MultiSellerQuoteModal
                navigation={storeNavigation}
                isOpen={isMultiSellerQuoteOpen}
                onClose={() => setIsMultiSellerQuoteOpen(false)}
                lines={cartLines}
                totalVnd={totalCartVnd}
                onOrderBatchSuccess={handleOrderBatchSuccess}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
            />


            <AuthModal
                isOpen={isAuthModalOpen || isForgotPasswordOpen}
                initialMode={isForgotPasswordOpen ? "forgot-password" : "login"}
                onClose={() => { setIsAuthModalOpen(false); setIsForgotPasswordOpen(false); }}
                onAuthSuccess={(user) => {
                    setCurrentUser(user);
                    setIsAuthModalOpen(false);
                    setIsForgotPasswordOpen(false);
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
                    onOpenSellerBackOffice={openSellerPortal}
                />
            )}


            {tryOnFashionProduct && (
                <FashionTryOnModal
                    product={tryOnFashionProduct.product}
                    initialMode={tryOnFashionProduct.mode}
                    onClose={() => setTryOnFashionProduct(null)}
                    onAddToCart={(variant, qty, prod) => {
                        setSelectedProduct(prod);
                        handleAddToCart(variant, qty, prod);
                    }}
                    onAddCustomLines={handleAddCustomLines}
                    onOpenCheckout={() => setIsMultiSellerQuoteOpen(true)}
                    cartCount={totalCartItems}
                />
            )}

            {study3DProduct && (
                <StudyAndStationery3DModal
                    initialProduct={study3DProduct}
                    allCategoryProducts={STORE_CATALOG_PRODUCTS.filter((p) => p.category === (study3DProduct.category ?? "tools"))}
                    categoryTitle={study3DProduct.category === "stationery" ? "4. Văn phòng phẩm 3D" : "3. Đồ dùng học tập 3D"}
                    onClose={() => setStudy3DProduct(null)}
                    onAddToCart={(variant, qty, prod) => {
                        setSelectedProduct(prod);
                        handleAddToCart(variant, qty, prod);
                    }}
                    onOpenCart={() => setIsCartOpen(true)}
                    cartCount={totalCartItems}
                />
            )}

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

            {/* Cây mùa thu QR Đăng nhập ở góc dưới bên trái */}
            <QrTreeWidget
                currentUser={currentUser}
                onAuthSuccess={(user) => {
                    setCurrentUser(user);
                }}
            />

            <SkinToneStyleModal
                isOpen={isSkinAdvisorOpen}
                onClose={() => setIsSkinAdvisorOpen(false)}
                products={products}
                initialTone={skinAdvisorInitialTone}
                onSelectProduct={(p) => {
                    setSelectedProduct(p);
                    setIsSkinAdvisorOpen(false);
                    navigateTo(`/product/${p.id}`);
                }}
                onAddToCart={(variant, qty, prod) => {
                    setSelectedProduct(prod);
                    handleAddToCart(variant, qty, prod);
                }}
            />
        </div>
    );
};
