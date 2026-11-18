import { useEffect, useState } from 'react';
import { api } from '../../api';
import type { Product, UserProfile, Variant } from '../../types';
import type { StoreNavigation } from '../common/StoreOverlayHeader';
import { ProductDetailModal } from './ProductDetailModal';

interface Props {
  product?: Product | null;
  onNavigate?: (path: string) => void;
  onAddToCart: (variant: Variant, quantity: number) => void;
  onReadSample?: (slug: string) => void;
  currentUser?: UserProfile | null;
  cartCount?: number;
}

export function ProductDetailView({ product, onNavigate = () => {}, onAddToCart, onReadSample }: Props) {
  const id = window.location.pathname.match(/^\/product\/([0-9a-f-]{36})$/i)?.[1];
  const [loaded, setLoaded] = useState<Product | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!id || product?.id === id) return;
    let active = true;
    setLoading(true);
    setError('');
    api.getProduct(id)
      .then(result => { if (active) setLoaded(result); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Không tải được sản phẩm.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, product?.id]);
  const current = product?.id === id || !id ? product : loaded;
  const back = () => onNavigate(current?.category ? `/categories/${current.category}` : '/');
  const navigation: StoreNavigation = {
    home: () => onNavigate('/'),
    search: query => onNavigate(`/search?q=${encodeURIComponent(query)}`),
    category: category => onNavigate(`/categories/${category}`),
    assistant: () => onNavigate('/assistant'),
    wishlist: () => onNavigate('/wishlist'),
    cart: back,
    account: () => onNavigate('/account'),
  };
  if (!current) return <main className="grid min-h-screen place-items-center bg-[#f8f4eb] px-5 text-center"><div><h1 className="font-serif text-2xl text-[#1d3023]">{loading ? 'Đang tải sản phẩm…' : 'Không mở được sản phẩm'}</h1>{error && <p role="alert" className="mt-3 text-sm text-rose-800">{error}</p>}<button onClick={back} className="mt-5 min-h-11 rounded-xl bg-[#165438] px-5 font-semibold text-white">Về cửa hàng</button></div></main>;
  return <ProductDetailModal product={current} isOpen onClose={back} onAddToCart={onAddToCart} onReadSample={onReadSample} onOpenRunway={() => onNavigate('/fashion-studio')} navigation={navigation} />;
}
