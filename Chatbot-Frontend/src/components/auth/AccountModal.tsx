import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  Store, 
  LogOut, 
  Package, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink,
  RefreshCw,
  Key
} from 'lucide-react';
import { UserProfile, UserRole } from '../../types';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onOpenOrders: () => void;
  onOpenSellerBackOffice?: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUserUpdated,
  onLogout,
  onOpenOrders,
  onOpenSellerBackOffice
}) => {
  const [isSimulatingRole, setIsSimulatingRole] = useState(false);

  if (!isOpen) return null;

  const handleRoleSimulation = (role: UserRole) => {
    const updated: UserProfile = {
      ...currentUser,
      roles: [role]
    };
    onUserUpdated(updated);
  };

  const isStaffOrSeller = currentUser.roles.some(r => 
    ['Admin', 'CatalogManager', 'InventoryManager', 'SupportAgent'].includes(r)
  );

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div 
        className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-100 flex flex-col max-h-[90vh] animate-scaleUp"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center font-bold text-xl shadow-inner">
              {currentUser.email.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 id="account-modal-title" className="text-lg font-bold">Hồ sơ tài khoản</h2>
              <p className="text-xs text-emerald-100 flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse"></span>
                Phiên đăng nhập an toàn (Session Active)
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors text-white"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Email & Verification status */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email đăng nhập</span>
              {currentUser.emailConfirmed ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Đã xác thực
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Chưa xác thực OTP
                </span>
              )}
            </div>
            <p className="font-semibold text-slate-900 text-base">{currentUser.email}</p>
            <p className="text-xs text-slate-500">Mã định danh: <code className="bg-slate-200/70 px-1.5 py-0.5 rounded text-[11px]">{currentUser.id}</code></p>
          </div>

          {/* Role Badges */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Vai trò hiện tại</span>
              <button 
                onClick={() => setIsSimulatingRole(!isSimulatingRole)}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-medium inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                {isSimulatingRole ? 'Đóng chuyển vai trò' : 'Thử nghiệm vai trò (Prototype)'}
              </button>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {currentUser.roles.map((role) => (
                <span 
                  key={role}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  {role === 'Admin' ? 'Quản trị viên (Admin)' :
                   role === 'CatalogManager' ? 'Quản lý Catalog' :
                   role === 'InventoryManager' ? 'Quản lý Kho' :
                   role === 'SupportAgent' ? 'Nhân viên CSKH' :
                   'Khách mua hàng (Buyer)'}
                </span>
              ))}
            </div>

            {/* Prototype Role Switcher */}
            {isSimulatingRole && (
              <div className="mt-3 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl space-y-2">
                <p className="text-xs text-amber-900 font-medium">
                  <strong>Giả lập phân quyền Prototype W02:</strong> Chọn vai trò để kiểm tra giao diện & quyền truy cập tương ứng:
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {(['Buyer', 'CatalogManager', 'InventoryManager', 'SupportAgent', 'Admin'] as UserRole[]).map((r) => (
                    <button
                      key={r}
                      onClick={() => handleRoleSimulation(r)}
                      className={`text-xs py-2 px-3 rounded-xl font-medium text-left transition-all border ${
                        currentUser.roles.includes(r)
                          ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                          : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-100/50'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Lối tắt chức năng</span>

            <button
              onClick={() => {
                onClose();
                onOpenOrders();
              }}
              className="w-full flex items-center justify-between p-3.5 bg-white border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/30 rounded-2xl transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Package className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-semibold text-slate-900">Lịch sử đơn hàng</div>
                  <div className="text-xs text-slate-500">Xem tiến độ giao hàng & yêu cầu đổi trả (TBD)</div>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-emerald-600" />
            </button>

            {/* Back Office shortcut if staff or admin */}
            {isStaffOrSeller && onOpenSellerBackOffice && (
              <button
                onClick={() => {
                  onClose();
                  onOpenSellerBackOffice();
                }}
                className="w-full flex items-center justify-between p-3.5 bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 hover:border-teal-400 rounded-2xl transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                    <Store className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-bold text-teal-950">Seller & Staff Back Office</div>
                    <div className="text-xs text-teal-700">Quản lý catalog, kho hàng, đọc thử sách & CSKH</div>
                  </div>
                </div>
                <span className="text-xs font-bold bg-teal-600 text-white px-2.5 py-1 rounded-lg">
                  Mở cổng
                </span>
              </button>
            )}
          </div>

          {/* Security Notice */}
          <div className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl text-xs text-slate-600 space-y-1">
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <Key className="w-3.5 h-3.5 text-slate-500" />
              Chính sách bảo mật (OWASP Session Management)
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Access Token được lưu tạm thời trong SessionStorage. Token tự làm mới trước khi hết hạn (Sliding Expiration). Đăng xuất sẽ thu hồi hoàn toàn token phía client.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Đăng xuất
          </button>
          
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
