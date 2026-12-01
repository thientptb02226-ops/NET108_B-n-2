import { createElement, useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Rotate3D, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { HandLandmarker, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Product } from '../../types';
import { newGestureState, readGesture } from './cameraGestures';

interface Props {
  product: Product;
  relatedProducts: Product[];
  onClose: () => void;
}

const WASM = '/assets/vision';
const DEMO_PENS = [
  { name: 'Bút mẫu xanh lá', src: '/assets/models/camera-demo-pen-green.glb' },
  { name: 'Bút mẫu xanh lam', src: '/assets/models/camera-demo-pen-blue.glb' },
];

type GarmentPosition = { left: number; top: number; width: number; height: number; angle: number };

export function Camera3DExperience({ product, relatedProducts, onClose }: Props) {
  const isFashion = product.category === 'fashion';
  const modelUrl = product.model3dUrl && /^\/assets\/models\/[A-Za-z0-9_-]+\.glb$/i.test(product.model3dUrl)
    ? product.model3dUrl : null;
  const video = useRef<HTMLVideoElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const stage = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const detector = useRef<HandLandmarker | PoseLandmarker | null>(null);
  const raf = useRef(0);
  const disposed = useRef(false);
  const orbit = useRef(0);
  const zoom = useRef(105);
  const gesture = useRef(newGestureState());
  const lastFrame = useRef(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const [position, setPosition] = useState<GarmentPosition | null>(null);
  const [index, setIndex] = useState(0);
  const [modelReady, setModelReady] = useState(false);

  const models = isFashion
    ? [{ name: modelUrl ? product.name : 'Áo 3D minh họa', src: modelUrl || '/assets/models/demo-shirt.glb' }]
    : modelUrl
      ? [{ name: product.name, src: modelUrl }, ...relatedProducts
          .filter((item) => item.id !== product.id && item.model3dUrl && /^\/assets\/models\/[A-Za-z0-9_-]+\.glb$/i.test(item.model3dUrl))
          .map((item) => ({ name: item.name, src: item.model3dUrl! }))]
      : DEMO_PENS;

  useEffect(() => {
    void import('@google/model-viewer')
      .then(() => { if (!disposed.current) setModelReady(true); })
      .catch(() => { if (!disposed.current) setMessage('Không tải được trình xem 3D. Hãy tải lại trang.'); });
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => {
      disposed.current = true;
      window.removeEventListener('keydown', onKey);
      cancelAnimationFrame(raf.current);
      stream.current?.getTracks().forEach((track) => track.stop());
      detector.current?.close();
    };
  }, []);

  const changeModel = (step: number) => {
    setIndex((current) => (current + step + models.length) % models.length);
    setMessage(step > 0 ? 'Đã chuyển mẫu tiếp theo.' : 'Đã chuyển mẫu trước.');
  };

  const changeZoom = (delta: number) => {
    zoom.current = Math.max(65, Math.min(180, zoom.current + delta));
    viewer.current?.setAttribute('camera-orbit', `${orbit.current}deg 90deg ${zoom.current}%`);
    setMessage(delta < 0 ? 'Đã phóng to.' : 'Đã thu nhỏ.');
  };

  const rotate = () => {
    orbit.current += 360;
    viewer.current?.setAttribute('camera-orbit', `${orbit.current}deg 90deg ${zoom.current}%`);
    setMessage('Đang xoay mẫu 360°.');
  };

  const processFrame = (now: number) => {
    const source = video.current;
    if (!source || !detector.current || disposed.current) return;
    if (source.readyState >= 2 && now - lastFrame.current > 65) {
      lastFrame.current = now;
      if (isFashion) {
        const result = (detector.current as PoseLandmarker).detectForVideo(source, now);
        const pose = result.landmarks[0];
        const left = pose?.[11];
        const right = pose?.[12];
        const leftHip = pose?.[23];
        const rightHip = pose?.[24];
        if (left && right && leftHip && rightHip && [left, right, leftHip, rightHip].every((point) => (point.visibility ?? 1) > 0.55)) {
          const box = stage.current?.getBoundingClientRect();
          if (box) {
            const scale = Math.max(box.width / source.videoWidth, box.height / source.videoHeight);
            const xOffset = (source.videoWidth * scale - box.width) / 2;
            const yOffset = (source.videoHeight * scale - box.height) / 2;
            const x = (value: number) => box.width - (value * source.videoWidth * scale - xOffset);
            const y = (value: number) => value * source.videoHeight * scale - yOffset;
            const centerX = (x(left.x) + x(right.x)) / 2;
            const shoulderY = (y(left.y) + y(right.y)) / 2;
            const hipY = (y(leftHip.y) + y(rightHip.y)) / 2;
            const shoulderWidth = Math.abs(x(left.x) - x(right.x));
            setPosition({
              left: centerX,
              top: shoulderY + (hipY - shoulderY) * 0.43,
              width: Math.max(130, shoulderWidth * 1.8),
              height: Math.max(170, Math.abs(hipY - shoulderY) * 1.65),
              angle: Math.atan2(y(left.y) - y(right.y), x(left.x) - x(right.x)) * 180 / Math.PI,
            });
            setVisible(true);
          }
        } else {
          setVisible(false);
        }
      } else {
        const result = (detector.current as HandLandmarker).detectForVideo(source, now);
        const hand = result.landmarks[0];
        setVisible(Boolean(hand));
        if (hand) {
          const action = readGesture(hand.map((point) => ({ x: 1 - point.x, y: point.y })), gesture.current, now);
          if (action === 'zoom-in') changeZoom(-20);
          if (action === 'zoom-out') changeZoom(20);
          if (action === 'next') changeModel(1);
          if (action === 'rotate') rotate();
        } else {
          gesture.current = newGestureState();
        }
      }
    }
    raf.current = requestAnimationFrame(processFrame);
  };

  const startCamera = async () => {
    setStatus('loading');
    setMessage('Đang mở camera và tải nhận diện…');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera chỉ mở được trên localhost hoặc kết nối HTTPS.');
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
      if (disposed.current) { media.getTracks().forEach((track) => track.stop()); return; }
      stream.current = media;
      if (!video.current) throw new Error('Không tìm thấy khung hình camera.');
      video.current.srcObject = media;
      await video.current.play();
      const { FilesetResolver, HandLandmarker, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const vision = await FilesetResolver.forVisionTasks(WASM);
      detector.current = isFashion
        ? await PoseLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: `${WASM}/pose_landmarker_lite.task` }, runningMode: 'VIDEO', numPoses: 1 })
        : await HandLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: `${WASM}/hand_landmarker.task` }, runningMode: 'VIDEO', numHands: 1 });
      if (disposed.current) { detector.current.close(); return; }
      setStatus('ready');
      setMessage(isFashion ? 'Đứng cách camera một khoảng để thấy vai và hông.' : 'Đưa một bàn tay vào khung hình để điều khiển mẫu.');
      raf.current = requestAnimationFrame(processFrame);
    } catch (error) {
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = null;
      setStatus('error');
      setMessage(error instanceof DOMException && error.name === 'NotAllowedError'
        ? 'Bạn chưa cấp quyền camera. Hãy cho phép trong trình duyệt rồi thử lại.'
        : error instanceof DOMException && error.name === 'NotFoundError'
          ? 'Không tìm thấy camera trên thiết bị.'
          : error instanceof Error ? error.message : 'Không mở được camera. Kiểm tra quyền truy cập rồi thử lại.');
    }
  };

  return (
    <div className="fixed inset-0 z-[110] grid place-items-center bg-black/75 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-label={isFashion ? 'Thử áo 3D qua camera' : 'Điều khiển sản phẩm 3D bằng tay'} className="w-full max-w-5xl overflow-hidden rounded-3xl border border-emerald-800/30 bg-[#f8f5ee] text-[#163427] shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-[#d9e1d5] px-4 py-3 sm:px-6">
          <div><h2 className="font-serif text-xl font-bold">{isFashion ? 'Thử áo 3D qua camera' : 'Điều khiển mẫu 3D bằng tay'}</h2><p className="text-sm text-[#496454]">{isFashion ? 'Mẫu 3D bám theo vai và thân khi bạn di chuyển.' : 'Nắm, mở, vuốt và xoay ngón tay để khám phá mẫu.'}</p></div>
          <button type="button" onClick={onClose} aria-label="Đóng camera" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#c8d4c9] hover:bg-[#e7eee5]"><X size={20} /></button>
        </header>
        <div className="grid md:grid-cols-[minmax(0,1fr)_240px]">
          <div ref={stage} className="relative aspect-[4/3] min-h-[360px] overflow-hidden bg-[#172b22] sm:aspect-[16/10]">
            <video ref={video} muted playsInline autoPlay className={`absolute inset-0 h-full w-full object-cover scale-x-[-1] ${status === 'ready' ? '' : 'hidden'}`} />
            {modelReady && (status !== 'ready' || !isFashion || (visible && position)) && createElement('model-viewer', {
              key: models[index].src,
              ref: viewer,
              src: models[index].src,
              alt: models[index].name,
              'camera-controls': isFashion ? undefined : '',
              'camera-orbit': `${orbit.current}deg 90deg ${zoom.current}%`,
              'interaction-prompt': 'none',
              'shadow-intensity': '0',
              style: isFashion && status === 'ready' && position
                ? { position: 'absolute', left: position.left, top: position.top, width: position.width, height: position.height, transform: `translate(-50%, -50%) rotate(${position.angle}deg)`, pointerEvents: 'none' }
                : { position: 'absolute', inset: 0, width: '100%', height: '100%', background: 'transparent' },
            })}
            {status !== 'ready' && <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/90 to-transparent p-6 text-center text-white"><div className="pointer-events-auto"><Camera className="mx-auto mb-2 h-8 w-8" /><p className="mb-3 text-sm">Camera chỉ bật sau khi bạn nhấn nút. Hình ảnh được xử lý trên thiết bị.</p><button type="button" disabled={status === 'loading'} onClick={startCamera} className="min-h-11 rounded-xl bg-[#d8ad63] px-5 font-semibold text-[#143628] disabled:opacity-60">{status === 'loading' ? 'Đang tải…' : 'Bật camera'}</button></div></div>}
            {status === 'ready' && !visible && <p className="absolute bottom-3 left-3 rounded-lg bg-black/65 px-3 py-2 text-sm text-white">{isFashion ? 'Đưa vai và hông vào khung hình' : 'Đưa bàn tay vào khung hình'}</p>}
          </div>
          <aside className="flex flex-col gap-4 p-4 sm:p-5">
            <div><p className="text-xs font-semibold uppercase tracking-wider text-[#68816e]">Đang xem</p><p className="mt-1 font-serif text-lg font-bold">{models[index].name}</p><p className="mt-1 text-xs text-[#607367]">{modelUrl ? 'Mô hình gắn với sản phẩm' : 'Mô hình minh họa; không đại diện cho sản phẩm đang bán'}</p></div>
            {isFashion ? <p className="rounded-xl bg-[#e8eee4] p-3 text-sm leading-relaxed">Áo mẫu là vật thể 3D bám theo vai và thân. Chưa có mẫu áo được rig theo cơ thể, nên độ vừa, độ rủ vải và che khuất bởi tay chưa chính xác.</p>
              : <><div className="space-y-1 text-sm"><p>✊ → 🖐️ Phóng to</p><p>🖐️ → ✊ Thu nhỏ</p><p>☝️ Vuốt phải sang trái: mẫu kế</p><p>☝️ Vẽ một vòng: xoay 360°</p></div><div className="grid grid-cols-4 gap-2"><button type="button" aria-label="Mẫu trước" onClick={() => changeModel(-1)} className="grid h-11 place-items-center rounded-lg border border-[#c9d6ca]"><ChevronLeft size={18} /></button><button type="button" aria-label="Thu nhỏ" onClick={() => changeZoom(20)} className="grid h-11 place-items-center rounded-lg border border-[#c9d6ca]"><ZoomOut size={18} /></button><button type="button" aria-label="Phóng to" onClick={() => changeZoom(-20)} className="grid h-11 place-items-center rounded-lg border border-[#c9d6ca]"><ZoomIn size={18} /></button><button type="button" aria-label="Mẫu tiếp theo" onClick={() => changeModel(1)} className="grid h-11 place-items-center rounded-lg border border-[#c9d6ca]"><ChevronRight size={18} /></button></div><button type="button" onClick={rotate} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#154c34] text-sm font-semibold text-white"><Rotate3D size={18} /> Xoay 360°</button></>}
            <p role="status" className="mt-auto text-sm text-[#345746]">{message || 'Camera đang tắt.'}</p>
          </aside>
        </div>
      </section>
    </div>
  );
}
