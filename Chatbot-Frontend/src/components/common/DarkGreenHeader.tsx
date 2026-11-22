import React from 'react';
import { StoreOverlayHeader, type StoreNavigation } from './StoreOverlayHeader';
import type { UserProfile } from '../../types';

export interface DarkGreenHeaderProps {
  activeNav?: 'store' | 'library' | 'assistant';
  onNavigate: (path: string) => void;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
  cartCount?: number;
  wishlistCount?: number;
  onOpenCart?: () => void;
  onOpenWishlist?: () => void;
}

export const DarkGreenHeader: React.FC<DarkGreenHeaderProps> = ({
  activeNav = 'store',
  onNavigate,
  currentUser,
  onOpenAuth,
  cartCount = 0,
  wishlistCount = 0,
  onOpenCart,
  onOpenWishlist,
}) => {
  const navigation: StoreNavigation = {
    home: () => onNavigate('/'),
    search: (query) => onNavigate(`/search?q=${encodeURIComponent(query)}`),
    category: (cat) => onNavigate(`/categories/${cat}`),
    assistant: () => onNavigate('/assistant'),
    wishlist: () => (onOpenWishlist ? onOpenWishlist() : onNavigate('/wishlist')),
    cart: () => (onOpenCart ? onOpenCart() : onNavigate('/categories/all')),
    account: () => (currentUser ? onNavigate('/account') : onOpenAuth()),
    admin: () => onNavigate('/admin'),
    orders: () => onNavigate('/orders'),
    flash: () => onNavigate('/categories/all'),
  };

  return (
    <StoreOverlayHeader
      navigation={navigation}
      activeNav={activeNav === 'store' ? 'home' : activeNav}
      cartCount={cartCount}
      wishlistCount={wishlistCount}
      currentUser={currentUser}
      onOpenAuth={onOpenAuth}
      onOpenAdmin={() => onNavigate('/admin')}
      onOpenOrders={() => onNavigate('/orders')}
      onOpenFlashSale={() => onNavigate('/categories/all')}
    />
  );
};
