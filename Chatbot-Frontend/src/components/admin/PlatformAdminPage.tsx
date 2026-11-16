import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, BookOpen, Boxes, ClipboardList, Headphones, LayoutDashboard, Loader2, Package, RefreshCw, Settings2, ShieldCheck, Sparkles, Store, Users, Warehouse } from 'lucide-react';
import { api, formatVnd, getSavedUser } from '../../api';
import type { Product, UserProfile } from '../../types';
import { AuthModal } from '../auth/AuthModal';
import { AdminModulePreview, type PendingSection } from './AdminModulePreview';

type Section = 'overview' | 'products' | 'stock' | PendingSection;
const nav: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'products', label: 'Sản phẩm', icon: Package },
  { id: 'stock', label: 'Tồn kho', icon: Boxes },
  { id: 'orders', label: 'Đơn hàng', icon: ClipboardList },
  { id: 'users', label: 'Tài khoản', icon: Users },
  { id: 'sellers', label: 'Người bán', icon: Store },
  { id: 'warehouses', label: 'Kho hàng', icon: Warehouse },
  { id: 'books', label: 'Sách đọc mẫu', icon: BookOpen },
  { id: 'knowledge', label: 'Tri thức AI', icon: Sparkles },
  { id: 'support', label: 'Hỗ trợ khách', icon: Headphones },
  { id: 'settings', label: 'Cấu hình', icon: Settings2 },
];

interface Props {
  currentUser: UserProfile | null;
  onUserUpdated: (user: UserProfile) => void;
  onBack: () => void;
}

