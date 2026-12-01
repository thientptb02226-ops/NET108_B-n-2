import React, { createElement, useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera,
  CameraOff,
  Download,
  FlipHorizontal2,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Check,
  AlertCircle,
  Box,
  Rotate3D,
} from 'lucide-react';
import type { Product } from '../../types';
import { formatVnd } from '../../api';

interface GarmentOption {
  id: string;
  name: string;
  imageUrl: string;
  priceVnd: number;
  /** RGB [0..1] PBR base color applied to the 3D shirt mesh */
  colorRgba: [number, number, number, number];
  swatchHex: string;
}

const DEFAULT_GARMENTS: GarmentOption[] = [
  {
    id: 'mimosa-01',
    name: 'Áo Blouse Lụa Kem Mimosa',
    imageUrl: '/assets/fashion/mimosa-01-blouse.jpg',
    priceVnd: 590000,
    colorRgba: [0.95, 0.91, 0.82, 1],
    swatchHex: '#F2E8D1',
  },
  {
    id: 'mimosa-02',
    name: 'Áo Khoác Blazer Linen Be',
    imageUrl: '/assets/fashion/mimosa-02-blazer.jpg',
    priceVnd: 1150000,
    colorRgba: [0.47, 0.34, 0.25, 1],
    swatchHex: '#785740',
  },
  {
    id: 'mimosa-03',
    name: 'Đầm Midi Hoa Nhí Vintage',
    imageUrl: '/assets/fashion/mimosa-03-dress.jpg',
    priceVnd: 890000,
    colorRgba: [0.88, 0.72, 0.68, 1],
    swatchHex: '#E0B8AD',
  },
  {
    id: 'mimosa-04',
    name: 'Quần Tây Ống Suông Kem',
    imageUrl: '/assets/fashion/mimosa-04-trousers.jpg',
    priceVnd: 650000,
    colorRgba: [0.36, 0.26, 0.2, 1],
    swatchHex: '#5C4233',
  },
  {
    id: 'mimosa-05',
    name: 'Áo Len Cardigan Dệt Kim',
    imageUrl: '/assets/fashion/mimosa-05-cardigan.jpg',
    priceVnd: 680000,
    colorRgba: [0.89, 0.71, 0.28, 1],
    swatchHex: '#E3B547',
  },
  {
    id: 'mimosa-06',
    name: 'Sơ Mi Cổ Đức Xanh Sage',
    imageUrl: '/assets/fashion/mimosa-06-shirt.jpg',
    priceVnd: 540000,
    colorRgba: [0.56, 0.67, 0.58, 1],
    swatchHex: '#8FAB94',
  },
];

interface LiveCameraTryOnProps {
  product: Product | null;
}

