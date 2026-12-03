export interface Variant {
    id: string;
    sku: string;
    name: string;
    priceVnd: number;
    stock: number;
    isActive?: boolean;
}

export interface PublicAdvertisement {
    id: string;
    title: string;
    placement: "left" | "right";
    imageUrl: string;
    targetUrl: string;
    startsAt: string;
    endsAt: string;
}

export interface AdminAdvertisement extends PublicAdvertisement {
    advertiserName: string;
    contactInfo: string;
    feeVnd: number;
    enabled: boolean;
    version: number;
    createdAt?: string;
    updatedAt?: string;
}

export interface AdvertisementFormInput {
    title: string;
    advertiserName: string;
    contactInfo: string;
    placement: "left" | "right";
    imageUrl: string;
    targetUrl: string;
    startsAt: string;
    endsAt: string;
    feeVnd: number;
    enabled: boolean;
}

export interface Seller {
    id: string;
    name: string;
    code: string;
    rating?: number;
    isVerified?: boolean;
    city?: string;
}

export interface Product {
    id: string;
    name: string;
    description: string;
    currency: string;
    variants: Variant[];
    imageUrl?: string;
    model3dUrl?: string | null;
    category?: "stationery" | "books" | "fashion" | "tools" | "gifts";
    author?: string;
    sampleReadSlug?: string;
    isBook?: boolean;
    salesCount?: number;
    rating?: number;
    tags?: string[];
    originalPriceVnd?: number;
    isFlashSale?: boolean;
    runwayLookIndex?: number;
    // Multi-seller and Multi-warehouse metadata
    sellerId?: string;
    sellerName?: string;
    warehouseId?: string;
    warehouseName?: string;
    isIllustrationOnly?: boolean;
    isDemo?: boolean;
    isPublished?: boolean;
}

export interface AdminInventoryRow {
    id: string;
    sku: string;
    variantName: string;
    stock: number;
    isActive: boolean;
    productId: string;
    productName: string;
    category?: string | null;
    sellerId?: string | null;
    warehouseName?: string | null;
    sellerName?: string | null;
    isPublished: boolean;
}

export interface AdminInventoryMovement {
    id: string;
    variantId: string;
    delta: number;
    reason: string;
    actorUserId?: string | null;
    orderId?: string | null;
    createdAt: string;
}

export interface AdminStaffAccount {
    id: string;
    email: string;
    emailConfirmed: boolean;
    accessFailedCount: number;
    isLocked: boolean;
    roles: string[];
}

export interface AdminAuditEvent {
    id: string;
    actorUserId: string;
    targetUserId: string;
    action: string;
    detail: string;
    createdAt: string;
}

export interface AdminOrderSummary {
    id: string;
    status: string;
    paymentMethod?: string | null;
    totalVnd: number;
    createdAt: string;
    expiresAt?: string | null;
    itemCount: number;
}

export interface AdminOrderDetail extends AdminOrderSummary {
    paymentStatus: string;
    deliveredAt?: string | null;
    deliveryAddress?: { recipientName: string; phone: string; addressLine: string; ward?: string | null; district: string; city: string } | null;
    timeline: { status: string; occurredAt: string }[];
    lines: { variantId: string; sku: string; productName: string; variantName: string; unitPriceVnd: number; quantity: number }[];
}

export interface AdminOverview {
    productCount: number;
    skuCount: number;
    categoryCount: number;
    categories: { category: string; productCount: number }[];
    totalStock: number;
    lowStockCount: number;
    outOfStockCount: number;
    warehouseLabelCount: number;
    warehouseCount: number;
    pendingOrderCount: number;
    bookCount: number;
    lowStockItems: { id: string; sku: string; productName: string; category?: string | null; variantName: string; stock: number }[];
    alertItems: { id: string; sku: string; productName: string; stock: number }[];
    monthlyFlow: { month: string; inbound: number; outbound: number }[];
    recentMovements: { id: string; variantId: string; sku?: string | null; delta: number; reason: string; createdAt: string }[];
}

export interface WmsSeller { id: string; name: string; isActive: boolean; productCount: number; warehouseCount: number }
export interface WmsWarehouse { id: string; sellerId: string; sellerName: string; code: string; name: string; isDefault: boolean; isActive: boolean; totalStock: number; skuCount: number }
export interface WmsSupplier { id: string; sellerId: string; sellerName: string; code: string; name: string; phone?: string | null; email?: string | null; isActive: boolean; createdAt: string }
export interface WmsGrant { warehouseId: string; userId: string; grantedAt: string; grantedByUserId: string; warehouseName: string; sellerName: string }
export interface WmsWarehouseStock { variantId: string; sku: string; productName: string; variantName: string; quantity: number }
export interface WmsMovement { id: string; variantId: string; delta: number; reason: string; orderId?: string | null; actorUserId?: string | null; createdAt: string }

export interface SampleChapter {
    id: number;
    chapterNumber: number;
    title: string;
    summary?: string;
    pages: string[][]; // array of pages, each page has paragraphs
}