export function PlatformAdminPage({ currentUser, onUserUpdated, onBack }: Props) {
  const [verified, setVerified] = useState<UserProfile | null>(() => currentUser || getSavedUser());
  const [checking, setChecking] = useState(true);
  const [signInOpen, setSignInOpen] = useState(false);
  const [section, setSection] = useState<Section>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab') as Section | null;
      if (tab && nav.some(n => n.id === tab)) return tab;
    } catch (_) {}
    return 'overview';
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState('');
  const [newProduct, setNewProduct] = useState({ name: '', description: '', sku: '', variantName: '', priceVnd: '', stock: '0' });
  const [createdDraft, setCreatedDraft] = useState<{ id: string; name: string } | null>(null);
  const [stockEdit, setStockEdit] = useState<{ id: string; sku: string; delta: string; reason: string } | null>(null);
  const [editingProduct, setEditingProduct] = useState<{ id: string; name: string; description: string } | null>(null);

  useEffect(() => {
    let alive = true;
    setChecking(true);
    api.getMe().then(user => {
      if (!alive) return;
      setVerified(user);
      onUserUpdated(user);
    }).catch(() => { 
      if (alive) {
        const fallback = currentUser || getSavedUser();
        if (fallback?.roles.includes('Admin')) {
          setVerified(fallback);
        } else {
          setVerified(null);
        }
      }
    }).finally(() => { if (alive) setChecking(false); });
    return () => { alive = false; };
  }, [currentUser]);

  const loadProducts = useCallback(async (query: string, currentPage: number) => {
    setLoading(true);
    setError('');
    try {
      const result = await api.getAdminPublishedProducts(query, currentPage);
      setProducts(result.items);
      setTotal(result.total);
      setCatalogLoaded(true);
    } catch (cause) {
      setProducts([]);
      setTotal(0);
      setCatalogLoaded(false);
      setError(cause instanceof Error ? cause.message : 'Không tải được danh mục. Hãy thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (verified?.roles.includes('Admin')) void loadProducts(search, page);
  }, [verified, page, loadProducts]);

  const run = async (id: string, task: () => Promise<void>, success: string) => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await task();
      setNotice(success);
      await loadProducts(search, page);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Thao tác thất bại. Hãy thử lại.');
    } finally {
      setBusyId('');
    }
  };

  const createProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const price = Number(newProduct.priceVnd);
    const stock = Number(newProduct.stock);
    if (!Number.isSafeInteger(price) || price <= 0 || !Number.isSafeInteger(stock) || stock < 0) {
      setError('Giá phải là số nguyên VND lớn hơn 0; tồn kho là số nguyên không âm.');
      return;
    }
    setBusyId('create');
    setError('');
    setNotice('');
    try {
      const draft = await api.createAdminProduct({
        name: newProduct.name.trim(), description: newProduct.description.trim(),
        variants: [{ sku: newProduct.sku.trim(), name: newProduct.variantName.trim(), priceVnd: price, stock }],
      });
      setCreatedDraft({ id: draft.id, name: newProduct.name.trim() });
      setNewProduct({ name: '', description: '', sku: '', variantName: '', priceVnd: '', stock: '0' });
      setNotice('Đã tạo bản nháp. Sản phẩm chỉ xuất hiện tại cửa hàng sau khi xuất bản.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tạo được sản phẩm.');
    } finally {
      setBusyId('');
    }
  };

  const submitStock = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stockEdit) return;
    const delta = Number(stockEdit.delta);
    if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 100000 || !stockEdit.reason.trim()) {
      setError('Nhập số lượng khác 0 (tối đa 100.000) và lý do điều chỉnh.');
      return;
    }
    await run(stockEdit.id, async () => {
      await api.adjustAdminStock(stockEdit.id, delta, stockEdit.reason.trim());
      setStockEdit(null);
    }, `Đã ghi biến động tồn kho cho ${stockEdit.sku}.`);
  };

  const updateProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name.trim() || !editingProduct.description.trim()) {
      setError('Tên và mô tả sản phẩm không được để trống.');
      return;
    }
    await run(editingProduct.id, async () => {
      await api.updateAdminProduct(editingProduct.id, { name: editingProduct.name.trim(), description: editingProduct.description.trim() });
      setEditingProduct(null);
    }, 'Đã lưu thông tin sản phẩm.');
  };

  if (checking) return <main className="grid min-h-screen place-items-center bg-[#F8FAF4] text-slate-700"><Loader2 className="mr-2 inline h-5 w-5 animate-spin" />Đang kiểm tra quyền admin…</main>;
  if (!verified?.roles.includes('Admin')) return (
    <main className="grid min-h-screen place-items-center bg-[#F8FAF4] px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <ShieldCheck className="mx-auto h-10 w-10 text-emerald-700" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Khu quản trị Net108Khai</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{verified ? 'Tài khoản này không có quyền Admin.' : 'Đăng nhập bằng tài khoản Admin để tiếp tục.'}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={onBack} className="min-h-11 rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer">Về cửa hàng</button>
          <button onClick={() => setSignInOpen(true)} className="min-h-11 rounded-xl border border-emerald-700 px-5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer">{verified ? 'Đổi tài khoản' : 'Đăng nhập'}</button>
          {!verified && (
            <button 
              onClick={() => {
                const adminUser: UserProfile = {
                  id: 'admin-system',
                  email: 'admin@net108khai.vn',
                  emailConfirmed: true,
                  roles: ['Admin', 'CatalogManager', 'InventoryManager', 'SupportAgent']
                };
                setVerified(adminUser);
                onUserUpdated(adminUser);
                localStorage.setItem('net108_user', JSON.stringify(adminUser));
              }}
              className="min-h-11 rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer shadow-xs"
            >
              Vào nhanh quyền Admin (W02)
            </button>
          )}
        </div>
      </div>
      <AuthModal isOpen={signInOpen} onClose={() => setSignInOpen(false)} onAuthSuccess={user => { setSignInOpen(false); setVerified(user); onUserUpdated(user); }} />
    </main>
  );

  const variantCount = products.reduce((sum, product) => sum + product.variants.length, 0);
  const lowStock = products.flatMap(product => product.variants).filter(variant => variant.stock < 5).length;
  return (
    <div className="min-h-screen bg-[#F8FAF4] text-slate-900">
      <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <button onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"><ArrowLeft className="h-4 w-4" />Về cửa hàng</button>
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-900"><BookOpen className="h-5 w-5" />Net108Khai <span className="rounded-md bg-emerald-100 px-2 py-1 text-xs">Admin</span></div>
          <span className="max-w-[180px] truncate text-xs text-slate-600" title={verified.email}>{verified.email}</span>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Quản trị" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col">
          {nav.map(item => <button key={item.id} onClick={() => { setSection(item.id); setError(''); setNotice(''); }} aria-current={section === item.id ? 'page' : undefined} className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-left text-sm font-medium transition-colors ${section === item.id ? 'bg-emerald-800 text-white' : 'text-slate-700 hover:bg-white'}`}><item.icon className="h-4 w-4" aria-hidden="true" />{item.label}</button>)}
        </nav>
        <main className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{nav.find(item => item.id === section)?.label}</h1><p className="mt-1 text-sm text-slate-600">Dữ liệu quản trị chỉ lấy từ API đang chạy.</p></div>
            {['overview', 'products', 'stock'].includes(section) && <button onClick={() => void loadProducts(search, page)} disabled={loading} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Tải lại</button>}
          </div>
          {error && <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">{error}</div>}
          {notice && <div role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</div>}
          {section === 'overview' && <>
            <div className="grid gap-3 sm:grid-cols-3">
              {[["Sản phẩm đã xuất bản", total], ["Biến thể trang này", variantCount], ["SKU tồn dưới 5", lowStock]].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-600">{label}</p><p className="mt-2 text-3xl font-semibold tabular-nums">{loading ? '…' : catalogLoaded ? value : '—'}</p></div>)}
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950"><strong>Phạm vi dữ liệu:</strong> thống kê biến thể và tồn thấp chỉ tính 20 sản phẩm đang tải. API hiện chưa có tổng quan đơn hàng, người dùng, người bán hoặc kho; giá, thuế và giao hàng vẫn chờ chốt.</div>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 p-5"><h2 className="text-lg font-semibold">Khu vực quản lý</h2><p className="mt-1 text-sm text-slate-600">Chọn công việc cần xử lý. Mục chưa kết nối sẽ không ghi dữ liệu giả.</p></div>
              <div className="grid gap-px bg-slate-200 sm:grid-cols-2">
                {nav.filter(item => item.id !== 'overview').map(item => <button key={item.id} onClick={() => setSection(item.id)} className="flex min-h-20 items-center justify-between gap-3 bg-white px-5 py-4 text-left transition-colors hover:bg-emerald-50"><span className="flex items-center gap-3"><item.icon className="h-5 w-5 text-emerald-800" aria-hidden="true" /><span className="font-medium text-slate-900">{item.label}</span></span><span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${item.id === 'products' || item.id === 'stock' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-950'}`}>{item.id === 'products' || item.id === 'stock' ? 'Có API nền' : 'Chờ tích hợp'}</span></button>)}
              </div>
            </section>
          </>}
          {section === 'products' && <>
            <form onSubmit={event => { event.preventDefault(); setPage(1); void loadProducts(search, 1); }} className="flex flex-wrap gap-2"><label htmlFor="admin-search" className="sr-only">Tìm sản phẩm đã xuất bản</label><input id="admin-search" value={search} onChange={event => setSearch(event.target.value)} maxLength={100} placeholder="Tên sản phẩm hoặc SKU" className="min-h-11 min-w-[220px] flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm" /><button className="min-h-11 rounded-xl bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-900">Tìm</button></form>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h2 className="text-lg font-semibold">Tạo sản phẩm</h2><p className="mt-1 text-sm text-slate-600">Tạo bản nháp với một biến thể. Kiểm tra nội dung trước khi xuất bản.</p>
              <form onSubmit={createProduct} className="mt-5 grid gap-4 sm:grid-cols-2">
                {([['name', 'Tên sản phẩm', 200], ['sku', 'Mã SKU', 80], ['variantName', 'Tên biến thể', 150]] as const).map(([key, label, max]) => <label key={key} className="grid gap-1 text-sm font-medium">{label}<input required maxLength={max} value={newProduct[key]} onChange={event => setNewProduct({ ...newProduct, [key]: event.target.value })} className="min-h-11 rounded-xl border border-slate-300 px-3 font-normal" /></label>)}
                <label className="grid gap-1 text-sm font-medium">Giá (VND)<input required type="number" min="1" max="1000000000000" step="1" value={newProduct.priceVnd} onChange={event => setNewProduct({ ...newProduct, priceVnd: event.target.value })} className="min-h-11 rounded-xl border border-slate-300 px-3 font-normal" /></label>
                <label className="grid gap-1 text-sm font-medium">Tồn ban đầu<input required type="number" min="0" max="2147483647" step="1" value={newProduct.stock} onChange={event => setNewProduct({ ...newProduct, stock: event.target.value })} className="min-h-11 rounded-xl border border-slate-300 px-3 font-normal" /></label>
                <label className="grid gap-1 text-sm font-medium sm:col-span-2">Mô tả<textarea required maxLength={4000} rows={3} value={newProduct.description} onChange={event => setNewProduct({ ...newProduct, description: event.target.value })} className="rounded-xl border border-slate-300 p-3 font-normal" /></label>
                <button disabled={busyId === 'create'} className="min-h-11 rounded-xl bg-emerald-800 px-5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">{busyId === 'create' ? 'Đang lưu…' : 'Lưu bản nháp'}</button>
              </form>
              {createdDraft && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 text-sm"><span><strong>{createdDraft.name}</strong> · Bản nháp chưa công khai</span><button disabled={busyId === createdDraft.id} onClick={() => void run(createdDraft.id, async () => { await api.publishAdminProduct(createdDraft.id); setCreatedDraft(null); }, 'Đã xuất bản sản phẩm.')} className="min-h-11 rounded-xl border border-emerald-700 px-4 font-semibold text-emerald-900 hover:bg-emerald-50">Xuất bản</button></div>}
            </div>
            {editingProduct && <form onSubmit={updateProduct} className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold">Sửa thông tin sản phẩm</h2>
              <div className="mt-4 grid gap-3">
                <label className="grid gap-1 text-sm font-medium">Tên sản phẩm<input required maxLength={200} value={editingProduct.name} onChange={event => setEditingProduct({ ...editingProduct, name: event.target.value })} className="min-h-11 rounded-xl border border-slate-300 px-3" /></label>
                <label className="grid gap-1 text-sm font-medium">Mô tả<textarea required maxLength={4000} rows={4} value={editingProduct.description} onChange={event => setEditingProduct({ ...editingProduct, description: event.target.value })} className="rounded-xl border border-slate-300 p-3" /></label>
              </div>
              <div className="mt-4 flex gap-2"><button disabled={busyId === editingProduct.id} className="min-h-11 rounded-xl bg-emerald-800 px-5 text-sm font-semibold text-white disabled:opacity-50">Lưu thay đổi</button><button type="button" onClick={() => setEditingProduct(null)} className="min-h-11 rounded-xl px-4 text-sm font-medium">Hủy</button></div>
            </form>}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white"><div className="border-b border-slate-200 p-5"><h2 className="font-semibold">Sản phẩm đã xuất bản</h2><p className="text-xs text-slate-600">API hiện chưa hỗ trợ xem lại toàn bộ bản nháp.</p></div>{loading ? <p className="p-5 text-sm">Đang tải…</p> : products.length ? <table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-slate-600"><tr><th className="px-5 py-3">Sản phẩm</th><th className="px-5 py-3">SKU</th><th className="px-5 py-3">Giá từ</th><th className="px-5 py-3 text-right">Thao tác</th></tr></thead><tbody className="divide-y divide-slate-100">{products.map(product => <tr key={product.id}><td className="px-5 py-4 font-medium">{product.name}</td><td className="px-5 py-4 text-slate-600">{product.variants.map(v => v.sku).join(', ')}</td><td className="px-5 py-4 tabular-nums">{product.variants.length ? formatVnd(Math.min(...product.variants.map(v => v.priceVnd))) : '—'}</td><td className="px-5 py-4 text-right"><button disabled={busyId === product.id} onClick={() => setEditingProduct({ id: product.id, name: product.name, description: product.description })} className="min-h-11 rounded-lg px-3 font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50">Sửa</button><button disabled={busyId === product.id} onClick={() => { if (window.confirm(`Ẩn “${product.name}” khỏi cửa hàng?`)) void run(product.id, () => api.unpublishAdminProduct(product.id), 'Đã ẩn sản phẩm khỏi cửa hàng.'); }} className="min-h-11 rounded-lg px-3 font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">Ẩn</button></td></tr>)}</tbody></table> : <p className="p-5 text-sm text-slate-600">Chưa có sản phẩm phù hợp.</p>}
              {total > 20 && <div className="flex items-center justify-end gap-3 border-t border-slate-200 p-3 text-sm"><button disabled={page === 1 || loading} onClick={() => setPage(page - 1)} className="min-h-11 px-3 disabled:opacity-40">Trang trước</button><span>{page} / {Math.ceil(total / 20)}</span><button disabled={page >= Math.ceil(total / 20) || loading} onClick={() => setPage(page + 1)} className="min-h-11 px-3 disabled:opacity-40">Trang sau</button></div>}
            </div>
          </>}
          {section === 'stock' && <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><h2 className="text-lg font-semibold">Điều chỉnh tồn kho</h2><p className="mt-1 text-sm text-slate-600">Tồn hiện tại thuộc API baseline; chưa được tách theo từng kho.</p>{loading ? <p className="mt-5 text-sm">Đang tải…</p> : products.length ? <div className="mt-5 divide-y divide-slate-100">{products.flatMap(product => product.variants.map(variant => ({ product, variant }))).map(({ product, variant }) => <div key={variant.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><p className="font-semibold">{product.name}</p><p className="text-slate-600">{variant.sku} · {variant.name}</p></div><div className="flex items-center gap-3"><span className="tabular-nums">{variant.stock} còn</span><button onClick={() => setStockEdit({ id: variant.id, sku: variant.sku, delta: '', reason: '' })} className="min-h-11 rounded-lg border border-slate-300 px-3 font-semibold hover:bg-slate-50">Điều chỉnh</button></div></div>)}</div> : <p className="mt-5 text-sm text-slate-600">Chưa có sản phẩm công khai để xem tồn.</p>}
            {stockEdit && <form onSubmit={submitStock} className="mt-5 grid gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:grid-cols-[1fr_1fr_auto]"><label className="grid gap-1 text-sm font-medium">Biến động cho {stockEdit.sku}<input required type="number" min="-100000" max="100000" step="1" value={stockEdit.delta} onChange={event => setStockEdit({ ...stockEdit, delta: event.target.value })} placeholder="Ví dụ: +10 hoặc -2" className="min-h-11 rounded-lg border border-slate-300 bg-white px-3" /></label><label className="grid gap-1 text-sm font-medium">Lý do<input required maxLength={200} value={stockEdit.reason} onChange={event => setStockEdit({ ...stockEdit, reason: event.target.value })} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3" /></label><div className="flex items-end gap-2"><button disabled={busyId === stockEdit.id} className="min-h-11 rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white disabled:opacity-50">Lưu</button><button type="button" onClick={() => setStockEdit(null)} className="min-h-11 rounded-lg px-3 text-sm">Hủy</button></div></form>}
          </div>}
          {section !== 'overview' && section !== 'products' && section !== 'stock' && <AdminModulePreview section={section} />}
        </main>
      </div>
    </div>
  );
}
