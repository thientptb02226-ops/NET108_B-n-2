import { Product, Cart, Order, CustomerAddress, RecommendationResponse, ProblemDetails, SampleBook, UserProfile, AuthTokens, CheckoutQuote, CheckoutBatchResponse, SellerMembership, SupportTicket, AdminInventoryRow, AdminInventoryMovement, AdminStaffAccount, AdminAuditEvent, AdminOverview, AdminOrderSummary, AdminOrderDetail, WmsSeller, WmsWarehouse, WmsWarehouseStock, WmsMovement, WmsSupplier, WmsGrant, PublicAdvertisement, AdminAdvertisement, AdvertisementFormInput, OrderProductSnapshotsResponse, ProductAiSuggestionsResponse, ProductAiPatch, AdminAiActionPreviewResponse, AdminAiActionConfirmResponse, AdminAutomationOverview, AdminChatAttachment, AdminProductDraftVariant, AdminScopedOrderItem, AiOperationRunItem, AdminExceptionItem, AutonomyPolicyItem, AdminCommandResponse, BookAdvisorResponse, BookTopicsOverviewResponse, VoucherEventConfig, VoucherGameCompleteResponse, VoucherItem, VoucherClaimItem, VoucherValidateResponse, AdminVouchersResponse, VoucherUpsertInput, ShopChatSellerItem, ShopChatThreadItem, ShopChatMessageItem, LoyaltySummaryResponse, ReadingSampleListItem, ReadingSampleDetail, ReadingChapterResponse, LibraryBookCatalogItem } from "./types";

import { withStationeryModel } from './data/stationeryModels';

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
        const detail = errorInfo.detail === 'LockedOut'
            ? 'Tài khoản đang bị khóa đăng nhập. Nếu vừa nhập sai mật khẩu nhiều lần, hãy chờ 15 phút rồi thử lại; nếu vẫn bị khóa, liên hệ quản trị viên.'
            : errorInfo.detail;
        const message = res.status === 429
            ? 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng đợi khoảng một phút rồi thử lại.'
            : res.status >= 500
                ? 'Dịch vụ đang tạm gián đoạn. Vui lòng thử lại sau.'
                : detail || errorInfo.error || errorInfo.title || `Yêu cầu thất bại (${res.status})`;
        const err = new Error(message) as Error & { status?: number; traceId?: string; problem?: ProblemDetails };
        err.status = res.status;
        err.traceId = errorInfo.traceId;
        err.problem = errorInfo;
        throw err;
    }
    if (res.status === 204) {
        return {} as T;
    }
    if (typeof res.text === "function") {
        const text = await res.text();
        if (!text.trim()) {
            return {} as T;
        }
        return JSON.parse(text) as T;
    }
    return res.json();
}

