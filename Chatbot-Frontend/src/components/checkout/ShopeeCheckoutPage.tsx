import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  MapPin,
  Store,
  Ticket,
  Truck,
  CheckCircle2,
  CreditCard,
  Wallet,
  Banknote,
  ChevronRight,
  ShieldCheck,
  Loader2,
  X,
} from 'lucide-react';
import type { CartLine, CustomerAddress, Order, VoucherClaimItem, VoucherItem, VoucherValidateResponse } from '../../types';
import { api, formatVnd, getAuthToken, getOrCreateVoucherGuestKey } from '../../api';
import { STORE_CATALOG_PRODUCTS } from '../../data/storeCatalogData';
import { DynamicVietQrCard } from './DynamicVietQrCard';

function formatDeliveryRange(minDays = 2, maxDays = 4): string {
  const start = new Date();
  start.setDate(start.getDate() + minDays);
  const end = new Date();
  end.setDate(end.getDate() + maxDays);
  return `${start.getDate()} Thg ${start.getMonth() + 1} - ${end.getDate()} Thg ${end.getMonth() + 1}`;
}

function resolveCheckoutItemImage(item: CartLine & { imageUrl?: string }): string {
  if (item.imageUrl) return item.imageUrl;
  const matched = STORE_CATALOG_PRODUCTS.find(
    (p) =>
      p.variants?.some((v) => v.id === item.variantId || v.sku === item.sku) ||
      item.name.toLowerCase().includes(p.name.toLowerCase())
  );
  if (matched?.imageUrl) return matched.imageUrl;
  const lower = `${item.sku} ${item.name}`.toLowerCase();
  if (lower.includes('blouse') || lower.includes('mimosa') || lower.includes('áo') || lower.includes('váy')) {
    return '/assets/fashion/mimosa-01-blouse.jpg';
  }
  if (lower.includes('bút') || lower.includes('sổ') || lower.includes('sb-')) {
    return '/assets/stationery/seabreeze-02-pens.jpg';
  }
  if (lower.includes('cốc') || lower.includes('quà') || lower.includes('tote') || lower.includes('bb-')) {
    return '/assets/gifts/gift-01-mug.jpg';
  }
  return '/assets/catalog_mockups/cat_nha_gia_kim.jpg';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveCheckoutItemSellerId(item: CartLine): string | null {
  const candidate =
    item.sellerId ||
    STORE_CATALOG_PRODUCTS.find(
      (p) =>
        p.variants?.some((v) => v.id === item.variantId || v.sku === item.sku) ||
        (item.productId && p.id === item.productId) ||
        item.name.toLowerCase().includes(p.name.toLowerCase())
    )?.sellerId ||
    null;
  return candidate && UUID_RE.test(candidate) ? candidate : null;
}

interface ShopeeCheckoutPageProps {
  items: CartLine[];
  recipientName?: string;
  recipientPhone?: string;
  recipientAddress?: string;
  onBack: () => void;
  onRequireAuth?: () => void;
  onPlaceOrder: (payload: {
    recipientName: string;
    recipientPhone: string;
    shippingAddress: string;
    shippingMethod: 'fast' | 'locker';
    paymentMethod: 'cod' | 'wallet' | 'card';
    noteForShop: string;
    totalVnd: number;
    appliedVouchers?: { code: string; scope: string; discountVnd: number }[];
    order: Order;
    orders: Order[];
  }) => void;
}

export const ShopeeCheckoutPage: React.FC<ShopeeCheckoutPageProps> = ({
  items,
  recipientName: initialName = '',
  recipientPhone: initialPhone = '',
  recipientAddress: initialAddress = '',
  onBack,
  onRequireAuth,
  onPlaceOrder,
}) => {
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [isEditingAddress, setIsEditingAddress] = useState(() => !initialAddress.trim());
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [address, setAddress] = useState(initialAddress);
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const addressTouchedRef = useRef(false);
  const cartIdRef = useRef<string | null>(null);
  const cartSyncedRef = useRef(false);
  const idempotencyKeyRef = useRef<string | null>(null);
  const payloadSignatureRef = useRef<string | null>(null);
  const fastRangeLabel = useMemo(() => formatDeliveryRange(2, 4), []);
  const lockerRangeLabel = useMemo(() => formatDeliveryRange(2, 5), []);

  useEffect(() => {
    if (!getAuthToken()) return;
    let active = true;
    api
      .getAddresses()
      .then((addresses) => {
        if (!active) return;
        setSavedAddresses(addresses);
        const preferred = addresses.find((a) => a.isDefault) || addresses[0];
        if (preferred && !addressTouchedRef.current) {
          setSelectedAddressId(preferred.id);
          setName(preferred.recipientName);
          setPhone(preferred.phone);
          setAddress(preferred.addressLine);
          setDistrict(preferred.district);
          setCity(preferred.city);
          setIsEditingAddress(false);
        } else if (!preferred && !addressTouchedRef.current) {
          setIsEditingAddress(true);
        }
      })
      .catch(() => {
        if (active) setSavedAddresses([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const [shippingMethod, setShippingMethod] = useState<'fast' | 'locker'>('fast');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'wallet' | 'card'>('wallet');
  const [freeShipApplied, setFreeShipApplied] = useState(true);
  const [noteForShop, setNoteForShop] = useState('');

  // Real Backend Vouchers State (Shop + Platform/Event)
  const [publicVouchers, setPublicVouchers] = useState<VoucherItem[]>([]);
  const [claimedVouchers, setClaimedVouchers] = useState<VoucherClaimItem[]>([]);
  const [showShopPicker, setShowShopPicker] = useState(false);
  const [shopCodeInput, setShopCodeInput] = useState(() => {
    try {
      return localStorage.getItem('net108_selected_shop_voucher') || '';
    } catch {
      return '';
    }
  });
  const [appliedShopVoucher, setAppliedShopVoucher] = useState<VoucherValidateResponse | null>(null);
  const [shopVoucherError, setShopVoucherError] = useState<string | null>(null);
  const [shopValidating, setShopValidating] = useState(false);

  const [platformCodeInput, setPlatformCodeInput] = useState(() => {
    try {
      return localStorage.getItem('net108_selected_platform_voucher') || '';
    } catch {
      return '';
    }
  });
  const [appliedPlatformVoucher, setAppliedPlatformVoucher] = useState<VoucherValidateResponse | null>(null);
  const [platformVoucherError, setPlatformVoucherError] = useState<string | null>(null);
  const [platformValidating, setPlatformValidating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.priceVnd * item.quantity, 0),
    [items]
  );
  const validationItems = useMemo(
    () =>
      items.map((item) => ({
        sellerId: resolveCheckoutItemSellerId(item),
        subtotalVnd: item.priceVnd * item.quantity,
      })),
    [items]
  );

  const applyVoucherCode = async (rawCode: string, targetSlot: 'shop' | 'platform') => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;

    if (targetSlot === 'shop') {
      setShopValidating(true);
      setShopVoucherError(null);
    } else {
      setPlatformValidating(true);
      setPlatformVoucherError(null);
    }

    try {
      const res = await api.validateVoucher({
        code,
        subtotalVnd: subtotal,
        items: validationItems,
      });

      if (targetSlot === 'shop' && res.voucher.scope !== 'seller') {
        setShopVoucherError(`Mã ${code} là voucher toàn sàn, hãy áp dụng ở mục Net108Khai Voucher bên dưới.`);
        return;
      }
      if (targetSlot === 'platform' && res.voucher.scope !== 'platform') {
        setPlatformVoucherError(`Mã ${code} là voucher riêng của Shop, hãy áp dụng ở mục Voucher của Shop bên trên.`);
        return;
      }

      if (targetSlot === 'shop') {
        setAppliedShopVoucher(res);
        setShopCodeInput(code);
        setShowShopPicker(false);
      } else {
        setAppliedPlatformVoucher(res);
        setPlatformCodeInput(code);
      }
    } catch (err: any) {
      const msg = err?.message || 'Không thể áp dụng mã giảm giá này.';
      if (targetSlot === 'shop') {
        setAppliedShopVoucher(null);
        setShopVoucherError(msg);
      } else {
        setAppliedPlatformVoucher(null);
        setPlatformVoucherError(msg);
      }
    } finally {
      if (targetSlot === 'shop') setShopValidating(false);
      else setPlatformValidating(false);
    }
  };

  useEffect(() => {
    let active = true;
    api
      .getPublicVouchers(getOrCreateVoucherGuestKey())
      .then((res) => {
        if (!active) return;
        setPublicVouchers(res.items || []);
        setClaimedVouchers(res.claimedVouchers || []);
      })
      .catch(() => {
        // Offline/sandbox graceful fallback
      });

    if (platformCodeInput.trim()) {
      void applyVoucherCode(platformCodeInput, 'platform');
    }
    if (shopCodeInput.trim()) {
      void applyVoucherCode(shopCodeInput, 'shop');
    }
    return () => {
      active = false;
    };
    // Run initial voucher fetch & saved-code validation once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sellerVoucherCandidates = useMemo(
    () => publicVouchers.filter((v) => v.scope === 'seller' && v.isActive),
    [publicVouchers]
  );

  const platformVoucherCandidates = useMemo(() => {
    const map = new Map<string, { code: string; title: string; discountLabel: string; fromWallet: boolean }>();
    for (const c of claimedVouchers) {
      if (c.scope === 'platform' && !c.redeemedAt && c.isActive) {
        map.set(c.code, {
          code: c.code,
          title: c.title,
          discountLabel: c.discountType === 'percent' ? `-${c.discountValue}%` : `-${formatVnd(c.discountValue)}`,
          fromWallet: true,
        });
      }
    }
    for (const v of publicVouchers) {
      if (v.scope === 'platform' && v.isActive && !map.has(v.code)) {
        map.set(v.code, {
          code: v.code,
          title: v.title,
          discountLabel: v.discountType === 'percent' ? `-${v.discountValue}%` : `-${formatVnd(v.discountValue)}`,
          fromWallet: false,
        });
      }
    }
    return Array.from(map.values());
  }, [claimedVouchers, publicVouchers]);

  const baseShipping = shippingMethod === 'fast' ? 37700 : 35700;
  const shippingDiscount = freeShipApplied ? baseShipping : 0;
  const shopDiscount = appliedShopVoucher?.discountVnd ?? 0;
  const platformDiscount = appliedPlatformVoucher?.discountVnd ?? 0;
  const totalVnd = Math.max(0, subtotal + baseShipping - shippingDiscount - shopDiscount - platformDiscount);

  const handleConfirmOrder = async () => {
    if (isSubmitting) return;
    setSubmitError(null);

    if (!getAuthToken()) {
      setSubmitError('Vui lòng đăng nhập trước khi đặt hàng.');
      onRequireAuth?.();
      return;
    }

    if (items.length === 0) {
      setSubmitError('Không có sản phẩm nào để đặt hàng.');
      return;
    }

    if (items.some((line) => !UUID_RE.test(line.variantId) || line.quantity < 1 || line.quantity > 99)) {
      setSubmitError('Sản phẩm chưa có mã biến thể hợp lệ trên hệ thống. Vui lòng chọn sản phẩm có sẵn hàng.');
      return;
    }

    if (!selectedAddressId) {
      if (!name.trim() || !phone.trim() || !address.trim() || !district.trim() || !city.trim()) {
        setIsEditingAddress(true);
        setSubmitError('Vui lòng điền đầy đủ họ tên, số điện thoại, địa chỉ, quận/huyện và tỉnh/thành phố.');
        return;
      }
      if (!/^\+?[0-9]{9,15}$/.test(phone.trim().replace(/[\s.-]/g, ''))) {
        setIsEditingAddress(true);
        setSubmitError('Số điện thoại cần có 9–15 chữ số.');
        return;
      }
    }

    const mappedPaymentMethod: 'bank_transfer' | 'cash_on_delivery' | 'card' =
      paymentMethod === 'cod' ? 'cash_on_delivery' : paymentMethod === 'card' ? 'card' : 'bank_transfer';

    const addressPayload = selectedAddressId
      ? { addressId: selectedAddressId }
      : {
          deliveryAddress: {
            recipientName: name.trim(),
            phone: phone.trim(),
            addressLine: address.trim(),
            district: district.trim(),
            city: city.trim(),
          },
        };

    const signature = JSON.stringify({
      items: items.map(({ variantId, quantity }) => ({ variantId, quantity })),
      addressPayload,
      mappedPaymentMethod,
    });
    if (payloadSignatureRef.current !== signature) {
      payloadSignatureRef.current = signature;
      cartIdRef.current = null;
      cartSyncedRef.current = false;
      idempotencyKeyRef.current = crypto.randomUUID();
    }

    setIsSubmitting(true);
    const guestSessionKey = getOrCreateVoucherGuestKey();
    const redeemedList: { code: string; scope: string; discountVnd: number }[] = [];

    try {
      if (!cartIdRef.current) {
        cartIdRef.current = (await api.createCart()).id;
      }
      if (!cartSyncedRef.current) {
        for (const item of items) {
          await api.updateCartItem(cartIdRef.current, item.variantId, item.quantity);
        }
        cartSyncedRef.current = true;
      }

      const quote = await api.getCheckoutQuote(cartIdRef.current, addressPayload);
      const batch = await api.createCheckoutBatch(
        quote.quoteId,
        quote.version,
        idempotencyKeyRef.current || crypto.randomUUID(),
        mappedPaymentMethod
      );

      const createdOrders = batch.orders ?? [];
      if (createdOrders.length === 0) {
        throw new Error('Hệ thống chưa tạo được đơn hàng. Vui lòng thử lại.');
      }

      if (appliedShopVoucher) {
        const targetOrder =
          createdOrders.find((o) => o.sellerId && o.sellerId === appliedShopVoucher.voucher.sellerId) ||
          createdOrders[0];
        try {
          const r = await api.redeemVoucher({
            code: appliedShopVoucher.voucher.code,
            subtotalVnd: subtotal,
            items: validationItems,
            orderId: targetOrder.id,
            guestSessionKey,
          });
          redeemedList.push({
            code: r.code,
            scope: 'seller',
            discountVnd: r.discountVnd,
          });
        } catch {
          // Order already placed in DB; keep checkout success flow intact
        }
      }

      if (appliedPlatformVoucher) {
        try {
          const r = await api.redeemVoucher({
            code: appliedPlatformVoucher.voucher.code,
            subtotalVnd: subtotal,
            items: validationItems,
            orderId: createdOrders[0].id,
            guestSessionKey,
          });
          redeemedList.push({
            code: r.code,
            scope: 'platform',
            discountVnd: r.discountVnd,
          });
        } catch {
          // Order already placed in DB; keep checkout success flow intact
        }
      }

      let primaryOrder: Order = createdOrders[0];
      try {
        primaryOrder = await api.getOrder(createdOrders[0].id);
      } catch {
        // Fallback to batch summary order
      }

      try {
        if (appliedPlatformVoucher) localStorage.removeItem('net108_selected_platform_voucher');
        if (appliedShopVoucher) localStorage.removeItem('net108_selected_shop_voucher');
      } catch {
        // ignore storage errors
      }

      const displayAddress = [address.trim(), district.trim(), city.trim()].filter(Boolean).join(', ');
      onPlaceOrder({
        recipientName: name.trim(),
        recipientPhone: phone.trim(),
        shippingAddress: displayAddress,
        shippingMethod,
        paymentMethod,
        noteForShop,
        totalVnd: primaryOrder.totalVnd || totalVnd,
        appliedVouchers: redeemedList,
        order: primaryOrder,
        orders: createdOrders,
      });
    } catch (err: any) {
      setSubmitError(err?.message || 'Không thể đặt hàng lúc này. Vui lòng kiểm tra thông tin và thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="checkout-shopee-page mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 pb-28 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3 pb-2 border-b border-white/15">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại</span>
        </button>
        <h1 className="font-serif text-xl sm:text-2xl font-bold text-white">Thanh toán</h1>
      </div>

      {/* 1. Delivery Address */}
      <section className="rounded-2xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>Địa chỉ nhận hàng</span>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingAddress((v) => !v)}
            className="text-xs font-bold text-emerald-300 hover:underline cursor-pointer"
          >
            {isEditingAddress ? 'Xong' : 'Thay đổi'}
          </button>
        </div>

        {savedAddresses.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {savedAddresses.map((addr) => {
              const active = selectedAddressId === addr.id;
              return (
                <button
                  key={addr.id}
                  type="button"
                  onClick={() => {
                    addressTouchedRef.current = true;
                    setSelectedAddressId(addr.id);
                    setName(addr.recipientName);
                    setPhone(addr.phone);
                    setAddress(addr.addressLine);
                    setDistrict(addr.district);
                    setCity(addr.city);
                    setIsEditingAddress(false);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                      : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                  }`}
                >
                  {addr.recipientName} · {addr.district}, {addr.city}
                </button>
              );
            })}
          </div>
        )}

        {isEditingAddress ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <input
              type="text"
              value={name}
              onChange={(e) => {
                addressTouchedRef.current = true;
                setSelectedAddressId('');
                setName(e.target.value);
              }}
              placeholder="Họ và tên người nhận"
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white placeholder-white/45 outline-none"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => {
                addressTouchedRef.current = true;
                setSelectedAddressId('');
                setPhone(e.target.value);
              }}
              placeholder="Số điện thoại (9–15 chữ số)"
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white placeholder-white/45 outline-none"
            />
            <input
              type="text"
              value={address}
              onChange={(e) => {
                addressTouchedRef.current = true;
                setSelectedAddressId('');
                setAddress(e.target.value);
              }}
              placeholder="Số nhà, đường, phường/xã"
              className="sm:col-span-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white placeholder-white/45 outline-none"
            />
            <input
              type="text"
              value={district}
              onChange={(e) => {
                addressTouchedRef.current = true;
                setSelectedAddressId('');
                setDistrict(e.target.value);
              }}
              placeholder="Quận / Huyện"
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white placeholder-white/45 outline-none"
            />
            <input
              type="text"
              value={city}
              onChange={(e) => {
                addressTouchedRef.current = true;
                setSelectedAddressId('');
                setCity(e.target.value);
              }}
              placeholder="Tỉnh / Thành phố"
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white placeholder-white/45 outline-none"
            />
          </div>
        ) : (
          <div className="text-xs sm:text-sm text-white/90 space-y-0.5">
            {name || phone || address ? (
              <>
                <p className="font-bold">
                  {name || 'Chưa có tên người nhận'}{' '}
                  <span className="font-normal text-white/65 ml-1">{phone}</span>
                </p>
                <p className="text-white/75">
                  {[address, district, city].filter(Boolean).join(', ')}
                </p>
              </>
            ) : (
              <p className="text-white/65">Chưa có địa chỉ giao hàng. Bấm &quot;Thay đổi&quot; để nhập thông tin nhận hàng.</p>
            )}
          </div>
        )}
      </section>

      {/* 2. Shop & Product Items */}
      <section className="rounded-2xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <span className="rounded bg-[#0A5C36] px-1.5 py-0.5 text-[10px] font-bold text-white">Yêu thích</span>
          <Store className="w-4 h-4 text-emerald-300" />
          <span className="text-sm font-bold text-white">Net108Khai Official Store</span>
        </div>

        <div className="space-y-3 divide-y divide-white/10">
          {items.map((item) => (
            <div key={item.variantId} className="pt-3 first:pt-0 flex items-center gap-3.5">
              <img
                src={resolveCheckoutItemImage(item as CartLine & { imageUrl?: string })}
                alt={item.name}
                className="w-16 h-16 rounded-xl object-cover border border-white/15 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-bold text-white truncate">{item.name}</p>
                <p className="text-[11px] text-white/60 mt-0.5">Mã SKU: {item.sku}</p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-bold text-emerald-300">
                    {formatVnd(item.priceVnd)}
                  </span>
                  <span className="text-xs text-white/70">x{item.quantity}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Shop Voucher */}
        <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs sm:text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-white/85">
              <Ticket className="w-4 h-4 text-amber-400" />
              Voucher của Shop
            </span>
            <div className="flex items-center gap-2">
              {appliedShopVoucher && (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedShopVoucher(null);
                    setShopVoucherError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/20 px-2 py-0.5 text-[11px] text-white/75 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Bỏ mã
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowShopPicker((v) => !v)}
                className="inline-flex items-center gap-1 text-emerald-300 font-semibold cursor-pointer"
              >
                <span>
                  {appliedShopVoucher
                    ? `${appliedShopVoucher.voucher.code} (-${formatVnd(shopDiscount)})`
                    : sellerVoucherCandidates.length > 0
                    ? 'Chọn hoặc nhập mã Shop'
                    : 'Nhập mã Shop'}
                </span>
                <ChevronRight className={`w-4 h-4 transition-transform ${showShopPicker ? 'rotate-90' : ''}`} />
              </button>
            </div>
          </div>

          {showShopPicker && (
            <div className="rounded-xl border border-white/15 bg-white/5 p-3 space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={shopCodeInput}
                  onChange={(e) => setShopCodeInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã voucher riêng của Shop..."
                  className="flex-1 rounded-lg border border-white/20 bg-black/30 px-3 py-1.5 text-xs text-white placeholder-white/45 outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  disabled={shopValidating || !shopCodeInput.trim()}
                  onClick={() => void applyVoucherCode(shopCodeInput, 'shop')}
                  className="rounded-lg bg-[#0A5C36] hover:bg-[#08492A] disabled:opacity-50 px-3 py-1.5 text-xs font-bold !text-white cursor-pointer"
                >
                  {shopValidating ? 'Đang kiểm...' : 'Áp dụng'}
                </button>
              </div>
              {sellerVoucherCandidates.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {sellerVoucherCandidates.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => void applyVoucherCode(v.code, 'shop')}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        appliedShopVoucher?.voucher.code === v.code
                          ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                          : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {v.code} · {v.sellerName} (
                      {v.discountType === 'percent' ? `-${v.discountValue}%` : `-${formatVnd(v.discountValue)}`})
                    </button>
                  ))}
                </div>
              )}
              {shopVoucherError && <p className="text-[11px] text-rose-300 font-medium">{shopVoucherError}</p>}
            </div>
          )}
        </div>

        {/* Note for Shop */}
        <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-4 text-xs sm:text-sm">
          <span className="text-white/85 shrink-0">Lời nhắn cho Shop</span>
          <input
            type="text"
            value={noteForShop}
            onChange={(e) => setNoteForShop(e.target.value)}
            placeholder="Để lại lời nhắn..."
            className="w-full max-w-xs text-right bg-transparent text-white placeholder-white/45 outline-none"
          />
        </div>
      </section>

      {/* 3. Shipping Method */}
      <section className="rounded-2xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-bold text-white">
            <Truck className="w-4 h-4 text-emerald-300" />
            Phương thức vận chuyển
          </span>
          <span className="text-xs text-white/60">Được đồng kiểm</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setShippingMethod('fast')}
            className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
              shippingMethod === 'fast'
                ? 'border-[#0A5C36] bg-[#0A5C36]/20'
                : 'border-white/15 bg-white/5 hover:border-white/30'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>Nhanh ({fastRangeLabel})</span>
              <span className="text-emerald-300">{freeShipApplied ? 'Miễn Phí' : formatVnd(37700)}</span>
            </div>
            <p className="text-[11px] text-white/60 mt-1">Nhận Voucher 15.000 ₫ nếu đơn giao trễ</p>
          </button>

          <button
            type="button"
            onClick={() => setShippingMethod('locker')}
            className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${
              shippingMethod === 'locker'
                ? 'border-[#0A5C36] bg-[#0A5C36]/20'
                : 'border-white/15 bg-white/5 hover:border-white/30'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>Tủ Nhận Hàng ({lockerRangeLabel})</span>
              <span className="text-emerald-300">{freeShipApplied ? 'Miễn Phí' : formatVnd(35700)}</span>
            </div>
            <p className="text-[11px] text-white/60 mt-1">Nhận hàng chủ động 24/7 tại điểm nhận</p>
          </button>
        </div>
      </section>

      {/* 4. Platform & Event Voucher */}
      <section className="rounded-2xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
            <Ticket className="w-4 h-4 text-emerald-300" />
            <span>Net108Khai Voucher (Toàn sàn &amp; Săn tay AI)</span>
          </div>
          <button
            type="button"
            onClick={() => setFreeShipApplied((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors ${
              freeShipApplied
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : 'border-white/20 bg-white/5 text-white/60'
            }`}
          >
            {freeShipApplied ? 'Miễn Phí Vận Chuyển ✓' : 'Áp dụng Freeship'}
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={platformCodeInput}
            onChange={(e) => setPlatformCodeInput(e.target.value.toUpperCase())}
            placeholder="Nhập mã toàn sàn (VD: HAND15K, HAND30K, HAND50K)..."
            className="flex-1 rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-xs sm:text-sm text-white placeholder-white/45 outline-none focus:border-emerald-400"
          />
          <button
            type="button"
            disabled={platformValidating || !platformCodeInput.trim()}
            onClick={() => void applyVoucherCode(platformCodeInput, 'platform')}
            className="rounded-xl bg-[#0A5C36] hover:bg-[#08492A] disabled:opacity-50 px-4 py-2 text-xs sm:text-sm font-bold !text-white cursor-pointer shrink-0"
          >
            {platformValidating ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Áp dụng'}
          </button>
          {appliedPlatformVoucher && (
            <button
              type="button"
              onClick={() => {
                setAppliedPlatformVoucher(null);
                setPlatformCodeInput('');
                setPlatformVoucherError(null);
              }}
              className="rounded-xl border border-white/20 px-3 py-2 text-xs text-white/75 hover:text-white cursor-pointer"
            >
              Bỏ
            </button>
          )}
        </div>

        {platformVoucherCandidates.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {platformVoucherCandidates.map((v) => {
              const active = appliedPlatformVoucher?.voucher.code === v.code;
              return (
                <button
                  key={v.code}
                  type="button"
                  onClick={() => void applyVoucherCode(v.code, 'platform')}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                      : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                  }`}
                >
                  {v.fromWallet ? '🎁 Ví của bạn · ' : ''}
                  {v.code} ({v.discountLabel})
                </button>
              );
            })}
          </div>
        )}

        {appliedPlatformVoucher && (
          <p className="text-xs font-semibold text-emerald-300">
            ✓ {appliedPlatformVoucher.message} (Giảm {formatVnd(platformDiscount)})
          </p>
        )}
        {platformVoucherError && <p className="text-xs font-medium text-rose-300">{platformVoucherError}</p>}
      </section>

      {/* 5. Payment Methods */}
      <section className="rounded-2xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-5 space-y-3">
        <h2 className="text-sm font-bold text-white">Phương thức thanh toán</h2>
        <div className="space-y-2">
          {[
            { id: 'cod', label: 'Thanh toán khi nhận hàng (COD)', icon: Banknote },
            { id: 'wallet', label: 'Ví điện tử / Chuyển khoản VietQR', icon: Wallet },
            { id: 'card', label: 'Thẻ tín dụng / Ghi nợ', icon: CreditCard },
          ].map((pm) => {
            const active = paymentMethod === pm.id;
            return (
              <button
                key={pm.id}
                type="button"
                onClick={() => setPaymentMethod(pm.id as any)}
                className={`w-full flex items-center justify-between rounded-xl border p-3 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-[#0A5C36] bg-[#0A5C36]/20 text-white'
                    : 'border-white/15 bg-white/5 text-white/80 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <pm.icon className="w-4 h-4 text-emerald-300" />
                  <span>{pm.label}</span>
                </span>
                {active && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
              </button>
            );
          })}
        </div>

        {/* Dynamic VietQR Payment Box */}
        {paymentMethod === 'wallet' && (
          <div className="mt-3">
            <DynamicVietQrCard
              amountVnd={totalVnd}
              description={`NET108KHAI ${items[0]?.sku || 'ORDER'}`}
            />
          </div>
        )}
      </section>

      {/* 6. Payment Details Summary */}
      <section className="rounded-2xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-5 space-y-2.5 text-xs sm:text-sm">
        <h2 className="text-sm font-bold text-white mb-2">Chi tiết thanh toán</h2>
        <div className="flex justify-between text-white/75">
          <span>Tổng tiền hàng</span>
          <span>{formatVnd(subtotal)}</span>
        </div>
        <div className="flex justify-between text-white/75">
          <span>Tổng tiền phí vận chuyển</span>
          <span>{formatVnd(baseShipping)}</span>
        </div>
        {shopDiscount > 0 && (
          <div className="flex justify-between text-emerald-300">
            <span>Voucher của Shop ({appliedShopVoucher?.voucher.code})</span>
            <span>-{formatVnd(shopDiscount)}</span>
          </div>
        )}
        {platformDiscount > 0 && (
          <div className="flex justify-between text-emerald-300">
            <span>Net108Khai Voucher ({appliedPlatformVoucher?.voucher.code})</span>
            <span>-{formatVnd(platformDiscount)}</span>
          </div>
        )}
        {shippingDiscount > 0 && (
          <div className="flex justify-between text-emerald-300">
            <span>Giảm giá phí vận chuyển</span>
            <span>-{formatVnd(shippingDiscount)}</span>
          </div>
        )}
        <div className="pt-2.5 border-t border-white/15 flex justify-between items-center text-base font-bold text-white">
          <span>Tổng thanh toán</span>
          <span className="text-xl text-emerald-300">{formatVnd(totalVnd)}</span>
        </div>
        {submitError && (
          <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
            {submitError}
          </div>
        )}
        <div className="pt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-[11px] text-white/55 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            Nhấn &quot;Thanh toán &amp; Đặt hàng&quot; đồng nghĩa với việc bạn đồng ý tuân theo Điều khoản Net108Khai.
          </p>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleConfirmOrder()}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-[#0A5C36] hover:bg-[#074327] disabled:opacity-60 !text-white font-bold text-base shadow-lg transition-colors cursor-pointer shrink-0 inline-flex items-center justify-center gap-2"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Thanh toán &amp; Đặt hàng · {formatVnd(totalVnd)}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
