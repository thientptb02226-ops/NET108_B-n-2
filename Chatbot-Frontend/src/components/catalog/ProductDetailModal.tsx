import { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, Building2, Check, Heart, Minus, Plus, Rotate3D, ShieldCheck, ShoppingBag, Store, Truck } from 'lucide-react';
import { formatVnd } from '../../api';
import type { Product, Variant } from '../../types';
import { getWishlist, toggleWishlist } from '../../wishlist';
import { StoreOverlayHeader, type StoreNavigation } from '../common/StoreOverlayHeader';
import { ProductModelViewer } from './ProductModelViewer';

interface Props {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (variant: Variant, quantity: number) => void;
  onReadSample?: (slug: string) => void;
  onOpenRunway?: (lookIndex?: number) => void;
  navigation: StoreNavigation;
}

export function ProductDetailModal(props: Props) {
  if (!props.product || !props.isOpen) return null;
  return <Detail key={props.product.id} {...props} product={props.product} />;
}

function Detail({ product, onClose, onAddToCart, onReadSample, onOpenRunway, navigation }: Props & { product: Product }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', closeOnEscape); };
  }, [onClose]);
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [isSaved, setIsSaved] = useState(() => getWishlist().some(item => item.id === product.id));
  const [depthEnabled, setDepthEnabled] = useState(false);
  const [showModel, setShowModel] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const variant = product.variants.find(item => item.id === variantId);
  const canBuy = !!variant && variant.stock > 0 && !product.isIllustrationOnly;
  const categoryLabel = product.category === 'books' ? 'Sách' : product.category === 'fashion' ? 'Quần áo' : product.category === 'stationery' ? 'Văn phòng phẩm' : product.category === 'tools' ? 'Đồ dùng' : product.category === 'gifts' ? 'Quà tặng' : 'Sản phẩm';
  const modelUrl = product.model3dUrl && /^(?:\/assets\/(?:models|store-models\/models)\/[A-Za-z0-9_-]+|\/api\/v1\/product-assets\/[a-f0-9]{64})\.glb$/i.test(product.model3dUrl) ? product.model3dUrl : null;
  const canPreviewDepth = !modelUrl && !!product.imageUrl && ['fashion', 'stationery', 'tools'].includes(product.category ?? '');

  const add = () => {
    if (!variant || !canBuy || quantity < 1 || quantity > variant.stock) return;
    onAddToCart(variant, quantity);
    setAdded(true);
  };

  return <div className="product-page fixed inset-0 z-50 overflow-y-auto bg-[#f8f4eb] text-[#1c2e22]" role="dialog" aria-modal="true" aria-label={`Chi tiết sản phẩm ${product.name}`}>
    <StoreOverlayHeader navigation={navigation} />
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-8">
    <nav aria-label="Đường dẫn" className="mb-5 text-xs text-[#657267]">Trang chủ <span className="mx-2">›</span> {categoryLabel} <span className="mx-2">›</span> {product.name}</nav>
    <div className="product-detail grid gap-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] lg:gap-12">
      <div className="product-detail-stage relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-[24px] bg-[#e9e6dc] px-8 py-6 sm:min-h-[440px] sm:py-10" tabIndex={depthEnabled ? 0 : undefined} aria-label={depthEnabled ? 'Ảnh sản phẩm: dùng phím mũi tên để đổi góc nghiêng' : undefined} onPointerMove={event => { if (!depthEnabled) return; const box = event.currentTarget.getBoundingClientRect(); setTilt({ x: ((event.clientY - box.top) / box.height - .5) * -18, y: ((event.clientX - box.left) / box.width - .5) * 22 }); }} onPointerLeave={() => setTilt({ x: 0, y: 0 })} onKeyDown={event => { if (!depthEnabled) return; if (event.key === 'ArrowLeft') setTilt(value => ({ ...value, y: Math.max(-12, value.y - 4) })); if (event.key === 'ArrowRight') setTilt(value => ({ ...value, y: Math.min(12, value.y + 4) })); }}>
        <span className="absolute left-5 top-5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#284733]">{categoryLabel}</span>
        {product.isDemo && <span className="absolute right-5 top-5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-[#284733]">Dữ liệu mẫu</span>}
        {showModel && modelUrl ? <ProductModelViewer src={modelUrl} name={product.name} /> : product.imageUrl ? <img className={`product-detail-image max-h-[430px] max-w-[85%] object-contain transition-transform duration-150 ${product.isBook || product.category === 'books' ? 'product-detail-book' : ''}`} style={depthEnabled ? { transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(1.04)` } : undefined} src={product.imageUrl} alt={product.name} /> : <div className="grid h-56 w-48 place-items-center rounded-2xl bg-white text-[#55705c]"><ShoppingBag size={64} strokeWidth={1} aria-hidden="true" /></div>}
        {modelUrl && <button type="button" aria-pressed={showModel} onClick={() => setShowModel(value => !value)} className="absolute bottom-5 right-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/95 px-4 text-xs font-semibold text-[#174b32] shadow-sm hover:bg-white"><Rotate3D size={17} />{showModel ? 'Xem ảnh sản phẩm' : 'Xem mô hình 3D'}</button>}
        {canPreviewDepth && <button type="button" aria-pressed={depthEnabled} onClick={() => { setDepthEnabled(value => !value); setTilt({ x: 0, y: 0 }); }} className="absolute bottom-5 right-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/95 px-4 text-xs font-semibold text-[#174b32] shadow-sm hover:bg-white"><Rotate3D size={17} />{depthEnabled ? 'Tắt hiệu ứng' : 'Xoay ảnh 3D'}</button>}
        {product.isIllustrationOnly && <span className="absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900"><AlertTriangle size={16} /> Mẫu minh họa, không bán</span>}
      </div>
      <div className="flex flex-col py-1">
        <div className="text-xs font-bold uppercase tracking-[0.18em] text-[#8b6941]">Net108Khai / {product.isBook || product.category === 'books' ? 'Nhà sách' : 'Cửa hàng'}</div>
        <h2 className="mt-3 font-serif text-3xl leading-tight text-[#192a20] sm:text-4xl">{product.name}</h2>
        {product.author && <p className="mt-2 text-sm text-[#66736a]">Tác giả: {product.author}</p>}
        <p className="mt-4 max-w-prose whitespace-pre-line text-sm leading-7 text-[#4d5a51]">{product.description}</p>
        <div className="mt-6 border-y border-[#e1e5db] py-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#65746b]">Giá theo phiên bản</p>
          <p className="mt-1 font-serif text-3xl font-semibold tabular-nums text-[#173d2b]">{variant ? formatVnd(variant.priceVnd) : 'Chưa có giá'}</p>
          {variant && <p className="mt-1 text-xs text-[#65746b]">{variant.stock > 0 ? `Còn ${variant.stock} sản phẩm` : 'Tạm hết hàng'} · SKU {variant.sku}</p>}
        </div>
        {product.variants.length > 1 && <fieldset className="mt-5"><legend className="text-sm font-semibold text-[#25382b]">Chọn phiên bản</legend><div className="mt-2 flex flex-wrap gap-2">{product.variants.map(item => <button key={item.id} type="button" disabled={item.stock <= 0} aria-pressed={variantId === item.id} onClick={() => { setVariantId(item.id); setQuantity(1); setAdded(false); }} className={`min-h-11 rounded-xl border px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${variantId === item.id ? 'border-[#1c5839] bg-[#eaf3e9] text-[#164d32]' : 'border-[#d6ded2] bg-white text-[#425246] hover:border-[#1c5839]'}`}>{item.name}</button>)}</div></fieldset>}
        {(product.sellerName || product.warehouseName) && <div className="mt-5 grid gap-2 rounded-xl bg-[#f5f7f2] p-4 text-sm text-[#44584b] sm:grid-cols-2">{product.sellerName && <div className="flex items-center gap-2"><Store size={17} aria-hidden="true" /><span>Người bán: <strong>{product.sellerName}</strong></span></div>}{product.warehouseName && <div className="flex items-center gap-2"><Building2 size={17} aria-hidden="true" /><span>Kho: <strong>{product.warehouseName}</strong></span></div>}</div>}
        <div className="mt-5 grid grid-cols-3 gap-2 border-y border-[#deded1] py-4 text-center text-xs text-[#3c5845]"><div className="grid justify-items-center gap-1"><Truck size={20} />Giao theo nhà bán</div><div className="grid justify-items-center gap-1"><ShieldCheck size={20} />Nguồn hàng rõ ràng</div><button type="button" onClick={() => setIsSaved(toggleWishlist(product))} aria-pressed={isSaved} className="grid min-h-11 justify-items-center gap-1 hover:text-[#0c613c]"><Heart size={20} fill={isSaved ? 'currentColor' : 'none'} />{isSaved ? 'Đã lưu yêu thích' : 'Lưu để xem sau'}</button></div>
        {canBuy && <div className="mt-5 flex items-center justify-between gap-3"><span className="text-sm font-semibold text-[#25382b]">Số lượng</span><div className="inline-flex items-center rounded-xl border border-[#d6ded2] bg-white p-1"><button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity(value => Math.max(1, value - 1))} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-[#eef3eb] disabled:opacity-40"><Minus size={17} /></button><output className="w-10 text-center font-semibold tabular-nums">{quantity}</output><button type="button" aria-label="Tăng số lượng" disabled={quantity >= variant!.stock} onClick={() => setQuantity(value => Math.min(variant!.stock, value + 1))} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-[#eef3eb] disabled:opacity-40"><Plus size={17} /></button></div></div>}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button type="button" disabled={!canBuy || added} onClick={add} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#165438] px-5 font-semibold text-white transition-colors hover:bg-[#0e3c29] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#a5aea4]"><ShoppingBag size={18} />{added ? 'Đã thêm vào giỏ' : product.isIllustrationOnly ? 'Không bán mẫu minh họa' : 'Thêm vào giỏ'}</button>
          {product.sampleReadSlug && onReadSample ? <button type="button" onClick={() => { onClose(); onReadSample(product.sampleReadSlug!); }} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#165438] px-5 font-semibold text-[#165438] transition-colors hover:bg-[#edf4ed]"><BookOpen size={18} />Đọc mẫu miễn phí</button> : <button type="button" onClick={onClose} className="min-h-12 rounded-xl border border-[#cad7ca] px-5 font-semibold text-[#294c34] hover:bg-[#edf4ed]">Tiếp tục xem</button>}
        </div>
        {added && <p role="status" className="mt-3 flex items-center gap-2 text-sm font-medium text-[#165438]"><Check size={16} /> Sản phẩm đã được thêm vào giỏ hàng.</p>}
        {product.category === 'fashion' && onOpenRunway && <button type="button" className="mt-4 text-left text-xs text-[#52665a] underline" onClick={() => { onClose(); onOpenRunway(product.runwayLookIndex); }}>Xem mẫu chọn quần áo (minh họa)</button>}
        {depthEnabled && <p className="mt-3 text-xs text-[#68776b]">Hiệu ứng chiều sâu từ ảnh sản phẩm; chưa phải mô hình 3D hoặc ảnh đủ 360°.</p>}
        <p className="mt-5 text-xs leading-5 text-[#738076]">Phí giao hàng và phương thức thanh toán sẽ được xác nhận trước khi đặt hàng.</p>
      </div>
    </div>
    <section className="mt-9 border-t border-[#deded1] pt-6"><div className="flex gap-6 border-b border-[#deded1] pb-3 text-sm font-semibold text-[#1e5035]"><span>Giới thiệu</span><span>Thông tin chi tiết</span>{product.sampleReadSlug && <span>Đọc thử</span>}</div><p className="max-w-3xl whitespace-pre-line py-5 font-serif text-lg leading-8 text-[#34473a]">{product.description}</p></section>
    </div>
  </div>;
}
