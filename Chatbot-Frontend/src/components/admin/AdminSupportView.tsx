import React, { useState } from 'react';
import { Search, MessageSquare, AlertTriangle, Paperclip, Send, UserCheck, CheckCircle2 } from 'lucide-react';

interface SupportTicket {
  id: string;
  title: string;
  orderCode: string;
  category: string;
  reason: string;
  time: string;
  status: 'Đang xử lý' | 'Mới' | 'Cần bổ sung' | 'Đã phản hồi';
  messages: { sender: string; time: string; content: string; isStaff: boolean }[];
}

const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: '#HT-0321',
    title: 'Yêu cầu đổi trả đơn hàng',
    orderCode: 'DH-9102',
    category: 'Sách & Đọc online',
    reason: 'Sách bị lỗi in (mờ, thiếu trang)',
    time: 'Vừa nhận',
    status: 'Đang xử lý',
    messages: [
      {
        sender: 'Nhân viên hỗ trợ (CSKH)',
        time: 'Hôm nay 10:24',
        content:
          'Chào anh/chị, Net108Khai đã ghi nhận yêu cầu đổi trả đơn hàng DH-9102. Chúng tôi đang kiểm tra theo chính sách đổi trả của sàn và sẽ phản hồi trong vòng 1 ngày làm việc.',
        isStaff: true,
      },
    ],
  },
  {
    id: '#HT-0318',
    title: 'Đổi size Áo Hoodie Nỉ Bông (Size M → L)',
    orderCode: 'DH-9087',
    category: 'Quần áo',
    reason: 'Mặc hơi chật vai, muốn đổi sang Size L cùng màu',
    time: '3 giờ trước',
    status: 'Mới',
    messages: [
      {
        sender: 'Khách hàng (Lê Minh Anh)',
        time: 'Hôm nay 08:15',
        content: 'Mình vừa nhận áo Hoodie Net108 Studio size M nhưng mặc hơi ôm, shop hỗ trợ mình đổi sang size L nhé, tem mác còn nguyên ạ.',
        isStaff: false,
      },
    ],
  },
  {
    id: '#HT-0315',
    title: 'Bảo hành Đèn bàn học chống cận & Giá đỡ gỗ',
    orderCode: 'DH-9079',
    category: 'Đồ dùng & Dụng cụ',
    reason: 'Cần hướng dẫn lắp khớp xoay giá đỡ sách gỗ sồi',
    time: '5 giờ trước',
    status: 'Cần bổ sung',
    messages: [
      {
        sender: 'Nhân viên hỗ trợ (CSKH)',
        time: 'Hôm qua 16:40',
        content: 'Chào bạn, bộ dụng cụ giá đỡ gỗ sồi có kèm lục giác nhỏ trong hộp phụ kiện. Bạn gửi giúp mình ảnh chụp khớp xoay để kỹ thuật hướng dẫn chi tiết nhé!',
        isStaff: true,
      },
    ],
  },
  {
    id: '#HT-0310',
    title: 'Yêu cầu xuất hóa đơn VAT Văn phòng phẩm',
    orderCode: 'DH-9066',
    category: 'Văn phòng phẩm',
    reason: 'Xuất hóa đơn đỏ cho đơn 20 sổ tay chấm dot & bút gel',
    time: '1 ngày trước',
    status: 'Đã phản hồi',
    messages: [
      {
        sender: 'Nhân viên hỗ trợ (CSKH)',
        time: 'Hôm qua 11:00',
        content: 'Hóa đơn điện tử VAT cho đơn hàng văn phòng phẩm DH-9066 đã được gửi qua email của quý khách.',
        isStaff: true,
      },
    ],
  },
];

