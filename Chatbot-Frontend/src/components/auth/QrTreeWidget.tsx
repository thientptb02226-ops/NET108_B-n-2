import React, { useEffect, useState } from 'react';
import '@google/model-viewer';
import { motion, AnimatePresence } from 'motion/react';
import { X, CheckCircle, ExternalLink, QrCode, Trees } from 'lucide-react';
import { api } from '../../api';
import { UserProfile } from '../../types';
import { QrTreeCanvas, type TreeSeason } from './QrTreeCanvas';

interface QrTreeWidgetProps {
  currentUser: UserProfile | null;
  onAuthSuccess: (user: UserProfile) => void;
}

const MODEL_SRC = '/models/autumn_maple_courtyard.glb';

const RainOverlay: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden z-10" aria-hidden="true">
    <style>{`
      @keyframes qrTreeRainFall {
        0% { transform: translateY(-24px); opacity: 0; }
        20% { opacity: 0.45; }
        85% { opacity: 0.35; }
        100% { transform: translateY(260px); opacity: 0; }
      }
      @keyframes qrTreeLeafFall {
        0% { transform: translate(0px, -10px) rotate(0deg); opacity: 0; }
        15% { opacity: 0.92; }
        50% { transform: translate(-12px, 58px) rotate(130deg); opacity: 0.9; }
        85% { opacity: 0.7; }
        100% { transform: translate(8px, 125px) rotate(260deg); opacity: 0; }
      }
    `}</style>
    {[
      { left: '12%', delay: '0s', dur: '1.15s', h: 18 },
      { left: '22%', delay: '0.4s', dur: '1.3s', h: 22 },
      { left: '31%', delay: '0.8s', dur: '1.05s', h: 16 },
      { left: '43%', delay: '0.2s', dur: '1.25s', h: 20 },
      { left: '54%', delay: '0.65s', dur: '1.1s', h: 19 },
      { left: '66%', delay: '0.1s', dur: '1.35s', h: 22 },
      { left: '75%', delay: '0.5s', dur: '1.18s', h: 17 },
      { left: '84%', delay: '0.9s', dur: '1.22s', h: 20 },
      { left: '91%', delay: '0.3s', dur: '1.08s', h: 16 },
    ].map((drop, i) => (
      <span
        key={`r-${i}`}
        style={{
          position: 'absolute',
          top: 0,
          left: drop.left,
          width: '1.2px',
          height: `${drop.h}px`,
          background: 'linear-gradient(to bottom, transparent, rgba(120,113,108,0.55))',
          animation: `qrTreeRainFall ${drop.dur} linear ${drop.delay} infinite`,
        }}
      />
    ))}
    {[
      { left: '28%', top: '24%', delay: '0s', dur: '3.8s', color: '#F59E0B', sz: 8 },
      { left: '48%', top: '18%', delay: '1.1s', dur: '4.2s', color: '#EA580C', sz: 7 },
      { left: '64%', top: '26%', delay: '2.2s', dur: '3.6s', color: '#FBBF24', sz: 8 },
      { left: '38%', top: '34%', delay: '0.7s', dur: '4.5s', color: '#F97316', sz: 6 },
      { left: '56%', top: '30%', delay: '1.8s', dur: '3.9s', color: '#D97706', sz: 7 },
      { left: '72%', top: '22%', delay: '2.9s', dur: '4.1s', color: '#DC2626', sz: 6 },
    ].map((leaf, i) => (
      <span
        key={`l-${i}`}
        style={{
          position: 'absolute',
          top: leaf.top,
          left: leaf.left,
          width: `${leaf.sz}px`,
          height: `${Math.round(leaf.sz * 0.65)}px`,
          borderRadius: '60% 10% 60% 10%',
          backgroundColor: leaf.color,
          boxShadow: '0 1px 2px rgba(0,0,0,0.12)',
          animation: `qrTreeLeafFall ${leaf.dur} ease-in-out ${leaf.delay} infinite`,
        }}
      />
    ))}
  </div>
);

