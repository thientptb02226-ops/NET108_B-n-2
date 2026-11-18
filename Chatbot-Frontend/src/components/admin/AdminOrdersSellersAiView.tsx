import React, { useState } from 'react';
import { Search, Store, Sparkles, CheckCircle2 } from 'lucide-react';
import { formatVnd } from '../../api';

// ==========================================
// 1. QUẢN LÝ ĐƠN HÀNG (SCREEN 16)
// ==========================================
interface AdminOrderRow {
  id: string;
  customer: string;
  itemsSummary: string;
  category: string;
  seller: string;
  warehouse: string;
  totalVnd: number;
  status: 'Chờ xử lý' | 'Đang chuẩn bị' | 'Đang giao' | 'Đã giao' | 'Đã hủy';
  updatedAt: string;
}

const INITIAL_ORDERS: AdminOrderRow[] = [
  {
    id: 'DH-9108',
    customer: 'Nguyễn Minh Khôi',
    itemsSummary: 'Áo Hoodie Nỉ Bông Net108 (Size L) + Sổ tay chấm dot A5',
    category: 'Quần áo & Văn phòng phẩm',
    seller: 'CampusWear & An Phát',
    warehouse: 'Kho trung tâm',
    totalVnd: 448000,
    status: 'Chờ xử lý',
    updatedAt: '10 phút trước',
  },
  {
    id: 'DH-9105',
    customer: 'Trần Thu Hà',
    itemsSummary: 'Tư duy hiệu quả (Sách in + Mở khóa đọc online 3D)',
    category: 'Sách & Đọc online',
    seller: 'Nhà sách Minh Khai',
    warehouse: 'Kho miền Nam',
    totalVnd: 169000,
    status: 'Đang chuẩn bị',
    updatedAt: '45 phút trước',
  },
  {
    id: 'DH-9102',
    customer: 'Lê Hoàng Nam',
    itemsSummary: 'Giá đỡ đọc sách gỗ sồi + Đèn bàn học chống cận',
    category: 'Đồ dùng & Dụng cụ',
    seller: 'Học cụ Thủ Đô',
    warehouse: 'Kho miền Bắc',
    totalVnd: 520000,
    status: 'Đang giao',
    updatedAt: '2 giờ trước',
  },
  {
    id: 'DH-9098',
    customer: 'Phạm Bảo Ngọc',
    itemsSummary: 'Combo 10 Bút gel 0.5mm + Bộ thước kẻ kỹ thuật hợp kim',
    category: 'Văn phòng phẩm & Dụng cụ',
    seller: 'Văn phòng phẩm An Phát',
    warehouse: 'Kho trung tâm',
    totalVnd: 215000,
    status: 'Đã giao',
    updatedAt: 'Hôm qua',
  },
];

