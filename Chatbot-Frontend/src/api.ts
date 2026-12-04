import { Product, Cart, Order, CustomerAddress, RecommendationResponse, ProblemDetails, SampleBook, UserProfile, AuthTokens, CheckoutQuote, CheckoutBatchResponse, SellerMembership, SupportTicket, AdminInventoryRow, AdminInventoryMovement, AdminStaffAccount, AdminAuditEvent, AdminOverview, AdminOrderSummary, AdminOrderDetail, WmsSeller, WmsWarehouse, WmsWarehouseStock, WmsMovement, WmsSupplier, WmsGrant, PublicAdvertisement, AdminAdvertisement, AdvertisementFormInput } from "./types";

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

    async uploadProductAsset(file: File, signal?: AbortSignal): Promise<{ url: string; kind: 'image' | 'model'; size: number }> {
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

    async getCheckoutQuote(cartId: string, shippingAddress: string): Promise<CheckoutQuote> {
        const res = await fetch(`${API_BASE}/checkout-quotes`, {
            method: "POST", headers: getHeaders(), body: JSON.stringify({ cartId, shippingAddress }),
        });
        return handleResponse<CheckoutQuote>(res);
    },

    async createCheckoutBatch(quoteId: string, version: number, idempotencyKey: string): Promise<CheckoutBatchResponse> {
        const res = await fetch(`${API_BASE}/checkout-batches`, {
            method: "POST", headers: getHeaders({ "Idempotency-Key": idempotencyKey }),
            body: JSON.stringify({ quoteId, version }),
        });
        return handleResponse<CheckoutBatchResponse>(res);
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
};

export const formatVnd = (amount: number): string => {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(amount);
};
