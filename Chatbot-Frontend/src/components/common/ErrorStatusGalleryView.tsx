import React, { useState } from 'react';
import {
  AlertTriangle,
  LogIn,
  ArrowLeft,
  Home,
  RotateCw,
} from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { UserProfile } from '../../types';

interface ErrorStatusGalleryViewProps {
  onNavigate?: (path: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuth?: () => void;
  cartCount?: number;
  wishlistCount?: number;
}

export const ErrorStatusGalleryView: React.FC<ErrorStatusGalleryViewProps> = ({
  onNavigate = () => {},
  currentUser = null,
  onOpenAuth = () => {},
  cartCount = 0,
  wishlistCount = 0,
}) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const errorCards = [
    {
      code: '401',
      title: 'Cần đăng nhập',
      description: 'Bạn cần đăng nhập để truy cập trang này.',
      image: '/assets/utility/error_401_padlock.jpg',
      imageAlt: '401 Unauthorized Padlock',
      actionLabel: 'Đăng nhập ngay',
      actionIcon: LogIn,
      onAction: () => {
        onNavigate('/login');
      },
    },
    {
      code: '403',
      title: 'Không có quyền truy cập',
      description: 'Bạn không có quyền thực hiện thao tác này.',
      image: '/assets/utility/error_403_shield.jpg',
      imageAlt: '403 Forbidden Shield',
      actionLabel: 'Về trang trước',
      actionIcon: ArrowLeft,
      onAction: () => {
        if (window.history.length > 1) window.history.back();
        else onNavigate('/');
      },
    },
    {
      code: '404',
      title: 'Không tìm thấy trang',
      description: 'Trang bạn đang tìm không tồn tại hoặc đã được di chuyển.',
      image: '/assets/utility/error_404_lens.jpg',
      imageAlt: '404 Not Found Magnifying Glass',
      actionLabel: 'Về trang chủ',
      actionIcon: Home,
      onAction: () => {
        onNavigate('/');
      },
    },
    {
      code: '503',
      title: 'Dịch vụ tạm thời không sẵn sàng',
      description: 'Hệ thống đang được xử lý. Vui lòng thử lại sau ít phút.',
      image: '/assets/utility/error_503_beacon.jpg',
      imageAlt: '503 Service Unavailable Beacon',
      actionLabel: 'Thử lại sau',
      actionIcon: RotateCw,
      onAction: () => {
        showToast('Đang làm mới kết nối dịch vụ...');
        setTimeout(() => window.location.reload(), 1000);
      },
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#141414] flex flex-col font-sans select-none relative">
      {/* Dark Green Signature Header */}
      <DarkGreenHeader
        activeNav="store"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        cartCount={cartCount}
        wishlistCount={wishlistCount}
      />

      {/* Main Content Area */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1">
        {/* Top Hero Banner (Matching Ảnh 6) */}
        <div className="bg-white rounded-3xl border border-black/8 p-6 sm:p-7 shadow-xs mb-8 flex items-start gap-4">
          <div className="w-10 h-10 rounded-2xl bg-[#FAF7F0] border border-black/8 text-[#141414] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-[#0A3824]" />
          </div>
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#141414] tracking-tight mb-1">
              Một số trạng thái lỗi thường gặp
            </h1>
            <p className="text-xs sm:text-sm text-[#4A4A4A]">
              Thông tin, nguyên nhân và cách khắc phục nhanh khi sử dụng Net108Khai
            </p>
          </div>
        </div>

        {/* 2x2 Grid of Error Cards (Matching Ảnh 6) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {errorCards.map((card) => {
            const Icon = card.actionIcon;
            return (
              <div
                key={card.code}
                className="bg-white rounded-3xl border border-black/8 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5 hover:border-black/15 transition-all"
              >
                {/* Left Artwork Box */}
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-[#FAF7F0] border border-black/6 shrink-0 shadow-2xs">
                  <img
                    src={card.image}
                    alt={card.imageAlt}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Right Text & Action */}
                <div className="flex-1 min-w-0 text-center sm:text-left flex flex-col justify-between self-stretch">
                  <div>
                    <span className="font-serif font-black text-2xl sm:text-3xl text-[#141414] tracking-tight block">
                      {card.code}
                    </span>
                    <h3 className="font-serif font-bold text-sm sm:text-base text-[#141414] mt-1 mb-1">
                      {card.title}
                    </h3>
                    <p className="text-xs text-[#525252] leading-relaxed">
                      {card.description}
                    </p>
                  </div>

                  {/* Dark Green Action Button */}
                  <div className="mt-4 pt-1">
                    <button
                      type="button"
                      onClick={card.onAction}
                      className="bg-[#0A3824] hover:bg-[#144D33] text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{card.actionLabel}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#141414] text-white px-4 py-2.5 rounded-2xl shadow-xl text-xs font-medium flex items-center gap-2 animate-fade-in">
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
