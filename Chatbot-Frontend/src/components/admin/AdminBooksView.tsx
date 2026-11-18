import React, { useState } from 'react';
import { Search, Plus, MoreHorizontal, Lock, Unlock, ExternalLink, BookOpen } from 'lucide-react';

interface BookSampleItem {
  id: string;
  title: string;
  isbn: string;
  cover: string;
  owner: string;
  rightStatus: 'Đã xác thực' | 'Đang rà soát' | 'Hợp lệ';
  pubStatus: 'Đã xuất bản' | 'Chờ phê duyệt' | 'Bị từ chối';
  mode3d: boolean;
  chapters: { title: string; content: string; free: boolean }[];
}

const INITIAL_BOOKS: BookSampleItem[] = [
  {
    id: 'bk-1',
    title: 'Tư duy hiệu quả',
    isbn: '978-604-1-12089-4',
    cover: '/assets/commerce/product-1-sach-tu-duy-hieu-qua.jpg',
    owner: 'NXB A (NXB Trẻ)',
    rightStatus: 'Đã xác thực',
    pubStatus: 'Đã xuất bản',
    mode3d: true,
    chapters: [
      {
        title: 'Chương 1: Tư duy và hiệu quả',
        content:
          'Hiệu quả không chỉ là làm nhiều hơn, mà là làm đúng điều quan trọng hơn. Khi biết cách phân bổ sự chú ý và rèn luyện thói quen tư duy rõ ràng, mỗi quyết định hằng ngày đều mang lại giá trị bền vững.\n\n(Trích đoạn miễn phí — Hỗ trợ đọc sách online & lật trang 3D)',
        free: true,
      },
      {
        title: 'Chương 2: Quản lý năng lượng',
        content:
          'Thời gian là hữu hạn nhưng năng lượng tinh thần có thể tái tạo thông qua nhịp nghỉ ngơi, không gian đọc yên tĩnh và kỷ luật cá nhân.\n\n(Trích đoạn miễn phí)',
        free: true,
      },
      {
        title: 'Chương 3: Thói quen nhỏ',
        content:
          'Những thay đổi 1% mỗi ngày tạo nên bước nhảy vọt lớn sau một năm kiên trì đọc và ghi chép.\n\n(Chương dành cho người mua sách hoặc mở khóa Ebook)',
        free: false,
      },
    ],
  },
  {
    id: 'bk-2',
    title: 'Đọc sâu, hiểu nhanh',
    isbn: '978-604-2-09812-1',
    cover: '/assets/commerce/product-2-sach-doc-sau-hieu-nhanh.jpg',
    owner: 'NXB B (NXB Tri Thức)',
    rightStatus: 'Đang rà soát',
    pubStatus: 'Chờ phê duyệt',
    mode3d: true,
    chapters: [
      {
        title: 'Chương 1: Phương pháp đọc chủ động',
        content: 'Đọc sâu bắt đầu từ việc đặt câu hỏi trước khi lật từng trang sách và ghi chú lại những luận điểm cốt lõi.',
        free: true,
      },
      {
        title: 'Chương 2: Sơ đồ hóa kiến thức',
        content: 'Kết hợp sổ tay chấm dot và bút gel để hệ thống hóa toàn bộ nội dung chương sách chỉ trong 1 trang giấy.',
        free: true,
      },
    ],
  },
  {
    id: 'bk-3',
    title: 'Lãnh đạo trong kỷ nguyên AI',
    isbn: '978-604-3-45120-8',
    cover: '/assets/commerce/product-3-sach-lanh-dao-ai.jpg',
    owner: 'NXB A (NXB Tổng Hợp)',
    rightStatus: 'Hợp lệ',
    pubStatus: 'Bị từ chối',
    mode3d: true,
    chapters: [
      {
        title: 'Chương 1: AI Native Commerce là gì?',
        content: 'Sự kết hợp giữa trí tuệ nhân tạo và trải nghiệm mua sắm - đọc sách nhập vai trực tuyến.',
        free: true,
      },
    ],
  },
  {
    id: 'bk-4',
    title: 'Cho tôi xin một vé đi tuổi thơ',
    isbn: '978-604-1-00912-3',
    cover: '/sach3d/textures/cho-toi-xin-mot-ve-di-tuoi-tho.jpg',
    owner: 'NXB Trẻ',
    rightStatus: 'Đã xác thực',
    pubStatus: 'Đã xuất bản',
    mode3d: true,
    chapters: [
      {
        title: 'Chương 1: Tờ khai gia đình',
        content: 'Một ngày nọ, tôi chợt nhận ra cuộc sống thật là buồn tẻ và tẻ nhạt. Tôi quyết định rủ Hải cò, Tí sún và con Tủn mở phiên tòa xử người lớn...',
        free: true,
      },
    ],
  },
];

