import { useEffect, useRef, useState } from 'react';
import { api } from '../../api';
import { ProductModelViewer } from '../catalog/ProductModelViewer';

interface Props {
  imageUrl: string;
  model3dUrl: string;
  onImageChange: (url: string) => void;
  onModelChange: (url: string) => void;
  onBusyChange: (busy: boolean) => void;
}

export function ProductMediaFields({ imageUrl, model3dUrl, onImageChange, onModelChange, onBusyChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => { controller.current?.abort(); onBusyChange(false); }, [onBusyChange]);

  async function upload(file: File | undefined, kind: 'image' | 'model') {
    if (!file) return;
    setError(''); setNotice('');
    const allowed = kind === 'model' ? /\.glb$/i : /\.(png|jpe?g|webp)$/i;
    if (!allowed.test(file.name) || file.size > (kind === 'model' ? 20 : 5) * 1024 * 1024 || !file.size) {
      setError(kind === 'model' ? 'Chọn model .glb tối đa 20 MB.' : 'Chọn ảnh PNG, JPG hoặc WebP tối đa 5 MB.');
      return;
    }
    const request = new AbortController(); controller.current = request;
    setBusy(true); onBusyChange(true);
    try {
      const result = await api.uploadProductAsset(file, request.signal);
      if (request.signal.aborted) return;
      if (result.kind !== kind) throw new Error('Định dạng file không khớp với trường đã chọn.');
      (kind === 'image' ? onImageChange : onModelChange)(result.url);
      setNotice('Đã tải file. Bấm Lưu thay đổi hoặc Tạo sản phẩm để gắn file vào sản phẩm.');
    } catch (cause) {
      if (!request.signal.aborted) setError(cause instanceof Error ? cause.message : 'Không tải được file. Bạn thử lại nhé.');
    } finally {
      if (!request.signal.aborted) { setBusy(false); onBusyChange(false); }
    }
  }

  return <fieldset disabled={busy} className="grid gap-4 rounded-xl border border-[#d4ddd0] p-4 sm:grid-cols-2">
    <legend className="px-1 text-sm font-semibold text-[#14291d]">Ảnh và mô hình 3D</legend>
    <div className="grid content-start gap-2">
      <label className="grid gap-1 text-xs font-semibold">Tải ảnh sản phẩm (PNG, JPG, WebP · tối đa 5 MB)
        <input type="file" accept=".png,.jpg,.jpeg,.webp" className="min-h-11 w-full rounded-lg border border-[#d4ddd0] p-2 text-xs" onChange={event => { void upload(event.target.files?.[0], 'image'); event.target.value = ''; }} />
      </label>
      <label className="grid gap-1 text-xs font-semibold">Đường dẫn ảnh
        <input type="text" value={imageUrl} onChange={event => onImageChange(event.target.value)} className="min-h-11 rounded-lg border border-[#d4ddd0] px-3 font-normal" />
      </label>
      {imageUrl && <img src={imageUrl} alt="Xem trước ảnh sản phẩm" className="h-40 w-full rounded-lg bg-[#f5f7f2] object-contain" />}
      {imageUrl && <button type="button" className="min-h-11 text-left text-xs text-rose-700 underline" onClick={() => onImageChange('')}>Bỏ ảnh khỏi sản phẩm</button>}
    </div>
    <div className="grid content-start gap-2">
      <label className="grid gap-1 text-xs font-semibold">Tải model 3D (GLB · tối đa 20 MB)
        <input type="file" accept=".glb" className="min-h-11 w-full rounded-lg border border-[#d4ddd0] p-2 text-xs" onChange={event => { void upload(event.target.files?.[0], 'model'); event.target.value = ''; }} />
      </label>
      <label className="grid gap-1 text-xs font-semibold">Đường dẫn model 3D
        <input type="text" value={model3dUrl} onChange={event => onModelChange(event.target.value)} className="min-h-11 rounded-lg border border-[#d4ddd0] px-3 font-normal" />
      </label>
      {model3dUrl && <div className="relative min-h-80 rounded-lg bg-[#f5f7f2]"><ProductModelViewer src={model3dUrl} name="sản phẩm đang chỉnh sửa" /></div>}
      {model3dUrl && <button type="button" className="min-h-11 text-left text-xs text-rose-700 underline" onClick={() => onModelChange('')}>Bỏ model khỏi sản phẩm</button>}
    </div>
    {busy && <p role="status" className="text-sm sm:col-span-2">Đang tải file lên…</p>}
    {error && <p role="alert" className="text-sm text-rose-800 sm:col-span-2">{error}</p>}
    {notice && <p role="status" className="text-sm text-emerald-800 sm:col-span-2">{notice}</p>}
  </fieldset>;
}
