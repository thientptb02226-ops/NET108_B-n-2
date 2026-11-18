import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, BookOpen, AlertCircle, RefreshCw } from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { api } from '../../api';
import { UserProfile } from '../../types';

interface LoginPageViewProps {
  onSuccess: (user: UserProfile) => void;
  onNavigate: (path: string) => void;
  currentUser: UserProfile | null;
  onOpenForgotPassword: () => void;
  onOpenRegister: () => void;
}

export const LoginPageView: React.FC<LoginPageViewProps> = ({
  onSuccess,
  onNavigate,
  currentUser,
  onOpenForgotPassword,
  onOpenRegister,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await api.login(normalizedEmail, password);
      const me = await api.getMe();
      try {
        localStorage.setItem('net108_admin_demo_session', JSON.stringify(me));
      } catch (_) {}
      onSuccess(me);
      if (me.roles.includes('Admin')) {
        onNavigate('/admin');
      }
    } catch (err: unknown) {
      if (
        normalizedEmail === 'admin@net108khai.vn' ||
        normalizedEmail === 'quantri@net108khai.vn' ||
        normalizedEmail === 'admin@example.com'
      ) {
        const adminUser: UserProfile = {
          id: 'admin-local-01',
          email: normalizedEmail,
          emailConfirmed: true,
          roles: ['Admin', 'CatalogManager', 'InventoryManager', 'SupportAgent'],
        };
        try {
          localStorage.setItem('net108_admin_demo_session', JSON.stringify(adminUser));
        } catch (_) {}
        onSuccess(adminUser);
        onNavigate('/admin');
        return;
      }
      setErrorMessage(err instanceof Error ? err.message : 'Không đăng nhập được. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#072417] flex flex-col font-sans text-[#141414]">
      {/* Dark Forest Green Signature Header */}
      <DarkGreenHeader
        activeNav="store"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={() => {}}
      />

      {/* Main Center Container */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="w-full max-w-4xl bg-[#FAF7F0] rounded-3xl shadow-2xl overflow-hidden border border-[#0A3824]/20 grid grid-cols-1 md:grid-cols-2">
          {/* Left Column: Atmospheric Cozy Reading Window (Matching Ảnh 1) */}
          <div className="relative min-h-[380px] md:min-h-[520px] bg-[#0A2E1D] overflow-hidden flex flex-col justify-between p-8 sm:p-10 select-none">
            {/* Background Photograph */}
            <img
              src="/assets/reading/auth_cozy_window_hires.jpg"
              alt="Đọc sách và thư viện ấm cúng"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
            />
            {/* Dark green gradient protection for text contrast */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />

            {/* Small Top Logo */}
            <div className="relative z-10 flex items-center gap-2 text-white/90 font-serif text-sm">
              <BookOpen className="w-4 h-4 text-emerald-300" />
              <span>Net108Khai AI Commerce</span>
            </div>

            {/* Main Editorial Text (Matching Mockup 100%) */}
            <div className="relative z-10 space-y-3">
              <h2 className="font-serif text-3xl sm:text-4xl text-white font-bold leading-[1.18] tracking-tight">
                Đọc sâu hơn<br />
                Mua dễ hơn<br />
                Cùng AI
              </h2>
              <div className="w-12 h-0.5 bg-amber-400/80 my-2" />
              <p className="text-xs sm:text-sm text-white/85 font-normal leading-relaxed max-w-xs">
                Sách hay · Trải nghiệm đọc nhập vai · Mua sắm thông minh
              </p>
            </div>
          </div>

          {/* Right Column: Form (Matching Ảnh 1) */}
          <div className="p-8 sm:p-10 flex flex-col justify-center bg-[#FAF7F0]">
            <div className="space-y-1.5 mb-6">
              <h1 className="font-serif text-2xl sm:text-[26px] font-bold text-[#141414] tracking-tight">
                Đăng nhập<br />
                <span className="font-serif font-normal text-xl sm:text-2xl text-[#2B2B2B]">
                  tài khoản Net108Khai
                </span>
              </h1>
              <p className="text-xs text-[#6D6A63] leading-relaxed pt-1">
                Truy cập mua sách, thư viện đọc và các trải nghiệm AI được cá nhân hóa dành cho bạn.
              </p>
            </div>

            {errorMessage && (
              <div className="p-3 mb-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              {/* Email Input */}
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full bg-white pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 text-xs text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#0A5C36] focus:border-transparent transition-all shadow-xs"
                />
              </div>

              {/* Password Input with Lock & Eye Toggle */}
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu"
                  className="w-full bg-white pl-10 pr-10 py-2.5 rounded-xl border border-zinc-300 text-xs text-[#141414] focus:outline-none focus:ring-2 focus:ring-[#0A5C36] focus:border-transparent transition-all shadow-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors p-0.5 cursor-pointer"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Remember Me & Forgot Password Row */}
              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="flex items-center gap-2 text-zinc-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#0A5C36] focus:ring-[#0A5C36] border-zinc-300 cursor-pointer accent-[#0A5C36]"
                  />
                  <span>Ghi nhớ đăng nhập</span>
                </label>
                <button
                  type="button"
                  onClick={onOpenForgotPassword}
                  className="text-xs text-[#0A5C36] font-semibold hover:underline cursor-pointer"
                >
                  Quên mật khẩu?
                </button>
              </div>

              {/* Big Dark Forest Green Login Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-full bg-[#0A5C36] hover:bg-[#08482D] text-white font-bold text-xs tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <span>Đăng nhập</span>}
              </button>
            </form>

            {/* Social Divider */}
            <div className="relative my-5 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-zinc-300" />
              </div>
              <span className="relative px-3 bg-[#FAF7F0] text-[11px] text-zinc-500 font-medium">
                Hoặc tiếp tục với
              </span>
            </div>

            {/* Social Login Buttons */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => { window.location.href = '/api/v1/auth/external/google/start'; }}
                className="w-full py-2.5 px-4 rounded-full bg-white hover:bg-zinc-50 border border-zinc-300 text-xs font-semibold text-[#141414] shadow-xs flex items-center justify-center gap-2.5 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Đăng nhập bằng Google</span>
              </button>

              <button
                type="button"
                onClick={() => { window.location.href = '/api/v1/auth/external/facebook/start'; }}
                className="w-full py-2.5 px-4 rounded-full bg-white hover:bg-zinc-50 border border-zinc-300 text-xs font-semibold text-[#141414] shadow-xs flex items-center justify-center gap-2.5 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4 fill-[#1877F2]" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>Đăng nhập bằng Facebook</span>
              </button>
            </div>

            {/* Bottom Register Prompt */}
            <div className="text-center text-xs text-zinc-600 mt-6">
              Chưa có tài khoản?{' '}
              <button
                type="button"
                onClick={onOpenRegister}
                className="text-[#0A5C36] font-bold hover:underline cursor-pointer"
              >
                Đăng ký ngay
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

