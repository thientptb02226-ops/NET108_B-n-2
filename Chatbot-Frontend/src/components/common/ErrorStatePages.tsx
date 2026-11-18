import React from 'react';
import { Lock, ShieldAlert, FileQuestion, ServerCrash, Home, ArrowLeft, RefreshCw, LogIn } from 'lucide-react';

interface ErrorPageProps {
  code: 401 | 403 | 404 | 503;
  onAction?: () => void;
  onBackToHome?: () => void;
}

export const ErrorStatePage: React.FC<ErrorPageProps> = ({
  code,
  onAction,
  onBackToHome,
}) => {
  const configs = {
    401: {
      title: 'Cần đăng nhập',
      description: 'Bạn cần đăng nhập bằng tài khoản Net108Khai để truy cập trang này.',
      actionText: 'Đăng nhập ngay',
      icon: Lock,
      iconColor: 'text-amber-600 bg-amber-50',
      actionIcon: LogIn,
    },
    403: {
      title: 'Không có quyền truy cập',
      description: 'Bạn không có quyền thực hiện thao tác hoặc truy cập vào khu vực này.',
      actionText: 'Về trang trước',
      icon: ShieldAlert,
      iconColor: 'text-red-600 bg-red-50',
      actionIcon: ArrowLeft,
    },
    404: {
      title: 'Không tìm thấy trang',
      description: 'Trang bạn đang tìm không tồn tại hoặc đã được chuyển sang địa chỉ khác.',
      actionText: 'Về trang chủ',
      icon: FileQuestion,
      iconColor: 'text-[#0A5C36] bg-emerald-50',
      actionIcon: Home,
    },
    503: {
      title: 'Dịch vụ tạm thời không sẵn sàng',
      description: 'Hệ thống đang được nâng cấp bảo trì. Vui lòng thử lại sau ít phút.',
      actionText: 'Thử lại sau',
      icon: ServerCrash,
      iconColor: 'text-blue-600 bg-blue-50',
      actionIcon: RefreshCw,
    },
  };

  const cfg = configs[code];
  const Icon = cfg.icon;
  const ActionIcon = cfg.actionIcon;

  return (
    <div className="max-w-md mx-auto py-16 px-4 text-center select-none space-y-5">
      <div className={`w-20 h-20 rounded-3xl ${cfg.iconColor} mx-auto flex items-center justify-center shadow-xs`}>
        <Icon className="w-10 h-10" />
      </div>

      <div className="space-y-1.5">
        <span className="text-4xl font-black font-mono text-zinc-300 block">{code}</span>
        <h2 className="text-xl font-bold text-[#141414]">{cfg.title}</h2>
        <p className="text-xs text-zinc-500 max-w-xs mx-auto leading-relaxed">{cfg.description}</p>
      </div>

      <div className="flex items-center justify-center gap-3 pt-2">
        <button
          onClick={onAction || onBackToHome}
          className="px-6 py-2.5 rounded-full bg-[#0A5C36] hover:bg-[#074327] text-white font-bold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer"
        >
          <ActionIcon className="w-4 h-4" />
          <span>{cfg.actionText}</span>
        </button>

        {code !== 404 && onBackToHome && (
          <button
            onClick={onBackToHome}
            className="px-4 py-2.5 rounded-full border border-zinc-200 text-zinc-600 hover:bg-zinc-100 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </button>
        )}
      </div>
    </div>
  );
};
