import React, { useState, useEffect } from 'react';
import { Lock, Mail, X } from 'lucide-react';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 2 && countdown > 0) {
      timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [step, countdown]);

  if (!isOpen) return null;

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setFeedback('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    setFeedback(null);
    setStep(2);
    setCountdown(60);
  };

  const handleOtpChange = (index: number, val: string) => {
    if (val.length > 1) val = val.slice(-1);
    const updated = [...otp];
    updated[index] = val;
    setOtp(updated);

    // Auto advance focus
    if (val && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      setFeedback('Vui lòng nhập đầy đủ 6 số mã xác thực.');
      return;
    }
    setFeedback(null);
    setStep(3);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setFeedback('Mật khẩu phải có tối thiểu 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback('Mật khẩu xác nhận không khớp.');
      return;
    }
    setFeedback(null);
    onSuccess();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-black/8 p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#141414]">Quên mật khẩu</h3>
              <p className="text-[11px] text-zinc-500">Lấy lại quyền truy cập tài khoản</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Step Wizard Progress Bar (Screen 23) */}
        <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
          <div className={`pb-1 border-b-2 ${step >= 1 ? 'border-[#0A5C36] text-[#0A5C36]' : 'border-zinc-200 text-zinc-400'}`}>
            1. Email
          </div>
          <div className={`pb-1 border-b-2 ${step >= 2 ? 'border-[#0A5C36] text-[#0A5C36]' : 'border-zinc-200 text-zinc-400'}`}>
            2. Xác thực OTP
          </div>
          <div className={`pb-1 border-b-2 ${step >= 3 ? 'border-[#0A5C36] text-[#0A5C36]' : 'border-zinc-200 text-zinc-400'}`}>
            3. Mật khẩu mới
          </div>
        </div>

        {feedback && (
          <div className="p-2.5 bg-red-50 text-red-600 rounded-xl text-xs font-medium">
            {feedback}
          </div>
        )}

        {/* STEP 1: NHẬP EMAIL */}
        {step === 1 && (
          <form onSubmit={handleSendEmail} className="space-y-4">
            <p className="text-xs text-zinc-600">
              Nhập email đã đăng ký của bạn. Chúng tôi sẽ gửi mã xác thực gồm 6 số để bạn đặt lại mật khẩu.
            </p>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Email *</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nguyenan@email.com"
                  className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] rounded-xl border border-zinc-200 text-xs focus:border-[#0A5C36] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              Gửi mã xác thực (OTP)
            </button>
          </form>
        )}

        {/* STEP 2: NHẬP MÃ OTP 6 SỐ */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="text-center space-y-1">
              <p className="text-xs text-zinc-600">
                Nhập mã 6 chữ số đã được gửi đến: <b className="text-zinc-900">{email}</b>
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              {otp.map((digit, idx) => (
                <input
                  key={idx}
                  id={`otp-input-${idx}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  className="w-10 h-12 text-center font-bold text-lg rounded-xl border border-zinc-300 focus:border-[#0A5C36] focus:outline-none bg-[#FAF8F5]"
                />
              ))}
            </div>
            <div className="text-center text-xs text-zinc-500">
              {countdown > 0 ? (
                <span>Gửi lại mã sau 00:{countdown < 10 ? `0${countdown}` : countdown}</span>
              ) : (
                <button
                  type="button"
                  onClick={() => setCountdown(60)}
                  className="text-[#0A5C36] font-bold hover:underline cursor-pointer"
                >
                  Gửi lại mã xác thực
                </button>
              )}
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              Xác thực mã OTP
            </button>
          </form>
        )}

        {/* STEP 3: ĐẶT MẬT KHẨU MỚI */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <p className="text-xs text-zinc-600">Tạo mật khẩu mới an toàn cho tài khoản của bạn.</p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Mật khẩu mới *</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 8 ký tự"
                  className="w-full px-3 py-2 bg-[#FAF8F5] rounded-xl border border-zinc-200 focus:border-[#0A5C36] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-zinc-700 mb-1">Nhập lại mật khẩu *</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full px-3 py-2 bg-[#FAF8F5] rounded-xl border border-zinc-200 focus:border-[#0A5C36] focus:outline-none"
                />
              </div>
              <div className="space-y-1 text-[11px] text-zinc-500 pt-1">
                <p className={newPassword.length >= 8 ? 'text-emerald-700 font-bold' : ''}>
                  ✓ Ít nhất 8 ký tự
                </p>
                <p className={newPassword && confirmPassword && newPassword === confirmPassword ? 'text-emerald-700 font-bold' : ''}>
                  ✓ Mật khẩu khớp nhau
                </p>
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              Đặt lại mật khẩu
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
