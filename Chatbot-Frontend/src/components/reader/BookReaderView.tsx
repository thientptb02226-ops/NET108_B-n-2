import React, { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
  Music,
  FolderOpen,
  Play,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { UserProfile } from '../../types';

interface BookReaderViewProps {
  slug?: string;
  onBackToLibrary: () => void;
  onBuyPhysicalBook: (bookTitle: string) => void;
  onNavigate: (path: string) => void;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
}

export const BookReaderView: React.FC<BookReaderViewProps> = ({
  slug: _slug = 'rung-va-con-nguoi',
  onBackToLibrary,
  onBuyPhysicalBook,
  onNavigate,
  currentUser,
  onOpenAuth,
}) => {
  // Reading appearance states
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [theme, setTheme] = useState<'light' | 'sepia' | 'dark' | 'forest'>('forest');
  const [isTocOpen, setIsTocOpen] = useState(true);
  const [activeChapter, setActiveChapter] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Audio player states
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioSource, setAudioSource] = useState<string | null>(null);
  const [audioTitle, setAudioTitle] = useState('Nhạc nền (từ máy của bạn)');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Handle local music selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setAudioSource(url);
      setAudioTitle(file.name.replace(/\.[^/.]+$/, ''));
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, audioSource]);

  const togglePlay = () => {
    if (!audioSource) {
      fileInputRef.current?.click();
      return;
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setDuration(audioRef.current.duration || 0);
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const chapters = [
    { id: 0, title: 'Lời mở đầu' },
    { id: 1, title: 'Chương 1. Rừng kể chuyện' },
    { id: 2, title: 'Chương 2. Con người và rừng' },
    { id: 3, title: 'Chương 3. Những mùa thay đổi' },
    { id: 4, title: 'Chương 4. Giữ lại màu xanh' },
    { id: 5, title: 'Lời kết' },
  ];

  // Theme styling configurations
  const themeClasses = {
    light: 'bg-[#FDFBF7] text-[#1A1A1A]',
    sepia: 'bg-[#F4ECD8] text-[#3D2C1E]',
    dark: 'bg-[#181A1B] text-[#D1D5DB]',
    forest: 'bg-[#FAF7F0] text-[#141414]', // Canvas warm ivory with deep forest accents
  };

  return (
    <div className={`min-h-screen ${themeClasses[theme]} flex flex-col font-sans select-none relative transition-colors duration-200`}>
      {/* Hidden audio element and file picker */}
      <audio
        ref={audioRef}
        src={audioSource || undefined}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Dark Green Signature Header */}
      <DarkGreenHeader
        activeNav="library"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
      />

      {/* Reader Controls Toolbar (Matching Ảnh 5) */}
      <div className="bg-[#FAF7F0] border-b border-black/10 px-4 sm:px-6 lg:px-8 py-3 select-none">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#141414]">
            <button
              onClick={onBackToLibrary}
              className="flex items-center gap-1.5 hover:text-[#0A3824] transition-colors cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4 text-emerald-800 group-hover:-translate-x-0.5 transition-transform" />
              <span>Thư viện đọc</span>
            </button>
            <span className="text-zinc-400 font-normal">&gt;</span>
            <span className="font-semibold text-[#0A3824]">Rừng và Con Người</span>
          </div>

          {/* Right Reading Settings Bar (Font, Theme, Bookmark, Fullscreen) */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Font Size Adjusters */}
            <div className="flex items-center gap-1 bg-white border border-black/10 rounded-xl p-1 shadow-2xs">
              <button
                onClick={() => setFontSize('sm')}
                className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  fontSize === 'sm' ? 'bg-[#0A3824] text-white' : 'text-zinc-600 hover:text-black'
                }`}
                title="Cỡ chữ nhỏ"
              >
                A-
              </button>
              <button
                onClick={() => setFontSize('md')}
                className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  fontSize === 'md' ? 'bg-[#0A3824] text-white' : 'text-zinc-600 hover:text-black'
                }`}
                title="Cỡ chữ vừa"
              >
                A
              </button>
              <button
                onClick={() => setFontSize('lg')}
                className={`px-2 py-0.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  fontSize === 'lg' ? 'bg-[#0A3824] text-white' : 'text-zinc-600 hover:text-black'
                }`}
                title="Cỡ chữ lớn"
              >
                A+
              </button>
            </div>

            {/* Theme Switches (Matching Ảnh 5) */}
            <div className="flex items-center gap-1 bg-white border border-black/10 rounded-xl p-1 shadow-2xs">
              <button
                onClick={() => setTheme('light')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'light' ? 'bg-zinc-200 text-black' : 'text-zinc-600 hover:text-black'
                }`}
              >
                Sáng
              </button>
              <button
                onClick={() => setTheme('sepia')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'sepia' ? 'bg-[#EBDDC3] text-[#442E1F]' : 'text-zinc-600 hover:text-black'
                }`}
              >
                Sepia
              </button>
              <button
                onClick={() => setTheme('dark')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'dark' ? 'bg-[#181A1B] text-white' : 'text-zinc-600 hover:text-black'
                }`}
              >
                Tối
              </button>
              <button
                onClick={() => setTheme('forest')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  theme === 'forest' ? 'bg-[#0A3824] text-white shadow-xs' : 'text-zinc-600 hover:text-black'
                }`}
              >
                Rừng
              </button>
            </div>

            {/* Bookmark */}
            <button
              onClick={() => setIsBookmarked(!isBookmarked)}
              className={`p-1.5 rounded-xl border border-black/10 bg-white transition-colors cursor-pointer ${
                isBookmarked ? 'text-[#EA580C] bg-orange-50 border-orange-200' : 'text-zinc-600 hover:text-black'
              }`}
              title={isBookmarked ? 'Đã đánh dấu' : 'Đánh dấu trang'}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 rounded-xl border border-black/10 bg-white text-zinc-600 hover:text-black transition-colors cursor-pointer"
              title="Toàn màn hình"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* More */}
            <button
              className="p-1.5 rounded-xl border border-black/10 bg-white text-zinc-600 hover:text-black transition-colors cursor-pointer"
              title="Tùy chọn khác"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace (Left Sidebar + Center Open Book Spread) */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col lg:flex-row gap-6 items-start pb-28">
        {/* Left Column: Book Info, Buy CTA & Collapsible TOC (Matching Ảnh 5) */}
        <aside className="w-full lg:w-64 shrink-0 flex flex-col gap-4">
          {/* Book Header Card */}
          <div className="flex items-center gap-3 bg-white/70 p-3 rounded-2xl border border-black/8 shadow-2xs">
            <img
              src="/assets/reading/cover_rung_con_nguoi_hires.jpg"
              alt="Rừng và Con Người"
              className="w-14 h-20 rounded-lg object-cover shadow-sm border border-black/10"
            />
            <div className="leading-tight">
              <h3 className="font-serif font-bold text-sm text-[#141414]">
                Rừng và Con Người
              </h3>
              <p className="text-xs text-zinc-500 mt-1">
                Tác giả: Lê An
              </p>
            </div>
          </div>

          {/* Primary CTA: Mua sách giấy */}
          <button
            onClick={() => onBuyPhysicalBook('Rừng và Con Người')}
            className="w-full bg-[#0A3824] hover:bg-[#144D33] text-white py-3 px-4 rounded-2xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all cursor-pointer group"
          >
            <ShoppingCart className="w-4 h-4 group-hover:scale-110 transition-transform" />
            <span>Mua sách giấy</span>
          </button>

          {/* Collapsible Table of Contents Card */}
          <div className="bg-white/80 rounded-2xl border border-black/8 shadow-2xs overflow-hidden">
            <button
              onClick={() => setIsTocOpen(!isTocOpen)}
              className="w-full px-4 py-3 flex items-center justify-between font-semibold text-xs text-[#141414] hover:bg-black/5 transition-colors cursor-pointer"
            >
              <span>Mục lục</span>
              {isTocOpen ? <ChevronUp className="w-4 h-4 text-zinc-500" /> : <ChevronDown className="w-4 h-4 text-zinc-500" />}
            </button>

            {isTocOpen && (
              <div className="px-2 pb-2 space-y-1">
                {chapters.map((ch) => {
                  const isActive = activeChapter === ch.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => setActiveChapter(ch.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-2 ${
                        isActive
                          ? 'bg-[#D8E6D8] text-[#0A3824] font-bold'
                          : 'text-zinc-600 hover:text-black hover:bg-black/5'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-400">&gt;</span>
                      <span className="truncate">{ch.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Center: Open 2-Page Book Spread (Matching Ảnh 5 Pixel-for-Pixel) */}
        <main className="flex-1 w-full flex items-center justify-center">
          <div className="w-full max-w-4xl flex items-center justify-center p-2 sm:p-4">
            <div className="relative shadow-2xl rounded-2xl overflow-hidden border border-[#D4C3A3]/60 bg-[#FAF6EE] max-w-[840px] w-full">
              <img
                src="/assets/reading/open_book_spread_hires.png"
                alt="Lời mở đầu - Rừng và Con Người"
                className="w-full h-auto object-contain block drop-shadow-md select-none"
              />
            </div>
          </div>
        </main>
      </div>

      {/* Floating Ambient Music Player Dock (Matching Ảnh 5) */}
      <aside className="fixed bottom-4 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:w-[620px] z-40 select-none">
        <div className="bg-[#072C1C] border border-[#164E35] text-white rounded-2xl px-4 sm:px-5 py-3 shadow-2xl flex items-center justify-between gap-3 backdrop-blur-md">
          {/* Left: Music Note Icon & Label */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#144D33] flex items-center justify-center text-emerald-300 shrink-0 border border-emerald-400/30">
              <Music className="w-4 h-4" />
            </div>
            <span className="text-xs font-medium text-white/90 truncate max-w-[120px] sm:max-w-[150px]">
              {audioTitle}
            </span>
          </div>

          {/* Button: Chọn nhạc từ máy */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#144D33]/80 hover:bg-[#144D33] text-white/90 text-xs font-medium border border-white/10 transition-colors cursor-pointer shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5 text-emerald-300" />
            <span className="hidden sm:inline">Chọn nhạc từ máy</span>
            <span className="sm:hidden">Chọn nhạc</span>
          </button>

          {/* Center: Circular Play/Pause Button */}
          <button
            onClick={togglePlay}
            className="w-9 h-9 rounded-full bg-[#144D33] hover:bg-[#1E6B47] text-emerald-300 border border-emerald-400/80 flex items-center justify-center transition-all cursor-pointer shadow-md hover:scale-105 shrink-0"
            title={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>

          {/* Time Counter */}
          <span className="text-[11px] font-mono text-white/70 tabular-nums shrink-0 hidden sm:inline">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>

          {/* Volume Control */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                if (audioRef.current) {
                  audioRef.current.muted = !isMuted;
                  setIsMuted(!isMuted);
                }
              }}
              className="text-white/70 hover:text-white transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setVolume(v);
                setIsMuted(false);
                if (audioRef.current) {
                  audioRef.current.volume = v;
                  audioRef.current.muted = false;
                }
              }}
              className="w-16 accent-emerald-400 cursor-pointer h-1"
            />
          </div>
        </div>
      </aside>
    </div>
  );
};
