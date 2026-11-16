import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mail, Lock, KeyRound, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import { api } from '../../api';
import { UserProfile } from '../../types';

export type AuthMode = 'login' | 'register' | 'confirm-code' | 'forgot-password' | 'reset-password';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: AuthMode;
  onClose: () => void;
  onAuthSuccess: (user: UserProfile) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  onClose,
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // 15-minute countdown for OTP email verification code
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(900);

  useEffect(() => {
    setMode(initialMode);
    setErrorMessage(null);
    setSuccessMessage(null);
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (mode !== 'confirm-code' && mode !== 'reset-password') return;
    setOtpSecondsLeft(900);
    const timer = setInterval(() => {
      setOtpSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [mode]);

  if (!isOpen) return null;

  // Password strength check (min 12 chars, upper, lower, digit, symbol per BACKEND-AUTH.md)
  const isPasswordStrong = (pwd: string) => {
    const minLength = pwd.length >= 12;
    const hasUpper = /[A-Z]/.test(pwd);
    const hasLower = /[a-z]/.test(pwd);
    const hasDigit = /[0-9]/.test(pwd);
    const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
    return minLength && hasUpper && hasLower && hasDigit && hasSpecial;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await api.login(email, password);
      const me = await api.getMe();
      setSuccessMessage('Đăng nhập thành công!');
      setTimeout(() => {
        onAuthSuccess(me);
        onClose();
      }, 600);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập không thành công.';
      if (msg.includes('email_not_confirmed') || msg.toLowerCase().includes('chưa xác nhận')) {
        setErrorMessage('Tài khoản chưa xác thực email. Vui lòng nhập mã xác nhận.');
        setMode('confirm-code');
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setErrorMessage('Mật khẩu nhập lại không khớp.');
      return;
    }
    if (!isPasswordStrong(password)) {
      setErrorMessage('Mật khẩu phải tối thiểu 12 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await api.register(email, password);
      setSuccessMessage('Mã xác nhận đã được gửi tới email của bạn (hiệu lực 15 phút).');
      setMode('confirm-code');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Đăng ký không thành công.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await api.confirmEmailCode(email, code.trim());
      setSuccessMessage('Xác thực email thành công! Vui lòng đăng nhập.');
      setTimeout(() => {
        setMode('login');
      }, 1000);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Mã xác thực không hợp lệ hoặc đã hết hạn.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await api.resendConfirmationEmail(email);
      setSuccessMessage('Đã gửi lại mã xác thực mới vào email.');
      setOtpSecondsLeft(900);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể gửi lại mã.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await api.forgotPassword(email);
      setSuccessMessage('Nếu email tồn tại trên hệ thống, mã đặt lại đã được gửi đến hộp thư.');
      setMode('reset-password');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi khi gửi yêu cầu.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPasswordStrong(newPassword)) {
      setErrorMessage('Mật khẩu mới phải tối thiểu 12 ký tự, gồm chữ hoa, thường, số và ký tự đặc biệt.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await api.resetPassword(email, resetCode.trim(), newPassword);
      setSuccessMessage('Đổi mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới.');
      setTimeout(() => setMode('login'), 1200);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Mã đặt lại không đúng hoặc đã hết hạn.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatOtpTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-black/10 overflow-hidden text-[#141414]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-100 bg-[#FAF8F5]">
          <div>
            <h2 className="text-lg font-black tracking-tight text-[#141414]">
              {mode === 'login' && 'Đăng nhập tài khoản'}
              {mode === 'register' && 'Đăng ký tài khoản mới'}
              {mode === 'confirm-code' && 'Xác thực mã Email (OTP)'}
              {mode === 'forgot-password' && 'Quên mật khẩu'}
              {mode === 'reset-password' && 'Đặt lại mật khẩu mới'}
            </h2>
            <p className="text-xs text-[#6D6A63] mt-0.5">
              Net108Khai Commerce • Hệ sinh thái Sách & Văn phòng phẩm
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-200/60 hover:bg-zinc-200 flex items-center justify-center text-zinc-500 hover:text-black transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback Alerts */}
        <div className="px-6 pt-4">
          <AnimatePresence>
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2 mb-3 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </motion.div>
            )}
            {successMessage && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2 mb-3 leading-relaxed"
              >
                <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Content Body */}
        <div className="p-6 pt-2">
          {/* 1. LOGIN MODE */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Email đăng nhập (*)</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ban@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0A5C36] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-zinc-700">Mật khẩu (*)</label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setMode('forgot-password');
                    }}
                    className="text-[11px] text-[#0A5C36] font-semibold hover:underline cursor-pointer"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0A5C36] focus:border-transparent"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[44px]"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Đăng nhập</span>}
              </button>

              <div className="relative my-4 text-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-zinc-200" />
                </div>
                <span className="relative px-3 bg-white text-[10px] text-zinc-400 uppercase tracking-wider">
                  Hoặc đăng nhập mạng xã hội
                </span>
              </div>

              {/* OAuth Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href="/api/v1/auth/external/google/start"
                  className="py-2 px-3 rounded-xl border border-zinc-300 hover:bg-zinc-50 text-[11px] font-semibold text-zinc-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.97 0 12s.45 3.85 1.24 5.42l4.04-3.15z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                  </svg>
                  <span>Google</span>
                </a>
                <a
                  href="/api/v1/auth/external/facebook/start"
                  className="py-2 px-3 rounded-xl border border-zinc-300 hover:bg-zinc-50 text-[11px] font-semibold text-zinc-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5 fill-[#1877F2]" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  <span>Facebook</span>
                </a>
              </div>

              <div className="pt-2 text-center text-xs text-zinc-500">
                Chưa có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setMode('register');
                  }}
                  className="font-bold text-[#0A5C36] hover:underline cursor-pointer"
                >
                  Đăng ký ngay
                </button>
              </div>
            </form>
          )}

          {/* 2. REGISTER MODE */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Email (*)</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ban@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Mật khẩu bảo mật (*) <span className="text-[10px] text-zinc-400 font-normal">(≥12 ký tự, hoa, thường, số, ký tự đặc biệt)</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Strong!Password123"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
                {/* Strength pill */}
                {password.length > 0 && (
                  <div className="mt-1 flex items-center gap-1.5">
                    <div className="h-1 flex-1 bg-zinc-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          isPasswordStrong(password) ? 'w-full bg-emerald-500' : 'w-1/3 bg-amber-500'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-zinc-500">
                      {isPasswordStrong(password) ? 'Mạnh' : 'Chưa đủ điều kiện'}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Nhập lại mật khẩu (*)</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[44px]"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Tiếp tục (Nhận mã xác nhận)</span>}
              </button>

              <div className="pt-2 text-center text-xs text-zinc-500">
                Đã có tài khoản?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setMode('login');
                  }}
                  className="font-bold text-[#0A5C36] hover:underline cursor-pointer"
                >
                  Đăng nhập
                </button>
              </div>
            </form>
          )}

          {/* 3. CONFIRM EMAIL CODE MODE (OTP) */}
          {mode === 'confirm-code' && (
            <form onSubmit={handleConfirmCode} className="space-y-4">
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-amber-200/60 text-xs text-[#6D6A63] leading-relaxed">
                Vui lòng kiểm tra hộp thư và nhập mã xác nhận được gửi tới email của bạn.
              </div>

              <label className="block text-xs font-semibold text-zinc-700">Email tài khoản
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm font-normal" />
              </label>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-zinc-700">Mã xác nhận Email (*)</label>
                  <span className="text-[11px] font-mono text-amber-700 font-bold">
                    Còn lại: {formatOtpTimer(otpSecondsLeft)}
                  </span>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    maxLength={4096}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Nhập mã xác thực trong email"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={isLoading || otpSecondsLeft > 840}
                  className="text-[#0A5C36] font-semibold hover:underline cursor-pointer disabled:text-zinc-400"
                >
                  Gửi lại mã xác nhận
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-zinc-500 hover:text-black cursor-pointer"
                >
                  Quay lại đăng nhập
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[44px]"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Xác nhận & Hoàn tất</span>}
              </button>
            </form>
          )}

          {/* 4. FORGOT PASSWORD MODE */}
          {mode === 'forgot-password' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <p className="text-xs text-zinc-600 leading-relaxed">
                Nhập email đã đăng ký của bạn. Hệ thống sẽ gửi mã đặt lại mật khẩu bảo mật (hiệu lực 15 phút).
              </p>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Email tài khoản (*)</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ban@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[44px]"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Gửi mã đặt lại mật khẩu</span>}
              </button>

              <div className="pt-2 text-center text-xs">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="font-bold text-[#0A5C36] hover:underline cursor-pointer"
                >
                  Quay lại đăng nhập
                </button>
              </div>
            </form>
          )}

          {/* 5. RESET PASSWORD MODE */}
          {mode === 'reset-password' && (
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Mã đặt lại trong email (*)</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Dán mã bảo mật từ email"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Mật khẩu mới (*)</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mật khẩu mới (≥12 ký tự)"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-zinc-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0A5C36]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[44px]"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Đổi mật khẩu & Đăng nhập</span>}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