export const AdminBooksView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'requests' | 'history'>('catalog');
  const [rightStatusFilter, setRightStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [books, setBooks] = useState<BookSampleItem[]>(INITIAL_BOOKS);
  const [selectedBookId, setSelectedBookId] = useState('bk-1');
  const [selectedChapterIdx, setSelectedChapterIdx] = useState(0);
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject'>('approve');
  const [approvalNote, setApprovalNote] = useState('');
  const [notice, setNotice] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newOwner, setNewOwner] = useState('NXB Trẻ');
  const [newExcerpt, setNewExcerpt] = useState('');

  const selectedBook = books.find((b) => b.id === selectedBookId) || books[0];
  const currentChapter = selectedBook.chapters[selectedChapterIdx] || selectedBook.chapters[0];

  const filteredBooks = books.filter((b) => {
    const matchRight = rightStatusFilter === 'all' || b.rightStatus === rightStatusFilter;
    const matchQ =
      !searchQuery.trim() ||
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.isbn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.owner.toLowerCase().includes(searchQuery.toLowerCase());
    return matchRight && matchQ;
  });

  const getRightBadge = (status: BookSampleItem['rightStatus']) => {
    if (status === 'Đã xác thực' || status === 'Hợp lệ')
      return 'bg-[#E1F3E8] text-[#0E5A36] border-[#B8E2C8]';
    return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
  };

  const getPubBadge = (status: BookSampleItem['pubStatus']) => {
    if (status === 'Đã xuất bản') return 'bg-[#E1F3E8] text-[#0E5A36] border-[#B8E2C8]';
    if (status === 'Chờ phê duyệt') return 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';
    return 'bg-[#FDE8E8] text-[#9B1C1C] border-[#F8B4B4]';
  };

  const handleApprovalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextPubStatus: BookSampleItem['pubStatus'] =
      approvalAction === 'approve' ? 'Đã xuất bản' : 'Bị từ chối';
    const nextRightStatus: BookSampleItem['rightStatus'] =
      approvalAction === 'approve' ? 'Đã xác thực' : selectedBook.rightStatus;

    setBooks((prev) =>
      prev.map((b) =>
        b.id === selectedBook.id
          ? { ...b, pubStatus: nextPubStatus, rightStatus: nextRightStatus }
          : b
      )
    );
    setNotice(
      `Đã cập nhật trạng thái "${selectedBook.title}" thành: ${nextPubStatus}${
        approvalNote.trim() ? ` (Ghi chú: ${approvalNote.trim()})` : ''
      }.`
    );
    setApprovalNote('');
  };

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created: BookSampleItem = {
      id: `bk-${Date.now()}`,
      title: newTitle.trim(),
      isbn: `978-604-${Math.floor(10000 + Math.random() * 89999)}`,
      cover: '/assets/commerce/product-1-sach-tu-duy-hieu-qua.jpg',
      owner: newOwner,
      rightStatus: 'Đã xác thực',
      pubStatus: 'Đã xuất bản',
      mode3d: true,
      chapters: [
        {
          title: 'Chương 1: Mở đầu (Đọc thử trực tuyến)',
          content: newExcerpt.trim() || 'Nội dung trích đoạn đọc thử trực tuyến dành cho bạn đọc trên Net108Khai.',
          free: true,
        },
      ],
    };
    setBooks((prev) => [created, ...prev]);
    setSelectedBookId(created.id);
    setSelectedChapterIdx(0);
    setShowAddModal(false);
    setNewTitle('');
    setNewExcerpt('');
    setNotice(`Đã thêm sách đọc online "${created.title}" vào thư viện đọc mẫu & kệ sách 3D.`);
  };

  return (
    <div className="space-y-6 text-[#1E2B22]">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#14291D]">Sách đọc mẫu & Đọc sách online</h1>
          <p className="mt-1 text-sm text-[#5B695E]">
            Quản lý danh mục sách có trích đoạn đọc online miễn phí, kệ sách 3D lật trang, trạng thái bản quyền và phê duyệt xuất bản.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/read"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#0D4A2E] bg-white px-4 py-2.5 text-sm font-semibold text-[#0D4A2E] hover:bg-[#EDF5EC] transition-colors"
          >
            <BookOpen className="h-4 w-4" />
            <span>Mở Thư viện Đọc sách 3D</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => setShowAddModal(!showAddModal)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D4A2E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#093822] transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm sách đọc mẫu</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 overflow-x-auto border-b border-[#DCE3D7] text-sm font-semibold">
        {[
          { id: 'catalog', label: 'Danh mục đọc mẫu' },
          { id: 'requests', label: 'Yêu cầu phê duyệt' },
          { id: 'history', label: 'Lịch sử xuất bản' },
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

      {notice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} className="text-xs font-semibold underline cursor-pointer">Đóng</button>
        </div>
      )}

      {showAddModal && (
        <form onSubmit={handleAddBook} className="rounded-2xl border border-[#0D4A2E]/30 bg-[#FFFDF9] p-5 shadow-md space-y-4">
          <h3 className="text-base font-bold text-[#14291D]">Thêm sách đọc online / sách đọc mẫu mới</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-xs font-semibold text-[#334236]">
              Tên tác phẩm sách *
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="VD: Đắc Nhân Tâm (Bản đọc thử & 3D)"
                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm font-normal"
              />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-[#334236]">
              Đơn vị giữ bản quyền / NXB *
              <input
                required
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder="VD: NXB Trẻ / First News"
                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm font-normal"
              />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-[#334236] sm:col-span-2">
              Nội dung Chương 1 (Đọc thử miễn phí)
              <textarea
                rows={3}
                value={newExcerpt}
                onChange={(e) => setNewExcerpt(e.target.value)}
                placeholder="Nhập trích đoạn chương mở đầu để độc giả xem trực tuyến..."
                className="rounded-xl border border-[#D4DDD0] bg-white p-3 text-sm font-normal"
              />
            </label>
          </div>
          <div className="flex gap-2.5">
            <button type="submit" className="min-h-10 rounded-xl bg-[#0D4A2E] px-5 text-xs font-semibold text-white hover:bg-[#093822] cursor-pointer">
              Lưu & Xuất bản lên Kệ sách
            </button>
            <button type="button" onClick={() => setShowAddModal(false)} className="min-h-10 rounded-xl border border-[#D4DDD0] px-4 text-xs font-semibold cursor-pointer">
              Hủy
            </button>
          </div>
        </form>
      )}

      {/* Top Table Card */}
      <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
        <div className="flex flex-wrap gap-3">
          <select
            value={rightStatusFilter}
            onChange={(e) => setRightStatusFilter(e.target.value)}
            className="min-h-10 rounded-xl border border-[#D4DDD0] bg-white px-3.5 text-sm font-medium text-[#2C3A2F] outline-none focus:border-[#0D4A2E]"
          >
            <option value="all">Trạng thái quyền: Tất cả</option>
            <option value="Đã xác thực">Đã xác thực</option>
            <option value="Đang rà soát">Đang rà soát</option>
            <option value="Hợp lệ">Hợp lệ</option>
          </select>

          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#78867A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên sách, ISBN, NXB..."
              className="min-h-10 w-full rounded-xl border border-[#D4DDD0] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#0D4A2E]"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E6ECE2] bg-[#F5F7F2] text-xs font-semibold text-[#5E6D60]">
                <th className="py-3 pl-3 pr-2 w-10">
                  <input type="checkbox" aria-label="Chọn tất cả" className="rounded border-[#C2CEC0]" />
                </th>
                <th className="py-3 px-3">Sách & Trải nghiệm</th>
                <th className="py-3 px-3">Chủ sở hữu quyền</th>
                <th className="py-3 px-3">Trạng thái quyền</th>
                <th className="py-3 px-3">Trạng thái xuất bản</th>
                <th className="py-3 pl-2 pr-3 text-right w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EB]">
              {filteredBooks.map((book) => (
                <tr
                  key={book.id}
                  onClick={() => {
                    setSelectedBookId(book.id);
                    setSelectedChapterIdx(0);
                  }}
                  className={`hover:bg-[#F7FAF5] transition-colors cursor-pointer ${
                    selectedBook.id === book.id ? 'bg-[#EDF5EC]' : ''
                  }`}
                >
                  <td className="py-3.5 pl-3 pr-2">
                    <input
                      type="checkbox"
                      checked={selectedBook.id === book.id}
                      onChange={() => setSelectedBookId(book.id)}
                      aria-label={`Chọn ${book.title}`}
                      className="rounded border-[#C2CEC0]"
                    />
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={book.cover}
                        alt={book.title}
                        className="h-12 w-9 rounded object-cover border border-[#DCE3D7] bg-[#EDE8DC] shrink-0"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/sach3d/textures/cho-toi-xin-mot-ve-di-tuoi-tho.jpg';
                        }}
                      />
                      <div>
                        <p className="font-bold text-[#14291D]">{book.title}</p>
                        <p className="text-xs text-[#6B7A6E]">
                          ISBN: {book.isbn} · <span className="text-[#0D4A2E] font-medium">Đọc online & Xem 3D</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 font-medium text-[#2C3A2F]">{book.owner}</td>
                  <td className="py-3.5 px-3">
                    <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${getRightBadge(book.rightStatus)}`}>
                      {book.rightStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className={`inline-block rounded-full border px-3 py-0.5 text-xs font-semibold ${getPubBadge(book.pubStatus)}`}>
                      {book.pubStatus}
                    </span>
                  </td>
                  <td className="py-3.5 pl-2 pr-3 text-right text-[#6C7B6E]">
                    <MoreHorizontal className="h-4 w-4 inline" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Two-Column Section: Xem trích đoạn & Phê duyệt xuất bản */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_360px]">
        {/* Left: Xem trích đoạn */}
        <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#14291D]">Xem trích đoạn ({selectedBook.title})</h2>
            <a
              href="/read"
              className="text-xs font-semibold text-[#0D4A2E] hover:underline inline-flex items-center gap-1"
            >
              <span>Xem trên Trình đọc sách</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[240px_1fr]">
            {/* Chapter list */}
            <div className="space-y-2.5">
              {selectedBook.chapters.map((ch, idx) => (
                <button
                  key={ch.title}
                  type="button"
                  onClick={() => setSelectedChapterIdx(idx)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-colors cursor-pointer ${
                    selectedChapterIdx === idx
                      ? 'border-[#DFC28B] bg-[#FBF2DC] text-[#4E3814]'
                      : 'border-[#E6ECE2] bg-[#F8FAF6] text-[#3E4E42] hover:bg-[#EFF3EC]'
                  }`}
                >
                  <span className="truncate">{ch.title}</span>
                  {ch.free ? (
                    <Unlock className="h-3.5 w-3.5 shrink-0 text-[#0E5A36]" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#7C6846]" />
                  )}
                </button>
              ))}
            </div>

            {/* Chapter Excerpt Reader Preview */}
            <div className="rounded-xl border border-[#E6ECE2] bg-white p-4 min-h-[190px] flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#14291D]">{currentChapter?.title}</h3>
                <p className="mt-2.5 text-xs leading-6 text-[#3E4E42] whitespace-pre-line">
                  {currentChapter?.content}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#EEF2EB] flex items-center justify-between text-[11px] text-[#68776B]">
                <span>Chế độ: {currentChapter?.free ? 'Đọc thử miễn phí' : 'Yêu cầu mua sách / Ebook'}</span>
                <span className="font-semibold text-[#0D4A2E]">Hỗ trợ lật trang 3D</span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Phê duyệt xuất bản */}
        <section className="rounded-2xl border border-[#DCE3D7] bg-[#FFFDF9] p-5 shadow-2xs">
          <h2 className="text-base font-bold text-[#14291D]">Phê duyệt xuất bản</h2>
          <form onSubmit={handleApprovalSubmit} className="mt-4 space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold text-[#5E6D60]">Trạng thái hiện tại ({selectedBook.title})</p>
              <span className={`mt-1.5 inline-block rounded-full border px-3 py-1 text-xs font-semibold ${getPubBadge(selectedBook.pubStatus)}`}>
                {selectedBook.pubStatus}
              </span>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#334236]">Thao tác</p>
              <div className="mt-2 space-y-2 text-xs font-medium text-[#2C3A2F]">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="radio"
                    name="pubApproval"
                    checked={approvalAction === 'approve'}
                    onChange={() => setApprovalAction('approve')}
                    className="h-4 w-4 accent-[#0D4A2E]"
                  />
                  <span>Phê duyệt xuất bản (Hiển thị đọc mẫu & 3D)</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="radio"
                    name="pubApproval"
                    checked={approvalAction === 'reject'}
                    onChange={() => setApprovalAction('reject')}
                    className="h-4 w-4 accent-[#0D4A2E]"
                  />
                  <span>Từ chối (cần lý do)</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334236]">
                Lý do / Ghi chú <span className="text-rose-600">*</span>
              </label>
              <textarea
                rows={3}
                value={approvalNote}
                onChange={(e) => setApprovalNote(e.target.value)}
                placeholder="Nhập lý do phê duyệt hoặc yêu cầu chỉnh sửa bản quyền..."
                className="mt-1.5 w-full rounded-xl border border-[#D4DDD0] bg-white p-3 text-xs outline-none focus:border-[#0D4A2E]"
              />
            </div>

            <div className="pt-1 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setApprovalNote('')}
                className="min-h-10 rounded-xl border border-[#D4DDD0] bg-[#F5F7F2] px-4 text-xs font-semibold text-[#37473B] hover:bg-[#E8ECE4] cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="min-h-10 flex-1 rounded-xl bg-[#946624] px-4 text-xs font-semibold text-white hover:bg-[#7D541B] transition-colors cursor-pointer"
              >
                Gửi phê duyệt
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