export const QrTreeWidget: React.FC<QrTreeWidgetProps> = ({ currentUser, onAuthSuccess }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [season, setSeason] = useState<TreeSeason>('autumn');
  const [qrSessionId, setQrSessionId] = useState<string | null>(null);
  const [qrStatus, setQrStatus] = useState<'loading' | 'pending' | 'scanned' | 'approved' | 'rejected' | 'expired' | 'error'>('loading');
  const [qrSecondsLeft, setQrSecondsLeft] = useState(120);
  const [qrHostOverride, setQrHostOverride] = useState<string>(() => {
    try { return localStorage.getItem('net108_qr_host') || ''; } catch (_) { return ''; }
  });

  const startQrSession = async () => {
    setQrStatus('loading');
    setQrSessionId(null);
    try {
      const res = await api.createQrLoginSession();
      setQrSessionId(res.sessionId);
      setQrSecondsLeft(res.expiresInSeconds || 120);
      setQrStatus('pending');
    } catch (_) {
      setQrStatus('error');
    }
  };

  useEffect(() => {
    if (!isExpanded || currentUser) return;
    if (!qrSessionId || qrStatus === 'expired' || qrStatus === 'rejected') {
      startQrSession();
    }
  }, [isExpanded, currentUser]);

  useEffect(() => {
    if (!isExpanded || currentUser || !qrSessionId) return;
    if (qrStatus !== 'pending' && qrStatus !== 'scanned') return;

    const countdown = setInterval(() => {
      setQrSecondsLeft((prev) => {
        if (prev <= 1) {
          setQrStatus('expired');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const poll = setInterval(async () => {
      try {
        const res = await api.getQrLoginStatus(qrSessionId);
        if (res.status === 'scanned') setQrStatus('scanned');
        else if (res.status === 'expired') setQrStatus('expired');
        else if (res.status === 'rejected') setQrStatus('rejected');
        else if (res.status === 'approved' && res.accessToken) {
          setQrStatus('approved');
          const me = await api.getMe();
          onAuthSuccess(me);
          setTimeout(() => setIsExpanded(false), 1200);
        }
      } catch (_) {}
    }, 2000);

    return () => {
      clearInterval(countdown);
      clearInterval(poll);
    };
  }, [isExpanded, currentUser, qrSessionId, qrStatus, onAuthSuccess]);

  const effectiveOrigin = qrHostOverride.trim()
    ? (qrHostOverride.trim().startsWith('http') ? qrHostOverride.trim().replace(/\/+$/, '') : `http://${qrHostOverride.trim().replace(/\/+$/, '')}`)
    : window.location.origin;

  const qrApproveUrl = qrSessionId
    ? `${effectiveOrigin}/qr-login?sid=${encodeURIComponent(qrSessionId)}`
    : `${effectiveOrigin}/`;

  return (
    <div className="fixed bottom-3 left-3 z-30 flex flex-col items-start">
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className={`overflow-hidden flex flex-col ${
          isExpanded
            ? 'w-[308px] rounded-3xl bg-[#F6F3EB] border border-[#E5DEC9] shadow-2xl'
            : 'w-[84px] h-[84px] rounded-full bg-white/10 backdrop-blur-md border border-white/20 shadow-lg'
        }`}
      >
        {!isExpanded ? (
          <div
            className="relative w-[84px] h-[84px] cursor-pointer transition-transform hover:scale-105 active:scale-95"
            onClick={() => {
              setIsExpanded(true);
              setShowQr(true);
            }}
            title="Nhấn vào cây 3D để mở mã QR đăng nhập"
          >
            {/* Real 3D .glb autumn maple tree model (compact corner trigger) */}
            {React.createElement('model-viewer', {
              src: MODEL_SRC,
              alt: 'Cây mùa thu 3D QR Đăng nhập',
              'camera-orbit': '45deg 62deg 112%',
              'disable-zoom': true,
              'interaction-prompt': 'none',
              'shadow-intensity': '0.55',
              exposure: '1.08',
              style: {
                width: '84px',
                height: '84px',
                backgroundColor: 'transparent',
                pointerEvents: 'none',
              },
            })}
            <RainOverlay />
          </div>
        ) : (
          <>
            {/* Interactive 3D .glb Tree <-> Seasonal QR Code */}
            <div className="relative bg-[#F6F3EB] flex flex-col items-center pt-3 pb-2">
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-white/85 hover:bg-white border border-[#E5DEC9] text-[#7C2D12] flex items-center justify-center cursor-pointer shadow-sm"
                title="Thu nhỏ"
                aria-label="Thu nhỏ"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative w-[252px] h-[252px] flex items-center justify-center">
                <AnimatePresence mode="wait">
                  {showQr && !currentUser ? (
                    <motion.div
                      key="qr-view"
                      initial={{ opacity: 0, rotateX: 55, rotateZ: 35, scale: 0.78 }}
                      animate={{ opacity: 1, rotateX: 0, rotateZ: 0, scale: 1 }}
                      exit={{ opacity: 0, rotateX: 55, rotateZ: 35, scale: 0.78 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                    >
                      <QrTreeCanvas
                        value={qrApproveUrl}
                        season={season}
                        showQr={true}
                        size={252}
                        onToggle={() => setShowQr(false)}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="tree-3d-view"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                      className="relative w-[252px] h-[252px]"
                    >
                      {React.createElement('model-viewer', {
                        src: MODEL_SRC,
                        alt: 'Cây mùa thu 3D',
                        'camera-controls': true,
                        'camera-orbit': '45deg 62deg 112%',
                        'interaction-prompt': 'none',
                        'shadow-intensity': '0.65',
                        exposure: '1.1',
                        style: {
                          width: '252px',
                          height: '252px',
                          backgroundColor: 'transparent',
                        },
                      })}
                      <RainOverlay />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* View toggle + Season palette */}
              <div className="mt-1.5 flex items-center gap-1.5 px-3 w-full">
                {!currentUser && (
                  <button
                    type="button"
                    onClick={() => setShowQr((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-[#EFE6D5] hover:bg-[#E5D7BF] text-[11px] font-bold text-[#7C2D12] cursor-pointer inline-flex items-center gap-1 shrink-0"
                  >
                    {showQr ? <Trees className="w-3.5 h-3.5" /> : <QrCode className="w-3.5 h-3.5" />}
                    <span>{showQr ? 'Xem cây 3D' : 'Hiện QR'}</span>
                  </button>
                )}
                {(
                  [
                    { id: 'spring', label: '🌸 Xuân' },
                    { id: 'summer', label: '☀️ Hạ' },
                    { id: 'autumn', label: '🍁 Thu' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSeason(s.id)}
                    className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                      season === s.id
                        ? 'bg-[#E8DFCE] text-[#7C2D12]'
                        : 'bg-white/70 text-[#786B5E] hover:bg-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Footer Controls */}
            <div className="p-3 space-y-2 bg-[#F6F3EB] border-t border-[#E5DEC9]">
              {currentUser ? (
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{currentUser.email}</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-[11px] text-[#7C2D12]">
                    <span className="font-semibold">
                      {qrStatus === 'scanned'
                        ? '📱 Đã quét! Bấm Cho phép trên ĐT'
                        : qrStatus === 'expired'
                          ? 'Mã QR đã hết hạn'
                          : qrStatus === 'rejected'
                            ? 'Đã từ chối trên điện thoại'
                            : showQr
                              ? 'Quét mã QR bằng điện thoại'
                              : 'Xoay cây 3D hoặc bấm Hiện QR'}
                    </span>
                    {(qrStatus === 'pending' || qrStatus === 'scanned') && (
                      <span className="font-mono font-bold">
                        {Math.floor(qrSecondsLeft / 60)}:{String(qrSecondsLeft % 60).padStart(2, '0')}
                      </span>
                    )}
                  </div>

                  {(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && (
                    <input
                      type="text"
                      value={qrHostOverride}
                      onChange={(e) => {
                        setQrHostOverride(e.target.value);
                        try { localStorage.setItem('net108_qr_host', e.target.value); } catch (_) {}
                      }}
                      placeholder="IP Wi-Fi (VD: 192.168.10.15:3000)"
                      className="w-full px-2.5 py-1.5 rounded-xl border border-[#DFD2BC] bg-white text-[11px] text-[#2C241B] focus:outline-none focus:border-[#C2410C]"
                    />
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={startQrSession}
                      className="flex-1 py-1.5 rounded-xl bg-[#EFE6D5] hover:bg-[#E5D7BF] text-[11px] font-bold text-[#7C2D12] cursor-pointer"
                    >
                      Làm mới phiên
                    </button>
                    <a
                      href={qrApproveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-1.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-[11px] font-bold text-white flex items-center justify-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Mở xác nhận</span>
                    </a>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
};
