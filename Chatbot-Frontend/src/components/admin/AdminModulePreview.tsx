import { useState } from 'react';
import { 
  ClipboardList, 
  Users, 
  Warehouse, 
  Sparkles, 
  Search, 
  Eye, 
  CheckCircle2, 
  Clock, 
  Truck, 
  X, 
  Package, 
  MapPin, 
  Bot 
} from 'lucide-react';
import { formatVnd } from '../../api';

export type PendingSection = 'orders' | 'users' | 'sellers' | 'warehouses' | 'books' | 'knowledge' | 'support' | 'settings';

interface OrderMock {
  id: string;
  sellerName: string;
  sellerId: string;
  customerName: string;
  customerEmail: string;
  warehouseId: string;
  warehouseName: string;
  status: 'pending_payment' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  totalVnd: number;
  createdAt: string;
  items: { name: string; quantity: number; priceVnd: number }[];
}

interface UserMock {
  id: string;
  email: string;
  fullName: string;
  emailConfirmed: boolean;
  roles: string[];
  status: 'active' | 'suspended';
  lastLogin: string;
}

interface BookSampleMock {
  slug: string;
  title: string;
  author: string;
  publisher: string;
  status: 'PUBLISHED' | 'DRAFT';
  licenseType: 'Public Domain' | 'Authorized';
  sampleChapters: number;
}

interface KnowledgeDocMock {
  id: string;
  title: string;
  category: string;
  referencesCount: number;
  lastUpdated: string;
  groundingStatus: 'VERIFIED' | 'REVIEW_NEEDED';
}

interface SupportTicketMock {
  id: string;
  customerEmail: string;
  subject: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
  summary: string;
}

