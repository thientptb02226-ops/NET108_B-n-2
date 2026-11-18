import React, { useState } from 'react';
import { Search, Plus, Check, Shield, UserPlus, Lock, ArrowRight } from 'lucide-react';

interface AccountItem {
  id: string;
  initials: string;
  name: string;
  email: string;
  role: string;
  roleBadgeColor: string;
  scope: string;
  status: string;
}

const INITIAL_ACCOUNTS: AccountItem[] = [
  {
    id: 'acc-1',
    initials: 'QL',
    name: 'Quản trị hệ thống',
    email: 'admin@net108khai.vn',
    role: 'Quản trị viên',
    roleBadgeColor: 'bg-[#FDE8E8] text-[#9B1C1C] border-[#F8B4B4]',
    scope: 'Toàn sàn (Sách, Quần áo, VPP, Dụng cụ, AI)',
    status: 'Đang hoạt động',
  },
  {
    id: 'acc-2',
    initials: 'VD',
    name: 'Vận hành sách & Đọc online',
    email: 'vanhanh.sach@net108khai.vn',
    role: 'Vận hành',
    roleBadgeColor: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',
    scope: 'Sách in, Ebook & Xem sách 3D',
    status: 'Đang hoạt động',
  },
  {
    id: 'acc-3',
    initials: 'TT',
    name: 'Quản lý Quần áo & Dụng cụ',
    email: 'nganhhang@net108khai.vn',
    role: 'Vận hành',
    roleBadgeColor: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    scope: 'Quần áo, Văn phòng phẩm, Đồ dùng',
    status: 'Đang hoạt động',
  },
  {
    id: 'acc-4',
    initials: 'CS',
    name: 'CSKH & Đổi trả',
    email: 'cskh@net108khai.vn',
    role: 'CSKH',
    roleBadgeColor: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',
    scope: 'Đơn hàng, Đổi trả, Trợ lý AI',
    status: 'Đang hoạt động',
  },
  {
    id: 'acc-5',
    initials: 'KL',
    name: 'Kho & Fulfillment',
    email: 'kho@net108khai.vn',
    role: 'Kho',
    roleBadgeColor: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',
    scope: 'Kho & Tồn theo SKU',
    status: 'Đang hoạt động',
  },
];