export const AdminSupportView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'support' | 'returns' | 'policy'>('support');
  const [detailTab, setDetailTab] = useState<'info' | 'chat' | 'action'>('chat');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tickets, setTickets] = useState<SupportTicket[]>(INITIAL_TICKETS);
  const [selectedTicketId, setSelectedTicketId] = useState('#HT-0321');
  const [replyText, setReplyText] = useState('');
  const [maskPii] = useState(true);
  const maskedPhone = maskPii ? '090****889' : '0903112889';
  const maskedEmail = maskPii ? 'kh***@net108khai.vn' : 'khachhang@net108khai.vn';

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[0];

  const getBadgeColor = (status: SupportTicket['status']) => {
    if (status === 'Đang xử lý') return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
    if (status === 'Mới') return 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]';
    if (status === 'Cần bổ sung') return 'bg-[#FDE8E8] text-[#9B1C1C] border-[#F8B4B4]';
    return 'bg-[#E1F3E8] text-[#0E5A36] border-[#B8E2C8]';
  };

  const filteredTickets = tickets.filter((t) => {
    const matchType = typeFilter === 'all' || t.category === typeFilter;
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchQ =
      !searchQuery.trim() ||
      t.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.orderCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchType && matchStatus && matchQ;
  });

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const newMsg = {
      sender: 'Nhân viên hỗ trợ (CSKH)',
      time: 'Vừa xong',
      content: replyText.trim(),
      isStaff: true,
    };
    setTickets((prev) =>
      prev.map((t) =>
        t.id === selectedTicket.id
          ? { ...t, status: 'Đã phản hồi', messages: [...t.messages, newMsg] }
          : t
      )
    );
    setReplyText('');
  };

  const handleUpdateTicketStatus = (newStatus: SupportTicket['status']) => {
    setTickets((prev) =>
      prev.map((t) => (t.id === selectedTicket.id ? { ...t, status: newStatus } : t))
    );
  };

  return (
    <div className="space-y-6 text-[#1E2B22]">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Đổi trả &amp; CSKH</h1>
          <p className="mt-1 text-sm text-[#5B695E]">
            Xử lý yêu cầu hỗ trợ, đổi size quần áo, bảo hành đồ dùng học tập, đổi trả sách lỗi in và chăm sóc khách hàng.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
          <span>Bảo vệ PII:</span>
          <span className="font-mono">{maskedPhone}</span>
          <span>·</span>
          <span className="font-mono">{maskedEmail}</span>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="flex gap-6 overflow-x-auto border-b border-[#DCE3D7] text-sm font-semibold">
        {[
          { id: 'support', label: 'Yêu cầu hỗ trợ' },
          { id: 'returns', label: 'Yêu cầu đổi trả' },
          { id: 'policy', label: 'Chính sách & quy định' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as typeof activeTab)}
            className={`pb-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === t.id
                ? 'border-[#0D4A2E] text-[#0D4A2E]'
                : 'border-transparent text-[#617064] hover:text-[#14291D]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Three-Column Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[310px_1fr_290px]">
        {/* Column 1: Hộp thư hỗ trợ */}
        <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-4 shadow-2xs flex flex-col">
          <h2 className="text-base font-bold text-[#14291D]">Hộp thư hỗ trợ ({filteredTickets.length})</h2>

          <div className="mt-3 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#78867A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã đơn, tiêu đề..."
              className="min-h-9 w-full rounded-xl border border-[#D4DDD0] bg-white pl-9 pr-3 text-xs outline-none focus:border-[#0D4A2E]"
            />
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="min-h-9 rounded-xl border border-[#D4DDD0] bg-white px-2.5 text-xs text-[#2C3A2F] outline-none"
            >
              <option value="all">Tất cả ngành</option>
              <option value="Sách & Đọc online">Sách</option>
              <option value="Quần áo">Quần áo</option>
              <option value="Đồ dùng & Dụng cụ">Đồ dùng</option>
              <option value="Văn phòng phẩm">VPP</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-9 rounded-xl border border-[#D4DDD0] bg-white px-2.5 text-xs text-[#2C3A2F] outline-none"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="Đang xử lý">Đang xử lý</option>
              <option value="Mới">Mới</option>
              <option value="Cần bổ sung">Cần bổ sung</option>
              <option value="Đã phản hồi">Đã phản hồi</option>
            </select>
          </div>

          <div className="mt-3.5 space-y-2.5">
            {filteredTickets.map((ticket) => {
              const isSelected = ticket.id === selectedTicket.id;
              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#DFC28B] bg-[#FDF5E2]'
                      : 'border-[#E6ECE2] bg-white hover:bg-[#F7FAF5]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                        isSelected ? 'bg-[#F5E0B7] text-[#7A5114]' : 'bg-[#EFF4EC] text-[#334236]'
                      }`}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#14291D]">{ticket.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#5B695E]">
                        {ticket.id} · Đơn: {ticket.orderCode}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#6B7A6E]">{ticket.time}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getBadgeColor(ticket.status)}`}>
                          {ticket.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Column 2: Chi tiết yêu cầu */}
        <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#14291D]">Chi tiết yêu cầu: {selectedTicket.id}</h2>
              <div className="flex items-center gap-1.5">
                {(['Đang xử lý', 'Đã phản hồi'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateTicketStatus(st)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#D4DDD0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1D3E2B] hover:bg-[#EDF5EC] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3 w-3 text-[#0D4A2E]" />
                    <span>Đánh dấu {st}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="mt-3 flex gap-6 border-b border-[#E6ECE2] text-xs font-semibold">
              {[
                { id: 'info', label: 'Thông tin' },
                { id: 'chat', label: 'Trao đổi' },
                { id: 'action', label: 'Xử lý' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setDetailTab(st.id as typeof detailTab)}
                  className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                    detailTab === st.id
                      ? 'border-[#0D4A2E] text-[#0D4A2E]'
                      : 'border-transparent text-[#617064] hover:text-[#14291D]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Thông tin yêu cầu Box */}
            <div className="mt-4 rounded-xl border border-[#E6ECE2] bg-white p-4">
              <h3 className="text-sm font-bold text-[#14291D]">Thông tin yêu cầu</h3>
              <dl className="mt-3 divide-y divide-[#EEF2EB] text-xs">
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5B695E]">Ngành hàng</dt>
                  <dd className="font-semibold text-[#18281D]">{selectedTicket.category}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5B695E]">Mã đơn hàng</dt>
                  <dd className="font-semibold text-[#18281D]">{selectedTicket.orderCode}</dd>
                </div>
                <div className="flex justify-between py-2.5 gap-4">
                  <dt className="text-[#5B695E] shrink-0">Lý do</dt>
                  <dd className="font-semibold text-[#18281D] text-right">{selectedTicket.reason}</dd>
                </div>
                <div className="flex justify-between items-center py-2.5">
                  <dt className="text-[#5B695E]">Trạng thái</dt>
                  <dd>
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getBadgeColor(selectedTicket.status)}`}>
                      {selectedTicket.status}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between py-2.5 gap-4">
                  <dt className="text-[#5B695E] shrink-0">Chính sách áp dụng</dt>
                  <dd className="font-semibold text-[#18281D] text-right">
                    Đổi trả trong 07 ngày (miễn phí vận chuyển hai chiều)
                  </dd>
                </div>
              </dl>
            </div>

            {/* Trao đổi với khách hàng */}
            <div className="mt-4">
              <h3 className="text-sm font-bold text-[#14291D]">Trao đổi với khách hàng</h3>
              <div className="mt-3 space-y-3 max-h-[240px] overflow-y-auto pr-1">
                {selectedTicket.messages.map((msg, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E8EFE6] text-[#1D432E]">
                      <UserCheck className="h-4 w-4" />
                    </span>
                    <div className="flex-1 rounded-2xl bg-[#F3F5F0] p-3.5 text-xs">
                      <div className="flex items-center justify-between text-[11px]">
                        <strong className="font-bold text-[#14291D]">{msg.sender}</strong>
                        <span className="text-[#6B7A6E]">{msg.time}</span>
                      </div>
                      <p className="mt-1.5 leading-5 text-[#2C3A2F]">{msg.content}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Reply Input Bar */}
          <form onSubmit={handleSendReply} className="mt-4 flex items-center gap-2 pt-3 border-t border-[#E6ECE2]">
            <div className="relative flex-1">
              <Paperclip className="absolute left-3 top-3 h-4 w-4 text-[#78867A]" />
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Nhập nội dung phản hồi cho khách hàng..."
                className="min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white pl-9 pr-4 text-xs outline-none focus:border-[#0D4A2E]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0D4A2E] px-4 text-xs font-semibold text-white hover:bg-[#093822] transition-colors cursor-pointer shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Gửi phản hồi</span>
            </button>
          </form>
        </section>

        {/* Column 3: Thông báo chính sách */}
        <aside className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs self-start space-y-4">
          <h2 className="text-base font-bold text-[#14291D]">Thông báo chính sách</h2>

          <div className="rounded-xl border border-[#F3D99B] bg-[#FDF5E2] p-3.5 text-xs text-[#6B4812] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#B7791F] mt-0.5" />
            <p className="leading-5 font-medium">
              <strong>Yêu cầu đang chờ xác nhận</strong> theo chính sách đổi trả đa ngành hàng của sàn Net108Khai.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#14291D]">Điều kiện đổi trả:</h3>
            <ul className="mt-2.5 list-disc pl-4 space-y-2 text-xs leading-5 text-[#3E4E42]">
              <li>Trong vòng 07 ngày kể từ khi nhận hàng.</li>
              <li>
                <strong>Quần áo:</strong> Còn nguyên tem mác, chưa qua giặt ủi, hỗ trợ đổi size miễn phí.
              </li>
              <li>
                <strong>Sách in & Văn phòng phẩm:</strong> Còn nguyên vẹn, áp dụng đổi mới ngay nếu lỗi in, mờ chữ hoặc thiếu trang.
              </li>
              <li>
                <strong>Đồ dùng & Dụng cụ:</strong> Bảo hành 1 đổi 1 nếu hư hỏng linh kiện do nhà sản xuất.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
