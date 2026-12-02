import React, { useState } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  Package,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface ContactTicket {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  topic: string;
  orderCode?: string;
  message: string;
  createdAt: string;
}

const TICKETS_STORAGE_KEY = 'net108_contact_tickets_v1';

function loadTickets(): ContactTicket[] {
  try {
    const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

interface ContactPageViewProps {
  onOpenAssistant: () => void;
  onGoOrders: () => void;
}

const TOPICS = [
  'Hỗ trợ đơn hàng',
  'Tư vấn sản phẩm & Size',
  'Đổi trả & Hoàn tiền',
  'Hợp tác mở gian hàng',
  'Góp ý trải nghiệm web',
];

const FAQS = [
  {
    q: 'Thời gian giao hàng mất bao lâu?',
    a: 'Nội thành TP.HCM và Hà Nội giao nhanh trong 24 giờ; các tỉnh thành khác từ 2–3 ngày làm việc.',
  },
  {
    q: 'Chính sách đổi trả sản phẩm như thế nào?',
    a: 'Hỗ trợ đổi trả miễn phí trong 7 ngày kể từ lúc nhận hàng với sản phẩm còn nguyên tem mác hoặc lỗi từ nhà sản xuất.',
  },
  {
    q: 'Làm sao dùng tính năng Thử áo 3D qua Camera?',
    a: 'Vào mục Quần áo → chọn bất kỳ sản phẩm nào → bấm "Thử áo qua camera" và cấp quyền Webcam để ướm thử trực tiếp.',
  },
];

export const ContactPageView: React.FC<ContactPageViewProps> = ({
  onOpenAssistant,
  onGoOrders,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [orderCode, setOrderCode] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<ContactTicket | null>(null);
  const [tickets, setTickets] = useState<ContactTicket[]>(() => loadTickets());
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError('Vui lòng nhập họ và tên của bạn.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (!message.trim() || message.trim().length < 10) {
      setError('Vui lòng nhập nội dung cần hỗ trợ (tối thiểu 10 ký tự).');
      return;
    }

    const newTicket: ContactTicket = {
      id: `LH-${Date.now().toString().slice(-6)}`,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      topic,
      orderCode: orderCode.trim() || undefined,
      message: message.trim(),
      createdAt: new Date().toLocaleString('vi-VN'),
    };

    const next = [newTicket, ...tickets].slice(0, 10);
    setTickets(next);
    try {
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }

    setSubmittedTicket(newTicket);
    setMessage('');
    setOrderCode('');
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header Banner */}
      <section className="rounded-3xl border border-[#DCE5DF] dark:border-white/12 bg-white/95 dark:bg-[#0F241A] p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A5C36] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white mb-3">
              <MessageSquare className="w-3.5 h-3.5" />
              Trung tâm Liên hệ &amp; Hỗ trợ
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#14291D] dark:text-white tracking-tight">
              Liên hệ với Net108Khai
            </h1>
            <p className="mt-2 text-sm text-[#4A5B50] dark:text-white/75 max-w-2xl">
              Cần hỗ trợ đơn hàng, tư vấn chọn sản phẩm hoặc góp ý? Gửi lời nhắn bên dưới — đội ngũ chăm sóc khách hàng sẽ phản hồi trong vòng 2 giờ làm việc.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAssistant}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0A5C36] hover:bg-[#08482B] px-4 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer shadow-xs"
            >
              <Sparkles className="w-4 h-4" />
              Chat Trợ lý AI 24/7
            </button>
            <button
              type="button"
              onClick={onGoOrders}
              className="inline-flex items-center gap-2 rounded-xl border border-[#0A5C36]/30 dark:border-white/20 bg-white dark:bg-white/10 hover:bg-[#F2F7F4] dark:hover:bg-white/15 px-4 py-2.5 text-xs font-bold text-[#0A5C36] dark:text-white transition-colors cursor-pointer"
            >
              <Package className="w-4 h-4" />
              Tra cứu đơn hàng
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Contact Channels & FAQ */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl border border-[#DCE5DF] dark:border-white/12 bg-white/95 dark:bg-[#0F241A] p-6 shadow-sm space-y-4">
            <h2 className="text-base font-extrabold text-[#14291D] dark:text-white">
              Thông tin kết nối trực tiếp
            </h2>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#0A5C36]/10 dark:bg-emerald-500/20 text-[#0A5C36] dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4A5B50] dark:text-white/60">
                  Hotline miễn phí
                </p>
                <p className="text-base font-extrabold text-[#14291D] dark:text-white">
                  1900 108 868
                </p>
                <p className="text-xs text-[#4A5B50] dark:text-white/65">
                  Hỗ trợ đặt hàng, đổi trả &amp; khiếu nại nhanh
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#0A5C36]/10 dark:bg-emerald-500/20 text-[#0A5C36] dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4A5B50] dark:text-white/60">
                  Email chăm sóc khách hàng
                </p>
                <p className="text-sm font-bold text-[#14291D] dark:text-white">
                  hotro@net108khai.vn
                </p>
                <p className="text-xs text-[#4A5B50] dark:text-white/65">
                  Phản hồi trong vòng 2 giờ làm việc
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#0A5C36]/10 dark:bg-emerald-500/20 text-[#0A5C36] dark:text-emerald-300 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4A5B50] dark:text-white/60">
                  Showroom &amp; Văn phòng
                </p>
                <p className="text-sm font-bold text-[#14291D] dark:text-white">
                  Tầng 4, 108 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#0A5C36]/10 dark:bg-emerald-500/20 text-[#0A5C36] dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4A5B50] dark:text-white/60">
                  Giờ làm việc
                </p>
                <p className="text-sm font-bold text-[#14291D] dark:text-white">
                  Thứ 2 – Chủ nhật: 08:00 – 22:00 (GMT+7)
                </p>
              </div>
            </div>
          </div>

          {/* FAQ Accordion */}
          <div className="rounded-3xl border border-[#DCE5DF] dark:border-white/12 bg-white/95 dark:bg-[#0F241A] p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-[#14291D] dark:text-white mb-3">
              Câu hỏi thường gặp
            </h2>
            <div className="space-y-2">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-2xl border border-[#E2EAE5] dark:border-white/10 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-xs sm:text-sm font-bold text-[#14291D] dark:text-white hover:bg-[#F5F9F6] dark:hover:bg-white/5 cursor-pointer"
                    >
                      <span>{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 shrink-0 text-[#0A5C36] dark:text-emerald-300" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0 text-[#4A5B50] dark:text-white/60" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3.5 text-xs leading-relaxed text-[#4A5B50] dark:text-white/75">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Contact Form & Sent History */}
        <div className="lg:col-span-7 space-y-5">
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl border border-[#DCE5DF] dark:border-white/12 bg-white/95 dark:bg-[#0F241A] p-6 sm:p-7 shadow-sm space-y-4"
          >
            <h2 className="text-lg font-extrabold text-[#14291D] dark:text-white">
              Gửi lời nhắn cho chúng tôi
            </h2>

            {submittedTicket && (
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-50 dark:bg-emerald-500/15 p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0A5C36] dark:text-emerald-300 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-[#0A5C36] dark:text-emerald-200">
                    Đã gửi yêu cầu thành công! Mã phiếu: #{submittedTicket.id}
                  </p>
                  <p className="text-[#4A5B50] dark:text-white/80 mt-0.5">
                    Chúng tôi đã ghi nhận lời nhắn của bạn và sẽ phản hồi qua email <strong>{submittedTicket.email}</strong> sớm nhất.
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-50 dark:bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#14291D] dark:text-white/85 mb-1.5">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="w-full rounded-xl border border-[#C6D2CB] dark:border-white/15 bg-white dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#14291D] dark:text-white outline-none focus:border-[#0A5C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#14291D] dark:text-white/85 mb-1.5">
                  Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@example.com"
                  className="w-full rounded-xl border border-[#C6D2CB] dark:border-white/15 bg-white dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#14291D] dark:text-white outline-none focus:border-[#0A5C36]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#14291D] dark:text-white/85 mb-1.5">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full rounded-xl border border-[#C6D2CB] dark:border-white/15 bg-white dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#14291D] dark:text-white outline-none focus:border-[#0A5C36]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#14291D] dark:text-white/85 mb-1.5">
                  Chủ đề hỗ trợ
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-[#C6D2CB] dark:border-white/15 bg-white dark:bg-[#132C1F] px-3.5 py-2.5 text-sm text-[#14291D] dark:text-white outline-none focus:border-[#0A5C36]"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#14291D] dark:text-white/85 mb-1.5">
                Mã đơn hàng (nếu có)
              </label>
              <input
                type="text"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder="VD: ORD-2026-001"
                className="w-full rounded-xl border border-[#C6D2CB] dark:border-white/15 bg-white dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#14291D] dark:text-white outline-none focus:border-[#0A5C36]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#14291D] dark:text-white/85 mb-1.5">
                Nội dung cần hỗ trợ <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Mô tả chi tiết vấn đề hoặc câu hỏi của bạn..."
                className="w-full rounded-xl border border-[#C6D2CB] dark:border-white/15 bg-white dark:bg-white/5 px-3.5 py-2.5 text-sm text-[#14291D] dark:text-white outline-none focus:border-[#0A5C36] resize-y"
              />
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A5C36] hover:bg-[#08482B] px-6 py-3 text-sm font-bold text-white transition-colors cursor-pointer shadow-sm"
            >
              <Send className="w-4 h-4" />
              Gửi yêu cầu liên hệ
            </button>
          </form>

          {/* Recently Sent Tickets */}
          {tickets.length > 0 && (
            <div className="rounded-3xl border border-[#DCE5DF] dark:border-white/12 bg-white/95 dark:bg-[#0F241A] p-6 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#14291D] dark:text-white mb-3">
                Yêu cầu bạn đã gửi gần đây ({tickets.length})
              </h3>
              <div className="space-y-2.5">
                {tickets.slice(0, 3).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-[#E2EAE5] dark:border-white/10 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#0A5C36] dark:text-emerald-300">
                        #{t.id} · {t.topic}
                      </span>
                      <span className="text-[#4A5B50] dark:text-white/55">{t.createdAt}</span>
                    </div>
                    <p className="mt-1 text-[#14291D] dark:text-white/85 line-clamp-2">{t.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
};