export const LiveCameraTryOn: React.FC<LiveCameraTryOnProps> = ({ product }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const viewerWrapRef = useRef<HTMLDivElement | null>(null);
  const modelViewerRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const poseLandmarkerRef = useRef<any>(null);

  // Smooth 3D pose state (EMA)
  const smoothPoseRef = useRef({
    cx: 0.5,
    cy: 0.56,
    w: 0.44,
    h: 0.54,
    rollDeg: 0,
    yawDeg: 0,
    detected: false,
  });

  const garments: GarmentOption[] = React.useMemo(() => {
    const list = [...DEFAULT_GARMENTS];
    if (product && product.imageUrl && !list.some((g) => g.id === product.id)) {
      list.unshift({
        id: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
        priceVnd: product.variants?.[0]?.priceVnd ?? 590000,
        colorRgba: [0.95, 0.91, 0.82, 1],
        swatchHex: '#F2E8D1',
      });
    }
    return list;
  }, [product]);

  const [selectedGarment, setSelectedGarment] = useState<GarmentOption>(
    () => garments.find((g) => g.id === product?.id) || garments[0]
  );
  const [modelReady, setModelReady] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'loading' | 'active' | 'paused' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [aiStatus, setAiStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [poseDetected, setPoseDetected] = useState(false);

  // User adjustable controls
  const [autoTrack, setAutoTrack] = useState(true);
  const [mirror, setMirror] = useState(true);
  const [scaleFactor, setScaleFactor] = useState(1.15);
  const [offsetY, setOffsetY] = useState(0);
  const [manualYaw, setManualYaw] = useState(0);
  const [snapshotNotice, setSnapshotNotice] = useState(false);

  const controlsRef = useRef({ autoTrack, mirror, scaleFactor, offsetY, manualYaw });
  useEffect(() => {
    controlsRef.current = { autoTrack, mirror, scaleFactor, offsetY, manualYaw };
  }, [autoTrack, mirror, scaleFactor, offsetY, manualYaw]);

  // Load @google/model-viewer web component
  useEffect(() => {
    let cancelled = false;
    void import('@google/model-viewer')
      .then(() => {
        if (!cancelled) setModelReady(true);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply PBR fabric color of the selected garment to the 3D blouse model
  // while keeping buttons/cuffs subtly darker so garment details stay crisp
  const applyGarmentColor = useCallback((garment: GarmentOption) => {
    const mv = modelViewerRef.current;
    if (!mv?.model?.materials) return;
    try {
      const [r, g, b, a] = garment.colorRgba;
      for (const mat of mv.model.materials) {
        const name = String(mat?.name || '').toLowerCase();
        const isTrim = name.includes('button') || name.includes('cuff') || name.includes('collar stand');
        const factor = isTrim ? 0.86 : 1.0;
        mat?.pbrMetallicRoughness?.setBaseColorFactor?.([r * factor, g * factor, b * factor, a]);
        mat?.pbrMetallicRoughness?.setRoughnessFactor?.(0.88);
        mat?.pbrMetallicRoughness?.setMetallicFactor?.(0.02);
      }
    } catch {
      // ignore if material doesn't expose PBR
    }
  }, []);

  useEffect(() => {
    applyGarmentColor(selectedGarment);
  }, [selectedGarment, applyGarmentColor]);

  // Attach model-viewer 'load' event to tint on initial GLB load
  useEffect(() => {
    const mv = modelViewerRef.current;
    if (!mv) return;
    const onLoad = () => applyGarmentColor(selectedGarment);
    mv.addEventListener('load', onLoad);
    return () => mv.removeEventListener('load', onLoad);
  }, [modelReady, selectedGarment, applyGarmentColor]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraStatus('loading');
    setErrorMessage('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('error');
      setErrorMessage('Trình duyệt không hỗ trợ mở Camera (cần chạy trên localhost hoặc HTTPS).');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      setCameraStatus('active');
    } catch (err: any) {
      setCameraStatus('error');
      if (err?.name === 'NotAllowedError') {
        setErrorMessage('Bạn chưa cấp quyền Camera. Hãy bấm biểu tượng ổ khóa trên thanh địa chỉ trình duyệt để cho phép Camera rồi bấm Thử lại.');
      } else if (err?.name === 'NotFoundError') {
        setErrorMessage('Không tìm thấy Webcam trên thiết bị này.');
      } else {
        setErrorMessage(`Không thể mở Camera: ${err?.message || 'Lỗi không xác định'}`);
      }
    }
  }, [stopCamera]);

  // Initialize MediaPipe PoseLandmarker
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const vision = await import('@mediapipe/tasks-vision');
        const fileset = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
        );
        const landmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
        if (!cancelled) {
          poseLandmarkerRef.current = landmarker;
          setAiStatus('ready');
        }
      } catch {
        if (!cancelled) {
          setAiStatus('fallback');
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        poseLandmarkerRef.current?.close?.();
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  // Real-time 3D Pose → <model-viewer> positioning & 3D yaw orbit loop
  useEffect(() => {
    if (cameraStatus !== 'active') return;
    let lastVideoTime = -1;
    let frameCount = 0;

    const tick = () => {
      const video = videoRef.current;
      const stage = stageRef.current;
      const wrap = viewerWrapRef.current;
      const mv = modelViewerRef.current;

      if (!video || !stage || !wrap || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const { autoTrack: track, mirror: isMirrored, scaleFactor: scale, offsetY: oy, manualYaw: mYaw } =
        controlsRef.current;

      frameCount++;
      if (track && poseLandmarkerRef.current && video.currentTime !== lastVideoTime && frameCount % 2 === 0) {
        lastVideoTime = video.currentTime;
        try {
          const result = poseLandmarkerRef.current.detectForVideo(video, performance.now());
          const lm = result?.landmarks?.[0];
          if (lm && lm[11] && lm[12]) {
            const ls = lm[11];
            const rs = lm[12];
            const lh = lm[23];
            const rh = lm[24];

            const sx1 = isMirrored ? 1 - ls.x : ls.x;
            const sx2 = isMirrored ? 1 - rs.x : rs.x;
            const sy1 = ls.y;
            const sy2 = rs.y;

            const shoulderCenterX = (sx1 + sx2) / 2;
            const shoulderCenterY = (sy1 + sy2) / 2;
            const shoulderDist = Math.hypot(sx2 - sx1, sy2 - sy1);

            let torsoH = shoulderDist * 1.45;
            if (lh && rh && lh.visibility > 0.3 && rh.visibility > 0.3) {
              const hipY = (lh.y + rh.y) / 2;
              const measured = Math.abs(hipY - shoulderCenterY);
              if (measured > shoulderDist * 0.65) {
                torsoH = measured * 1.35;
              }
            }

            // 2D roll tilt
            let rollRad = Math.atan2(sy1 - sy2, sx1 - sx2);
            if (rollRad > Math.PI / 2) rollRad -= Math.PI;
            if (rollRad < -Math.PI / 2) rollRad += Math.PI;
            const rollDeg = (rollRad * 180) / Math.PI;

            // 3D yaw angle from shoulder z-depth difference
            const dz = (ls.z - rs.z) * (isMirrored ? -1 : 1);
            const rawYaw = Math.max(-45, Math.min(45, dz * 110));

            const s = smoothPoseRef.current;
            const lerp = 0.25;
            s.cx += (shoulderCenterX - s.cx) * lerp;
            s.cy += (shoulderCenterY + torsoH * 0.48 - s.cy) * lerp;
            s.w += (shoulderDist * 1.85 - s.w) * lerp;
            s.h += (torsoH * 1.35 - s.h) * lerp;
            s.rollDeg += (rollDeg - s.rollDeg) * lerp;
            s.yawDeg += (rawYaw - s.yawDeg) * lerp;

            if (!s.detected) {
              s.detected = true;
              setPoseDetected(true);
            }
          } else if (smoothPoseRef.current.detected) {
            smoothPoseRef.current.detected = false;
            setPoseDetected(false);
          }
        } catch {
          // ignore transient detection error
        }
      }

      // Apply transform to 3D model-viewer wrapper
      const rect = stage.getBoundingClientRect();
      const s = smoothPoseRef.current;
      const useTracked = track && s.detected;
      const cxPx = (useTracked ? s.cx : 0.5) * rect.width;
      const cyPx = (useTracked ? s.cy : 0.58) * rect.height + oy * 2;
      const wPx = Math.max(160, (useTracked ? s.w : 0.46) * rect.width * scale);
      const hPx = Math.max(200, wPx * 1.22);
      const roll = useTracked ? s.rollDeg : 0;
      const totalYaw = (useTracked ? s.yawDeg : 0) + mYaw;

      wrap.style.left = `${cxPx}px`;
      wrap.style.top = `${cyPx}px`;
      wrap.style.width = `${wPx}px`;
      wrap.style.height = `${hPx}px`;
      wrap.style.transform = `translate(-50%, -50%) rotate(${roll.toFixed(1)}deg)`;

      if (mv) {
        mv.setAttribute('camera-orbit', `${totalYaw.toFixed(1)}deg 86deg 105%`);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [cameraStatus]);

  const handleSnapshot = async () => {
    const video = videoRef.current;
    const stage = stageRef.current;
    const wrap = viewerWrapRef.current;
    const mv = modelViewerRef.current;
    if (!video || !stage) return;

    const out = document.createElement('canvas');
    out.width = video.videoWidth || 1280;
    out.height = video.videoHeight || 720;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    // 1. Draw webcam video
    ctx.save();
    if (mirror) {
      ctx.translate(out.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, out.width, out.height);
    ctx.restore();

    // 2. Composite 3D model-viewer snapshot on top
    if (mv && wrap && typeof mv.toDataURL === 'function') {
      try {
        const mvDataUrl = mv.toDataURL('image/png');
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            const stageRect = stage.getBoundingClientRect();
            const wrapRect = wrap.getBoundingClientRect();
            const scaleX = out.width / Math.max(1, stageRect.width);
            const scaleY = out.height / Math.max(1, stageRect.height);
            const dx = (wrapRect.left - stageRect.left) * scaleX;
            const dy = (wrapRect.top - stageRect.top) * scaleY;
            const dw = wrapRect.width * scaleX;
            const dh = wrapRect.height * scaleY;
            ctx.drawImage(img, dx, dy, dw, dh);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = mvDataUrl;
        });
      } catch {
        // ignore if WebGL canvas read fails
      }
    }

    const link = document.createElement('a');
    link.download = `net108khai-3d-tryon-${selectedGarment.id}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
    setSnapshotNotice(true);
    setTimeout(() => setSnapshotNotice(false), 2200);
  };

  return (
    <div className="live-ar-tryon-modal flex flex-col lg:flex-row w-full h-full bg-[#0C1C14] text-white overflow-hidden">
      {/* Left: Live Webcam + 3D GLB Shirt Stage */}
      <div
        ref={stageRef}
        className="relative flex-1 flex flex-col items-center justify-center bg-[#07120C] overflow-hidden min-h-[380px]"
      >
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover ${cameraStatus === 'active' ? 'block' : 'hidden'} ${
            mirror ? '-scale-x-100' : ''
          }`}
        />

        {/* Real 3D GLB Garment Overlay tracked to shoulders */}
        {cameraStatus === 'active' && modelReady && (
          <div
            ref={viewerWrapRef}
            className="pointer-events-none absolute z-10"
            style={{
              left: '50%',
              top: '58%',
              width: '320px',
              height: '390px',
              transform: 'translate(-50%, -50%)',
            }}
          >
            {createElement('model-viewer', {
              ref: modelViewerRef,
              src: '/assets/models/cream_blouse.glb',
              alt: selectedGarment.name,
              'camera-orbit': '0deg 85deg 105%',
              'shadow-intensity': '0.8',
              exposure: '1.1',
              'interaction-prompt': 'none',
              style: {
                width: '100%',
                height: '100%',
                backgroundColor: 'transparent',
                pointerEvents: 'none',
              },
            })}
          </div>
        )}

        {/* Top-left AI Status Pills */}
        {cameraStatus === 'active' && (
          <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2 z-20">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 px-3 py-1.5 text-xs font-semibold text-white">
              <Box className="w-3.5 h-3.5 text-emerald-400" />
              Model Áo 3D (.GLB)
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full backdrop-blur-md border px-3 py-1.5 text-xs font-semibold ${
                poseDetected && autoTrack
                  ? 'bg-[#072617]/85 border-emerald-400/45 text-emerald-300'
                  : 'bg-black/70 border-white/15 text-amber-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {!autoTrack
                ? 'Chế độ căn tay'
                : aiStatus === 'loading'
                ? 'Đang tải AI bám vai 3D...'
                : poseDetected
                ? 'AI đã khóa khung vai 3D'
                : 'Đứng trước camera để AI bám vai'}
            </span>
          </div>
        )}

        {/* Bottom Floating Capture Bar */}
        {cameraStatus === 'active' && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2.5 rounded-2xl bg-black/70 backdrop-blur-md border border-white/15 px-3.5 py-2 z-20 shadow-xl">
            <button
              type="button"
              onClick={handleSnapshot}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#071A10] px-4 py-2 text-xs font-extrabold transition-colors cursor-pointer"
            >
              {snapshotNotice ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Đã lưu ảnh 3D!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Chụp ảnh thử đồ</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMirror((m) => !m)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                mirror
                  ? 'bg-white/20 border-white/30 text-white'
                  : 'bg-white/5 border-white/15 text-white/75 hover:bg-white/15'
              }`}
              title="Lật gương"
            >
              <FlipHorizontal2 className="w-4 h-4" />
              <span className="hidden sm:inline">Lật gương</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setCameraStatus('paused');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 text-rose-200 px-3 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <CameraOff className="w-4 h-4" />
              <span className="hidden sm:inline">Tắt cam</span>
            </button>
          </div>
        )}

        {/* Loading State */}
        {cameraStatus === 'loading' && (
          <div className="flex flex-col items-center gap-3 text-center px-6">
            <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
            <p className="text-sm font-bold text-white">Đang mở Camera & tải Model Áo 3D...</p>
            <p className="text-xs text-white/70 max-w-sm">
              Vui lòng bấm <strong>Cho phép (Allow)</strong> nếu trình duyệt hỏi quyền truy cập Webcam.
            </p>
          </div>
        )}

        {/* Paused State */}
        {cameraStatus === 'paused' && (
          <div className="flex flex-col items-center gap-4 text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
              <CameraOff className="w-8 h-8 text-white/70" />
            </div>
            <div>
              <p className="text-base font-bold text-white">Camera đã tạm tắt</p>
              <p className="text-xs text-white/65 mt-1">Bật lại để tiếp tục khoác áo 3D trực tiếp.</p>
            </div>
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#071A10] px-5 py-2.5 text-xs font-extrabold cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Bật lại Camera
            </button>
          </div>
        )}

        {/* Error State */}
        {cameraStatus === 'error' && (
          <div className="flex flex-col items-center gap-4 text-center px-6 max-w-md">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center">
              <AlertCircle className="w-7 h-7 text-rose-300" />
            </div>
            <div>
              <p className="text-base font-bold text-white">Không thể mở Camera</p>
              <p className="text-xs text-white/75 mt-1.5 leading-relaxed">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 rounded-xl bg-white text-[#0A3824] hover:bg-emerald-50 px-5 py-2.5 text-xs font-extrabold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Thử mở lại Camera
            </button>
          </div>
        )}
      </div>

      {/* Right: 3D Garment Color Picker & AR Fine-Tuning Sidebar */}
      <aside className="w-full lg:w-[340px] border-t lg:border-t-0 lg:border-l border-white/15 bg-[#10261B] p-4 flex flex-col gap-4 overflow-y-auto shrink-0">
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5" />
              Chọn màu & mẫu áo 3D
            </h3>
            <span className="text-[11px] text-white/60">{garments.length} mẫu</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {garments.map((item) => {
              const active = selectedGarment.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedGarment(item)}
                  className={`group rounded-xl overflow-hidden border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-emerald-400 ring-2 ring-emerald-400/40 bg-emerald-950/60'
                      : 'border-white/10 bg-white/5 hover:border-white/30'
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-white">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <span
                      className="absolute bottom-1 right-1 w-4 h-4 rounded-full border border-black/30 shadow-xs"
                      style={{ backgroundColor: item.swatchHex }}
                      title="Màu chất liệu 3D"
                    />
                  </div>
                  <div className="p-1.5">
                    <p className="text-[10px] font-bold text-white truncate">{item.name}</p>
                    <p className="text-[10px] font-semibold text-emerald-300">{formatVnd(item.priceVnd)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fine-Tuning Controls */}
        <div className="rounded-2xl bg-black/25 border border-white/10 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-300" />
              Tinh chỉnh áo 3D
            </span>
            <button
              type="button"
              onClick={() => {
                setScaleFactor(1.15);
                setOffsetY(0);
                setManualYaw(0);
              }}
              className="text-[11px] text-emerald-300 hover:underline cursor-pointer"
            >
              Mặc định
            </button>
          </div>

          <label className="flex items-center justify-between text-xs text-white/85 cursor-pointer">
            <span>AI tự động bám & xoay vai 3D</span>
            <input
              type="checkbox"
              checked={autoTrack}
              onChange={(e) => setAutoTrack(e.target.checked)}
              className="accent-emerald-400 w-4 h-4 cursor-pointer"
            />
          </label>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-white/75">
              <span>Kích thước áo 3D</span>
              <span>{Math.round(scaleFactor * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.9}
              step={0.02}
              value={scaleFactor}
              onChange={(e) => setScaleFactor(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-white/75">
              <span>Dịch chuyển lên / xuống</span>
              <span>{offsetY > 0 ? `+${offsetY}` : offsetY}</span>
            </div>
            <input
              type="range"
              min={-80}
              max={80}
              step={2}
              value={offsetY}
              onChange={(e) => setOffsetY(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-white/75">
              <span className="inline-flex items-center gap-1">
                <Rotate3D className="w-3 h-3 text-emerald-300" />
                Xoay góc áo 3D
              </span>
              <span>{manualYaw > 0 ? `+${manualYaw}°` : `${manualYaw}°`}</span>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              step={5}
              value={manualYaw}
              onChange={(e) => setManualYaw(Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>
        </div>
      </aside>
    </div>
  );
};
