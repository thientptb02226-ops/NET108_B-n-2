import React, { useEffect, useState } from 'react';
import { api } from '../../api';
import { UserProfile } from '../../types';
import { BookOpen, CheckCircle, Laptop, Lock, Mail, ShieldCheck, XCircle, AlertCircle } from 'lucide-react';

interface QrLoginApprovePageProps {
  onGoHome: () => void;
}

export const QrLoginApprovePage: React.FC<QrLoginApprovePageProps> = ({ onGoHome }) => {
  const sid = new URLSearchParams(window.location.search).get('sid')?.trim() || '';
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checkingUser, setCheckingUser] = useState(true);
  const [status, setStatus] = useState<'ready' | 'approving' | 'approved' | 'rejected' | 'expired' | 'error'>('ready');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Inline phone login if the phone browser isn't signed in yet
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  useEffect(() => {
    if (!sid) {
      setStatus('expired');
      setCheckingUser(false);
      return;
    }

    // Notify PC immediately that the QR code has been scanned
    api.scanQrLoginSession(sid).catch(() => {
      setStatus('expired');
    });

    api.getMe()
      .then((me) => setUser(me))
      .catch(() => setUser(null))
      .finally(() => setCheckingUser(false));
  }, [sid]);

  const handlePhoneLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setErrorMsg(null);
    try {
      await api.login(email.trim().toLowerCase(), password);
      const me = await api.getMe();
      setUser(me);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Email hoặc mật khẩu không đúng.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleApprove = async () => {
    setStatus('approving');
    setErrorMsg(null);
    try {
      await api.approveQrLoginSession(sid);
      setStatus('approved');
    } catch (err: unknown) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Không thể xác nhận phiên đăng nhập QR.');
    }
  };

  const handleReject = async () => {
    try {
      await api.rejectQrLoginSession(sid);
    } catch (_) {}
    setStatus('rejected');
  };

  return (
    <div className="min-h-screen bg-[#F5F7F4] text-[#141414] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-zinc-200/80 overflow-hidden">
        <div className="px-6 py-5 bg-[#14291D] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-base">
            <BookOpen className="w-5 h-5 text-emerald-300" />
            <span>Net108Khai</span>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/10 text-emerald-200">
            Đăng nhập QR
          </span>
        </div>

        <div className="p-6">
          {status === 'expired' ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
                <AlertCircle className="w-7 h-7" />
              </div>
              <h1 className="text-lg font-extrabold">Mã QR đã hết hạn</h1>
              <p className="text-sm text-zinc-600">
                Phiên đăng nhập này đã hết hiệu lực hoặc không tồn tại. Hãy nhấn <strong>Tạo mã QR mới</strong> trên máy tính và quét lại.
              </p>
              <button
                type="button"
                onClick={onGoHome}
                className="w-full min-h-[44px] rounded-xl bg-zinc-900 text-white font-semibold text-sm mt-2 cursor-pointer"
              >
                Về trang chủ Net108Khai
              </button>
            </div>
          ) : status === 'approved' ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h1 className="text-lg font-extrabold text-emerald-800">Đã xác nhận đăng nhập!</h1>
              <p className="text-sm text-zinc-600">
                Máy tính của bạn đang tự động đăng nhập vào tài khoản <strong>{user?.email}</strong>. Bạn có thể đóng trang này.
              </p>
              <button
                type="button"
                onClick={onGoHome}
                className="w-full min-h-[44px] rounded-xl bg-emerald-700 text-white font-semibold text-sm mt-2 cursor-pointer"
              >
                Mở Net108Khai trên điện thoại
              </button>
            </div>
          ) : status === 'rejected' ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-14 h-14 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center">
                <XCircle className="w-8 h-8" />
              </div>
              <h1 className="text-lg font-extrabold">Đã từ chối đăng nhập</h1>
              <p className="text-sm text-zinc-600">
                Yêu cầu đăng nhập trên máy tính đã bị hủy an toàn.
              </p>
              <button
                type="button"
                onClick={onGoHome}
                className="w-full min-h-[44px] rounded-xl bg-zinc-900 text-white font-semibold text-sm mt-2 cursor-pointer"
              >
                Về trang chủ
              </button>
            </div>
          ) : checkingUser ? (
            <div className="py-10 text-center text-sm text-zinc-500">
              Đang kiểm tra tài khoản trên điện thoại...
            </div>
          ) : !user ? (
            <form onSubmit={handlePhoneLogin} className="space-y-4">
              <div className="text-center space-y-1">
                <h1 className="text-lg font-extrabold">Đăng nhập trên điện thoại trước</h1>
                <p className="text-xs text-zinc-500">
                  Điện thoại này chưa đăng nhập Net108Khai. Đăng nhập 1 lần để xác nhận cho máy tính.
                </p>
              </div>
              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full h-11 pl-10 pr-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Mật khẩu</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="w-full h-11 pl-10 pr-3 rounded-xl border border-zinc-300 text-sm focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="w-full min-h-[46px] rounded-xl bg-[#14291D] text-white font-bold text-sm hover:bg-emerald-900 disabled:opacity-60 cursor-pointer"
              >
                {loggingIn ? 'Đang đăng nhập...' : 'Đăng nhập & Tiếp tục xác nhận'}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 mx-auto flex items-center justify-center">
                  <Laptop className="w-7 h-7" />
                </div>
                <h1 className="text-lg font-extrabold">Xác nhận đăng nhập trên máy tính?</h1>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Một trình duyệt máy tính đang yêu cầu đăng nhập vào tài khoản Net108Khai của bạn.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-700 text-white font-bold flex items-center justify-center text-sm shrink-0">
                  {(user.email || 'U').slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-zinc-500">Tài khoản đăng nhập</div>
                  <div className="text-sm font-bold text-zinc-900 truncate">{user.email}</div>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleApprove}
                  disabled={status === 'approving'}
                  className="w-full min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{status === 'approving' ? 'Đang xác nhận...' : 'Cho phép đăng nhập'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReject}
                  disabled={status === 'approving'}
                  className="w-full min-h-[44px] rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 font-semibold text-sm cursor-pointer"
                >
                  Từ chối
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