export const api = {
    // Platform admin: these calls never fall back to demo data.
    async getAdminOverview(): Promise<AdminOverview> {
        const res = await fetch(`${API_BASE}/admin/overview`, { headers: getHeaders() });
        return handleResponse(res);
    },
    async getWmsSellers(): Promise<{ items: WmsSeller[] }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/sellers`, { headers: getHeaders() }));
    },
    async createWmsSeller(name: string): Promise<{ id: string }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/sellers`, { method: "POST", headers: getHeaders(), body: JSON.stringify({ name }) }));
    },
    async getWmsWarehouses(): Promise<{ items: WmsWarehouse[] }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/warehouses`, { headers: getHeaders() }));
    },
    async getWmsSuppliers(): Promise<{ items: WmsSupplier[] }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/suppliers`, { headers: getHeaders() }));
    },
    async getWmsGrants(userId = ""): Promise<{ items: WmsGrant[] }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/grants?userId=${encodeURIComponent(userId)}`, { headers: getHeaders() }));
    },
    async grantWmsWarehouse(userId: string, warehouseId: string): Promise<void> {
        await handleResponse(await fetch(`${API_BASE}/admin/wms/grants`, { method: "POST", headers: getHeaders(), body: JSON.stringify({ userId, warehouseId }) }));
    },
    async revokeWmsWarehouse(userId: string, warehouseId: string): Promise<void> {
        await handleResponse(await fetch(`${API_BASE}/admin/wms/grants/${encodeURIComponent(warehouseId)}/${encodeURIComponent(userId)}`, { method: "DELETE", headers: getHeaders() }));
    },
    async createWmsSupplier(input: { sellerId: string; code: string; name: string; phone?: string; email?: string }): Promise<{ id: string }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/suppliers`, { method: "POST", headers: getHeaders(), body: JSON.stringify(input) }));
    },
    async updateWmsSupplier(input: WmsSupplier): Promise<void> {
        await handleResponse(await fetch(`${API_BASE}/admin/wms/suppliers/${encodeURIComponent(input.id)}`, { method: "PUT", headers: getHeaders(), body: JSON.stringify(input) }));
    },
    async createWmsWarehouse(sellerId: string, code: string, name: string): Promise<{ id: string }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/warehouses`, { method: "POST", headers: getHeaders(), body: JSON.stringify({ sellerId, code, name }) }));
    },
    async getWmsWarehouseStock(id: string): Promise<{ items: WmsWarehouseStock[] }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/warehouses/${encodeURIComponent(id)}/stock`, { headers: getHeaders() }));
    },
    async getWmsWarehouseMovements(id: string): Promise<{ items: WmsMovement[]; total: number }> {
        return handleResponse(await fetch(`${API_BASE}/admin/wms/warehouses/${encodeURIComponent(id)}/movements`, { headers: getHeaders() }));
    },
    async transferWmsStock(variantId: string, fromWarehouseId: string, toWarehouseId: string, quantity: number, reason: string): Promise<void> {
        await handleResponse(await fetch(`${API_BASE}/admin/wms/transfers`, { method: "POST", headers: getHeaders(), body: JSON.stringify({ variantId, fromWarehouseId, toWarehouseId, quantity, reason }) }));
    },
    async getAdminOrders(status = "", page = 1): Promise<{ items: AdminOrderSummary[]; total: number }> {
        const res = await fetch(`${API_BASE}/admin/orders/?page=${page}&pageSize=20${status ? `&status=${encodeURIComponent(status)}` : ""}`, { headers: getHeaders() });
        return handleResponse(res);
    },
    async getAdminOrder(id: string): Promise<AdminOrderDetail> {
        const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(id)}`, { headers: getHeaders() });
        return handleResponse(res);
    },
    async updateAdminOrderStatus(id: string, toStatus: string): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(id)}/status`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ toStatus }),
        });
        await handleResponse(res);
    },
    async getAdminProducts(q = "", page = 1): Promise<{ items: Product[]; total: number }> {
        const url = `${API_BASE}/admin/products/?q=${encodeURIComponent(q)}&page=${page}&pageSize=20`;
        const res = await fetch(url, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getAdminInventory(q = "", page = 1): Promise<{ items: AdminInventoryRow[]; total: number }> {
        const res = await fetch(`${API_BASE}/admin/inventory/?q=${encodeURIComponent(q)}&page=${page}&pageSize=50`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getAdminInventoryMovements(variantId: string): Promise<{ items: AdminInventoryMovement[]; total: number }> {
        const res = await fetch(`${API_BASE}/admin/inventory/${encodeURIComponent(variantId)}/movements?pageSize=50`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getAdminStaff(q = "", page = 1): Promise<{ items: AdminStaffAccount[]; total: number }> {
        const res = await fetch(`${API_BASE}/admin/staff/?q=${encodeURIComponent(q)}&page=${page}&pageSize=20`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getAdminStaffAudit(page = 1): Promise<{ items: AdminAuditEvent[]; total: number }> {
        const res = await fetch(`${API_BASE}/admin/staff/audit?page=${page}`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async setAdminStaffRole(id: string, role: string, enabled: boolean): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/staff/${encodeURIComponent(id)}/roles`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ role, enabled }),
        });
        await handleResponse(res);
    },

    async setAdminStaffLock(id: string, locked: boolean): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/staff/${encodeURIComponent(id)}/lock`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ locked }),
        });
        await handleResponse(res);
    },

    async createAdminProduct(input: { name: string; description: string; category: NonNullable<Product['category']>; imageUrl?: string | null; model3dUrl?: string | null; sellerId?: string | null; variants: { sku: string; name: string; priceVnd: number; stock: number }[] }): Promise<{ id: string; isPublished: boolean }> {
        const res = await fetch(`${API_BASE}/admin/products/`, { method: "POST", headers: getHeaders(), body: JSON.stringify(input) });
        return handleResponse(res);
    },

    async updateAdminProduct(id: string, input: { name: string; description: string; category?: Product['category']; imageUrl?: string | null; model3dUrl?: string | null }): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(id)}`, {
            method: "PUT", headers: getHeaders(), body: JSON.stringify(input),
        });
        await handleResponse(res);
    },

    async uploadProductAsset(file: File, signal?: AbortSignal): Promise<{ url: string; kind: 'image' | 'model' | 'video'; size: number }> {
        const body = new FormData();
        body.append('file', file);
        const headers = getHeaders();
        delete headers['Content-Type'];
        const res = await fetch(`${API_BASE}/admin/product-assets`, { method: 'POST', headers, body, signal });
        return handleResponse(res);
    },

    async deleteAdminProduct(id: string): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(id)}`, {
            method: "DELETE", headers: getHeaders(),
        });
        await handleResponse(res);
    },

    async updateAdminVariant(id: string, input: { name: string; priceVnd: number; isActive: boolean }): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/variants/${encodeURIComponent(id)}`, {
            method: "PUT", headers: getHeaders(), body: JSON.stringify(input),
        });
        await handleResponse(res);
    },

    async getPublicAdvertisements(): Promise<{ items: PublicAdvertisement[] }> {
        const res = await fetch(`${API_BASE}/advertisements`, { headers: getHeaders() });
        return handleResponse<{ items: PublicAdvertisement[] }>(res);
    },

    async getAdminAdvertisements(q = "", page = 1, pageSize = 20): Promise<{ items: AdminAdvertisement[]; total: number; page: number; pageSize: number }> {
        const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
        if (q.trim()) params.set("q", q.trim());
        const res = await fetch(`${API_BASE}/admin/advertisements/?${params.toString()}`, { headers: getHeaders() });
        return handleResponse<{ items: AdminAdvertisement[]; total: number; page: number; pageSize: number }>(res);
    },

    async getAdminAdvertisement(id: string): Promise<AdminAdvertisement> {
        const res = await fetch(`${API_BASE}/admin/advertisements/${encodeURIComponent(id)}`, { headers: getHeaders() });
        return handleResponse<AdminAdvertisement>(res);
    },

    async createAdminAdvertisement(input: AdvertisementFormInput): Promise<AdminAdvertisement> {
        const res = await fetch(`${API_BASE}/admin/advertisements/`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify(input),
        });
        return handleResponse<AdminAdvertisement>(res);
    },

    async updateAdminAdvertisement(id: string, input: AdvertisementFormInput & { version: number }): Promise<AdminAdvertisement> {
        const res = await fetch(`${API_BASE}/admin/advertisements/${encodeURIComponent(id)}`, {
            method: "PUT", headers: getHeaders(), body: JSON.stringify(input),
        });
        return handleResponse<AdminAdvertisement>(res);
    },

    async deleteAdminAdvertisement(id: string): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/advertisements/${encodeURIComponent(id)}`, {
            method: "DELETE", headers: getHeaders(),
        });
        await handleResponse(res);
    },

    async publishAdminProduct(id: string): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(id)}/publish`, { method: "POST", headers: getHeaders() });
        await handleResponse(res);
    },

    async unpublishAdminProduct(id: string): Promise<void> {
        const res = await fetch(`${API_BASE}/admin/products/${encodeURIComponent(id)}/unpublish`, { method: "POST", headers: getHeaders() });
        await handleResponse(res);
    },

    async adjustAdminStock(variantId: string, delta: number, reason: string, warehouseId?: string): Promise<{ id: string; stock: number }> {
        const res = await fetch(`${API_BASE}/admin/variants/${encodeURIComponent(variantId)}/stock-adjustments`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ delta, reason, warehouseId }),
        });
        return handleResponse(res);
    },

    // Products
    async getProducts(q = "", page = 1, pageSize = 20, category?: Product['category']): Promise<{ items: Product[]; total: number; isFixture?: boolean }> {
        const url = `${API_BASE}/products?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}${category ? `&category=${encodeURIComponent(category)}` : ''}`;
        const res = await fetch(url, { headers: getHeaders(), signal: AbortSignal.timeout(8000) });
        const data = await handleResponse<{ items: Product[]; total: number }>(res);
        return { items: data.items.map(withStationeryModel), total: data.total, isFixture: false };
    },

    async getProduct(id: string): Promise<Product> {
        const res = await fetch(`${API_BASE}/products/${encodeURIComponent(id)}`, { headers: getHeaders() });
        return withStationeryModel(await handleResponse<Product>(res));
    },

    // Cart
    async createCart(): Promise<{ id: string }> {
        const res = await fetch(`${API_BASE}/carts`, { method: "POST", headers: getHeaders() });
        return handleResponse<{ id: string }>(res);
    },

    async getCart(cartId: string): Promise<Cart> {
        const res = await fetch(`${API_BASE}/carts/${encodeURIComponent(cartId)}`, { headers: getHeaders() });
        return handleResponse<Cart>(res);
    },

    async updateCartItem(cartId: string, variantId: string, quantity: number): Promise<void> {
        const res = await fetch(`${API_BASE}/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(variantId)}`, {
            method: "PUT", headers: getHeaders(), body: JSON.stringify({ quantity }),
        });
        await handleResponse(res);
    },

    // Checkout
    async getAddresses(): Promise<CustomerAddress[]> {
        const res = await fetch(`${API_BASE}/me/addresses`, { headers: getHeaders() });
        const data = await handleResponse<{ items: CustomerAddress[] }>(res);
        return data.items;
    },

    async saveAddress(input: Omit<CustomerAddress, 'id'>, id?: string): Promise<CustomerAddress> {
        const res = await fetch(`${API_BASE}/me/addresses${id ? `/${encodeURIComponent(id)}` : ''}`, {
            method: id ? "PUT" : "POST", headers: getHeaders(), body: JSON.stringify(input),
        });
        return handleResponse<CustomerAddress>(res);
    },

    async deleteAddress(id: string): Promise<void> {
        const res = await fetch(`${API_BASE}/me/addresses/${encodeURIComponent(id)}`, {
            method: "DELETE", headers: getHeaders(),
        });
        await handleResponse(res);
    },

    async checkout(cartId: string, idempotencyKey: string, input?: {
        addressId?: string;
        deliveryAddress?: { recipientName: string; phone: string; addressLine: string; district: string; city: string; ward?: string | null };
        paymentMethod?: "bank_transfer" | "cash_on_delivery" | "card";
    }): Promise<Order> {
        const res = await fetch(`${API_BASE}/carts/${encodeURIComponent(cartId)}/checkout`, {
            method: "POST", headers: getHeaders({ "Idempotency-Key": idempotencyKey }),
            ...(input ? { body: JSON.stringify(input) } : {}),
        });
        return handleResponse<Order>(res);
    },

    // Orders
    async getOrders(): Promise<Order[]> {
        const res = await fetch(`${API_BASE}/orders`, { headers: getHeaders() });
        const data = await handleResponse<{ items: Order[] }>(res);
        return data.items.map((order) => ({ ...order, currency: "VND" }));
    },

    async getOrder(orderId: string): Promise<Order> {
        const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}`, { headers: getHeaders() });
        const order = await handleResponse<Order>(res);
        return { ...order, currency: "VND" };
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

    async getCheckoutQuote(
        cartId: string,
        addressInput:
            | string
            | {
                addressId?: string;
                deliveryAddress?: {
                    recipientName: string;
                    phone: string;
                    addressLine: string;
                    district: string;
                    city: string;
                    ward?: string | null;
                };
            }
    ): Promise<CheckoutQuote> {
        let body: Record<string, unknown>;
        if (typeof addressInput === "string") {
            const parts = addressInput.split(",").map((s) => s.trim()).filter(Boolean);
            body = {
                cartId,
                deliveryAddress: {
                    recipientName: "Khách hàng",
                    phone: "0900000000",
                    addressLine: parts[0] || addressInput.trim() || "Địa chỉ giao hàng",
                    district: parts[1] || "Chưa xác định",
                    city: parts.slice(2).join(", ") || parts[1] || "TP. Hồ Chí Minh",
                },
            };
        } else if (addressInput.addressId) {
            body = { cartId, addressId: addressInput.addressId };
        } else {
            body = { cartId, deliveryAddress: addressInput.deliveryAddress };
        }
        const res = await fetch(`${API_BASE}/checkout-quotes`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(body),
        });
        const raw = await handleResponse<any>(res);
        return {
            ...raw,
            quoteId: raw.quoteId ?? raw.id,
            version: raw.version ?? 1,
            expiresAt: raw.expiresAt,
            subtotalVnd: raw.subtotalVnd ?? 0,
            shippingFeeVnd: raw.shippingFeeVnd ?? raw.shippingVnd ?? 0,
            totalVnd: raw.totalVnd ?? 0,
            sellerGroups: raw.sellerGroups ?? [],
            canCheckout: raw.canCheckout ?? true,
            unavailableReasons: raw.unavailableReasons ?? [],
        };
    },

    async createCheckoutBatch(
        quoteId: string,
        version: number,
        idempotencyKey: string,
        paymentMethod: "bank_transfer" | "cash_on_delivery" | "card" = "bank_transfer"
    ): Promise<CheckoutBatchResponse> {
        const res = await fetch(`${API_BASE}/checkout-batches`, {
            method: "POST",
            headers: getHeaders({ "Idempotency-Key": idempotencyKey }),
            body: JSON.stringify({ quoteId, version, paymentMethod }),
        });
        const raw = await handleResponse<any>(res);
        return {
            ...raw,
            batchId: raw.batchId ?? raw.id,
            replayed: !!raw.replayed,
            orders: (raw.orders ?? []).map((o: any) => ({
                ...o,
                currency: o.currency ?? "VND",
                createdAt: o.createdAt ?? raw.createdAt ?? new Date().toISOString(),
            })),
        };
    },

    async requestOrderReturn(
        orderId: string,
        reason: string,
        lines?: { orderItemId: string; quantity: number }[]
    ): Promise<{ id?: string; returnId?: string; status: string }> {
        const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/returns`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(lines && lines.length > 0 ? { reason, lines } : { reason }),
        });
        return handleResponse<{ id?: string; returnId?: string; status: string }>(res);
    },

    async getOrderShipments(orderId: string): Promise<{
        items: {
            id: string;
            warehouseCode?: string;
            warehouseName?: string;
            status: string;
            trackingCode?: string | null;
            updatedAt?: string;
            history?: { fromStatus?: string | null; toStatus: string; changedAt: string; note?: string | null }[];
        }[];
    }> {
        const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/shipments`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getOrderReturns(orderId: string): Promise<{
        items: {
            id: string;
            status: "pending" | "approved" | "rejected" | string;
            reason: string;
            createdAt: string;
            decidedAt?: string | null;
            decisionNote?: string | null;
        }[];
    }> {
        const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/returns`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getAdminReturns(status = ""): Promise<{
        items: { id: string; orderId: string; status: string; reason: string; createdAt: string; decidedAt?: string | null }[];
    }> {
        const params = new URLSearchParams();
        if (status) params.set("status", status);
        const qs = params.toString() ? `?${params.toString()}` : "";
        const res = await fetch(`${API_BASE}/admin/returns${qs}`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async decideAdminReturn(id: string, approve: boolean, note?: string): Promise<{ id: string; status: string }> {
        const res = await fetch(`${API_BASE}/admin/returns/${encodeURIComponent(id)}/decision`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ approve, note }),
        });
        return handleResponse(res);
    },

    async getAdminKnowledge(q = ""): Promise<{
        items: {
            id: string;
            slug?: string;
            title: string;
            audience?: string;
            locale?: string;
            status: "draft" | "approved" | "withdrawn" | string;
            version: number;
            effectiveFrom?: string | null;
            effectiveTo?: string | null;
            updatedAt?: string;
        }[];
    }> {
        const params = new URLSearchParams();
        if (q.trim()) params.set("q", q.trim());
        const qs = params.toString() ? `?${params.toString()}` : "";
        const res = await fetch(`${API_BASE}/admin/knowledge${qs}`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getAdminKnowledgeRevisions(id: string): Promise<{
        items: { id: string; version: number; status: string; createdAt: string; title?: string }[];
    }> {
        const res = await fetch(`${API_BASE}/admin/knowledge/${encodeURIComponent(id)}/revisions`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async approveAdminKnowledge(id: string): Promise<{ id: string; status: string; version?: number }> {
        const res = await fetch(`${API_BASE}/admin/knowledge/${encodeURIComponent(id)}/approve`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async withdrawAdminKnowledge(id: string): Promise<{ id: string; status: string; version?: number }> {
        const res = await fetch(`${API_BASE}/admin/knowledge/${encodeURIComponent(id)}/withdraw`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async getSellerMembershipsMe(): Promise<SellerMembership[]> {
        const res = await fetch(`${API_BASE}/seller-memberships/me`, { headers: getHeaders() });
        return handleResponse<SellerMembership[]>(res);
    },

    async confirmAgentAction(actionId: string, confirmationToken: string): Promise<{ success?: boolean; resultSummary?: string; id?: string; status?: string }> {
        const res = await fetch(`${API_BASE}/assistant/actions/${encodeURIComponent(actionId)}/confirm`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ confirmationToken }),
        });
        return handleResponse<{ success?: boolean; resultSummary?: string; id?: string; status?: string }>(res);
    },

    async rejectAgentAction(actionId: string): Promise<{ id?: string; status?: string }> {
        const res = await fetch(`${API_BASE}/assistant/actions/${encodeURIComponent(actionId)}/reject`, {
            method: "POST", headers: getHeaders(),
        });
        return handleResponse<{ id?: string; status?: string }>(res);
    },

    async previewAssistantCartAction(cartId: string, variantId: string, quantity: number): Promise<{ id: string; confirmationToken: string; expiresAt: string }> {
        const res = await fetch(`${API_BASE}/assistant/actions/cart/preview`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ cartId, variantId, quantity }),
        });
        return handleResponse(res);
    },

    async confirmAssistantCartAction(actionId: string, confirmationToken: string): Promise<{ id: string; status: string }> {
        const res = await fetch(`${API_BASE}/assistant/actions/${encodeURIComponent(actionId)}/cart/confirm`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ confirmationToken }),
        });
        return handleResponse(res);
    },

    async undoAssistantCartAction(actionId: string): Promise<{ id: string; status: string }> {
        const res = await fetch(`${API_BASE}/assistant/actions/${encodeURIComponent(actionId)}/cart/undo`, {
            method: "POST", headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async createSupportHandoff(conversationId: string, subject: string, summary: string): Promise<SupportTicket> {
        const res = await fetch(`${API_BASE}/handoffs`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ conversationId, subject, summary }),
        });
        return handleResponse<SupportTicket>(res);
    },
    // AI Assistant Recommendation: server response only; never invent stock or prices.
    async askAssistant(message: string): Promise<RecommendationResponse> {
        const res = await fetch(`${API_BASE}/assistant/recommend`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ message }),
        });
        return handleResponse<RecommendationResponse>(res);
    },
    async adminAiChat(message: string): Promise<{ reply: string; model?: string }> {
        const res = await fetch(`${API_BASE}/admin/ai/chat`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ message }),
        });
        return handleResponse<{ reply: string; model?: string }>(res);
    },
    async customerAiChat(message: string): Promise<{ reply: string; model?: string; provider?: string }> {
        const res = await fetch(`${API_BASE}/assistant/chat`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ message }),
        });
        return handleResponse<{ reply: string; model?: string; provider?: string }>(res);
    },
    async getAssistantStatus(): Promise<AssistantStatusResponse> {
        const res = await fetch(`${API_BASE}/assistant/status`, { headers: getHeaders() });
        return handleResponse<AssistantStatusResponse>(res);
    },
    async analyzeIntentStorefrontAi(payload: {
        query: string;
        maxBudgetVnd?: number | null;
        skinToneLabel?: string | null;
        heightCm?: number | null;
        weightKg?: number | null;
    }): Promise<IntentStorefrontAiResponse> {
        const res = await fetch(`${API_BASE}/assistant/intent-storefront`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<IntentStorefrontAiResponse>(res);
    },
    async generateNegotiationDialogueAi(
        payload: NegotiateDialogueAiRequest
    ): Promise<NegotiateDialogueAiResponse> {
        const res = await fetch(`${API_BASE}/assistant/negotiate`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<NegotiateDialogueAiResponse>(res);
    },
    async getOrderProductSnapshots(orderId: string): Promise<OrderProductSnapshotsResponse> {
        const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/product-snapshots`, {
            headers: getHeaders(),
        });
        return handleResponse<OrderProductSnapshotsResponse>(res);
    },
    async getAdminOrderProductSnapshots(orderId: string): Promise<OrderProductSnapshotsResponse> {
        const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderId)}/product-snapshots`, {
            headers: getHeaders(),
        });
        return handleResponse<OrderProductSnapshotsResponse>(res);
    },
    async suggestAdminProductContent(payload: {
        brief: string;
        productId?: string;
        draft?: { name?: string; description?: string; category?: string };
    }): Promise<ProductAiSuggestionsResponse> {
        const res = await fetch(`${API_BASE}/admin/ai/product-suggestions`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<ProductAiSuggestionsResponse>(res);
    },
    async previewAdminAiProductPatch(payload: {
        productId: string;
        patch: ProductAiPatch;
    }): Promise<AdminAiActionPreviewResponse> {
        const res = await fetch(`${API_BASE}/admin/ai/actions/preview`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<AdminAiActionPreviewResponse>(res);
    },
    async confirmAdminAiProductPatch(actionId: string, confirmationToken: string): Promise<AdminAiActionConfirmResponse> {
        const res = await fetch(`${API_BASE}/admin/ai/actions/${encodeURIComponent(actionId)}/confirm`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ confirmationToken }),
        });
        return handleResponse<AdminAiActionConfirmResponse>(res);
    },
    // Reading samples are served only when approved by the backend.
    async getSampleBooks(): Promise<{ items: SampleBook[]; isFixture: boolean }> {
        const res = await fetch(`${API_BASE}/reading/books`, { headers: getHeaders() });
        const data = await handleResponse<{ items: SampleBook[] }>(res);
        return { items: data.items, isFixture: false };
    },

    async getSampleBook(slug: string): Promise<{ book: SampleBook; isFixture: boolean }> {
        const res = await fetch(`${API_BASE}/reading/books/${encodeURIComponent(slug)}`, { headers: getHeaders() });
        return { book: await handleResponse<SampleBook>(res), isFixture: false };
    },

    async createQrLoginSession(): Promise<{ sessionId: string; status: string; expiresAtUtc: string; expiresInSeconds: number }> {
        const res = await fetch(`${API_BASE}/auth/qr/create`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async scanQrLoginSession(sessionId: string): Promise<{ status: string; expiresAtUtc?: string }> {
        const res = await fetch(`${API_BASE}/auth/qr/${encodeURIComponent(sessionId)}/scan`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async approveQrLoginSession(sessionId: string): Promise<{ ok: boolean; status: string; email?: string }> {
        const res = await fetch(`${API_BASE}/auth/qr/${encodeURIComponent(sessionId)}/approve`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async rejectQrLoginSession(sessionId: string): Promise<{ ok: boolean; status: string }> {
        const res = await fetch(`${API_BASE}/auth/qr/${encodeURIComponent(sessionId)}/reject`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async getQrLoginStatus(sessionId: string): Promise<{ status: string; accessToken?: string; refreshToken?: string; expiresAtUtc?: string }> {
        const res = await fetch(`${API_BASE}/auth/qr/${encodeURIComponent(sessionId)}/status`, {
            method: "GET",
            headers: getHeaders(),
        });
        const data = await handleResponse<{ status?: string; accessToken?: string; refreshToken?: string; expiresAtUtc?: string }>(res);
        if (data?.accessToken) {
            setAuthToken(data.accessToken);
            return { status: "approved", accessToken: data.accessToken, refreshToken: data.refreshToken };
        }
        return { status: data?.status || "pending", expiresAtUtc: data?.expiresAtUtc };
    },

    // --- AI-Native Admin Automation & Book Advisor ---
    async getAutomationOverview(sellerId?: string): Promise<AdminAutomationOverview> {
        const q = sellerId ? `?sellerId=${encodeURIComponent(sellerId)}` : "";
        const res = await fetch(`${API_BASE}/admin/automation/overview${q}`, { headers: getHeaders() });
        return handleResponse<AdminAutomationOverview>(res);
    },

    async getAutomationOrders(filter?: string, sellerId?: string): Promise<{ items: AdminScopedOrderItem[] }> {
        const params = new URLSearchParams();
        if (filter) params.set("filter", filter);
        if (sellerId) params.set("sellerId", sellerId);
        const qs = params.toString() ? `?${params.toString()}` : "";
        const res = await fetch(`${API_BASE}/admin/automation/orders${qs}`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async sendPaymentWebhook(payload: {
        orderId?: string;
        orderCode?: string;
        paymentTransactionId: string;
        amountVnd?: number;
        warehouseId?: string;
        shippingMethod?: string;
        overrideMode?: string;
        simulateCarrierMode?: string;
        simulateNotifyFailure?: boolean;
    }): Promise<{ deduplicated: boolean; message?: string; runId?: string; run?: AiOperationRunItem }> {
        const res = await fetch(`${API_BASE}/admin/automation/webhooks/payment`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async triggerAutomationSweep(sellerId?: string): Promise<{ scannedCount: number; processedCount: number; message: string }> {
        const q = sellerId ? `?sellerId=${encodeURIComponent(sellerId)}` : "";
        const res = await fetch(`${API_BASE}/admin/automation/sweep${q}`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async sendAdminAutomationCommand(payload: {
        message: string;
        uiContext?: { route?: string; sellerId?: string; selectedOrderId?: string; selectedIds?: string[] };
        executeMode?: string;
        clarificationAnswer?: string;
        source?: string;
        attachments?: AdminChatAttachment[];
    }): Promise<AdminCommandResponse> {
        const res = await fetch(`${API_BASE}/admin/automation/commands`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async getAutomationRuns(params?: { q?: string; status?: string; triggerSource?: string }): Promise<{ items: AiOperationRunItem[] }> {
        const qs = new URLSearchParams();
        if (params?.q) qs.set("q", params.q);
        if (params?.status) qs.set("status", params.status);
        if (params?.triggerSource) qs.set("triggerSource", params.triggerSource);
        const query = qs.toString() ? `?${qs.toString()}` : "";
        const res = await fetch(`${API_BASE}/admin/automation/runs${query}`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getAutomationExceptions(): Promise<{ items: AdminExceptionItem[] }> {
        const res = await fetch(`${API_BASE}/admin/automation/exceptions`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async approveAutomationRun(
        runId: string,
        overrides?: {
            name?: string;
            description?: string;
            category?: string;
            publishImmediately?: boolean;
            variants?: AdminProductDraftVariant[];
        }
    ): Promise<{
        message?: string;
        run?: AiOperationRunItem;
        productId?: string;
        productName?: string;
        isPublished?: boolean;
        productUrl?: string;
    }> {
        const res = await fetch(`${API_BASE}/admin/automation/runs/${encodeURIComponent(runId)}/approve`, {
            method: "POST",
            headers: getHeaders(),
            ...(overrides ? { body: JSON.stringify(overrides) } : {}),
        });
        return handleResponse(res);
    },

    async rejectAutomationRun(runId: string, reason?: string): Promise<{ status: string; message?: string }> {
        const res = await fetch(`${API_BASE}/admin/automation/runs/${encodeURIComponent(runId)}/reject`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ reason }),
        });
        return handleResponse(res);
    },

    async retryAutomationRun(runId: string, step?: string, simulateNotifyFailure = false): Promise<{ message?: string; run?: AiOperationRunItem }> {
        const res = await fetch(`${API_BASE}/admin/automation/runs/${encodeURIComponent(runId)}/retry`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ step, simulateNotifyFailure }),
        });
        return handleResponse(res);
    },

    async rollbackAutomationRun(runId: string): Promise<{ message?: string; run?: AiOperationRunItem }> {
        const res = await fetch(`${API_BASE}/admin/automation/runs/${encodeURIComponent(runId)}/rollback`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async getAutonomyPolicies(): Promise<{ killSwitchEnabled: boolean; items: AutonomyPolicyItem[] }> {
        const res = await fetch(`${API_BASE}/admin/automation/policies`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async updateAutonomyPolicy(policyKey: string, payload: Partial<AutonomyPolicyItem>): Promise<AutonomyPolicyItem> {
        const res = await fetch(`${API_BASE}/admin/automation/policies/${encodeURIComponent(policyKey)}`, {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async toggleAutomationKillSwitch(enabled: boolean, reason?: string): Promise<{ enabled: boolean; message: string }> {
        const res = await fetch(`${API_BASE}/admin/automation/kill-switch`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ enabled, reason }),
        });
        return handleResponse(res);
    },

    async seedAutomationSamples(): Promise<{ message: string; samples: unknown[] }> {
        const res = await fetch(`${API_BASE}/admin/automation/seed-samples`, {
            method: "POST",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async importSupplierCsv(payload: {
        csvContent: string;
        columnMap?: Record<string, string>;
        dryRun: boolean;
    }): Promise<{
        runId: string;
        dryRun: boolean;
        detectedHeaders: string[];
        totalRows: number;
        validCount: number;
        errorCount: number;
        savedDraftCount: number;
        validItems: { row: number; sku: string; name: string; category: string; priceVnd: number; stock: number; status: string }[];
        rowErrors: { rowNumber: number; sku: string; error: string }[];
    }> {
        const res = await fetch(`${API_BASE}/admin/automation/modules/products/csv-import`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async proposeRestock(payload?: {
        items?: { sku: string; productName?: string; availableStock: number; inboundStock: number; dailySalesRate: number; leadTimeDays: number; packSize: number }[];
        safetyDays?: number;
    }): Promise<{
        runId: string;
        formulaTemplate: string;
        reply: string;
        items: { sku: string; productName: string; availableStock: number; inboundStock: number; dailySalesRate: number; leadTimeDays: number; safetyDays: number; packSize: number; targetStock: number; suggestedQty: number; formula: string }[];
    }> {
        const res = await fetch(`${API_BASE}/admin/automation/modules/restock/propose`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload ?? {}),
        });
        return handleResponse(res);
    },

    async previewPromotion(payload: {
        command?: string;
        clarificationAnswer?: string;
        discountPercent?: number;
        minStockAgeDays?: number;
        productKeyword?: string;
        window?: string;
    }): Promise<AdminCommandResponse> {
        const res = await fetch(`${API_BASE}/admin/automation/modules/promotions/preview`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async draftSupportReply(payload: {
        orderId?: string;
        orderCode?: string;
        customerMessage: string;
    }): Promise<AdminCommandResponse> {
        const res = await fetch(`${API_BASE}/admin/automation/modules/support/draft-reply`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async askReportQa(payload: { question: string; periodDays?: number }): Promise<AdminCommandResponse> {
        const res = await fetch(`${API_BASE}/admin/automation/modules/reports/ask`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async askBookAdvisor(message: string): Promise<BookAdvisorResponse> {
        const res = await fetch(`${API_BASE}/assistant/books`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({ message }),
        });
        return handleResponse<BookAdvisorResponse>(res);
    },

    async getBookTopicsOverview(): Promise<BookTopicsOverviewResponse> {
        const res = await fetch(`${API_BASE}/assistant/books/topics`, { headers: getHeaders() });
        return handleResponse<BookTopicsOverviewResponse>(res);
    },

    async getAuthProviders(): Promise<{
        google: boolean;
        facebook: boolean;
        emailProvider: string;
        emailConfigured: boolean;
    }> {
        const res = await fetch(`${API_BASE}/auth/providers`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getOrderPaymentStatus(orderId: string): Promise<{
        orderId: string;
        orderStatus: string;
        paymentMethod: string | null;
        paymentStatus: "paid" | "unconfirmed";
        paidAt: string | null;
        paymentTransactionId: string | null;
        totalVnd: number;
        webhookConfigured: boolean;
    }> {
        const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderId)}/payment-status`, {
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async getVoucherEventConfig(guestSessionKey?: string, gameKey?: string): Promise<VoucherEventConfig> {
        const qs = new URLSearchParams();
        if (guestSessionKey) qs.set("guestSessionKey", guestSessionKey);
        if (gameKey) qs.set("gameKey", gameKey);
        const q = qs.toString() ? `?${qs.toString()}` : "";
        const res = await fetch(`${API_BASE}/events/voucher-hunt/config${q}`, { headers: getHeaders(), credentials: "include" });
        return handleResponse<VoucherEventConfig>(res);
    },

    async completeVoucherGame(payload: {
        gameKey?: string;
        correctHits: number;
        wrongHits: number;
        bestCombo: number;
        durationSeconds: number;
        inputMode: "hand_tracking" | "keyboard_fallback" | "mouse_fallback";
        guestSessionKey?: string;
        playerName?: string;
    }): Promise<VoucherGameCompleteResponse> {
        const res = await fetch(`${API_BASE}/events/voucher-hunt/complete`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify(payload),
        });
        return handleResponse<VoucherGameCompleteResponse>(res);
    },

    async getPublicVouchers(guestSessionKey?: string): Promise<{ items: VoucherItem[]; claimedVouchers: VoucherClaimItem[] }> {
        const q = guestSessionKey ? `?guestSessionKey=${encodeURIComponent(guestSessionKey)}` : "";
        const res = await fetch(`${API_BASE}/vouchers/public${q}`, { headers: getHeaders(), credentials: "include" });
        return handleResponse(res);
    },

    async validateVoucher(payload: {
        code: string;
        subtotalVnd: number;
        items?: { sellerId?: string | null; subtotalVnd: number }[];
    }): Promise<VoucherValidateResponse> {
        const res = await fetch(`${API_BASE}/vouchers/validate`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify(payload),
        });
        return handleResponse<VoucherValidateResponse>(res);
    },

    async redeemVoucher(payload: {
        code: string;
        subtotalVnd: number;
        items?: { sellerId?: string | null; subtotalVnd: number }[];
        orderId?: string;
        guestSessionKey?: string;
    }): Promise<{ redeemed: boolean; code: string; discountVnd: number; message: string }> {
        const res = await fetch(`${API_BASE}/vouchers/redeem`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async getAdminVouchers(params?: { scope?: string; sellerId?: string; q?: string }): Promise<AdminVouchersResponse> {
        const qs = new URLSearchParams();
        if (params?.scope) qs.set("scope", params.scope);
        if (params?.sellerId) qs.set("sellerId", params.sellerId);
        if (params?.q) qs.set("q", params.q);
        const query = qs.toString() ? `?${qs.toString()}` : "";
        const res = await fetch(`${API_BASE}/admin/vouchers${query}`, { headers: getHeaders() });
        return handleResponse<AdminVouchersResponse>(res);
    },

    async createAdminVoucher(payload: VoucherUpsertInput): Promise<VoucherItem> {
        const res = await fetch(`${API_BASE}/admin/vouchers`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<VoucherItem>(res);
    },

    async updateAdminVoucher(id: string, payload: VoucherUpsertInput): Promise<VoucherItem> {
        const res = await fetch(`${API_BASE}/admin/vouchers/${encodeURIComponent(id)}`, {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<VoucherItem>(res);
    },

    async toggleAdminVoucher(id: string): Promise<VoucherItem> {
        const res = await fetch(`${API_BASE}/admin/vouchers/${encodeURIComponent(id)}/toggle`, {
            method: "PATCH",
            headers: getHeaders(),
        });
        return handleResponse<VoucherItem>(res);
    },

    async deleteAdminVoucher(id: string): Promise<{ deleted: boolean; deactivated: boolean; message: string }> {
        const res = await fetch(`${API_BASE}/admin/vouchers/${encodeURIComponent(id)}`, {
            method: "DELETE",
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async getTryOnAiStatus(): Promise<TryOnAiStatusResponse> {
        const res = await fetch(`${API_BASE}/tryon/status`, { headers: getHeaders() });
        return handleResponse<TryOnAiStatusResponse>(res);
    },

    async renderAiTryOn(payload: {
        personImage: Blob;
        garmentImage: Blob;
        garmentDescription?: string;
        autoCrop?: boolean;
        denoiseSteps?: number;
        provider?: "auto" | "huggingface" | "gemini";
    }): Promise<TryOnAiRenderResponse> {
        const form = new FormData();
        form.append("personImage", payload.personImage, "person.jpg");
        form.append("garmentImage", payload.garmentImage, "garment.png");
        if (payload.garmentDescription) {
            form.append("garmentDescription", payload.garmentDescription);
        }
        form.append("autoCrop", String(Boolean(payload.autoCrop)));
        if (payload.denoiseSteps !== undefined) {
            form.append("denoiseSteps", String(payload.denoiseSteps));
        }
        form.append("provider", payload.provider ?? "auto");

        const headers: Record<string, string> = {};
        if (authToken) {
            headers["Authorization"] = `Bearer ${authToken}`;
        }
        const res = await fetch(`${API_BASE}/tryon/ai-render`, {
            method: "POST",
            headers,
            body: form,
        });
        return handleResponse<TryOnAiRenderResponse>(res);
    },

    async getShopChatSellers(guestSessionKey?: string): Promise<{ items: ShopChatSellerItem[] }> {
        const q = guestSessionKey ? `?guestSessionKey=${encodeURIComponent(guestSessionKey)}` : "";
        const res = await fetch(`${API_BASE}/shop-chat/sellers${q}`, { headers: getHeaders(), credentials: "include" });
        return handleResponse(res);
    },

    async getShopChatThreads(guestSessionKey?: string): Promise<{ items: ShopChatThreadItem[] }> {
        const q = guestSessionKey ? `?guestSessionKey=${encodeURIComponent(guestSessionKey)}` : "";
        const res = await fetch(`${API_BASE}/shop-chat/threads${q}`, { headers: getHeaders(), credentials: "include" });
        return handleResponse(res);
    },

    async openShopChatThread(payload: {
        sellerId?: string;
        productId?: string;
        productName?: string;
        buyerName?: string;
        guestSessionKey?: string;
    }): Promise<{ thread: ShopChatThreadItem; messages: ShopChatMessageItem[] }> {
        const res = await fetch(`${API_BASE}/shop-chat/threads`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async getShopChatMessages(
        threadId: string,
        guestSessionKey?: string
    ): Promise<{ thread: ShopChatThreadItem; messages: ShopChatMessageItem[] }> {
        const q = guestSessionKey ? `?guestSessionKey=${encodeURIComponent(guestSessionKey)}` : "";
        const res = await fetch(`${API_BASE}/shop-chat/threads/${encodeURIComponent(threadId)}/messages${q}`, {
            headers: getHeaders(),
            credentials: "include",
        });
        return handleResponse(res);
    },

    async sendShopChatMessage(
        threadId: string,
        payload: { content: string; guestSessionKey?: string }
    ): Promise<{
        thread: ShopChatThreadItem;
        messages: ShopChatMessageItem[];
        loyalty: { chatStreakDays: number; totalShopMessages: number; loyaltyPoints: number; pointsAwarded: number };
    }> {
        const res = await fetch(`${API_BASE}/shop-chat/threads/${encodeURIComponent(threadId)}/messages`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async claimShopChatVoucher(payload: {
        voucherCode: string;
        guestSessionKey?: string;
    }): Promise<{ claimed: boolean; alreadyOwned: boolean; code: string; claimedVouchers: VoucherClaimItem[]; message: string }> {
        const res = await fetch(`${API_BASE}/shop-chat/claim-voucher`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async getSellerShopChatThreads(): Promise<{ items: ShopChatThreadItem[] }> {
        const res = await fetch(`${API_BASE}/seller/shop-chat/threads`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getSellerShopChatMessages(
        threadId: string
    ): Promise<{ thread: ShopChatThreadItem; messages: ShopChatMessageItem[]; attachableVouchers: VoucherItem[] }> {
        const res = await fetch(`${API_BASE}/seller/shop-chat/threads/${encodeURIComponent(threadId)}/messages`, {
            headers: getHeaders(),
        });
        return handleResponse(res);
    },

    async replyAsSellerShopChat(
        threadId: string,
        payload: { content: string; attachedVoucherCode?: string | null }
    ): Promise<{ thread: ShopChatThreadItem; messages: ShopChatMessageItem[] }> {
        const res = await fetch(`${API_BASE}/seller/shop-chat/threads/${encodeURIComponent(threadId)}/reply`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse(res);
    },

    async getLoyaltySummary(guestSessionKey?: string): Promise<LoyaltySummaryResponse> {
        const q = guestSessionKey ? `?guestSessionKey=${encodeURIComponent(guestSessionKey)}` : "";
        const res = await fetch(`${API_BASE}/loyalty/summary${q}`, { headers: getHeaders(), credentials: "include" });
        return handleResponse<LoyaltySummaryResponse>(res);
    },

    async dailyLoyaltyCheckIn(guestSessionKey?: string): Promise<LoyaltySummaryResponse> {
        const res = await fetch(`${API_BASE}/loyalty/checkin`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify({ guestSessionKey }),
        });
        return handleResponse<LoyaltySummaryResponse>(res);
    },

    async claimLoyaltyMission(missionKey: string, guestSessionKey?: string): Promise<LoyaltySummaryResponse> {
        const res = await fetch(`${API_BASE}/loyalty/missions/${encodeURIComponent(missionKey)}/claim`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify({ guestSessionKey }),
        });
        return handleResponse<LoyaltySummaryResponse>(res);
    },

    async redeemLoyaltyPoints(voucherCode: string, guestSessionKey?: string): Promise<LoyaltySummaryResponse> {
        const res = await fetch(`${API_BASE}/loyalty/redeem-points`, {
            method: "POST",
            headers: getHeaders(),
            credentials: "include",
            body: JSON.stringify({ voucherCode, guestSessionKey }),
        });
        return handleResponse<LoyaltySummaryResponse>(res);
    },

    async getReadingSamples(
        q?: string,
        page = 1,
        pageSize = 20
    ): Promise<{ items: ReadingSampleListItem[]; total: number; page: number; pageSize: number }> {
        const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
        if (q && q.trim()) params.set("q", q.trim());
        const res = await fetch(`${API_BASE}/reading-samples?${params.toString()}`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async getReadingSample(slug: string): Promise<ReadingSampleDetail> {
        const res = await fetch(`${API_BASE}/reading-samples/${encodeURIComponent(slug)}`, { headers: getHeaders() });
        return handleResponse<ReadingSampleDetail>(res);
    },

    async getReadingChapter(slug: string, number: number): Promise<ReadingChapterResponse> {
        const res = await fetch(
            `${API_BASE}/reading-samples/${encodeURIComponent(slug)}/chapters/${number}`,
            { headers: getHeaders() }
        );
        return handleResponse<ReadingChapterResponse>(res);
    },

    async getLibraryBooks(
        q?: string,
        onlyWithContent = false
    ): Promise<{ total: number; withContentCount: number; filteredCount: number; items: LibraryBookCatalogItem[] }> {
        const params = new URLSearchParams();
        if (q && q.trim()) params.set("q", q.trim());
        if (onlyWithContent) params.set("onlyWithContent", "true");
        const qs = params.toString() ? `?${params.toString()}` : "";
        const res = await fetch(`${API_BASE}/library/books${qs}`, { headers: getHeaders() });
        return handleResponse(res);
    },

    async visualSearch(payload: VisualSearchRequest): Promise<VisualSearchResponse> {
        const res = await fetch(`${API_BASE}/assistant/visual-search`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(payload),
        });
        return handleResponse<VisualSearchResponse>(res);
    },
};

export interface TryOnAiStatusResponse {
    huggingFaceConfigured: boolean;
    geminiConfigured: boolean;
    activeProvider: string;
    spaces: string[];
}

export interface TryOnAiRenderResponse {
    imageDataUrl: string;
    provider: string;
    elapsedMs: number;
    message?: string | null;
}

export interface VisualSearchRequest {
    imageBase64?: string | null;
    mimeType?: string | null;
    fileName?: string | null;
    dominantColors?: string[] | null;
    colorHexes?: string[] | null;
    aspectHint?: string | null;
    brightnessHint?: string | null;
    hintText?: string | null;
    maxResults?: number;
}

export interface VisualSearchResponse {
    detectedItem: string;
    category: string;
    suggestedQuery: string;
    keywords: string[];
    dominantColors: string[];
    rationale: string;
    provider: string;
    liveAi: boolean;
    latencyMs: number;
    items: Array<{
        id: string;
        name: string;
        category: string;
        imageUrl?: string | null;
        minPriceVnd: number;
        totalStock: number;
        matchScore: number;
        matchReason: string;
    }>;
}

export interface AssistantStatusResponse {
    configured: boolean;
    provider: string;
    model: string | null;
    capabilities: string[];
}

export interface IntentStorefrontAiResponse {
    provider: string;
    model: string | null;
    latencyMs: number;
    traceId: string;
    tokenUsage?: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    } | null;
    plan: {
        layout: "combo_builder" | "tradeoff_matrix" | "curated_fit_grid" | "reading_ritual" | "clarification_fallback";
        layoutTitle: string;
        layoutReason: string;
        budgetMaxVnd?: number | null;
        contextTags: string[];
        contextWarnings: string[];
        selectedProductIds: string[];
        productReasons: Record<string, string[]>;
        tradeoffInsights: Record<
            string,
            {
                strengths: string[];
                tradeoffs: string[];
                bestFor?: string | null;
            }
        >;
        comboTitle?: string | null;
        comboSubtitle?: string | null;
        clarificationSuggestions: string[];
    };
}

export interface NegotiateDialogueAiRequest {
    goalQuery: string;
    targetBudgetVnd: number;
    deliveryDeadline?: string | null;
    buyerMemoryContext?: string | null;
    productName: string;
    variantName: string;
    sellerName: string;
    originalPriceVnd: number;
    appliedVoucherCode?: string | null;
    voucherDiscountVnd: number;
    shopConcessionVnd: number;
    finalPriceVnd: number;
    stockCount: number;
    etaSummary: string;
}

export interface NegotiateDialogueAiResponse {
    provider: string;
    model: string | null;
    latencyMs: number;
    tokenUsage?: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
    } | null;
    turns: Array<{
        step: number;
        actor: "buyer_agent" | "seller_agent" | "protocol_verifier";
        actorLabel: string;
        messageType: string;
        text: string;
    }>;
}

export function getOrCreateVoucherGuestKey(): string {
    const storageKey = "net108_voucher_guest_key";
    try {
        const existing = localStorage.getItem(storageKey);
        if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing;
        const fresh = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem(storageKey, fresh);
        return fresh;
    } catch {
        return "guest_local_session";
    }
}

export const formatVnd = (amount: number): string => {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(amount);
};
