import React, { useState } from 'react';
import {
  Lock,
  Check,
  Eye,
  EyeOff,
  Info,
} from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { UserProfile } from '../../types';

interface ForgotPasswordPageViewProps {
  onNavigate?: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  cartCount?: number;
  wishlistCount?: number;
}

export const ForgotPasswordPageView: React.FC<ForgotPasswordPageViewProps> = ({
  onNavigate = () => {},
  currentUser = null,
  onOpenAuth = () => {},
  cartCount = 0,
  wishlistCount = 0,
}) => {
  const [email, setEmail] = useState('nguyenan@email.com');
  const [otp, setOtp] = useState(['2', '7', '4', '9', '1', '6']);
  const [newPassword, setNewPassword] = useState('MatKhauMoi123@');
  const [confirmPassword, setConfirmPassword] = useState('MatKhauMoi123@');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      showToast('Vui lòng nhập email');
      return;
    }
    showToast(`Đã gửi mã xác thực tới ${email}`);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword !== confirmPassword) {
      showToast('Mật khẩu không khớp hoặc chưa hợp lệ');
      return;
    }
    showToast('Đặt lại mật khẩu thành công! Chuyển về trang đăng nhập...');
    setTimeout(() => {
      onNavigate('/login');
    }, 1500);
  };

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) val = val.slice(-1);
    const updated = [...otp];
    updated[index] = val;
    setOtp(updated);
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
        {/* Top Hero Card with Title & Horizontal Stepper (Matching Ảnh 5) */}
        <div className="bg-white rounded-3xl border border-black/8 p-6 sm:p-7 shadow-xs mb-8">
          <div className="flex items-center gap-3 mb-1.5">
            <div className="w-9 h-9 rounded-full bg-[#FAF7F0] border border-black/8 text-[#141414] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#0A3824]" />
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] tracking-tight">
              Quên mật khẩu
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#4A4A4A] pl-12 mb-6">
            Lấy lại quyền truy cập vào tài khoản Net108Khai của bạn
          </p>

          {/* Stepper (1 Email -> 2 Xác thực OTP -> 3 Mật khẩu mới) */}
          <div className="max-w-xl mx-auto flex items-center justify-between relative pt-2">
            {/* Step 1 */}
            <div className="flex flex-col items-center relative z-10">
              <div className="w-8 h-8 rounded-full bg-[#0A3824] text-white font-bold text-xs flex items-center justify-center shadow-xs">
                1
              </div>
              <span className="text-xs font-semibold text-[#0A3824] mt-1.5">
                Email
              </span>
            </div>

            {/* Connecting line 1 */}
            <div className="flex-1 h-[2px] bg-zinc-300 mx-2 -mt-5" />

            {/* Step 2 */}
            <div className="flex flex-col items-center relative z-10">
              <div className="w-8 h-8 rounded-full bg-white border-2 border-zinc-400 text-zinc-700 font-bold text-xs flex items-center justify-center">
                2
              </div>
              <span className="text-xs font-medium text-zinc-600 mt-1.5">
                Xác thực (OTP)
              </span>
            </div>

            {/* Connecting line 2 */}
            <div className="flex-1 h-[2px] bg-zinc-300 mx-2 -mt-5" />

            {/* Step 3 */}
            <div className="flex flex-col items-center relative z-10">
              <div className="w-8 h-8 rounded-full bg-white border-2 border-zinc-400 text-zinc-700 font-bold text-xs flex items-center justify-center">
                3
              </div>
              <span className="text-xs font-medium text-zinc-600 mt-1.5">
                Mật khẩu mới
              </span>
            </div>
          </div>
        </div>

        {/* 2-Column Grid (Matching Ảnh 5) */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1.1fr] gap-6 items-start">
          {/* LEFT COLUMN: Step 1 (Input Email) + Cozy Desk Photo */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-black/8 shadow-xs p-6">
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#141414] mb-1">
                Bước 1: Nhập email
              </h2>
              <p className="text-xs text-[#525252] mb-5">
                Chúng tôi sẽ gửi mã xác thực (OTP) đến email của bạn.
              </p>

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#141414] mb-1.5">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Nhập địa chỉ email..."
                      className="w-full bg-[#FAF7F0] border border-black/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141414] font-medium focus:outline-none focus:border-[#0A3824] focus:bg-white transition-all pr-9"
                    />
                    {email && (
                      <Check className="w-4 h-4 text-emerald-600 absolute right-3 pointer-events-none" />
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#0A3824] hover:bg-[#144D33] text-white py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer"
                >
                  Gửi mã xác thực
                </button>
              </form>

              {/* Info Note Box */}
              <div className="mt-5 bg-[#FAF7F0] border border-black/6 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-[#525252]">
                <Info className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Bạn sẽ nhận được mã gồm 6 chữ số qua email. Nếu không thấy email, vui lòng kiểm tra thư mục Spam.
                </p>
              </div>
            </div>

            {/* Cozy Desk Plant & Coffee Mug Artwork (Matching Ảnh 5) */}
            <div className="rounded-3xl overflow-hidden border border-black/8 shadow-xs h-56 sm:h-64 relative bg-[#FAF7F0]">
              <img
                src="/assets/utility/forgot_cozy_plant.jpg"
                alt="Cozy reading desk"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>

          {/* RIGHT COLUMN: Step 2 (OTP) & Step 3 (New Password) */}
          <div className="space-y-6">
            {/* Step 2: Nhập mã OTP Card */}
            <div className="bg-white rounded-3xl border border-black/8 shadow-xs p-6">
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#141414] mb-1">
                Bước 2: Nhập mã OTP
              </h2>
              <p className="text-xs text-[#525252] mb-4">
                Nhập mã 6 chữ số đã được gửi đến <span className="font-semibold text-[#141414]">{email}</span>.
              </p>

              {/* 6 OTP Boxes */}
              <div className="flex items-center justify-between gap-2 max-w-xs mb-3">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    className="w-10 h-12 text-center text-base font-bold bg-[#FAF7F0] border border-black/10 rounded-xl focus:outline-none focus:border-[#0A3824] focus:bg-white text-[#141414] transition-all"
                  />
                ))}
              </div>

              {/* Resend Timer */}
              <div className="text-xs text-[#525252] flex items-center gap-1.5 pt-1">
                <span>Gửi lại mã sau</span>
                <span className="px-2 py-0.5 rounded-md font-semibold bg-[#FEF3C7] text-[#92400E]">
                  00:48
                </span>
              </div>
            </div>

            {/* Step 3: Tạo mật khẩu mới Card */}
            <div className="bg-white rounded-3xl border border-black/8 shadow-xs p-6">
              <h2 className="font-serif font-bold text-base sm:text-lg text-[#141414] mb-4">
                Bước 3: Tạo mật khẩu mới
              </h2>

              <form onSubmit={handleResetPassword} className="space-y-4">
                {/* Mật khẩu mới */}
                <div>
                  <label className="block text-xs font-semibold text-[#141414] mb-1.5">
                    Mật khẩu mới <span className="text-red-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••••"
                      className="w-full bg-[#FAF7F0] border border-black/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141414] font-medium focus:outline-none focus:border-[#0A3824] focus:bg-white transition-all pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Nhập lại mật khẩu */}
                <div>
                  <label className="block text-xs font-semibold text-[#141414] mb-1.5">
                    Nhập lại mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••"
                      className="w-full bg-[#FAF7F0] border border-black/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-[#141414] font-medium focus:outline-none focus:border-[#0A3824] focus:bg-white transition-all pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 text-zinc-400 hover:text-zinc-600 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Checkmarks Checklist (Matching Ảnh 5) */}
                <div className="space-y-1 text-xs text-[#2D5A1E] font-medium pt-1">
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.5} />
                    <span>Ít nhất 8 ký tự.</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.5} />
                    <span>Có chữ và số.</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.5} />
                    <span>Mật khẩu khớp nhau.</span>
                  </div>
                </div>

                {/* Button: Đặt lại mật khẩu */}
                <button
                  type="submit"
                  className="w-full bg-[#0A3824] hover:bg-[#144D33] text-white py-2.5 rounded-xl font-semibold text-xs sm:text-sm shadow-xs transition-all cursor-pointer mt-2"
                >
                  Đặt lại mật khẩu
                </button>
              </form>
            </div>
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
