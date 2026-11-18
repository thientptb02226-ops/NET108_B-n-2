import type { Product } from './types';

export interface WishlistEntry { id: string; name: string; imageUrl?: string; }
const key = 'net108_wishlist_v1';

export function getWishlist(): WishlistEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is WishlistEntry =>
      !!item && typeof item.id === 'string' && typeof item.name === 'string'
    ) : [];
  } catch { return []; }
}

export function toggleWishlist(product: Product): boolean {
  const entries = getWishlist();
  const exists = entries.some(item => item.id === product.id);
  const next = exists ? entries.filter(item => item.id !== product.id) : [...entries, { id: product.id, name: product.name, imageUrl: product.imageUrl }];
  localStorage.setItem(key, JSON.stringify(next));
  window.dispatchEvent(new Event('net108:wishlist'));
  return !exists;
}

export function removeWishlist(id: string): void {
  localStorage.setItem(key, JSON.stringify(getWishlist().filter(item => item.id !== id)));
  window.dispatchEvent(new Event('net108:wishlist'));
}