export function AdminModulePreview({ section }: { section: PendingSection }) {
  // 1. ORDERS STATE
  const [orders, setOrders] = useState<OrderMock[]>([
    {
      id: 'ORD-8821',
      sellerName: 'Nhà Sách Tri Thức',
      sellerId: 'seller-tri-thuc',
      customerName: 'Nguyễn Văn An',
      customerEmail: 'nguyenvanan@gmail.com',
      warehouseId: 'WH-HCM-01',
      warehouseName: 'Kho Thủ Đức (TP.HCM)',
      status: 'shipped',
      totalVnd: 188000,
      createdAt: '16/11/2026 14:20',
      items: [
        { name: 'Sách Thói Quen Nguyên Tử - Atomic Habits', quantity: 1, priceVnd: 143000 },
        { name: 'Bộ bút gel viết êm 0.5mm (5 cây)', quantity: 1, priceVnd: 45000 }
      ]
    },
    {
      id: 'ORD-8820',
      sellerName: 'Văn Phòng Phẩm Ánh Dương',
      sellerId: 'seller-anh-duong',
      customerName: 'Trần Thị Mai',
      customerEmail: 'maitt.hanoi@outlook.com',
      warehouseId: 'WH-HN-01',
      warehouseName: 'Kho Cầu Giấy (Hà Nội)',
      status: 'processing',
      totalVnd: 69000,
      createdAt: '16/11/2026 13:05',
      items: [
        { name: 'Sổ tay Daily Planner A5 - Lập kế hoạch', quantity: 1, priceVnd: 69000 }
      ]
    },
    {
      id: 'ORD-8819',
      sellerName: 'Đa Người Bán (2 kiện hàng)',
      sellerId: 'multi-seller',
      customerName: 'Lê Hoàng Nam',
      customerEmail: 'nam.lehoang@yahoo.com',
      warehouseId: 'WH-HCM-01 + WH-HN-01',
      warehouseName: 'Giao từ 2 kho vùng',
      status: 'pending_payment',
      totalVnd: 318000,
      createdAt: '16/11/2026 11:45',
      items: [
        { name: 'Kệ để bàn đa năng - Gọn gàng, tiện lợi', quantity: 1, priceVnd: 129000 },
        { name: 'Bộ bút marker 2 đầu - 36 màu', quantity: 1, priceVnd: 189000 }
      ]
    },
    {
      id: 'ORD-8818',
      sellerName: 'Nhà Sách Tri Thức',
      sellerId: 'seller-tri-thuc',
      customerName: 'Phạm Thu Hà',
      customerEmail: 'thuha.pham@edu.vn',
      warehouseId: 'WH-HCM-01',
      warehouseName: 'Kho Thủ Đức (TP.HCM)',
      status: 'delivered',
      totalVnd: 85000,
      createdAt: '15/11/2026 09:30',
      items: [
        { name: 'Dế Mèn Phiêu Lưu Ký (Bản minh họa màu)', quantity: 1, priceVnd: 85000 }
      ]
    }
  ]);
  const [selectedOrder, setSelectedOrder] = useState<OrderMock | null>(null);
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState('');

  // 2. USERS STATE
  const [users, setUsers] = useState<UserMock[]>([
    {
      id: 'usr-admin-1',
      email: 'admin@net108khai.vn',
      fullName: 'Quản Trị Viên Hệ Thống',
      emailConfirmed: true,
      roles: ['Admin', 'CatalogManager', 'InventoryManager', 'SupportAgent'],
      status: 'active',
      lastLogin: '16/11/2026 19:40'
    },
    {
      id: 'usr-seller-1',
      email: 'seller.trithuc@net108khai.vn',
      fullName: 'Ban Biên Tập Tri Thức',
      emailConfirmed: true,
      roles: ['CatalogManager'],
      status: 'active',
      lastLogin: '16/11/2026 15:12'
    },
    {
      id: 'usr-wh-1',
      email: 'kho.hcm@net108khai.vn',
      fullName: 'Trưởng Kho Thủ Đức',
      emailConfirmed: true,
      roles: ['InventoryManager'],
      status: 'active',
      lastLogin: '16/11/2026 14:00'
    },
    {
      id: 'usr-cskh-1',
      email: 'cskh.online@net108khai.vn',
      fullName: 'Tư Vấn Viên Trực Tuyến',
      emailConfirmed: true,
      roles: ['SupportAgent'],
      status: 'active',
      lastLogin: '16/11/2026 16:30'
    },
    {
      id: 'usr-buyer-1',
      email: 'nguyenvanan@gmail.com',
      fullName: 'Nguyễn Văn An',
      emailConfirmed: true,
      roles: ['Buyer'],
      status: 'active',
      lastLogin: '16/11/2026 14:20'
    },
    {
      id: 'usr-buyer-2',
      email: 'khachhang.demo@outlook.com',
      fullName: 'Khách Hàng Mới',
      emailConfirmed: false,
      roles: ['Buyer'],
      status: 'suspended',
      lastLogin: 'Chưa đăng nhập'
    }
  ]);
  const [userRoleEdit, setUserRoleEdit] = useState<UserMock | null>(null);

  // 3. BOOKS STATE
  const [books, setBooks] = useState<BookSampleMock[]>([
    {
      slug: 'hoang-tu-be',
      title: 'Hoàng Tử Bé (Bản tiếng Việt trích đoạn)',
      author: 'Antoine de Saint-Exupéry',
      publisher: 'Nhà Sách Tri Thức',
      status: 'PUBLISHED',
      licenseType: 'Public Domain',
      sampleChapters: 4
    },
    {
      slug: 'de-men-phieu-luu-ky',
      title: 'Dế Mèn Phiêu Lưu Ký',
      author: 'Tô Hoài',
      publisher: 'Nhà Sách Tri Thức',
      status: 'PUBLISHED',
      licenseType: 'Authorized',
      sampleChapters: 3
    },
    {
      slug: 'so-tay-hoc-thong-minh',
      title: 'Sổ tay Phương pháp Học tập Thông minh 2026',
      author: 'Net108Khai Editorial',
      publisher: 'VPP Ánh Dương',
      status: 'DRAFT',
      licenseType: 'Authorized',
      sampleChapters: 2
    }
  ]);

  // 4. KNOWLEDGE STATE
  const [knowledgeDocs] = useState<KnowledgeDocMock[]>([
    {
      id: 'DOC-01',
      title: 'Chính sách đổi trả & hoàn tiền Net108Khai (v1.2)',
      category: 'Chính sách',
      referencesCount: 84,
      lastUpdated: '15/11/2026',
      groundingStatus: 'VERIFIED'
    },
    {
      id: 'DOC-02',
      title: 'Cẩm nang phân biệt các loại ngòi bút và định lượng giấy A5',
      category: 'Sản phẩm',
      referencesCount: 142,
      lastUpdated: '14/11/2026',
      groundingStatus: 'VERIFIED'
    },
    {
      id: 'DOC-03',
      title: 'Quy chuẩn đóng gói sách bìa cứng và vận chuyển liên kho',
      category: 'Kho vận',
      referencesCount: 56,
      lastUpdated: '12/11/2026',
      groundingStatus: 'VERIFIED'
    }
  ]);
  const [testQuery, setTestQuery] = useState('');
  const [testResult, setTestResult] = useState<string | null>(null);

  // 5. SUPPORT TICKETS STATE
  const [supportTickets, setSupportTickets] = useState<SupportTicketMock[]>([
    {
      id: 'TICK-9081',
      customerEmail: 'khachhang1@gmail.com',
      subject: 'Tư vấn chọn bút vẽ kỹ thuật trên giấy can',
      summary: 'Khách hỏi bộ bút vẽ marker 36 màu có bị lem qua giấy can không, bot chưa có thông số giấy can nên handoff cho nhân viên.',
      status: 'open',
      createdAt: '10 phút trước'
    },
    {
      id: 'TICK-9082',
      customerEmail: 'lethihuyen@outlook.com',
      subject: 'Chính sách bảo hành sổ bìa da bị cấn mép',
      summary: 'Khách muốn biết chính sách đổi trả khi sổ bị cấn mép khi nhận. AI thông báo quy trình TBD và tạo ticket hỗ trợ.',
      status: 'open',
      createdAt: '35 phút trước'
    }
  ]);

  // 6. SETTINGS STATE
  const [settings, setSettings] = useState({
    vatPolicy: 'tbd_transparent', // tbd_transparent | inclusive
    enableCod: true,
    allowCrossWarehouseBatch: true,
    lowStockThreshold: 5,
    autoHandoffAiToHuman: true
  });

  // Handler for orders status
  const handleUpdateOrderStatus = (orderId: string, nextStatus: OrderMock['status']) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o));
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder(prev => prev ? { ...prev, status: nextStatus } : null);
    }
  };

  // Handler for user toggle
  const handleToggleUserStatus = (userId: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        return { ...u, status: u.status === 'active' ? 'suspended' : 'active' };
      }
      return u;
    }));
  };

  // ==========================================
  // RENDER: ORDERS MODULE
  // ==========================================
  if (section === 'orders') {
    const filteredOrders = orders.filter(o => {
      const matchFilter = orderFilter === 'all' || o.status === orderFilter;
      const matchSearch = o.id.toLowerCase().includes(orderSearch.toLowerCase()) || 
                          o.customerName.toLowerCase().includes(orderSearch.toLowerCase()) ||
                          o.customerEmail.toLowerCase().includes(orderSearch.toLowerCase());
      return matchFilter && matchSearch;
    });

    return (
      <div className="space-y-6">
        {/* Header Hero Card with Uiverse Gradient Glow */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-6 sm:p-8 text-white shadow-xl border border-slate-700/60">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold mb-2">
                <ClipboardList className="w-3.5 h-3.5" /> Quản Lý Đơn Hàng & Vận Hành Đa Seller
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Hệ Thống Đơn Hàng Toàn Sàn</h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-xl">
                Giám sát luồng đơn phân tách theo từng người bán, kho xuất hàng, và trạng thái thanh toán minh bạch (W02).
              </p>
            </div>
            <div className="flex gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-xs font-bold text-emerald-300">
                Tổng: {orders.length} đơn
              </span>
            </div>
          </div>
        </div>

        {/* Filter Bar with Uiverse Pill Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'Tất cả', count: orders.length },
              { id: 'pending_payment', label: 'Chờ thanh toán', count: orders.filter(o => o.status === 'pending_payment').length },
              { id: 'processing', label: 'Đang xử lý', count: orders.filter(o => o.status === 'processing').length },
              { id: 'shipped', label: 'Đang giao', count: orders.filter(o => o.status === 'shipped').length },
              { id: 'delivered', label: 'Hoàn tất', count: orders.filter(o => o.status === 'delivered').length }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setOrderFilter(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  orderFilter === tab.id
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  orderFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={orderSearch}
              onChange={e => setOrderSearch(e.target.value)}
              placeholder="Tìm theo mã đơn hoặc người mua..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white transition-all"
            />
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Mã đơn</th>
                  <th className="px-5 py-3.5">Người bán & Kho</th>
                  <th className="px-5 py-3.5">Khách hàng</th>
                  <th className="px-5 py-3.5">Tổng tiền</th>
                  <th className="px-5 py-3.5">Trạng thái</th>
                  <th className="px-5 py-3.5">Ngày tạo</th>
                  <th className="px-5 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                      Không tìm thấy đơn hàng nào phù hợp với bộ lọc.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map(order => (
                    <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-4 font-mono font-bold text-emerald-900">
                        {order.id}
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-slate-900">{order.sellerName}</div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400" /> {order.warehouseName}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-900">{order.customerName}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{order.customerEmail}</div>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {formatVnd(order.totalVnd)}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          order.status === 'delivered' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' :
                          order.status === 'shipped' ? 'bg-blue-100 text-blue-800 border border-blue-300' :
                          order.status === 'processing' ? 'bg-purple-100 text-purple-800 border border-purple-300' :
                          order.status === 'pending_payment' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                          'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            order.status === 'delivered' ? 'bg-emerald-600' :
                            order.status === 'shipped' ? 'bg-blue-600 animate-pulse' :
                            order.status === 'processing' ? 'bg-purple-600' :
                            order.status === 'pending_payment' ? 'bg-amber-600 animate-ping' :
                            'bg-rose-600'
                          }`} />
                          {order.status === 'delivered' ? 'Đã giao thành công' :
                           order.status === 'shipped' ? 'Đang giao hàng' :
                           order.status === 'processing' ? 'Đang đóng gói' :
                           order.status === 'pending_payment' ? 'Chờ thanh toán' : 'Đã hủy'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500 text-[11px]">
                        {order.createdAt}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-emerald-100 text-slate-800 hover:text-emerald-900 rounded-xl font-bold transition-all cursor-pointer shadow-2xs"
                        >
                          <Eye className="w-3.5 h-3.5" /> Xem
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order Detail Modal with Uiverse Stepper */}
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-scaleUp">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Chi Tiết Đơn Hàng #{selectedOrder.id}</h3>
                    <p className="text-[11px] text-slate-500">Khởi tạo lúc: {selectedOrder.createdAt}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Progress Stepper */}
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="text-[11px] font-bold text-slate-600 mb-2">Tiến trình vận đơn:</div>
                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-600">
                  <div className={`flex flex-col items-center gap-1 ${['pending_payment', 'processing', 'shipped', 'delivered'].includes(selectedOrder.status) ? 'text-emerald-700' : ''}`}>
                    <CheckCircle2 className="w-4 h-4" /> Đặt hàng
                  </div>
                  <div className="w-8 h-0.5 bg-emerald-500" />
                  <div className={`flex flex-col items-center gap-1 ${['processing', 'shipped', 'delivered'].includes(selectedOrder.status) ? 'text-emerald-700' : 'text-slate-400'}`}>
                    <Clock className="w-4 h-4" /> Đóng gói
                  </div>
                  <div className={`w-8 h-0.5 ${['shipped', 'delivered'].includes(selectedOrder.status) ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                  <div className={`flex flex-col items-center gap-1 ${['shipped', 'delivered'].includes(selectedOrder.status) ? 'text-blue-700' : 'text-slate-400'}`}>
                    <Truck className="w-4 h-4" /> Đang giao
                  </div>
                  <div className={`w-8 h-0.5 ${selectedOrder.status === 'delivered' ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                  <div className={`flex flex-col items-center gap-1 ${selectedOrder.status === 'delivered' ? 'text-emerald-700' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-4 h-4" /> Hoàn tất
                  </div>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">Kiện hàng ({selectedOrder.sellerName}):</div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl p-3 bg-white space-y-2">
                  {selectedOrder.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs pt-1 first:pt-0">
                      <div>
                        <div className="font-semibold text-slate-900">{it.name}</div>
                        <div className="text-slate-500 text-[10px]">Số lượng: x{it.quantity}</div>
                      </div>
                      <div className="font-bold text-slate-800">{formatVnd(it.priceVnd * it.quantity)}</div>
                    </div>
                  ))}
                  <div className="pt-2 flex justify-between items-center font-bold text-xs text-slate-900 border-t border-slate-200">
                    <span>Tổng tiền (Tạm tính):</span>
                    <span className="text-emerald-900 text-sm">{formatVnd(selectedOrder.totalVnd)}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'processing')}
                  className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors"
                >
                  Duyệt đơn & Đóng gói
                </button>
                <button
                  onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'shipped')}
                  className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                >
                  Xuất kho & Giao hàng
                </button>
                <button
                  onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'delivered')}
                  className="flex-1 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                >
                  Xác nhận đã giao
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // RENDER: USERS & RBAC MODULE
  // ==========================================
  if (section === 'users') {
    return (
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-xl border border-indigo-800/40">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold mb-2">
                <Users className="w-3.5 h-3.5" /> Quản Trị Tài Khoản & Phân Quyền RBAC
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Danh Sách Tài Khoản & Vai Trò</h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-300 max-w-xl">
                Cấp phát vai trò Admin, CatalogManager, InventoryManager và SupportAgent theo mô hình bảo mật chuẩn ASP.NET Core Identity.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Người dùng</th>
                <th className="px-5 py-3.5">Xác thực Email</th>
                <th className="px-5 py-3.5">Vai trò (Roles)</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5">Đăng nhập gần nhất</th>
                <th className="px-5 py-3.5 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-bold text-slate-900">{u.fullName}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{u.email}</div>
                  </td>
                  <td className="px-5 py-4">
                    {u.emailConfirmed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-bold text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã xác minh
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-bold text-[11px]">
                        <Clock className="w-3.5 h-3.5" /> Chờ xác minh
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.map(r => (
                        <span key={r} className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {r}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {u.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-slate-500 text-[11px]">
                    {u.lastLogin}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setUserRoleEdit(u)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold text-[11px] transition-colors"
                      >
                        Sửa quyền
                      </button>
                      <button
                        onClick={() => handleToggleUserStatus(u.id)}
                        className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] transition-colors ${
                          u.status === 'active' ? 'bg-rose-50 hover:bg-rose-100 text-rose-700' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {u.status === 'active' ? 'Khóa' : 'Mở khóa'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* User Role Modal */}
        {userRoleEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-scaleUp">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="font-bold text-sm text-slate-900">Phân Quyền Vai Trò cho {userRoleEdit.fullName}</h3>
                <button onClick={() => setUserRoleEdit(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2">
                {['Admin', 'CatalogManager', 'InventoryManager', 'SupportAgent', 'Buyer'].map(role => {
                  const hasRole = userRoleEdit.roles.includes(role);
                  return (
                    <label key={role} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                      <span className="font-semibold text-xs text-slate-900">{role}</span>
                      <input
                        type="checkbox"
                        checked={hasRole}
                        onChange={() => {
                          const updated = hasRole 
                            ? userRoleEdit.roles.filter(r => r !== role)
                            : [...userRoleEdit.roles, role];
                          setUserRoleEdit({ ...userRoleEdit, roles: updated });
                          setUsers(prev => prev.map(u => u.id === userRoleEdit.id ? { ...u, roles: updated } : u));
                        }}
                        className="w-4 h-4 text-emerald-600 rounded"
                      />
                    </label>
                  );
                })}
              </div>
              <button
                onClick={() => setUserRoleEdit(null)}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs shadow-xs"
              >
                Xác nhận lưu vai trò
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // RENDER: SELLERS MODULE
  // ==========================================
  if (section === 'sellers') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Seller 1 */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl group-hover:scale-150 transition-transform" />
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-lg">
                  TT
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Nhà Sách Tri Thức</h3>
                  <span className="text-[11px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md font-bold">
                    seller-tri-thuc
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Đang hoạt động
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 text-[11px]">Doanh thu ước tính:</span>
                <div className="font-bold text-slate-900 text-sm mt-0.5">7.820.000 ₫</div>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Sản phẩm catalog:</span>
                <div className="font-bold text-slate-900 text-sm mt-0.5">12 đầu sách</div>
              </div>
            </div>

            <div className="mt-4 text-xs text-slate-600 space-y-1">
              <div>Kho vận liên kết: <strong className="text-slate-900">WH-HCM-01 (Kho Thủ Đức - TP.HCM)</strong></div>
              <div>Đặc quyền: Sách giấy, Đọc thử 3D KhoaVerse, Quản lý bản quyền</div>
            </div>
          </div>

          {/* Seller 2 */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl group-hover:scale-150 transition-transform" />
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-lg">
                  AĐ
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Văn Phòng Phẩm Ánh Dương</h3>
                  <span className="text-[11px] font-mono text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md font-bold">
                    seller-anh-duong
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Đang hoạt động
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 text-[11px]">Doanh thu ước tính:</span>
                <div className="font-bold text-slate-900 text-sm mt-0.5">4.630.000 ₫</div>
              </div>
              <div>
                <span className="text-slate-500 text-[11px]">Sản phẩm catalog:</span>
                <div className="font-bold text-slate-900 text-sm mt-0.5">18 sản phẩm</div>
              </div>
            </div>

            <div className="mt-4 text-xs text-slate-600 space-y-1">
              <div>Kho vận liên kết: <strong className="text-slate-900">WH-HN-01 (Kho Cầu Giấy - Hà Nội)</strong></div>
              <div>Đặc quyền: Bút viết, Sổ tay Planner, Dụng cụ vẽ nghệ thuật</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: WAREHOUSES MODULE
  // ==========================================
  if (section === 'warehouses') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center">
                  <Warehouse className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">WH-HCM-01: Kho Thủ Đức</h3>
                  <p className="text-[11px] text-slate-500">Phụ trách: Khu vực Miền Nam</p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Đang vận hành
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tồn kho sử dụng:</span>
                <strong className="text-slate-900">1.250 / 10.000 (12.5%)</strong>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 w-[12.5%]" />
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 text-slate-600">
              <div>Địa chỉ: <strong className="text-slate-800">12 Đường Võ Văn Ngân, TP. Thủ Đức</strong></div>
              <div>Thời gian xử lý: <strong className="text-slate-800">2 - 4 giờ giao nội thành</strong></div>
            </div>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <Warehouse className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">WH-HN-01: Kho Cầu Giấy</h3>
                  <p className="text-[11px] text-slate-500">Phụ trách: Khu vực Miền Bắc</p>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                Đang vận hành
              </span>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Tồn kho sử dụng:</span>
                <strong className="text-slate-900">600 / 8.000 (7.5%)</strong>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500 w-[7.5%]" />
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 text-slate-600">
              <div>Địa chỉ: <strong className="text-slate-800">45 Phố Duy Tân, Cầu Giấy, Hà Nội</strong></div>
              <div>Thời gian xử lý: <strong className="text-slate-800">2 - 4 giờ giao nội thành</strong></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: BOOKS MODULE
  // ==========================================
  if (section === 'books') {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Tác phẩm</th>
                <th className="px-5 py-3.5">Tác giả</th>
                <th className="px-5 py-3.5">Bản quyền</th>
                <th className="px-5 py-3.5">Chương đọc thử</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {books.map(b => (
                <tr key={b.slug} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-4 font-bold text-slate-900">
                    {b.title}
                  </td>
                  <td className="px-5 py-4 text-slate-600">{b.author}</td>
                  <td className="px-5 py-4">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {b.licenseType}
                    </span>
                  </td>
                  <td className="px-5 py-4">{b.sampleChapters} chương</td>
                  <td className="px-5 py-4">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      b.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {b.status === 'PUBLISHED' ? 'Đã công bố' : 'Bản nháp'}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => {
                        setBooks(prev => prev.map(item => item.slug === b.slug ? { ...item, status: item.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' } : item));
                      }}
                      className="px-3 py-1 bg-slate-100 hover:bg-emerald-100 text-slate-800 hover:text-emerald-900 rounded-lg font-bold text-[11px] transition-colors"
                    >
                      {b.status === 'PUBLISHED' ? 'Chuyển về nháp' : 'Xuất bản'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: KNOWLEDGE BASE MODULE
  // ==========================================
  if (section === 'knowledge') {
    return (
      <div className="space-y-6">
        <div className="p-6 bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 rounded-3xl text-white shadow-xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" /> AI Grounding Verification Sandbox
          </div>
          <h2 className="text-xl font-bold">Kiểm Tra Dẫn Chứng AI Trợ Lý Mua Sắm</h2>
          <p className="text-xs text-purple-200 max-w-xl">
            Thử nghiệm tìm kiếm ngữ nghĩa (Semantic Search) trên các tài liệu chính sách đã được kiểm duyệt.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={testQuery}
              onChange={e => setTestQuery(e.target.value)}
              placeholder="Nhập câu hỏi test (ví dụ: chính sách đổi sổ tay khi bìa bị cong)..."
              className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-xl text-xs text-white placeholder-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
            <button
              onClick={() => {
                if (!testQuery.trim()) return;
                setTestResult('Trích dẫn tìm thấy từ [DOC-01: Chính sách đổi trả v1.2]: "Sản phẩm được đổi trả trong 7 ngày nếu lỗi từ nhà sản xuất hoặc cấn rách trong vận chuyển. Đồ dùng học tập cần giữ nguyên seal." (Độ tương đồng: 0.94)');
              }}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
            >
              Kiểm tra dẫn chứng
            </button>
          </div>

          {testResult && (
            <div className="p-4 bg-white/10 rounded-2xl border border-white/20 text-xs text-purple-100 space-y-1 animate-fadeIn">
              <div className="font-bold text-white flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-purple-300" /> Kết quả Vector Grounding:
              </div>
              <p className="leading-relaxed">{testResult}</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Mã tài liệu</th>
                <th className="px-5 py-3.5">Tiêu đề tài liệu</th>
                <th className="px-5 py-3.5">Phân loại</th>
                <th className="px-5 py-3.5">Lượt tham chiếu AI</th>
                <th className="px-5 py-3.5">Cập nhật</th>
                <th className="px-5 py-3.5">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {knowledgeDocs.map(doc => (
                <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-4 font-mono font-bold text-purple-900">{doc.id}</td>
                  <td className="px-5 py-4 font-semibold text-slate-900">{doc.title}</td>
                  <td className="px-5 py-4">{doc.category}</td>
                  <td className="px-5 py-4 font-bold text-slate-800">{doc.referencesCount} lần</td>
                  <td className="px-5 py-4 text-slate-500 text-[11px]">{doc.lastUpdated}</td>
                  <td className="px-5 py-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      Đã xác thực
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: SUPPORT TICKETS MODULE
  // ==========================================
  if (section === 'support') {
    return (
      <div className="space-y-6">
        <div className="space-y-4">
          {supportTickets.map(ticket => (
            <div key={ticket.id} className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-rose-800 bg-rose-50 px-2 py-0.5 rounded-md">
                      {ticket.id}
                    </span>
                    <h3 className="font-bold text-sm text-slate-900">{ticket.subject}</h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Từ khách hàng: {ticket.customerEmail} • {ticket.createdAt}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                  ticket.status === 'open' ? 'bg-amber-100 text-amber-800 animate-pulse' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {ticket.status === 'open' ? 'Chờ tiếp nhận' : 'Đã xử lý'}
                </span>
              </div>

              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                {ticket.summary}
              </p>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  onClick={() => {
                    setSupportTickets(prev => prev.map(t => t.id === ticket.id ? { ...t, status: 'resolved' } : t));
                  }}
                  className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-colors shadow-xs"
                >
                  Xác nhận đã giải quyết
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==========================================
  // RENDER: SETTINGS MODULE
  // ==========================================
  if (section === 'settings') {
    return (
      <div className="space-y-6">
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <h3 className="font-bold text-base text-slate-900">Cấu Hình Vận Hành & Chính Sách Sàn (W02)</h3>

          <div className="divide-y divide-slate-100 space-y-4">
            <div className="pt-4 first:pt-0 flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-900">Chính sách Thuế VAT</div>
                <div className="text-[11px] text-slate-500">Hiển thị giá tạm tính chưa gồm thuế VAT để đảm bảo minh bạch (TBD).</div>
              </div>
              <select
                value={settings.vatPolicy}
                onChange={e => setSettings({ ...settings, vatPolicy: e.target.value })}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
              >
                <option value="tbd_transparent">TBD - Giá chưa gồm thuế (Khuyến nghị W02)</option>
                <option value="inclusive">Đã gồm 10% VAT</option>
              </select>
            </div>

            <div className="pt-4 flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-900">Thanh toán khi nhận hàng (COD)</div>
                <div className="text-[11px] text-slate-500">Cho phép người mua thanh toán tiền mặt khi shipper giao tận nơi.</div>
              </div>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, enableCod: !settings.enableCod })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  settings.enableCod ? 'bg-emerald-700' : 'bg-slate-300'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.enableCod ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>

            <div className="pt-4 flex items-center justify-between">
              <div>
                <div className="font-semibold text-xs text-slate-900">Tự động Handoff Trợ lý AI sang CSKH</div>
                <div className="text-[11px] text-slate-500">Khi AI không tìm thấy tài liệu dẫn chứng, tự động tạo ticket cho nhân viên trực tuyến.</div>
              </div>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, autoHandoffAiToHuman: !settings.autoHandoffAiToHuman })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  settings.autoHandoffAiToHuman ? 'bg-emerald-700' : 'bg-slate-300'
                }`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.autoHandoffAiToHuman ? 'translate-x-6' : 'translate-x-1'
                }`} />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
