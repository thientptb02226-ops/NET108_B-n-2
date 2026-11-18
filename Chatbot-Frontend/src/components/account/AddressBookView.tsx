import React, { useState } from 'react';
import {
  MapPin,
  Check,
  Edit2,
  Trash2,
  Plus,
  ChevronDown,
} from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { UserProfile } from '../../types';

interface AddressItem {
  id: string;
  label: string;
  isDefault: boolean;
  addressLine: string;
  cityDistrict: string;
  recipientName: string;
  phoneNumber: string;
  city: string;
  district: string;
}

interface AddressBookViewProps {
  onNavigate?: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  cartCount?: number;
  wishlistCount?: number;
}

const INITIAL_ADDRESSES: AddressItem[] = [
  {
    id: 'addr-1',
    label: 'Nhà riêng',
    isDefault: true,
    recipientName: 'Nguyễn An',
    phoneNumber: '0987 654 321',
    addressLine: 'Số 12, ngõ 108, đường Khai',
    cityDistrict: 'Quận Đống Đa, Hà Nội',
    city: 'Hà Nội',
    district: 'Quận Đống Đa',
  },
  {
    id: 'addr-2',
    label: 'Văn phòng',
    isDefault: false,
    recipientName: 'Nguyễn An',
    phoneNumber: '0987 654 321',
    addressLine: 'Tòa A, Khu công nghệ, Quận Cầu Giấy',
    cityDistrict: 'Hà Nội',
    city: 'Hà Nội',
    district: 'Quận Cầu Giấy',
  },
];

