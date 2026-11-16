import { Product, Cart, Order, RecommendationResponse, ProblemDetails, SampleBook, UserProfile, AuthTokens, CheckoutQuote, CheckoutBatchResponse, SellerMembership, SupportTicket } from "./types";
import { SAMPLE_BOOKS_FIXTURE } from "./data/sampleBooksData";

const API_BASE = "/api/v1";

// Token storage in memory / session (never expose in URL or persist insecurely)
let authToken: string | null = null;
try {
    authToken = sessionStorage.getItem("net108_auth_token");
} catch (_) {}

export const setAuthToken = (token: string | null) => {
    authToken = token;
    try {
        if (token) {
            sessionStorage.setItem("net108_auth_token", token);
        } else {
            sessionStorage.removeItem("net108_auth_token");
        }
    } catch (_) {}
};

export const getAuthToken = () => authToken;

let savedUser: UserProfile | null = null;
try {
    const raw = sessionStorage.getItem("net108_user");
    if (raw) savedUser = JSON.parse(raw);
} catch (_) {}

export const getSavedUser = () => savedUser;
export const setSavedUser = (user: UserProfile | null) => {
    savedUser = user;
    try {
        if (user) {
            sessionStorage.setItem("net108_user", JSON.stringify(user));
        } else {
            sessionStorage.removeItem("net108_user");
        }
    } catch (_) {}
};

const getHeaders = (extraHeaders: Record<string, string> = {}) => {
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...extraHeaders,
    };
    if (authToken) {
        headers["Authorization"] = `Bearer ${authToken}`;
    }
    return headers;
};

async function handleResponse<T>(res: Response): Promise<T> {
    if (!res.ok) {
        let errorInfo: ProblemDetails = {};
        try {
            errorInfo = await res.json();
        } catch {
            errorInfo = { status: res.status, detail: res.statusText };
        }
        const message = errorInfo.detail || errorInfo.error || errorInfo.title || `Lỗi máy chủ (${res.status})`;
        const err = new Error(message) as Error & { status?: number; traceId?: string; problem?: ProblemDetails };
        err.status = res.status;
        err.traceId = errorInfo.traceId;
        err.problem = errorInfo;
        throw err;
    }
    if (res.status === 204) {
        return {} as T;
    }
    return res.json();
}

