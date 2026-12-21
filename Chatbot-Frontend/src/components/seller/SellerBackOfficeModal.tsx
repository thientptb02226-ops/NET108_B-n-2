import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { UserProfile } from '../../types';
import { PlatformAdminPage } from '../admin/PlatformAdminPage';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
}

/**
 * Kênh Người Bán dùng chung giao diện & nghiệp vụ quản lý với Trang Quản Trị Admin,
 * render qua createPortal ra ngoài .commerce-store để không bị xung đột CSS chế độ sáng/tối.
 */
export function SellerBackOfficeModal({ isOpen, onClose, currentUser }: Props) {
  useEffect(() => {
    if (!isOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-[#F4F6F4] text-[#14291D] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Kênh Người Bán Net108Khai"
    >
      <PlatformAdminPage
        mode="seller"
        currentUser={currentUser}
        onUserUpdated={() => {}}
        onBack={onClose}
      />
    </div>,
    document.body
  );
}