export interface SampleBook {
    slug: string;
    title: string;
    subtitle?: string;
    author: string;
    category: string;
    publishedYear: number;
    synopsis: string;
    coverUrl?: string;
    themeColor: string;
    bgColor: string;
    physicalProductId?: string;
    physicalProductPriceVnd?: number;
    licenseNote: string;
    isApprovedLicense?: boolean;
    chapters: SampleChapter[];
}

export interface BookmarkData {
    pageIndex: number;
    color?: string; // '#ffe46b' | '#a9e8ac' | '#ffc1d9' | '#b7d9ff'
    note?: string;
    createdAt: string;
}

export interface AudioTrack {
    id: string;
    name: string;
    artist?: string;
    url: string;
    isCustom?: boolean;
}

export interface CartLine {
    productId?: string;
    variantId: string;
    sku: string;
    name: string;
    priceVnd: number;
    quantity: number;
    sellerId?: string;
    sellerName?: string;
    warehouseId?: string;
}

export interface Cart {
    id: string;
    lines: CartLine[];
    currency: string;
    totalVnd: number;
    provisional: boolean;
}

export interface SellerQuoteGroup {
    sellerId: string;
    sellerName: string;
    warehouseId: string;
    warehouseName: string;
    lines: CartLine[];
    subtotalVnd: number;
    shippingFeeVnd?: number | null; // null when TBD
    shippingPolicyStatus: "TBD" | "calculated" | "unavailable";
    taxVnd?: number | null; // null when TBD
    taxPolicyStatus: "TBD" | "included" | "excluded";
    estimatedDeliveryDays?: string; // e.g. "Chưa chốt vùng giao (TBD)"
}

export interface CheckoutQuote {
    quoteId: string;
    version: number;
    expiresAt: string; // ISO 8601 UTC
    sellerGroups: SellerQuoteGroup[];
    subtotalVnd?: number;
    shippingFeeVnd?: number;
    totalVnd: number;
    canCheckout: boolean;
    unavailableReasons: string[];
}

export interface CheckoutBatchResponse {
    batchId?: string;
    orders: Order[];
    replayed: boolean;
}

export interface OrderItem {
    productId: string;
    variantId: string;
    sku: string;
    name: string;
    unitPriceVnd: number;
    quantity: number;
}

export interface Order {
    id: string;
    sellerId?: string;
    sellerName?: string;
    warehouseId?: string;
    warehouseName?: string;
    batchId?: string;
    currency: string;
    totalVnd: number;
    status: "pending_payment" | "preparing" | "shipping" | "paid" | "fulfilling" | "shipped" | "delivered" | "completed" | "cancel_requested" | "cancelled" | "expired";
    createdAt: string;
    expiresAt?: string | null;
    paymentMethod?: "bank_transfer" | "cash_on_delivery" | "card" | null;
    paymentStatus?: "unconfirmed";
    deliveredAt?: string | null;
    timeline?: { status: string; occurredAt: string }[];
    deliveryAddress?: { recipientName: string; phone: string; addressLine: string; ward?: string | null; district: string; city: string } | null;
    lines?: { variantId: string; sku: string; productName: string; variantName: string; unitPriceVnd: number; quantity: number }[];
    replayed?: boolean;
    items?: OrderItem[];
    shippingAddress?: string;
    shipmentStatus?: "pending" | "in_transit" | "delivered";
    trackingNumber?: string;
    returnStatus?: "none" | "requested" | "approved" | "rejected" | "received" | "refunded";
    returnReason?: string;
}

export interface CustomerAddress {
    id: string;
    recipientName: string;
    phone: string;
    addressLine: string;
    ward?: string | null;
    district: string;
    city: string;
    isDefault: boolean;
}

export type UserRole = "Buyer" | "CatalogManager" | "InventoryManager" | "SupportAgent" | "Admin";

export interface UserProfile {
    id: string;
    email: string;
    emailConfirmed: boolean;
    roles: UserRole[];
}

export interface AuthTokens {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
}

export interface SellerMembership {
    sellerId: string;
    sellerName: string;
    role: UserRole;
    warehouses: { id: string; name: string }[];
}

export interface AgentActionPreview {
    actionId: string;
    confirmationToken: string;
    expiresAt: string;
    summary: string;
    payload: Record<string, unknown>;
    status: "pending" | "confirmed" | "cancelled" | "expired";
}

export interface SupportTicket {
    id: string;
    conversationId: string;
    customerEmail: string;
    subject: string;
    status: "open" | "in_progress" | "resolved";
    createdAt: string;
    assignedAgent?: string;
    summary: string;
}

export interface RecommendationResponse {
    answer: string;
    currency: string;
    products: Product[];
    checkedAt: string;
    sources?: string[];
    hasSufficientEvidence?: boolean;
    proposedAction?: AgentActionPreview;
}

export interface ChatMessage {
    id: string;
    sender: "user" | "assistant";
    content: string;
    timestamp: string;
    products?: Product[];
    sources?: string[];
    checkedAt?: string;
    hasSufficientEvidence?: boolean;
    proposedAction?: AgentActionPreview;
    isLoading?: boolean;
    error?: string;
}

export interface ProblemDetails {
    title?: string;
    status?: number;
    detail?: string;
    error?: string;
    traceId?: string;
}