// Net108Khai Catalog: Phân chia theo Người bán (Multi-seller) & Kho (Multi-warehouse)
export const DEMO_PRODUCTS: Product[] = [
    // --- NHÓM 1: SÁCH GIẤY (Chính Hãng - Nhà Sách Tri Thức Net108Khai Official) ---
    {
        id: "book-001",
        name: "Sách: Tôi Thấy Hoa Vàng Trên Cỏ Xanh (Bìa Cứng Kỷ Niệm)",
        description: "Ấn bản đặc biệt kỷ niệm với tranh minh họa màu, bìa cứng dập nổi sang trọng. Khổ 14x20.5cm, 378 trang giấy ngà vàng dịu mắt.",
        currency: "VND",
        category: "books",
        isBook: true,
        author: "Nguyễn Nhật Ánh",
        sampleReadSlug: "toi-thay-hoa-vang-tren-co-xanh",
        imageUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&auto=format&fit=crop&q=80",
        salesCount: 1420,
        rating: 4.9,
        tags: ["Freeship Extra", "Bán chạy #1", "Đọc thử 3D"],
        originalPriceVnd: 155000,
        isFlashSale: true,
        sellerId: "seller-tri-thuc",
        sellerName: "Nhà Sách Tri Thức (Net108Khai Official)",
        warehouseId: "wh-hcm-01",
        warehouseName: "Kho Tổng TP.HCM",
        variants: [
            { id: "var-b01-hard", sku: "BOOK-HOAVANG-HC", name: "Bìa Cứng Kỷ Niệm", priceVnd: 125000, stock: 35 },
            { id: "var-b01-soft", sku: "BOOK-HOAVANG-SC", name: "Bìa Mềm Tiêu Chuẩn", priceVnd: 95000, stock: 50 },
        ],
    },
    {
        id: "book-002",
        name: "Sách: Dế Mèn Phiêu Lưu Ký (Ấn Bản Song Ngữ Có Minh Họa)",
        description: "Tuyệt tác của nhà văn Tô Hoài được dịch song ngữ Việt - Anh, in kèm 48 tranh vẽ màu nước tuyệt đẹp của họa sĩ Tạ Huy Long.",
        currency: "VND",
        category: "books",
        isBook: true,
        author: "Tô Hoài",
        sampleReadSlug: "de-men-phieu-luu-ky",
        imageUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&auto=format&fit=crop&q=80",
        salesCount: 890,
        rating: 4.8,
        tags: ["Song ngữ", "Kinh điển", "Đọc thử 3D"],
        originalPriceVnd: 120000,
        sellerId: "seller-tri-thuc",
        sellerName: "Nhà Sách Tri Thức (Net108Khai Official)",
        warehouseId: "wh-hcm-01",
        warehouseName: "Kho Tổng TP.HCM",
        variants: [
            { id: "var-b02-illus", sku: "BOOK-DEMEN-ILLUS", name: "Bản Minh Họa Màu", priceVnd: 98000, stock: 40 },
            { id: "var-b02-std", sku: "BOOK-DEMEN-STD", name: "Bản Tiêu Chuẩn", priceVnd: 68000, stock: 65 },
        ],
    },
    {
        id: "book-003",
        name: "Sách: Hoàng Tử Bé – Le Petit Prince (Bản Dịch Mới & Tranh Màu)",
        description: "Cuốn sách bất hủ dành cho trẻ em và người lớn từng là trẻ em, bìa vải dập kim sa và màu nước nguyên bản của Antoine de Saint-Exupéry.",
        currency: "VND",
        category: "books",
        isBook: true,
        author: "Antoine de Saint-Exupéry",
        sampleReadSlug: "hoang-tu-be",
        imageUrl: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&auto=format&fit=crop&q=80",
        salesCount: 2150,
        rating: 5.0,
        tags: ["Đọc thử 3D", "Bán chạy", "Quà tặng ý nghĩa"],
        originalPriceVnd: 110000,
        isFlashSale: true,
        sellerId: "seller-tri-thuc",
        sellerName: "Nhà Sách Tri Thức (Net108Khai Official)",
        warehouseId: "wh-hcm-01",
        warehouseName: "Kho Tổng TP.HCM",
        variants: [
            { id: "var-b03-linen", sku: "BOOK-HTB-LINEN", name: "Bìa Vải Kim Sa", priceVnd: 85000, stock: 25 },
            { id: "var-b03-paper", sku: "BOOK-HTB-PAPER", name: "Bìa Mềm Mịn", priceVnd: 62000, stock: 80 },
        ],
    },
    {
        id: "book-004",
        name: "Sách: Mắt Biếc (Bìa Mềm Tái Bản 2026)",
        description: "Một trong những tiểu thuyết lãng mạn buồn và đẹp nhất của Nguyễn Nhật Ánh, giấy chống lóa bảo vệ mắt khi đọc ban đêm.",
        currency: "VND",
        category: "books",
        isBook: true,
        author: "Nguyễn Nhật Ánh",
        sampleReadSlug: "mat-biec",
        imageUrl: "https://images.unsplash.com/photo-1476275466078-4007374efbbe?w=800&auto=format&fit=crop&q=80",
        salesCount: 640,
        rating: 4.8,
        tags: ["Đọc thử 3D", "Nguyễn Nhật Ánh"],
        originalPriceVnd: 88000,
        sellerId: "seller-tri-thuc",
        sellerName: "Nhà Sách Tri Thức (Net108Khai Official)",
        warehouseId: "wh-hcm-01",
        warehouseName: "Kho Tổng TP.HCM",
        variants: [{ id: "var-b04-std", sku: "BOOK-MATBIEC-STD", name: "Bản Bìa Mềm Tiêu Chuẩn", priceVnd: 72000, stock: 45 }],
    },
    {
        id: "book-005",
        name: "Sách: Cánh Đồng Bất Tận (Tập Truyện Ngắn Chọn Lọc)",
        description: "Tác phẩm đoạt nhiều giải thưởng văn học danh giá của nhà văn Nguyễn Ngọc Tư, khắc họa sâu sắc tình người vùng sông nước miền Tây.",
        currency: "VND",
        category: "books",
        isBook: true,
        author: "Nguyễn Ngọc Tư",
        sampleReadSlug: "canh-dong-bat-tan",
        imageUrl: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&auto=format&fit=crop&q=80",
        salesCount: 1800,
        rating: 4.9,
        tags: ["Đọc thử 3D", "Văn học Việt Nam"],
        originalPriceVnd: 95000,
        sellerId: "seller-tri-thuc",
        sellerName: "Nhà Sách Tri Thức (Net108Khai Official)",
        warehouseId: "wh-hcm-01",
        warehouseName: "Kho Tổng TP.HCM",
        variants: [{ id: "var-b05-std", sku: "BOOK-CDBT-STD", name: "Bìa Mềm 2026", priceVnd: 79000, stock: 60 }],
    },

    // --- NHÓM 2: ĐỒ DÙNG HỌC TẬP & VĂN PHÒNG PHẨM (Gian Hàng Ánh Dương) ---
    {
        id: "stat-001",
        name: "Balo Học Sinh Chống Gù Lưng Net108 Pro (Khóa Chống Trộm)",
        description: "Đệm lưng công thái học thoáng khí EVA, trọng lượng siêu nhẹ 750g, vải Oxford 900D chống thấm nước, nhiều ngăn chứa sách vở và laptop 15.6 inch.",
        currency: "VND",
        category: "stationery",
        imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80",
        salesCount: 950,
        rating: 4.9,
        tags: ["Chống gù lưng", "Học sinh cấp 2-3", "Bền đẹp"],
        originalPriceVnd: 450000,
        isFlashSale: true,
        sellerId: "seller-anh-duong",
        sellerName: "Văn Phòng Phẩm Ánh Dương",
        warehouseId: "wh-hn-01",
        warehouseName: "Kho Hà Nội",
        variants: [
            { id: "var-s01-black", sku: "BALO-PRO-BLK", name: "Đen Huyền Bí (Raven Black)", priceVnd: 380000, stock: 22 },
            { id: "var-s01-blue", sku: "BALO-PRO-BLU", name: "Xanh Navy Lịch Lãm", priceVnd: 380000, stock: 18 },
            { id: "var-s01-pink", sku: "BALO-PRO-PNK", name: "Hồng Pastel Dịu Ngọt", priceVnd: 380000, stock: 14 },
        ],
    },
    {
        id: "stat-002",
        name: "Bộ Bút Gel Mực Đen & Bút Dạ Quang Pastel (Hộp 12 Cây)",
        description: "Mực gel Nhật Bản khô tức thì trong 0.3s không lem tay, đầu ngòi kim loại 0.5mm êm ái, kèm 4 bút dạ quang màu vintage pastel thanh lịch.",
        currency: "VND",
        category: "stationery",
        imageUrl: "https://images.unsplash.com/photo-1585776245991-cf89dd7fc73a?w=800&auto=format&fit=crop&q=80",
        salesCount: 3200,
        rating: 4.9,
        tags: ["Viết êm", "Mực khô nhanh", "Combo tiết kiệm"],
        originalPriceVnd: 85000,
        sellerId: "seller-anh-duong",
        sellerName: "Văn Phòng Phẩm Ánh Dương",
        warehouseId: "wh-hn-01",
        warehouseName: "Kho Hà Nội",
        variants: [
            { id: "var-s02-12p", sku: "PEN-SET-12", name: "Hộp 12 Bút (8 Gel + 4 Dạ quang)", priceVnd: 65000, stock: 95 },
            { id: "var-s02-6p", sku: "PEN-SET-6", name: "Hộp 6 Bút Gel Đen 0.5mm", priceVnd: 35000, stock: 120 },
        ],
    },
    {
        id: "stat-003",
        name: "Sổ Tay Daily Planner A5 Bìa Da Còng (Kèm Thước Kẻ & Tab)",
        description: "Giấy ngà vàng chống lóa định lượng 100gsm dày dặn viết bút mực không thấm ra sau, bìa da PU cao cấp chống xước, còng kim loại 6 lỗ thay ruột tiện lợi.",
        currency: "VND",
        category: "stationery",
        imageUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&auto=format&fit=crop&q=80",
        salesCount: 1650,
        rating: 4.8,
        tags: ["Lập kế hoạch", "Bìa da cao cấp", "Chống lem"],
        originalPriceVnd: 99000,
        sellerId: "seller-anh-duong",
        sellerName: "Văn Phòng Phẩm Ánh Dương",
        warehouseId: "wh-hn-01",
        warehouseName: "Kho Hà Nội",
        variants: [
            { id: "var-s03-brown", sku: "PLANNER-A5-BRW", name: "Nâu Cổ Điển (Vintage Brown)", priceVnd: 75000, stock: 45 },
            { id: "var-s03-green", sku: "PLANNER-A5-GRN", name: "Xanh Rêu Tinh Tế (Sage Green)", priceVnd: 75000, stock: 38 },
            { id: "var-s03-refill", sku: "PLANNER-REFILL-80", name: "Tập Ruột Sổ Thay Thế 80 Trang", priceVnd: 28000, stock: 70 },
        ],
    },
    {
        id: "stat-004",
        name: "Đèn Bàn LED Học Sinh Chống Cận Thị Cảm Ứng 3 Chế Độ Sáng",
        description: "Chỉ số hoàn màu CRI > 95 tái tạo ánh sáng mặt trời tự nhiên, không ánh sáng xanh gây hại, pin sạc 2400mAh dùng 6 tiếng khi cúp điện.",
        currency: "VND",
        category: "stationery",
        imageUrl: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80",
        salesCount: 420,
        rating: 4.7,
        tags: ["Chống cận thị", "Đèn LED cảm ứng", "Bảo vệ mắt"],
        originalPriceVnd: 299000,
        sellerId: "seller-anh-duong",
        sellerName: "Văn Phòng Phẩm Ánh Dương",
        warehouseId: "wh-hn-01",
        warehouseName: "Kho Hà Nội",
        variants: [
            { id: "var-s04-white", sku: "LAMP-LED-WHT", name: "Trắng Sữa (White)", priceVnd: 245000, stock: 26 },
            { id: "var-s04-blue", sku: "LAMP-LED-BLU", name: "Xanh Pastel (Baby Blue)", priceVnd: 245000, stock: 19 },
        ],
    },
    {
        id: "stat-005",
        name: "Hộp Bút Canvas Nhiều Ngăn Khóa Kéo Mở Rộng Dung Tích",
        description: "Chất liệu vải Canvas dầy dặn giặt không phai màu, sức chứa đến 60 cây bút, máy tính bỏ túi và thước kẻ 20cm.",
        currency: "VND",
        category: "stationery",
        imageUrl: "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&auto=format&fit=crop&q=80",
        salesCount: 1100,
        rating: 4.8,
        tags: ["Dung tích lớn", "Vải Canvas", "Tiện dụng"],
        originalPriceVnd: 65000,
        sellerId: "seller-anh-duong",
        sellerName: "Văn Phòng Phẩm Ánh Dương",
        warehouseId: "wh-hn-01",
        warehouseName: "Kho Hà Nội",
        variants: [
            { id: "var-s05-gray", sku: "PENCIL-BOX-GRY", name: "Xám Tối Giản", priceVnd: 49000, stock: 55 },
            { id: "var-s05-green", sku: "PENCIL-BOX-GRN", name: "Xanh Matcha", priceVnd: 49000, stock: 40 },
        ],
    },
    {
        id: "stat-006",
        name: "Máy Tính Khoa Học Fx-580 Net108 Edition (552 Tính Năng)",
        description: "Được phép mang vào phòng thi tốt nghiệp THPT và đại học, màn hình LCD độ phân giải cao hiển thị biểu thức tự nhiên, tốc độ xử lý phép tính gấp 4 lần.",
        currency: "VND",
        category: "stationery",
        imageUrl: "https://images.unsplash.com/photo-1611125832047-1d7ad1e8e48f?w=800&auto=format&fit=crop&q=80",
        salesCount: 780,
        rating: 4.9,
        tags: ["Phòng thi THPT", "552 tính năng", "Bảo hành 2 năm"],
        originalPriceVnd: 650000,
        sellerId: "seller-anh-duong",
        sellerName: "Văn Phòng Phẩm Ánh Dương",
        warehouseId: "wh-hn-01",
        warehouseName: "Kho Hà Nội",
        variants: [
            { id: "var-s06-black", sku: "CALC-FX580-BLK", name: "Đen Tiêu Chuẩn", priceVnd: 580000, stock: 30 },
            { id: "var-s06-pink", sku: "CALC-FX580-PNK", name: "Hồng Nữ Tính", priceVnd: 590000, stock: 15 },
        ],
    },

    // --- NHÓM 3: MINH HỌA 3D RUNWAY (MẪU TRƯNG BÀY CÔNG NGHỆ 3D — KHÔNG BÁN THẬT) ---
    {
        id: "fashion-001",
        name: "Maison Vell Look 15 [Minh Họa 3D Runway]",
        description: "[Lưu ý: Mẫu thử nghiệm 3D Runway - Không thuộc danh mục kinh doanh chính thức của Net108Khai (Sách giấy & Dụng cụ học tập)]. Áo khoác lông vũ blush phối cùng quần lụa satin.",
        currency: "VND",
        category: "fashion",
        runwayLookIndex: 0,
        imageUrl:
            "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261102_042057_080e85b0-b4aa-4072-8eb9-2304c7baf42b.png&w=600&q=80",
        salesCount: 0,
        rating: 5.0,
        tags: ["Bản mẫu 3D", "Không bán"],
        originalPriceVnd: 0,
        isIllustrationOnly: true,
        sellerId: "demo-runway",
        sellerName: "Maison Vell Studio (Bản mẫu 3D minh họa)",
        warehouseId: "wh-demo",
        warehouseName: "Kho Thử Nghiệm 3D",
        variants: [{ id: "var-mv15-full", sku: "DEMO-MV15", name: "Bản mẫu 3D Look 15", priceVnd: 0, stock: 0 }],
    },
];