export const AdminUsersView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'list' | 'matrix' | 'invite' | 'logs'>('list');
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [accounts, setAccounts] = useState<AccountItem[]>(INITIAL_ACCOUNTS);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState('Vận hành');
  const [inviteScope, setInviteScope] = useState('Quần áo, Văn phòng phẩm, Đồ dùng');
  const [inviteNotice, setInviteNotice] = useState('');

  const [logs, setLogs] = useState([
    { title: 'Cập nhật quyền vai trò', meta: '20 phút trước · Bởi Quản trị hệ thống (admin@net108khai.vn)', icon: Shield },
    { title: 'Phân quyền ngành hàng Quần áo & Dụng cụ', meta: '2 giờ trước · Bởi Quản trị hệ thống', icon: UserPlus },
    { title: 'Tạm khóa tài khoản vi phạm', meta: '1 ngày trước · Bởi Quản trị hệ thống', icon: Lock },
  ]);

  const filteredAccounts = accounts.filter((acc) => {
    const matchRole = roleFilter === 'all' || acc.role === roleFilter;
    const matchQuery =
      !searchQuery.trim() ||
      acc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      acc.scope.toLowerCase().includes(searchQuery.toLowerCase());
    return matchRole && matchQuery;
  });

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const name = inviteName.trim() || inviteEmail.split('@')[0];
    const initials = name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const newAcc: AccountItem = {
      id: `acc-${Date.now()}`,
      initials: initials || 'NV',
      name,
      email: inviteEmail.trim(),
      role: inviteRole,
      roleBadgeColor:
        inviteRole === 'Quản trị viên'
          ? 'bg-[#FDE8E8] text-[#9B1C1C] border-[#F8B4B4]'
          : 'bg-[#E1F3E8] text-[#0E5A36] border-[#B8E2C8]',
      scope: inviteScope,
      status: 'Đang hoạt động',
    };

    setAccounts((prev) => [newAcc, ...prev]);
    setLogs((prev) => [
      { title: `Đã thêm thành viên ${inviteEmail.trim()} (${inviteRole})`, meta: 'Vừa xong · Bởi Quản trị hệ thống', icon: UserPlus },
      ...prev,
    ]);
    setInviteNotice(`Đã gửi lời mời và kích hoạt quyền ${inviteRole} cho ${inviteEmail.trim()}.`);
    setInviteEmail('');
    setInviteName('');
  };

  const toggleStatus = (id: string) => {
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status: a.status === 'Đang hoạt động' ? 'Tạm khóa' : 'Đang hoạt động' }
          : a
      )
    );
  };

  return (
    <div className="space-y-6 text-[#1E2B22]">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Tài khoản & Vai trò</h1>
          <p className="mt-1 text-sm text-[#5B695E]">
            Quản lý người dùng, phân quyền quản trị đa ngành hàng (Quần áo, Văn phòng phẩm, Đồ dùng, Sách online) và nhật ký hoạt động.
          </p>
        </div>
        <button
          type="button"
          onClick={() => document.getElementById('invite-email-input')?.focus()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D4A2E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#093822] transition-colors cursor-pointer shadow-xs"
        >
          <Plus className="h-4 w-4" />
          <span>Mời thành viên</span>
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex gap-6 overflow-x-auto border-b border-[#DCE3D7] text-sm font-semibold">
        {[
          { id: 'list', label: 'Danh sách tài khoản' },
          { id: 'matrix', label: 'Ma trận quyền' },
          { id: 'invite', label: 'Mời thành viên' },
          { id: 'logs', label: 'Nhật ký hoạt động' },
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

      {inviteNotice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between">
          <span>{inviteNotice}</span>
          <button onClick={() => setInviteNotice('')} className="text-xs font-semibold underline cursor-pointer">Đóng</button>
        </div>
      )}

      {/* Main Two-Column Content Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
        {/* Left Column */}
        <div className="space-y-5">
          {/* Card 1: Danh sách tài khoản */}
          <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#14291D]">Danh sách tài khoản ({accounts.length})</h2>
              <span className="text-xs text-[#617064]">Tài khoản Admin chính: <strong className="text-[#0D4A2E]">admin@net108khai.vn</strong></span>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
              >
                <option value="all">Tất cả vai trò</option>
                <option value="Quản trị viên">Quản trị viên</option>
                <option value="Vận hành">Vận hành</option>
                <option value="CSKH">CSKH</option>
                <option value="Kho">Kho</option>
              </select>

              <div className="relative flex-1 min-w-[220px]">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#78867A]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên, email nội bộ, phạm vi..."
                  className="min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#0D4A2E]"
                />
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E6ECE2] text-xs font-semibold text-[#69776B]">
                    <th className="py-3 pr-3">Tài khoản</th>
                    <th className="py-3 px-3">Vai trò</th>
                    <th className="py-3 px-3">Phạm vi truy cập</th>
                    <th className="py-3 pl-3 text-right">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EB]">
                  {filteredAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-[#F7FAF5] transition-colors">
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#E8EFE6] text-xs font-bold text-[#1D432E]">
                            {acc.initials}
                          </span>
                          <div>
                            <p className="font-semibold text-[#18281D]">{acc.name}</p>
                            <p className="text-xs text-[#617064]">{acc.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${acc.roleBadgeColor}`}>
                          {acc.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-[#3E4E42] text-xs font-medium">{acc.scope}</td>
                      <td className="py-3.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleStatus(acc.id)}
                          title="Nhấn để đổi trạng thái"
                          className={`inline-block rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer ${
                            acc.status === 'Đang hoạt động'
                              ? 'bg-[#E1F3E8] border-[#B8E2C8] text-[#0E5A36]'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          {acc.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Card 2: Ma trận quyền */}
          <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
            <h2 className="text-base font-bold text-[#14291D]">Ma trận quyền hệ thống</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E6ECE2] bg-[#F5F7F2] text-xs font-semibold text-[#546357]">
                    <th className="py-3 px-4 rounded-tl-xl">Chức năng nghiệp vụ</th>
                    <th className="py-3 px-3 text-center">Quản trị viên</th>
                    <th className="py-3 px-3 text-center">Vận hành</th>
                    <th className="py-3 px-3 text-center">Kho</th>
                    <th className="py-3 px-3 text-center">CSKH</th>
                    <th className="py-3 px-3 text-center rounded-tr-xl">Người bán</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EB] text-sm">
                  {[
                    { feature: 'Quản lý người dùng & phân quyền', admin: true, ops: false, stock: false, cs: false, seller: false },
                    { feature: 'Quản lý Quần áo, VPP, Đồ dùng & Dụng cụ', admin: true, ops: true, stock: false, cs: false, seller: true },
                    { feature: 'Phê duyệt Sách đọc online & Xem sách 3D', admin: true, ops: true, stock: false, cs: false, seller: false },
                    { feature: 'Điều chỉnh tồn kho theo SKU', admin: true, ops: false, stock: true, cs: false, seller: true },
                    { feature: 'Xử lý đơn hàng, đổi trả & Trợ lý AI', admin: true, ops: false, stock: false, cs: true, seller: false },
                  ].map((row) => (
                    <tr key={row.feature} className="hover:bg-[#F7FAF5]">
                      <td className="py-3.5 px-4 font-medium text-[#1F2E23]">{row.feature}</td>
                      {[row.admin, row.ops, row.stock, row.cs, row.seller].map((allowed, idx) => (
                        <td key={idx} className="py-3.5 px-3 text-center">
                          {allowed ? (
                            <Check className="mx-auto h-4 w-4 text-[#0D683F] stroke-[2.5]" />
                          ) : (
                            <span className="text-[#9AA69C]">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-5">
          {/* Card 3: Mời thành viên */}
          <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
            <h2 className="text-base font-bold text-[#14291D]">Mời thành viên mới</h2>
            <form onSubmit={handleInvite} className="mt-4 space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-[#334236]">Tên nhân sự</label>
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="VD: Nguyễn Văn A"
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm outline-none focus:border-[#0D4A2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334236]">
                  Email công việc <span className="text-rose-600">*</span>
                </label>
                <input
                  id="invite-email-input"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="nhansu@net108khai.vn"
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm outline-none focus:border-[#0D4A2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334236]">
                  Vai trò <span className="text-rose-600">*</span>
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                >
                  <option value="Quản trị viên">Quản trị viên (Admin)</option>
                  <option value="Vận hành">Vận hành ngành hàng</option>
                  <option value="Kho">Quản lý Kho & Tồn</option>
                  <option value="CSKH">Chăm sóc khách hàng</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334236]">
                  Phạm vi dữ liệu <span className="text-rose-600">*</span>
                </label>
                <select
                  value={inviteScope}
                  onChange={(e) => setInviteScope(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
                >
                  <option value="Toàn sàn">Toàn sàn (Tất cả ngành hàng)</option>
                  <option value="Quần áo, Văn phòng phẩm, Đồ dùng">Quần áo, Văn phòng phẩm & Dụng cụ</option>
                  <option value="Sách in, Ebook & Xem sách 3D">Sách in, Đọc sách online & Sách 3D</option>
                  <option value="Kho & Tồn theo SKU">Kho & Tồn theo SKU</option>
                  <option value="Đơn hàng, Đổi trả & CSKH">Đơn hàng, Đổi trả & CSKH</option>
                </select>
              </div>

              <div className="pt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setInviteEmail('');
                    setInviteName('');
                  }}
                  className="min-h-10 rounded-xl border border-[#D4DDD0] bg-[#F5F7F2] px-4 text-xs font-semibold text-[#37473B] hover:bg-[#E8ECE4] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="min-h-10 flex-1 rounded-xl bg-[#0D4A2E] px-4 text-xs font-semibold text-white hover:bg-[#093822] transition-colors cursor-pointer"
                >
                  Gửi lời mời & Cấp quyền
                </button>
              </div>
            </form>
          </section>

          {/* Card 4: Nhật ký hoạt động */}
          <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
            <h2 className="text-base font-bold text-[#14291D]">Nhật ký hoạt động (gần đây)</h2>
            <div className="mt-4 space-y-3.5">
              {logs.map((log, i) => (
                <div key={i} className="flex items-start gap-3 border-b border-[#EEF2EB] pb-3 last:border-none last:pb-0">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#EFF4EC] text-[#23533A]">
                    <log.icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#18281D]">{log.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#68776B]">{log.meta}</p>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('logs')}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5B37] hover:underline cursor-pointer"
            >
              <span>Xem toàn bộ nhật ký</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
