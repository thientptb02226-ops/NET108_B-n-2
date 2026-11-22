import React, { useState } from 'react';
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
} from 'lucide-react';
import type { CartLine } from '../../types';
import { formatVnd } from '../../api';

interface ShopeeCheckoutPageProps {
  items: CartLine[];
  recipientName?: string;
  recipientPhone?: string;
  recipientAddress?: string;
  onBack: () => void;
  onPlaceOrder: (payload: {
    recipientName: string;
    recipientPhone: string;
    shippingAddress: string;
    shippingMethod: 'fast' | 'locker';
    paymentMethod: 'cod' | 'wallet' | 'card';
    noteForShop: string;
    totalVnd: number;
  }) => void;
}

export const ShopeeCheckoutPage: React.FC<ShopeeCheckoutPageProps> = ({
  items,
  recipientName: initialName = 'Trần Phúc Thiên',
  recipientPhone: initialPhone = '(+84) 933 466 175',
  recipientAddress: initialAddress = 'R244, Đường N 10, Khu Phố 7, Phường Trấn Biên, Tỉnh Đồng Nai',
  onBack,
  onPlaceOrder,
}) => {
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [address, setAddress] = useState(initialAddress);

  const [shippingMethod, setShippingMethod] = useState<'fast' | 'locker'>('fast');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'wallet' | 'card'>('cod');
  const [shopVoucherApplied, setShopVoucherApplied] = useState(true);
  const [freeShipApplied, setFreeShipApplied] = useState(true);
  const [noteForShop, setNoteForShop] = useState('');

  const subtotal = items.reduce((sum, item) => sum + item.priceVnd * item.quantity, 0);
  const baseShipping = shippingMethod === 'fast' ? 37700 : 35700;
  const shippingDiscount = freeShipApplied ? baseShipping : 0;
  const shopDiscount = shopVoucherApplied ? Math.min(15000, Math.round(subtotal * 0.1)) : 0;
  const totalVnd = Math.max(0, subtotal + baseShipping - shippingDiscount - shopDiscount);
  const totalSaved = shippingDiscount + shopDiscount;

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

        {isEditingAddress ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Họ và tên người nhận"
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white outline-none"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại"
              className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white outline-none"
            />
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Địa chỉ giao hàng chi tiết"
              className="sm:col-span-2 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs text-white outline-none"
            />
          </div>
        ) : (
          <div className="text-xs sm:text-sm text-white/90 space-y-0.5">
            <p className="font-bold">
              {name} <span className="font-normal text-white/65 ml-1">{phone}</span>
            </p>
            <p className="text-white/75">{address}</p>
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
                src="/assets/catalog_mockups/cat_nha_gia_kim.jpg"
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
        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs sm:text-sm">
          <span className="flex items-center gap-2 text-white/85">
            <Ticket className="w-4 h-4 text-amber-400" />
            Voucher của Shop
          </span>
          <button
            type="button"
            onClick={() => setShopVoucherApplied((v) => !v)}
            className="inline-flex items-center gap-1 text-emerald-300 font-semibold cursor-pointer"
          >
            <span>{shopVoucherApplied ? `Giảm ${formatVnd(shopDiscount)}` : 'Chọn hoặc nhập mã'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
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
              <span>Nhanh (24 Thg 11 - 26 Thg 11)</span>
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
              <span>Tủ Nhận Hàng (24 Thg 11 - 26 Thg 11)</span>
              <span className="text-emerald-300">{freeShipApplied ? 'Miễn Phí' : formatVnd(35700)}</span>
            </div>
            <p className="text-[11px] text-white/60 mt-1">Nhận hàng chủ động 24/7 tại điểm nhận</p>
          </button>
        </div>
      </section>

      {/* 4. Platform Voucher */}
      <section className="rounded-2xl border border-white/15 bg-black/35 backdrop-blur-2xl p-4 sm:p-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
          <Ticket className="w-4 h-4 text-emerald-300" />
          <span>Net108Khai Voucher</span>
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
            <span>Ưu đãi sản phẩm / Voucher Shop</span>
            <span>-{formatVnd(shopDiscount)}</span>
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
        <p className="text-[11px] text-white/55 flex items-center gap-1 pt-1">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          Nhấn &quot;Đặt hàng&quot; đồng nghĩa với việc bạn đồng ý tuân theo Điều khoản Net108Khai.
        </p>
      </section>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/15 bg-black/80 backdrop-blur-2xl px-4 py-3">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-4">
          <div className="text-right ml-auto">
            <p className="text-xs text-white/75">
              Tổng cộng:{' '}
              <strong className="text-base sm:text-lg text-emerald-300 font-bold">
                {formatVnd(totalVnd)}
              </strong>
            </p>
            {totalSaved > 0 && (
              <p className="text-[11px] text-amber-300">Tiết kiệm {formatVnd(totalSaved)}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              onPlaceOrder({
                recipientName: name,
                recipientPhone: phone,
                shippingAddress: address,
                shippingMethod,
                paymentMethod,
                noteForShop,
                totalVnd,
              })
            }
            className="px-7 py-3 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-sm shadow-lg transition-colors cursor-pointer shrink-0"
          >
            Đặt hàng
          </button>
        </div>
      </div>
    </div>
  );
};
