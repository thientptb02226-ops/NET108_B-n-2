import { useEffect, useState } from 'react';
import { BookOpen, Boxes, ClipboardList, Headphones, LayoutDashboard, Loader2, Package, Search, Sparkles, Store, X } from 'lucide-react';
import { api, formatVnd } from '../../api';
import type { Product, SellerMembership, UserProfile } from '../../types';

interface Props { isOpen: boolean; onClose: () => void; currentUser: UserProfile; }
type Section = 'overview' | 'catalog' | 'inventory' | 'orders' | 'books' | 'knowledge' | 'support';
const sections: { id: Section; label: string; icon: typeof Store }[] = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'catalog', label: 'Sản phẩm', icon: Package },
  { id: 'inventory', label: 'Tồn kho', icon: Boxes },
  { id: 'orders', label: 'Đơn hàng', icon: ClipboardList },
  { id: 'books', label: 'Sách đọc mẫu', icon: BookOpen },
  { id: 'knowledge', label: 'Tri thức AI', icon: Sparkles },
  { id: 'support', label: 'Hỗ trợ khách', icon: Headphones },
];

export function SellerBackOfficeModal({ isOpen, onClose, currentUser }: Props) {
  const [section, setSection] = useState<Section>('overview');
  const [memberships, setMemberships] = useState<SellerMembership[]>([]);
  const [selectedSellerId, setSelectedSellerId] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([api.getSellerMembershipsMe(), api.getProducts()]).then(([members, catalog]) => {
      if (!active) return;
      setMemberships(members);
      setSelectedSellerId(members[0]?.sellerId ?? '');
      setProducts(catalog.items);
    }).catch(cause => { if (active) { setMemberships([]); setProducts([]); setError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu người bán.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  const membership = memberships.find(item => item.sellerId === selectedSellerId);
  const visibleProducts = products.filter(product => product.sellerId === selectedSellerId && product.name.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')));
  const memberRole = membership?.role;
  const selectedProduct = visibleProducts.find(product => product.id === selectedProductId) ?? visibleProducts[0];
  const variantCount = visibleProducts.reduce((count, product) => count + product.variants.length, 0);
  const lowStockCount = visibleProducts.reduce((count, product) => count + product.variants.filter(variant => variant.stock < 5).length, 0);

  return <div className="fixed inset-0 z-50 grid place-items-center bg-[#102419]/70 p-2 sm:p-5" role="dialog" aria-modal="true" aria-labelledby="seller-title">
    <div className="flex h-[min(92vh,850px)] w-full max-w-6xl flex-col overflow-hidden rounded-[26px] bg-[#f4f5ef] shadow-2xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#285640] bg-[#0c3827] px-5 py-4 text-white sm:px-7"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#285640] text-[#f5d388]"><BookOpen size={22} /></span><div><h1 id="seller-title" className="font-serif text-xl">Net108Khai <span className="ml-2 rounded-md bg-[#285640] px-2 py-1 font-sans text-xs">Cổng người bán</span></h1><p className="text-xs text-white/70">{currentUser.email}</p></div></div><button onClick={onClose} aria-label="Đóng" className="grid h-11 w-11 place-items-center rounded-full border border-white/30 text-white hover:bg-white/10"><X size={20} /></button></header>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[225px_minmax(0,1fr)]">
        <nav aria-label="Người bán" className="flex gap-2 overflow-x-auto bg-[#193f2c] p-3 lg:flex-col lg:overflow-y-auto lg:p-5">{sections.map(item => <button key={item.id} onClick={() => setSection(item.id)} aria-current={section === item.id ? 'page' : undefined} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm ${section === item.id ? 'bg-[#d5e8cf] font-semibold text-[#193f2c]' : 'text-white/75 hover:bg-white/10 hover:text-white'}`}><item.icon size={17} />{item.label}</button>)}</nav>
        <main className="min-w-0 overflow-y-auto p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.17em] text-[#607861]">Back Office · Net108Khai</p><h2 className="mt-2 font-serif text-3xl text-[#1d3e2b]">{sections.find(item => item.id === section)?.label}</h2></div>{memberships.length > 0 && <label className="text-xs font-semibold text-[#526456]">Người bán<select value={selectedSellerId} onChange={event => { setSelectedSellerId(event.target.value); setSelectedProductId(''); setSearch(''); }} className="mt-1 block min-h-11 rounded-xl border border-[#d6ded2] bg-white px-3 text-sm">{memberships.map(item => <option key={item.sellerId} value={item.sellerId}>{item.sellerName}</option>)}</select></label>}</div>
          {loading ? <p className="mt-8 flex items-center gap-2 text-sm text-[#607861]"><Loader2 size={18} className="animate-spin" />Đang tải dữ liệu…</p> : error ? <p role="alert" className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p> : !membership ? <Empty title="Chưa có quyền người bán" description="Tài khoản này chưa có membership từ API. Hãy liên hệ quản trị viên để được phân quyền." /> : <>
            <p className="mt-4 text-sm text-[#607861]">Người bán: <strong>{membership.sellerName}</strong> · Vai trò của bạn: <strong>{memberRole}</strong></p>
            {section === 'overview' && <div className="mt-5 space-y-5"><div className="grid gap-3 sm:grid-cols-3">{[{ label: 'Sản phẩm công khai', value: visibleProducts.length, icon: Package }, { label: 'Biến thể', value: variantCount, icon: Boxes }, { label: 'SKU tồn dưới 5', value: lowStockCount, icon: ClipboardList }].map(card => <div key={card.label} className="rounded-2xl border border-[#dce5d8] bg-[#fffdf8] p-5"><card.icon size={22} className="text-[#af7831]" /><p className="mt-3 text-sm text-[#5d6f60]">{card.label}</p><strong className="mt-1 block font-serif text-3xl text-[#173d2b]">{card.value}</strong></div>)}</div><div className="grid gap-3 sm:grid-cols-2"><button onClick={() => setSection('catalog')} className="min-h-24 rounded-2xl border border-[#dce5d8] bg-white p-5 text-left hover:bg-[#eef5eb]"><Package className="text-[#1a6242]" /><strong className="mt-2 block">Sản phẩm & danh mục</strong><span className="text-sm text-[#6b796d]">Xem sản phẩm theo người bán</span></button><button onClick={() => setSection('inventory')} className="min-h-24 rounded-2xl border border-[#dce5d8] bg-white p-5 text-left hover:bg-[#eef5eb]"><Boxes className="text-[#1a6242]" /><strong className="mt-2 block">Tồn kho</strong><span className="text-sm text-[#6b796d]">Theo dõi SKU hiện có</span></button></div><p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Số liệu sản phẩm chỉ tính danh mục công khai do API trả về; đơn hàng và tồn theo từng kho cần API người bán riêng.</p></div>}
            {section === 'catalog' && <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(240px,0.8fr)]"><div><label className="relative block"><span className="sr-only">Tìm sản phẩm</span><Search size={17} className="absolute left-3 top-3.5 text-[#6d806f]" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm sản phẩm của người bán..." className="min-h-11 w-full rounded-xl border border-[#d6ded2] bg-white pl-10 pr-3 text-sm" /></label>{visibleProducts.length ? <div className="mt-3 space-y-2">{visibleProducts.map(product => <button key={product.id} onClick={() => setSelectedProductId(product.id)} className={`flex min-h-20 w-full items-center justify-between gap-3 rounded-xl border p-4 text-left ${selectedProduct?.id === product.id ? 'border-[#5b9166] bg-[#edf5e9]' : 'border-[#dce5d8] bg-white hover:bg-[#f6f8f3]'}`}><span><strong className="block text-[#203d29]">{product.name}</strong><small className="mt-1 block text-[#647467]">{product.variants.length} biến thể · {product.variants.map(variant => variant.sku).join(', ')}</small></span><span className="shrink-0 font-semibold text-[#165438]">{product.variants.length ? formatVnd(Math.min(...product.variants.map(variant => variant.priceVnd))) : '—'}</span></button>)}</div> : <Empty title="Chưa có sản phẩm" description="API chưa trả sản phẩm công khai phù hợp cho người bán này." />}</div><aside className="rounded-2xl border border-[#dce5d8] bg-white p-5"><h3 className="font-serif text-xl font-semibold text-[#1d3e2b]">Chi tiết sản phẩm</h3>{selectedProduct ? <><p className="mt-4 font-semibold">{selectedProduct.name}</p><p className="mt-2 text-sm leading-6 text-[#6b796d]">{selectedProduct.description}</p><div className="mt-4 divide-y divide-[#e4ebe1]">{selectedProduct.variants.map(variant => <div key={variant.id} className="flex justify-between gap-3 py-3 text-sm"><span>{variant.sku} · {variant.name}</span><strong>{variant.stock} còn</strong></div>)}</div></> : <p className="mt-5 text-sm text-[#6b796d]">Chọn sản phẩm để xem chi tiết.</p>}<button disabled className="mt-5 min-h-11 w-full rounded-xl bg-[#dce5d8] px-4 text-sm font-semibold text-[#647467]" title="Cần API quản lý sản phẩm theo người bán">Chỉnh sửa thông tin</button></aside></div>}
            {section === 'inventory' && (visibleProducts.length ? <div className="mt-5 space-y-3">{visibleProducts.flatMap(product => product.variants.map(variant => ({ product, variant }))).map(({ product, variant }) => <div key={variant.id} className="flex justify-between gap-3 rounded-2xl border border-[#dce5d8] bg-white p-5 text-sm"><span><strong>{product.name}</strong><span className="mt-1 block text-[#647467]">{variant.sku}</span></span><strong>{variant.stock} còn</strong></div>)}</div> : <Empty title="Chưa có dữ liệu tồn kho" description="Tồn kho sẽ hiển thị sau khi API trả sản phẩm cho người bán này." />)}
            {section === 'orders' && <Empty title="Chưa có API đơn hàng người bán" description="Danh sách đơn hiện chỉ dành cho người mua. Cần endpoint lọc theo sellerId và kiểm tra membership trước khi hiển thị." />}
            {section === 'books' && <Empty title="Sách đọc mẫu" description="API quản lý bản đọc mẫu và quyền nội dung chưa được tích hợp." />}
            {section === 'knowledge' && <Empty title="Tri thức AI" description="API nguồn tri thức và phê duyệt chưa được tích hợp." />}
            {section === 'support' && <Empty title="Hàng đợi hỗ trợ" description="API danh sách yêu cầu hỗ trợ chưa được tích hợp." />}
          </>}
        </main>
      </div>
    </div>
  </div>;
}

function Empty({ title, description }: { title: string; description: string }) { return <div className="mt-6 rounded-2xl border border-dashed border-[#c6d6c5] bg-white p-10 text-center"><Store className="mx-auto text-[#66806a]" size={29} /><h3 className="mt-4 font-serif text-2xl text-[#1d3e2b]">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#68776b]">{description}</p></div>; }
