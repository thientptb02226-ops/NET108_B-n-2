import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, ShieldAlert } from 'lucide-react';
import { api } from '../../api';
import type { UserProfile } from '../../types';

const messages: Record<string, string> = {
  account_exists_use_password: 'Email này đã có tài khoản. Hãy đăng nhập bằng mật khẩu; liên kết Google với tài khoản hiện có chưa được hỗ trợ.',
  provider_email_required: 'Google không trả về email. Hãy kiểm tra quyền chia sẻ email của tài khoản Google.',
  provider_email_mismatch: 'Email từ Google đã thay đổi so với tài khoản được liên kết. Hãy dùng phương thức đăng nhập khác hoặc liên hệ hỗ trợ.',
  account_confirmation_failed: 'Chưa xác nhận được tài khoản từ Google. Hãy thử đăng nhập lại.',
  account_locked: 'Tài khoản đang bị khóa tạm thời. Hãy thử lại sau.',
  account_creation_failed: 'Không tạo được tài khoản. Hãy thử lại hoặc dùng đăng ký bằng email.',
  account_link_failed: 'Không liên kết được Google với tài khoản vừa tạo. Hãy thử lại.',
  external_auth_failed: 'Google không xác thực được phiên đăng nhập. Hãy bắt đầu lại.',
  email_delivery_failed: 'Chưa gửi được mã xác nhận email. Hãy kiểm tra dịch vụ email và thử đăng nhập Google lại.',
};

interface Props {
  onSuccess: (user: UserProfile) => void;
  onBack: () => void;
}

export function OAuthCallbackPage({ onSuccess, onBack }: Props) {
  const started = useRef(false);
  const [state, setState] = useState<'loading' | 'verify' | 'confirmed' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [confirmationCode, setConfirmationCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const confirmEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setMessage('');
    try {
      await api.confirmEmailCode(email.trim(), confirmationCode.trim());
      setState('confirmed');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Mã xác nhận không hợp lệ hoặc đã hết hạn.');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const query = new URLSearchParams(window.location.search);
    const code = query.get('code');
    const status = query.get('status');
    const error = query.get('error');
    window.history.replaceState({}, '', '/auth/callback');

    if (status === 'verify_email') {
      setState('verify');
      return;
    }
    if (error || !code) {
      setMessage(error ? messages[error] ?? 'Đăng nhập Google thất bại. Hãy thử lại.' : 'Không có mã xác thực từ Google. Hãy đăng nhập lại.');
      setState('error');
      return;
    }
    void (async () => {
      try {
        await api.exchangeOAuthCode(code);
        const user = await api.getMe();
        onSuccess(user);
      } catch (cause) {
        setMessage(cause instanceof Error ? cause.message : 'Không thể hoàn tất đăng nhập Google. Hãy thử lại.');
        setState('error');
      }
    })();
  }, [onSuccess]);

  return <main className="grid min-h-screen place-items-center bg-[#F8FAF4] px-4 text-slate-900">
    <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-9" aria-live="polite">
      {state === 'loading' ? <Loader2 className="mx-auto h-9 w-9 animate-spin text-emerald-700" aria-hidden="true" /> : state === 'verify' || state === 'confirmed' ? <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-700" aria-hidden="true" /> : <ShieldAlert className="mx-auto h-9 w-9 text-rose-700" aria-hidden="true" />}
      <h1 className="mt-5 text-xl font-bold">{state === 'loading' ? 'Đang hoàn tất đăng nhập Google' : state === 'verify' ? 'Xác nhận email để tiếp tục' : state === 'confirmed' ? 'Email đã được xác nhận' : 'Chưa thể đăng nhập'}</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">{state === 'loading' ? 'Vui lòng chờ trong giây lát.' : state === 'verify' ? 'Nhập email Google và mã xác nhận đã nhận, rồi đăng nhập Google lần nữa.' : state === 'confirmed' ? 'Bấm nút bên dưới để hoàn tất đăng nhập Google.' : message}</p>
      {state === 'verify' && window.location.hostname === 'localhost' && <p className="mt-2 text-sm text-slate-600">Môi trường local: xem mã tại <a href="http://localhost:8025" target="_blank" rel="noreferrer" className="font-semibold text-emerald-700 underline">hộp thư Mailpit</a>.</p>}
      {state === 'verify' && <form onSubmit={confirmEmail} className="mt-5 space-y-3 text-left">
        <label className="block text-sm font-medium">Email Google
          <input type="email" required value={email} onChange={event => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5" />
        </label>
        <label className="block text-sm font-medium">Mã xác nhận trong email
          <input type="text" required value={confirmationCode} onChange={event => setConfirmationCode(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5" />
        </label>
        {message && <p role="alert" className="text-sm text-rose-700">{message}</p>}
        <button type="submit" disabled={submitting} className="min-h-11 w-full rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">{submitting ? 'Đang xác nhận…' : 'Xác nhận email'}</button>
      </form>}
      {state !== 'loading' && <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold hover:bg-slate-50"><ArrowLeft className="h-4 w-4" />Về cửa hàng</button>
        <a href="/api/v1/auth/external/google/start" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800">Thử đăng nhập Google</a>
      </div>}
    </section>
  </main>;
}