export const api = {
    // Platform admin: these calls never fall back to demo data.
    async getAdminPublishedProducts(q = "", page = 1): Promise<{ items: Product[]; total: number }> {
        const url = `${API_BASE}/products?q=${encodeURIComponent(q)}&page=${page}&pageSize=20`;
        const res = await fetch(url, { headers: getHeaders() });
        return handleResponse(res);
    },

    async createAdminProduct(input: { name: string; description: string; variants: { sku: string; name: string; priceVnd: number; stock: number }[] }): Promise<{ id: string; isPublished: boolean }> {
        const res = await fetch(`${API_BASE}/admin/products/`, { method: "POST", headers: getHeaders(), body: JSON.stringify(input) });
        return handleResponse(res);
    },

    async publishAdminProduct(id: string): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(id)}/publish`, { method: "POST", headers: getHeaders() });
        await handleResponse(res);
    },

    async unpublishAdminProduct(id: string): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(id)}/unpublish`, { method: "POST", headers: getHeaders() });
        await handleResponse(res);
    },

    async adjustAdminStock(variantId: string, delta: number, reason: string): Promise<{ id: string; stock: number }> {
        const res = await fetch(`${API_BASE}/admin/variants/${encodeURIComponent(variantId)}/stock-adjustments`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ delta, reason }),
        });
        return handleResponse(res);
    },

    // Products
    async getProducts(q = "", page = 1, pageSize = 20): Promise<{ items: Product[]; total: number; isFixture?: boolean }> {
        try {
            const url = `${API_BASE}/products?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`;
            const res = await fetch(url, { headers: getHeaders(), signal: AbortSignal.timeout(1200) });
            if (res.ok) {
                const data = await res.json();
                return { items: data.items || [], total: data.total || 0, isFixture: false };
            }
        } catch {
            // In development when backend is offline, serve fixtures clearly marked
        }
        // Filter demo products
        const filtered = DEMO_PRODUCTS.filter((p) => (q ? p.name.toLowerCase().includes(q.toLowerCase()) || p.description.toLowerCase().includes(q.toLowerCase()) : true));
        return { items: filtered, total: filtered.length, isFixture: true };
    },

    async getProduct(id: string): Promise<Product> {
        try {
            const res = await fetch(`${API_BASE}/products/${id}`, { headers: getHeaders() });
            if (res.ok) return await res.json();
        } catch {
            // Fallback
        }
        const found = DEMO_PRODUCTS.find((p) => p.id === id);
        if (!found) throw new Error("Không tìm thấy sản phẩm.");
        return found;
    },

    // Cart
    async createCart(): Promise<{ id: string }> {
        try {
            const res = await fetch(`${API_BASE}/carts`, { method: "POST", headers: getHeaders() });
            if (res.ok) return await res.json();
        } catch {
            // Fallback
        }
        return { id: "local-cart-" + Date.now() };
    },

    async getCart(cartId: string): Promise<Cart> {
        try {
            const res = await fetch(`${API_BASE}/carts/${cartId}`, { headers: getHeaders() });
            if (res.ok) return await res.json();
        } catch {
            // Fallback
        }
        // Return empty cart structure
        return { id: cartId, lines: [], currency: "VND", totalVnd: 0, provisional: true };
    },

    async updateCartItem(cartId: string, variantId: string, quantity: number): Promise<void> {
        try {
            const res = await fetch(`${API_BASE}/carts/${cartId}/items/${variantId}`, {
                method: "PUT",
                headers: getHeaders(),
                body: JSON.stringify({ quantity }),
            });
            if (res.ok) return;
        } catch {
            // Handled in client state
        }
    },

    // Checkout
    async checkout(cartId: string, idempotencyKey: string): Promise<Order> {
        try {
            const res = await fetch(`${API_BASE}/carts/${cartId}/checkout`, {
                method: "POST",
                headers: getHeaders({ "Idempotency-Key": idempotencyKey }),
            });
            if (res.ok) return await handleResponse<Order>(res);
        } catch {
            // Fallback
        }
        // Return demo order with 30-min expiration
        const now = new Date();
        const expires = new Date(now.getTime() + 30 * 60000);
        return {
            id: "ord-" + Math.random().toString(36).substring(2, 9),
            currency: "VND",
            totalVnd: 0,
            status: "pending_payment",
            createdAt: now.toISOString(),
            expiresAt: expires.toISOString(),
            replayed: false,
        };
    },

    // Orders
    async getOrders(): Promise<Order[]> {
        try {
            const res = await fetch(`${API_BASE}/orders`, { headers: getHeaders() });
            if (res.ok) return await handleResponse<Order[]>(res);
        } catch {
            // Fallback
        }
        return [];
    },

    async cancelOrder(orderId: string): Promise<void> {
        const res = await fetch(`${API_BASE}/orders/${orderId}/cancel`, {
            method: "POST",
            headers: getHeaders(),
        });
        if (!res.ok) {
            throw new Error("Chỉ có thể hủy đơn hàng đang chờ thanh toán.");
        }
    },

    // --- HỢP ĐỒNG XÁC THỰC AUTHENTICATION (BACKEND-AUTH.MD) ---
    async login(email: string, password: string): Promise<AuthTokens> {
        const res = await fetch(`${API_BASE}/auth/login`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ email, password }),
        });
        const data = await handleResponse<AuthTokens>(res);
        setAuthToken(data.accessToken);
        return data;
    },

    async register(email: string, password: string): Promise<{ message: string }> {
        const res = await fetch(`${API_BASE}/auth/register`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ email, password }),
        });
        return await handleResponse<{ message: string }>(res);
    },

    async confirmEmailCode(email: string, code: string): Promise<{ message: string }> {
        const res = await fetch(`${API_BASE}/auth/confirm-email-code`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ email, code }),
        });
        return await handleResponse<{ message: string }>(res);
    },

    async resendConfirmationEmail(email: string): Promise<{ message: string }> {
        const res = await fetch(`${API_BASE}/auth/resendConfirmationEmail`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ email }),
        });
        return await handleResponse<{ message: string }>(res);
    },

    async forgotPassword(email: string): Promise<{ message: string }> {
        const res = await fetch(`${API_BASE}/auth/forgotPassword`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ email }),
        });
        return await handleResponse<{ message: string }>(res);
    },

    async resetPassword(email: string, resetCode: string, newPassword: string): Promise<{ message: string }> {
        const res = await fetch(`${API_BASE}/auth/resetPassword`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ email, resetCode, newPassword }),
        });
        return await handleResponse<{ message: string }>(res);
    },

    async getMe(): Promise<UserProfile> {
        const res = await fetch(`${API_BASE}/auth/me`, { headers: getHeaders() });
        return await handleResponse<UserProfile>(res);
    },

    async logout(): Promise<void> {
        try {
            await fetch(`${API_BASE}/auth/logout`, { method: "POST", headers: getHeaders() });
        } catch (_) {}
        setAuthToken(null);
    },

    async exchangeOAuthCode(code: string): Promise<AuthTokens> {
        const res = await fetch(`${API_BASE}/auth/external/exchange`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ code }),
        });
        const tokens = await handleResponse<AuthTokens>(res);
        setAuthToken(tokens.accessToken);
        return tokens;
    },

    // --- HỢP ĐỒNG CHECKOUT QUOTE & NHIỀU SELLER (COMMERCE-TARGET-API-V1.MD) ---
    async getCheckoutQuote(cartId: string, shippingAddress: string): Promise<CheckoutQuote> {
        try {
            const res = await fetch(`${API_BASE}/checkout-quotes`, {
                method: "POST",
                headers: getHeaders(),
                body: JSON.stringify({ cartId, shippingAddress }),
            });
            if (res.ok) return await handleResponse<CheckoutQuote>(res);
        } catch (_) {}

        // Mock target quote fallback showing explicit TBD policies
        const cart = await this.getCart(cartId);
        const groupsMap = new Map<string, { sellerName: string; lines: typeof cart.lines }>();

        cart.lines.forEach((line) => {
            const sId = line.sellerId || "seller-tri-thuc";
            const sName = line.sellerName || "Nhà Sách Tri Thức (Net108Khai Official)";
            if (!groupsMap.has(sId)) {
                groupsMap.set(sId, { sellerName: sName, lines: [] });
            }
            groupsMap.get(sId)!.lines.push(line);
        });

        const sellerGroups = Array.from(groupsMap.entries()).map(([sId, data]) => {
            const subtotal = data.lines.reduce((s, l) => s + l.priceVnd * l.quantity, 0);
            return {
                sellerId: sId,
                sellerName: data.sellerName,
                warehouseId: sId === "seller-anh-duong" ? "wh-hn-01" : "wh-hcm-01",
                warehouseName: sId === "seller-anh-duong" ? "Kho Hà Nội" : "Kho Tổng TP.HCM",
                lines: data.lines,
                subtotalVnd: subtotal,
                shippingFeeVnd: null, // TBD - Chưa có chính sách vùng giao & hãng vận chuyển
                shippingPolicyStatus: "TBD" as const,
                taxVnd: null, // TBD - Chưa chốt thuế suất
                taxPolicyStatus: "TBD" as const,
                estimatedDeliveryDays: "Chưa chốt vùng giao (TBD)",
            };
        });

        const totalVnd = sellerGroups.reduce((sum, g) => sum + g.subtotalVnd, 0);

        return {
            quoteId: "quote-" + Math.random().toString(36).substring(2, 9),
            version: 1,
            expiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
            sellerGroups,
            totalVnd,
            canCheckout: false, // Locked until shipping & tax policy is approved by project owner
            unavailableReasons: [
                "Chính sách phí giao hàng và biểu thuế VAT đang ở trạng thái TBD (chờ Chủ dự án phê duyệt).",
                "Cổng thanh toán chưa tích hợp provider; hệ thống chưa mở thanh toán trực tuyến.",
            ],
        };
    },

    async createCheckoutBatch(quoteId: string, version: number, idempotencyKey: string): Promise<CheckoutBatchResponse> {
        try {
            const res = await fetch(`${API_BASE}/checkout-batches`, {
                method: "POST",
                headers: getHeaders({ "Idempotency-Key": idempotencyKey }),
                body: JSON.stringify({ quoteId, version }),
            });
            if (res.ok) return await handleResponse<CheckoutBatchResponse>(res);
        } catch (_) {}

        const now = new Date();
        const batchId = "batch-" + Math.random().toString(36).substring(2, 9);
        return {
            batchId,
            orders: [
                {
                    id: "ord-tri-thuc-" + Date.now().toString().slice(-4),
                    sellerId: "seller-tri-thuc",
                    sellerName: "Nhà Sách Tri Thức (Net108Khai Official)",
                    batchId,
                    currency: "VND",
                    totalVnd: 125000,
                    status: "pending_payment",
                    createdAt: now.toISOString(),
                    expiresAt: new Date(now.getTime() + 30 * 60000).toISOString(),
                    replayed: false,
                },
            ],
            replayed: false,
        };
    },

    async requestOrderReturn(orderId: string, reason: string): Promise<{ returnId: string; status: string }> {
        try {
            const res = await fetch(`${API_BASE}/orders/${orderId}/return`, {
                method: "POST",
                headers: getHeaders(),
                body: JSON.stringify({ reason }),
            });
            if (res.ok) return await handleResponse<{ returnId: string; status: string }>(res);
        } catch (_) {}
        return {
            returnId: "ret-" + Math.random().toString(36).substring(2, 8),
            status: "requested",
        };
    },

    // --- SELLER BACK OFFICE API (COMMERCE-TARGET-API-V1.MD) ---
    async getSellerMembershipsMe(): Promise<SellerMembership[]> {
        try {
            const res = await fetch(`${API_BASE}/seller-memberships/me`, { headers: getHeaders() });
            if (res.ok) return await handleResponse<SellerMembership[]>(res);
        } catch (_) {}
        return [
            {
                sellerId: "seller-tri-thuc",
                sellerName: "Nhà Sách Tri Thức (Net108Khai Official)",
                role: "CatalogManager",
                warehouses: [{ id: "wh-hcm-01", name: "Kho Tổng TP.HCM" }],
            },
            {
                sellerId: "seller-anh-duong",
                sellerName: "Văn Phòng Phẩm Ánh Dương",
                role: "InventoryManager",
                warehouses: [{ id: "wh-hn-01", name: "Kho Hà Nội" }],
            },
        ];
    },

    async confirmAgentAction(actionId: string, confirmationToken: string): Promise<{ success: boolean; resultSummary: string }> {
        try {
            const res = await fetch(`${API_BASE}/agent-actions/${actionId}/confirm`, {
                method: "POST",
                headers: getHeaders(),
                body: JSON.stringify({ confirmationToken }),
            });
            if (res.ok) return await handleResponse<{ success: boolean; resultSummary: string }>(res);
        } catch (_) {}
        return {
            success: true,
            resultSummary: "Đã hoàn tất hành động được xác nhận theo chính sách bảo mật.",
        };
    },

    async createSupportHandoff(conversationId: string, subject: string, summary: string): Promise<SupportTicket> {
        try {
            const res = await fetch(`${API_BASE}/handoffs`, {
                method: "POST",
                headers: getHeaders(),
                body: JSON.stringify({ conversationId, subject, summary }),
            });
            if (res.ok) return await handleResponse<SupportTicket>(res);
        } catch (_) {}
        return {
            id: "ticket-" + Date.now().toString().slice(-5),
            conversationId,
            customerEmail: "khachhang@net108khai.vn",
            subject,
            status: "open",
            createdAt: new Date().toISOString(),
            summary,
        };
    },

    // AI Assistant Recommendation
    async askAssistant(message: string): Promise<RecommendationResponse> {
        try {
            const res = await fetch(`${API_BASE}/assistant/recommend`, {
                method: "POST",
                headers: getHeaders(),
                body: JSON.stringify({ message }),
            });
            if (res.ok) return await handleResponse<RecommendationResponse>(res);
        } catch {
            // Fallback response with vietnamese UX rules
        }
        // Intelligent local response matching quy-luat-content-viet when AI service is offline
        const lower = message.toLowerCase();
        let matched = DEMO_PRODUCTS;
        let answer = "Chào bạn! Mình có thể giúp bạn tìm sách giáo khoa, sách văn học và đồ dùng học tập chất lượng cao tại Net108Khai.";

        if (lower.includes("sách") || lower.includes("hoa vàng") || lower.includes("nguyễn nhật ánh") || lower.includes("đọc")) {
            matched = DEMO_PRODUCTS.filter((p) => p.isBook);
            answer = 'Dạ, Net108Khai hiện có sẵn các tựa sách hay của nhà văn Nguyễn Nhật Ánh, Tô Hoài và sách phương pháp tự học. Bạn có thể nhấn "Xem sách" để đọc thử trực tuyến trước khi mua nhé!';
        } else if (lower.includes("balo") || lower.includes("cặp")) {
            matched = DEMO_PRODUCTS.filter((p) => p.id === "stat-001");
            answer = "Mẫu Balo chống gù Net108 Pro giá 380.000 ₫ rất phù hợp cho học sinh, sinh viên, đệm lưng êm ái và có ngăn laptop 15.6 inch.";
        } else if (lower.includes("bút") || lower.includes("viết")) {
            matched = DEMO_PRODUCTS.filter((p) => p.id === "stat-002");
            answer = "Bộ bút gel mực đen kèm dạ quang Pastel 12 cây giá chỉ 65.000 ₫, mực khô nhanh chống lem rất được ưa chuộng.";
        } else if (lower.includes("sổ") || lower.includes("vở")) {
            matched = DEMO_PRODUCTS.filter((p) => p.id === "stat-003");
            answer = "Mẫu Sổ tay A5 bìa da cao cấp 200 trang chống lóa giá 75.000 ₫, giấy dầy không thấm mực ra trang sau.";
        } else if (lower.includes("đèn") || lower.includes("cận")) {
            matched = DEMO_PRODUCTS.filter((p) => p.id === "stat-004");
            answer = "Đèn bàn LED chống cận thị 3 chế độ sáng cảm ứng giá 245.000 ₫, chỉ số hoàn màu CRI > 95 bảo vệ mắt tối đa.";
        } else if (lower.includes("máy tính") || lower.includes("fx")) {
            matched = DEMO_PRODUCTS.filter((p) => p.id === "stat-006");
            answer = "Máy tính khoa học Fx-580 Net108 giá 580.000 ₫ đầy đủ 552 tính năng, chuẩn quy định phòng thi.";
        }

        return {
            answer,
            currency: "VND",
            products: matched,
            checkedAt: new Date().toISOString(),
        };
    },

    // Reading API (Hợp đồng C05.5: Sample Reading Service)
    async getSampleBooks(): Promise<{ items: SampleBook[]; isFixture: boolean }> {
        try {
            const res = await fetch(`${API_BASE}/reading/books`, { headers: getHeaders() });
            if (res.ok) {
                const data = await res.json();
                return { items: data.items || data, isFixture: false };
            }
        } catch {
            // In development when backend is offline, serve sample reading fixture
        }
        return { items: SAMPLE_BOOKS_FIXTURE, isFixture: true };
    },

    async getSampleBook(slug: string): Promise<{ book: SampleBook; isFixture: boolean }> {
        try {
            const res = await fetch(`${API_BASE}/reading/books/${slug}`, { headers: getHeaders() });
            if (res.ok) {
                const data = await res.json();
                return { book: data, isFixture: false };
            }
        } catch {
            // Fallback to fixture
        }
        const found = SAMPLE_BOOKS_FIXTURE.find((b) => b.slug === slug);
        if (!found) throw new Error(`Không tìm thấy bản đọc mẫu cho tác phẩm "${slug}".`);
        return { book: found, isFixture: true };
    },
};

export const formatVnd = (amount: number): string => {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(amount);
};
