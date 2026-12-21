import React, { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

export type TreeSeason = 'spring' | 'summer' | 'autumn';

interface QrTreeCanvasProps {
  value: string;
  season: TreeSeason;
  showQr: boolean;
  size: number;
  transparentBg?: boolean;
  onToggle?: () => void;
}

const SEASON_PALETTES: Record<
  TreeSeason,
  {
    bg: string;
    leaves: string[];
    qrDark: string[];
    qrLight: string[];
    grass: string[];
    rain: boolean;
  }
> = {
  autumn: {
    bg: '#F6F3EB',
    leaves: ['#FCD34D', '#FBBF24', '#F59E0B', '#FB923C', '#EA580C', '#C2410C', '#DC2626'],
    qrDark: ['#9A3412', '#B45309', '#C2410C', '#A16207', '#78350F'],
    qrLight: ['#F6F3EB', '#F3EFE4', '#EFEAD9'],
    grass: ['#EAB308', '#CA8A04', '#D97706'],
    rain: true,
  },
  spring: {
    bg: '#FAF5F7',
    leaves: ['#FCE7F3', '#FBCFE8', '#F9A8D4', '#F472B6', '#EC4899'],
    qrDark: ['#9D174D', '#BE185D', '#831843', '#A21CAF'],
    qrLight: ['#FAF5F7', '#F8EEF2', '#F5E6EC'],
    grass: ['#4ADE80', '#22C55E', '#16A34A'],
    rain: false,
  },
  summer: {
    bg: '#F3F8F2',
    leaves: ['#86EFAC', '#4ADE80', '#22C55E', '#16A34A', '#15803D', '#166534'],
    qrDark: ['#14532D', '#166534', '#15803D', '#065F46'],
    qrLight: ['#F3F8F2', '#ECF4EA', '#E4F0E2'],
    grass: ['#22C55E', '#16A34A', '#15803D'],
    rain: false,
  },
};

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const QrTreeCanvas: React.FC<QrTreeCanvasProps> = ({
  value,
  season,
  showQr,
  size,
  transparentBg = false,
  onToggle,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const morphRef = useRef(showQr ? 1 : 0);
  const targetMorphRef = useRef(showQr ? 1 : 0);

  useEffect(() => {
    targetMorphRef.current = showQr ? 1 : 0;
  }, [showQr]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Generate real scannable QR matrix
    let qrSize = 21;
    let qrData: Uint8Array = new Uint8Array(21 * 21);
    try {
      const qr = QRCode.create(value || 'https://net108khai.vn', { errorCorrectionLevel: 'M' });
      qrSize = qr.modules.size;
      qrData = qr.modules.data;
    } catch (_) {}

    const palette = SEASON_PALETTES[season];
    const rand = seededRand(season === 'autumn' ? 2609 : season === 'spring' ? 1402 : 707);

    // Pre-generate 190 foliage leaves arranged in a natural 3D crown
    const crownLeaves = Array.from({ length: 190 }, () => {
      const angle = rand() * Math.PI * 2;
      const layer = rand();
      const rx = (0.14 + Math.sqrt(rand()) * 0.25) * size;
      const ry = (0.13 + Math.sqrt(rand()) * 0.23) * size;
      const cx = size * 0.5 + Math.cos(angle) * rx * (0.75 + layer * 0.35);
      const cy = size * 0.34 + Math.sin(angle) * ry * 0.92 - (1 - layer) * size * 0.04;
      return {
        x: cx,
        y: cy,
        r: (0.016 + rand() * 0.022) * size,
        rot: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
        speed: 0.8 + rand() * 1.4,
        colorIdx: Math.floor(rand() * palette.leaves.length),
      };
    });

    // Pre-generate falling leaves / petals
    const falling = Array.from({ length: 14 }, () => ({
      x: size * (0.25 + rand() * 0.5),
      y: size * (0.2 + rand() * 0.6),
      vx: (rand() - 0.35) * 0.35,
      vy: 0.35 + rand() * 0.5,
      rot: rand() * Math.PI * 2,
      r: (0.011 + rand() * 0.01) * size,
      colorIdx: Math.floor(rand() * palette.leaves.length),
    }));

    // Pre-generate subtle rain streaks for autumn
    const raindrops = Array.from({ length: 22 }, () => ({
      x: rand() * size,
      y: rand() * size,
      len: (0.04 + rand() * 0.05) * size,
      speed: 2.2 + rand() * 1.8,
    }));

    // Pre-generate tile shade variations for the 9x9 isometric courtyard
    const gridN = 9;
    const tileShades = Array.from({ length: gridN * gridN }, () => Math.floor(rand() * 3));

    let rafId = 0;
    const startTime = performance.now();

    const drawTree = (t: number, alpha: number, scale: number) => {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(size * 0.5, size * 0.5);
      ctx.scale(scale, scale);
      ctx.translate(-size * 0.5, -size * 0.5);

      const cx = size * 0.5;
      const baseCy = size * 0.72;
      const halfW = size * 0.38;
      const halfH = size * 0.19;

      // 1. Isometric stone-tiled courtyard (9x9 diamond tiles)
      const tileColors = ['#E5E1D8', '#DCD7CD', '#CFCAC0'];
      for (let gx = 0; gx < gridN; gx++) {
        for (let gy = 0; gy < gridN; gy++) {
          const u0 = gx / gridN;
          const v0 = gy / gridN;
          const u1 = (gx + 1) / gridN;
          const v1 = (gy + 1) / gridN;
          const iso = (u: number, v: number) => ({
            x: cx + (u - v) * halfW,
            y: baseCy - halfH + (u + v) * halfH,
          });
          const p0 = iso(u0, v0);
          const p1 = iso(u1, v0);
          const p2 = iso(u1, v1);
          const p3 = iso(u0, v1);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.fillStyle = tileColors[tileShades[gx * gridN + gy]];
          ctx.fill();
        }
      }

      // 3D slab thickness sides
      const slabH = size * 0.025;
      ctx.beginPath();
      ctx.moveTo(cx - halfW, baseCy);
      ctx.lineTo(cx, baseCy + halfH);
      ctx.lineTo(cx, baseCy + halfH + slabH);
      ctx.lineTo(cx - halfW, baseCy + slabH);
      ctx.closePath();
      ctx.fillStyle = '#B8B2A6';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + halfW, baseCy);
      ctx.lineTo(cx, baseCy + halfH);
      ctx.lineTo(cx, baseCy + halfH + slabH);
      ctx.lineTo(cx + halfW, baseCy + slabH);
      ctx.closePath();
      ctx.fillStyle = '#9E988C';
      ctx.fill();

      // 2. Grass tufts along outer edges
      const grassCoords = [
        [0.06, 0.92], [0.18, 0.96], [0.85, 0.92], [0.95, 0.78],
        [0.04, 0.55], [0.96, 0.52], [0.46, 0.97], [0.56, 0.96],
      ];
      for (let i = 0; i < grassCoords.length; i++) {
        const [u, v] = grassCoords[i];
        const gx = cx + (u - v) * halfW;
        const gy = baseCy - halfH + (u + v) * halfH;
        ctx.fillStyle = palette.grass[i % palette.grass.length];
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath();
          ctx.moveTo(gx + b * size * 0.012, gy);
          ctx.lineTo(gx + b * size * 0.018 + Math.sin(t * 2 + i) * 1.5, gy - size * 0.045);
          ctx.lineTo(gx + b * size * 0.012 + size * 0.014, gy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 3. Soft ground shadow under tree
      ctx.beginPath();
      ctx.ellipse(cx, baseCy + size * 0.005, size * 0.14, size * 0.055, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(92, 58, 33, 0.13)';
      ctx.fill();

      // 4. Trunk & branches
      const trunkBaseY = baseCy + size * 0.008;
      const trunkTopY = size * 0.44;
      ctx.fillStyle = '#6B4226';
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.024, trunkBaseY);
      ctx.lineTo(cx - size * 0.014, trunkTopY);
      ctx.lineTo(cx + size * 0.014, trunkTopY);
      ctx.lineTo(cx + size * 0.024, trunkBaseY);
      ctx.closePath();
      ctx.fill();

      // Bark shading highlight
      ctx.fillStyle = '#825230';
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.008, trunkBaseY);
      ctx.lineTo(cx - size * 0.004, trunkTopY);
      ctx.lineTo(cx + size * 0.006, trunkTopY);
      ctx.lineTo(cx + size * 0.01, trunkBaseY);
      ctx.closePath();
      ctx.fill();

      // Branches
      ctx.strokeStyle = '#5C3A21';
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, size * 0.015);
      const branches = [
        [cx, size * 0.51, cx - size * 0.12, size * 0.41],
        [cx, size * 0.49, cx + size * 0.13, size * 0.39],
        [cx, size * 0.45, cx - size * 0.06, size * 0.28],
        [cx, size * 0.44, cx + size * 0.07, size * 0.29],
        [cx, size * 0.46, cx, size * 0.24],
      ];
      for (const [x1, y1, x2, y2] of branches) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // 5. Layered swaying foliage leaves
      for (const lf of crownLeaves) {
        const swayX = Math.sin(t * lf.speed + lf.phase) * (size * 0.007);
        const swayY = Math.cos(t * lf.speed * 0.8 + lf.phase) * (size * 0.004);
        ctx.save();
        ctx.translate(lf.x + swayX, lf.y + swayY);
        ctx.rotate(lf.rot + Math.sin(t + lf.phase) * 0.12);
        ctx.fillStyle = palette.leaves[lf.colorIdx];
        ctx.beginPath();
        ctx.ellipse(0, 0, lf.r, lf.r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Drifting falling leaves
      for (const fl of falling) {
        fl.x += fl.vx + Math.sin(t * 1.5 + fl.rot) * 0.25;
        fl.y += fl.vy;
        fl.rot += 0.02;
        if (fl.y > baseCy + halfH * 0.55) {
          fl.y = size * 0.22;
          fl.x = size * (0.28 + ((fl.x * 13.37) % 0.44));
        }
        ctx.save();
        ctx.translate(fl.x, fl.y);
        ctx.rotate(fl.rot);
        ctx.fillStyle = palette.leaves[fl.colorIdx];
        ctx.beginPath();
        ctx.ellipse(0, 0, fl.r, fl.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Soft autumn rain streaks
      if (palette.rain) {
        ctx.strokeStyle = 'rgba(120, 113, 108, 0.22)';
        ctx.lineWidth = 1;
        for (const rd of raindrops) {
          rd.y += rd.speed;
          if (rd.y > size) rd.y = -rd.len;
          ctx.beginPath();
          ctx.moveTo(rd.x, rd.y);
          ctx.lineTo(rd.x, rd.y + rd.len);
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    const drawQr = (m: number) => {
      if (m <= 0.02) return;
      ctx.save();
      // Smooth 3D camera tilt from isometric diamond (m=0) to flat top-down square (m=1)
      const ease = m * m * (3 - 2 * m);
      const angle = (1 - ease) * (Math.PI / 4); // 45deg -> 0deg
      const ySquash = 0.5 + ease * 0.5;        // 0.5 (iso) -> 1.0 (top-down)
      const sc = 0.72 + ease * 0.28;

      ctx.globalAlpha = Math.min(1, ease * 1.15);
      ctx.translate(size * 0.5, size * (0.64 - ease * 0.14));
      ctx.scale(sc, sc * ySquash);
      ctx.rotate(angle);
      ctx.translate(-size * 0.5, -size * 0.5);

      const pad = size * 0.08;
      const board = size - pad * 2;
      const cell = board / qrSize;

      // Crisp cream backing for reliable scanning
      ctx.fillStyle = palette.bg;
      ctx.fillRect(pad - 6, pad - 6, board + 12, board + 12);

      for (let r = 0; r < qrSize; r++) {
        for (let c = 0; c < qrSize; c++) {
          const isDark = qrData[r * qrSize + c] === 1;
          const hash = (r * 31 + c * 17) % 100;
          if (isDark) {
            ctx.fillStyle = palette.qrDark[hash % palette.qrDark.length];
          } else {
            ctx.fillStyle = palette.qrLight[hash % palette.qrLight.length];
          }
          ctx.fillRect(
            pad + c * cell,
            pad + r * cell,
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
      ctx.restore();
    };

    const render = (now: number) => {
      const t = (now - startTime) / 1000;
      const target = targetMorphRef.current;
      morphRef.current += (target - morphRef.current) * 0.11;
      if (Math.abs(target - morphRef.current) < 0.002) morphRef.current = target;
      const m = morphRef.current;

      ctx.clearRect(0, 0, size, size);
      if (!transparentBg) {
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, size, size);
      }

      const treeAlpha = Math.max(0, 1 - m * 1.35);
      drawTree(t, treeAlpha, 1 + m * 0.12);
      drawQr(m);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [value, season, size, transparentBg]);

  return (
    <canvas
      ref={canvasRef}
      onClick={onToggle}
      style={{ width: size, height: size }}
      className="block cursor-pointer select-none"
    />
  );
};