export const AddressBookView: React.FC<AddressBookViewProps> = ({
  onNavigate = () => {},
  currentUser = null,
  onOpenAuth = () => {},
  cartCount = 0,
  wishlistCount = 0,
}) => {
  const [addresses, setAddresses] = useState<AddressItem[]>(INITIAL_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('addr-1');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Form state (matching right column in Ảnh 4)
  const [fullName, setFullName] = useState('Nguyễn An');
  const [phone, setPhone] = useState('0987 654 321');
  const [streetAddress, setStreetAddress] = useState('Số 12, ngõ 108, đường Khai');
  const [city, setCity] = useState('Hà Nội');
  const [district, setDistrict] = useState('Quận Đống Đa');
  const [isDefault, setIsDefault] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleSelectDefault = (id: string) => {
    setSelectedAddressId(id);
    setAddresses((prev) =>
      prev.map((a) => ({
        ...a,
        isDefault: a.id === id,
      }))
    );
    showToast('Đã đặt làm địa chỉ giao hàng mặc định');
  };

  const handleEditAddress = (addr: AddressItem) => {
    setSelectedAddressId(addr.id);
    setFullName(addr.recipientName);
    setPhone(addr.phoneNumber);
    setStreetAddress(addr.addressLine);
    setCity(addr.city);
    setDistrict(addr.district);
    setIsDefault(addr.isDefault);
    showToast(`Đang chỉnh sửa: ${addr.label}`);
  };

  const handleDeleteAddress = (id: string, label: string) => {
    if (addresses.length <= 1) {
      showToast('Cần giữ lại ít nhất 1 địa chỉ nhận hàng');
      return;
    }
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast(`Đã xóa địa chỉ ${label}`);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !streetAddress) {
      showToast('Vui lòng điền đầy đủ các trường thông tin');
      return;
    }
    showToast('Đã lưu thông tin địa chỉ thành công');
  };

  const handleResetForm = () => {
    setFullName('');
    setPhone('');
    setStreetAddress('');
    setIsDefault(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#141414] flex flex-col font-sans select-none relative">
      {/* Dark Green Signature Header */}
      <DarkGreenHeader
        activeNav="store"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
      />

      {/* Main Content Area */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1">
        {/* Top Hero Banner (Matching Ảnh 4) */}
        <div className="relative bg-white rounded-3xl border border-black/8 p-6 sm:p-7 shadow-xs overflow-hidden mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {/* Left Text */}
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-1.5">
              <div className="w-9 h-9 rounded-full bg-[#FAF7F0] border border-black/8 text-[#141414] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-[#0A3824]" />
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] tracking-tight">
                Sổ địa chỉ
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-[#4A4A4A] pl-12">
              Quản lý các địa chỉ nhận hàng của bạn
            </p>
          </div>

          {/* Right Banner Artwork with vase flowers and books */}
          <div className="hidden sm:block absolute right-0 top-0 bottom-0 w-80 pointer-events-none overflow-hidden">
            <img
              src="/assets/utility/address_flowers_banner.jpg"
              alt="Decorative flowers banner"
              className="w-full h-full object-cover object-left"
            />
          </div>
        </div>

        {/* 2-Column Grid (Matching Ảnh 4) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1.4fr] gap-6 items-start">
          {/* LEFT COLUMN: Địa chỉ đã lưu (2) */}
          <div className="space-y-4">
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#141414]">
              Địa chỉ đã lưu ({addresses.length})
            </h2>

            {/* Address Cards List */}
            <div className="space-y-3.5">
              {addresses.map((addr) => {
                const isSelected = selectedAddressId === addr.id;
                return (
                  <div
                    key={addr.id}
                    className={`rounded-2xl p-4 sm:p-5 border transition-all ${
                      isSelected
                        ? 'bg-[#F5F8F4] border-[#0A5C36]/30 shadow-xs'
                        : 'bg-white border-black/8 hover:border-black/15 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      {/* Left: Radio + Title */}
                      <label
                        onClick={() => handleSelectDefault(addr.id)}
                        className="flex items-center gap-2.5 cursor-pointer font-bold text-sm sm:text-base text-[#141414]"
                      >
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                            isSelected
                              ? 'border-[#0A3824] bg-white'
                              : 'border-zinc-300 bg-white'
                          }`}
                        >
                          {isSelected && (
                            <div className="w-2 h-2 rounded-full bg-[#0A3824]" />
                          )}
                        </div>
                        <span>{addr.label}</span>
                      </label>

                      {/* Right: Mặc định badge if default */}
                      {addr.isDefault && (
                        <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#E2F0D9] text-[#385723]">
                          Mặc định
                        </span>
                      )}
                    </div>

                    {/* Address Text */}
                    <div className="pl-6.5 text-xs text-[#4A4A4A] space-y-0.5 mb-3 leading-relaxed">
                      <p>{addr.addressLine}</p>
                      <p>{addr.cityDistrict}</p>
                    </div>

                    {/* Action buttons (Sửa / Xóa) */}
                    <div className="pl-6.5 flex items-center gap-4 text-xs font-medium text-zinc-600">
                      <button
                        type="button"
                        onClick={() => handleEditAddress(addr)}
                        className="flex items-center gap-1 hover:text-[#0A3824] transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Sửa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id, addr.label)}
                        className="flex items-center gap-1 hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Button: + Thêm địa chỉ mới */}
            <button
              type="button"
              onClick={handleResetForm}
              className="bg-[#0A3824] hover:bg-[#144D33] text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm địa chỉ mới</span>
            </button>
          </div>

          {/* RIGHT COLUMN: Thêm / Chỉnh sửa địa chỉ Form */}
          <div className="bg-white rounded-3xl border border-black/8 shadow-xs p-5 sm:p-6">
            <h2 className="font-serif font-bold text-base sm:text-lg text-[#141414] mb-4">
              Thêm / Chỉnh sửa địa chỉ
            </h2>

            <form onSubmit={handleSaveAddress} className="space-y-4">
              {/* Field 1: Họ và tên */}
              <div>
                <label className="block text-xs font-semibold text-[#141414] mb-1.5">
                  Họ và tên <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nhập họ và tên..."
                    className="w-full bg-[#FAF7F0] border border-black/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141414] font-medium focus:outline-none focus:border-[#0A3824] focus:bg-white transition-all pr-9"
                  />
                  {fullName && (
                    <Check className="w-4 h-4 text-emerald-600 absolute right-3 pointer-events-none" />
                  )}
                </div>
              </div>

              {/* Field 2: Số điện thoại */}
              <div>
                <label className="block text-xs font-semibold text-[#141414] mb-1.5">
                  Số điện thoại <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Nhập số điện thoại..."
                    className="w-full bg-[#FAF7F0] border border-black/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141414] font-medium focus:outline-none focus:border-[#0A3824] focus:bg-white transition-all pr-9"
                  />
                  {phone && (
                    <Check className="w-4 h-4 text-emerald-600 absolute right-3 pointer-events-none" />
                  )}
                </div>
              </div>

              {/* Field 3: Địa chỉ */}
              <div>
                <label className="block text-xs font-semibold text-[#141414] mb-1.5">
                  Địa chỉ <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="Số nhà, tên đường, ngõ ngách..."
                    className="w-full bg-[#FAF7F0] border border-black/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141414] font-medium focus:outline-none focus:border-[#0A3824] focus:bg-white transition-all pr-9"
                  />
                  {streetAddress && (
                    <Check className="w-4 h-4 text-emerald-600 absolute right-3 pointer-events-none" />
                  )}
                </div>
              </div>

              {/* Row 4: Tỉnh/Thành phố & Quận/Huyện */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#141414] mb-1.5">
                    Tỉnh/Thành phố <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-[#FAF7F0] border border-black/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141414] font-medium focus:outline-none focus:border-[#0A3824] focus:bg-white transition-all appearance-none pr-8 cursor-pointer"
                    >
                      <option value="Hà Nội">Hà Nội</option>
                      <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                      <option value="Đà Nẵng">Đà Nẵng</option>
                      <option value="Cần Thơ">Cần Thơ</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#141414] mb-1.5">
                    Quận/Huyện <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full bg-[#FAF7F0] border border-black/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141414] font-medium focus:outline-none focus:border-[#0A3824] focus:bg-white transition-all appearance-none pr-8 cursor-pointer"
                    >
                      <option value="Quận Đống Đa">Quận Đống Đa</option>
                      <option value="Quận Cầu Giấy">Quận Cầu Giấy</option>
                      <option value="Quận Ba Đình">Quận Ba Đình</option>
                      <option value="Quận Hoàn Kiếm">Quận Hoàn Kiếm</option>
                      <option value="Quận 1">Quận 1</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Green validation banner */}
              <div className="bg-[#EAF3DE] text-[#2D5A1E] px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                <span>Địa chỉ hợp lệ.</span>
              </div>

              {/* Checkbox: Đặt làm địa chỉ mặc định */}
              <label className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#141414] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 text-[#0A3824] focus:ring-[#0A3824] cursor-pointer"
                />
                <span>Đặt làm địa chỉ mặc định</span>
              </label>

              {/* Buttons: Lưu địa chỉ / Hủy */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="bg-[#0A3824] hover:bg-[#144D33] text-white px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
                >
                  Lưu địa chỉ
                </button>
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="bg-white hover:bg-zinc-50 border border-black/10 text-zinc-700 px-5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#141414] text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