export const AdminOrdersView: React.FC = () => {
  const [orders, setOrders] = useState<AdminOrderRow[]>(INITIAL_ORDERS);
  const [statusFilter, setStatusFilter] = useState<string>('Tất cả');
  const [sellerFilter, setSellerFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [notice, setNotice] = useState<string>('');

  const filtered = orders.filter((o) => {
    const matchSt = statusFilter === 'Tất cả' || o.status === statusFilter;
    const matchSeller = sellerFilter === 'all' || o.seller.includes(sellerFilter);
    const matchQ =
      !searchQuery.trim() ||
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.itemsSummary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchSt && matchSeller && matchQ;
  });

  const getStatusBadge = (st: AdminOrderRow['status']) => {
    if (st === 'Chờ xử lý') return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
    if (st === 'Đang chuẩn bị' || st === 'Đang giao') return 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]';
    if (st === 'Đã giao') return 'bg-[#E1F3E8] text-[#0E5A36] border-[#B8E2C8]';
    return 'bg-[#FDE8E8] text-[#9B1C1C] border-[#F8B4B4]';
  };

  const advanceOrderStatus = (id: string) => {
    const flow: AdminOrderRow['status'][] = ['Chờ xử lý', 'Đang chuẩn bị', 'Đang giao', 'Đã giao'];
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const idx = flow.indexOf(o.status);
        const next = idx >= 0 && idx < flow.length - 1 ? flow[idx + 1] : 'Đã giao';
        setNotice(`Đã chuyển trạng thái đơn hàng ${o.id} sang "${next}".`);
        return { ...o, status: next, updatedAt: 'Vừa xong' };
      })
    );
  };

  return (
    <div className="space-y-6 text-[#1E2B22]">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Quản lý đơn hàng</h1>
        <p className="mt-1 text-sm text-[#5B695E]">
          Theo dõi và điều phối đơn hàng đa ngành (Quần áo, Văn phòng phẩm, Đồ dùng & Dụng cụ, Sách in & Ebook) theo người bán và kho.
        </p>
      </div>

      {/* Status Pills */}
      <div className="flex flex-wrap gap-2">
        {['Tất cả', 'Chờ xử lý', 'Đang chuẩn bị', 'Đang giao', 'Đã giao', 'Đã hủy'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`min-h-9 rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === st
                ? 'bg-[#0D4A2E] text-white'
                : 'border border-[#D4DDD0] bg-[#FFFDF9] text-[#3E4E42] hover:bg-[#EDF5EC]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="text-xs font-semibold underline cursor-pointer">Đóng</button>
        </div>
      )}

      <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
        <div className="flex flex-wrap gap-3">
          <select
            value={sellerFilter}
            onChange={(e) => setSellerFilter(e.target.value)}
            className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm font-medium text-[#2C3A2F] outline-none"
          >
            <option value="all">Người bán (Tất cả)</option>
            <option value="Nhà sách Minh Khai">Nhà sách Minh Khai (Sách & Ebook)</option>
            <option value="An Phát">Văn phòng phẩm An Phát</option>
            <option value="CampusWear">CampusWear Studio (Quần áo)</option>
            <option value="Học cụ Thủ Đô">Học cụ Thủ Đô (Đồ dùng & Dụng cụ)</option>
          </select>

          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#78867A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo mã đơn, khách hàng, sản phẩm..."
              className="min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#0D4A2E]"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6ECE2] bg-[#F5F7F2] text-xs font-semibold text-[#5E6D60]">
                <th className="py-3 px-3">Mã đơn</th>
                <th className="py-3 px-3">Khách hàng & Sản phẩm</th>
                <th className="py-3 px-3">Người bán</th>
                <th className="py-3 px-3">Kho xử lý</th>
                <th className="py-3 px-3">Tổng tiền</th>
                <th className="py-3 px-3">Trạng thái</th>
                <th className="py-3 px-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EB]">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-[#F7FAF5]">
                  <td className="py-3.5 px-3 font-mono font-bold text-[#0D4A2E]">{order.id}</td>
                  <td className="py-3.5 px-3">
                    <p className="font-bold text-[#14291D]">{order.customer}</p>
                    <p className="text-xs text-[#49584C]">{order.itemsSummary}</p>
                    <span className="text-[11px] text-[#6B7A6E]">{order.category} · {order.updatedAt}</span>
                  </td>
                  <td className="py-3.5 px-3 text-xs font-semibold text-[#2C3A2F]">{order.seller}</td>
                  <td className="py-3.5 px-3 text-xs text-[#49584C]">{order.warehouse}</td>
                  <td className="py-3.5 px-3 font-bold tabular-nums text-[#14291D]">{formatVnd(order.totalVnd)}</td>
                  <td className="py-3.5 px-3">
                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadge(order.status)}`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    {order.status !== 'Đã giao' && order.status !== 'Đã hủy' ? (
                      <button
                        type="button"
                        onClick={() => advanceOrderStatus(order.id)}
                        className="rounded-lg bg-[#0D4A2E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#093822] cursor-pointer"
                      >
                        Duyệt bước tiếp
                      </button>
                    ) : (
                      <span className="text-xs text-[#6B7A6E]">Hoàn tất</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

// ==========================================
// 2. NGƯỜI BÁN & KHO (SCREEN 15)
// ==========================================
export const AdminSellersView: React.FC = () => {
  const [sellers, setSellers] = useState([
    { id: 's-1', name: 'Nhà sách Minh Khai', type: 'Sách in & Ebook đọc online', staff: '4 nhân sự', warehouse: 'Kho trung tâm, Kho miền Nam', status: 'Đang hoạt động' },
    { id: 's-2', name: 'Văn phòng phẩm An Phát', type: 'Văn phòng phẩm', staff: '3 nhân sự', warehouse: 'Kho trung tâm', status: 'Đang hoạt động' },
    { id: 's-3', name: 'CampusWear Studio', type: 'Quần áo & Phụ kiện vải', staff: '5 nhân sự', warehouse: 'Kho trung tâm, Kho miền Nam', status: 'Đang hoạt động' },
    { id: 's-4', name: 'Học cụ & Dụng cụ Thủ Đô', type: 'Đồ dùng & Dụng cụ học tập', staff: '2 nhân sự', warehouse: 'Kho miền Bắc', status: 'Chờ phê duyệt' },
  ]);

  const toggleSeller = (id: string) => {
    setSellers((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status: s.status === 'Đang hoạt động' ? 'Tạm dừng' : 'Đang hoạt động' }
          : s
      )
    );
  };

  return (
    <div className="space-y-6 text-[#1E2B22]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Người bán & Gian hàng</h1>
          <p className="mt-1 text-sm text-[#5B695E]">
            Quản lý gian hàng đối tác theo 4 nhóm: Nhà sách, Xưởng Quần áo, Văn phòng phẩm, Đồ dùng & Dụng cụ.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6ECE2] bg-[#F5F7F2] text-xs font-semibold text-[#5E6D60]">
                <th className="py-3 px-4">Người bán / Thương hiệu</th>
                <th className="py-3 px-3">Ngành hàng</th>
                <th className="py-3 px-3">Nhân sự</th>
                <th className="py-3 px-3">Kho liên kết</th>
                <th className="py-3 px-3 text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EB]">
              {sellers.map((s) => (
                <tr key={s.id} className="hover:bg-[#F7FAF5]">
                  <td className="py-3.5 px-4 font-bold text-[#14291D] flex items-center gap-2.5">
                    <Store className="h-4 w-4 text-[#0D4A2E]" />
                    <span>{s.name}</span>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="rounded-full bg-[#FBF2DC] border border-[#DFC28B] px-2.5 py-0.5 text-xs font-semibold text-[#6B4812]">
                      {s.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-xs text-[#49584C]">{s.staff}</td>
                  <td className="py-3.5 px-3 text-xs text-[#49584C]">{s.warehouse}</td>
                  <td className="py-3.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSeller(s.id)}
                      className={`rounded-full border px-3 py-0.5 text-xs font-semibold cursor-pointer ${
                        s.status === 'Đang hoạt động'
                          ? 'bg-[#E1F3E8] border-[#B8E2C8] text-[#0E5A36]'
                          : 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                      }`}
                    >
                      {s.status}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

// ==========================================
// 3. TRỢ LÝ AI & TRI THỨC (SCREEN 18)
// ==========================================
export const AdminKnowledgeView: React.FC = () => {
  const [articles, setArticles] = useState([
    {
      id: 'kb-1',
      title: 'Bảng quy đổi kích cỡ Quần áo (Áo thun, Hoodie sinh viên S/M/L/XL)',
      status: 'Đã duyệt',
      content:
        'Tài liệu huấn luyện Trợ lý AI tư vấn chọn size áo chuẩn theo chiều cao và cân nặng cho khách hàng mua sắm trên Net108Khai.',
    },
    {
      id: 'kb-2',
      title: 'Hướng dẫn gợi ý Sách đọc online & Đồ dùng học tập theo mục tiêu',
      status: 'Đã duyệt',
      content:
        'Khi khách hàng muốn cải thiện sự tập trung, AI kết hợp gợi ý sách "Đọc sâu, hiểu nhanh", sổ tay chấm dot A5 và giá đỡ đọc sách gỗ sồi.',
    },
    {
      id: 'kb-3',
      title: 'Chính sách bảo hành Đèn bàn học & Đổi trả sách lỗi in trong 07 ngày',
      status: 'Chờ phê duyệt',
      content:
        'Bài viết do AI đề xuất từ tài liệu vận hành nội bộ. Cần Quản trị viên kiểm duyệt trước khi đưa vào RAG.',
    },
  ]);

  const [selectedId, setSelectedId] = useState('kb-3');
  const selected = articles.find((a) => a.id === selectedId) || articles[0];

  const updateStatus = (st: string) => {
    setArticles((prev) => prev.map((a) => (a.id === selected.id ? { ...a, status: st } : a)));
  };

  return (
    <div className="space-y-6 text-[#1E2B22]">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Trợ lý AI & Tri thức thương mại</h1>
        <p className="mt-1 text-sm text-[#5B695E]">
          Quản lý cơ sở tri thức RAG cho AI Native Commerce: tư vấn chọn size quần áo, chọn văn phòng phẩm, dụng cụ học tập và tóm tắt sách đọc online.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[320px_1fr_290px]">
        <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-4 shadow-2xs space-y-3">
          <h2 className="text-base font-bold text-[#14291D]">Bài viết tri thức ({articles.length})</h2>
          {articles.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => setSelectedId(art.id)}
              className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                selected.id === art.id ? 'border-[#DFC28B] bg-[#FDF5E2]' : 'border-[#E6ECE2] bg-white hover:bg-[#F7FAF5]'
              }`}
            >
              <p className="text-xs font-bold text-[#14291D]">{art.title}</p>
              <span
                className={`mt-2 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  art.status === 'Đã duyệt'
                    ? 'bg-[#E1F3E8] border-[#B8E2C8] text-[#0E5A36]'
                    : 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
                }`}
              >
                {art.status}
              </span>
            </button>
          ))}
        </section>

        <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#14291D]">{selected.title}</h2>
              <span className="rounded-full bg-[#FEF3C7] border border-[#FDE68A] px-3 py-0.5 text-xs font-semibold text-[#92400E]">
                {selected.status}
              </span>
            </div>
            <p className="mt-4 rounded-xl border border-[#E6ECE2] bg-white p-4 text-sm leading-6 text-[#2C3A2F]">
              {selected.content}
            </p>
          </div>
          <div className="mt-5 flex justify-end gap-2.5 pt-4 border-t border-[#E6ECE2]">
            <button
              type="button"
              onClick={() => updateStatus('Bản nháp')}
              className="min-h-10 rounded-xl border border-rose-300 bg-rose-50 px-4 text-xs font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
            >
              Từ chối
            </button>
            <button
              type="button"
              onClick={() => updateStatus('Đã duyệt')}
              className="min-h-10 rounded-xl bg-[#0D4A2E] px-5 text-xs font-semibold text-white hover:bg-[#093822] cursor-pointer"
            >
              Phê duyệt đưa vào AI
            </button>
          </div>
        </section>

        <aside className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs space-y-4">
          <h2 className="text-base font-bold text-[#14291D]">Nhật ký & Kiểm duyệt AI</h2>
          <div className="space-y-3 text-xs text-[#3E4E42]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#0E5A36]" />
              <span>AI tư vấn combo Sách + Sổ tay + Áo Hoodie</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#0E5A36]" />
              <span>Cập nhật bảng size Quần áo Campus</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#946624]" />
              <span>Đồng bộ tóm tắt 12 đầu sách đọc online</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
