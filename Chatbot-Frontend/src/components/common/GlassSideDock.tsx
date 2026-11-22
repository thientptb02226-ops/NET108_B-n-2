import React from 'react';
import { Home, Shirt, BookOpen, Rotate3D, Wrench, PenTool, Settings, Sun } from 'lucide-react';
import type { StoreNavigation } from './StoreOverlayHeader';

export type DockKey = 'home' | 'fashion' | 'books' | 'books3d' | 'tools' | 'stationery';

export const BOOKS_MODE_KEY = 'net108_books_mode';
export const BOOKS_MODE_EVENT = 'net108:books-mode';
export const THEME_EVENT = 'net108:theme';

interface GlassSideDockProps {
  navigation: StoreNavigation;
  active?: DockKey;
}

const readTheme = (): 'dark' | 'light' =>
  document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

export const GlassSideDock: React.FC<GlassSideDockProps> = ({ navigation, active }) => {
  const [theme, setTheme] = React.useState<'dark' | 'light'>(readTheme);

  React.useEffect(() => {
    const sync = () => setTheme(readTheme());
    window.addEventListener(THEME_EVENT, sync);
    return () => window.removeEventListener(THEME_EVENT, sync);
  }, []);

  const openBooks = (mode: 'buy' | 'read3d') => {
    try {
      sessionStorage.setItem(BOOKS_MODE_KEY, mode);
    } catch {
      // ignore storage errors
    }
    navigation.category('books');
    window.dispatchEvent(new Event(BOOKS_MODE_EVENT));
  };

  const toggleTheme = () => {
    const next = readTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('net108_theme', next);
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event(THEME_EVENT));
    setTheme(next);
  };

  const items: { key: DockKey; title: string; icon: React.ReactNode; onClick: () => void }[] = [
    { key: 'home', title: 'Trang chủ', icon: <Home className="w-4 h-4" />, onClick: () => navigation.category('all') },
    { key: 'fashion', title: 'Quần áo', icon: <Shirt className="w-4 h-4" />, onClick: () => navigation.category('fashion') },
    { key: 'books', title: 'Sách', icon: <BookOpen className="w-4 h-4" />, onClick: () => openBooks('buy') },
    { key: 'books3d', title: 'Sách 3D', icon: <Rotate3D className="w-4 h-4" />, onClick: () => openBooks('read3d') },
    { key: 'tools', title: 'Đồ dùng học tập', icon: <Wrench className="w-4 h-4" />, onClick: () => navigation.category('tools') },
    { key: 'stationery', title: 'Văn phòng phẩm', icon: <PenTool className="w-4 h-4" />, onClick: () => navigation.category('stationery') },
  ];

  return (
    <aside
      aria-label="Thanh điều hướng nhanh"
      className="glass-side-dock hidden min-[1400px]:flex fixed left-3 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-1.5 rounded-full border border-white/25 bg-white/15 backdrop-blur-2xl p-1.5 shadow-2xl"
    >
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={item.onClick}
          title={item.title}
          aria-label={item.title}
          className={`w-9 h-9 rounded-full grid place-items-center transition-colors cursor-pointer ${
            active === item.key
              ? 'bg-white/35 text-white shadow-inner'
              : 'text-white/80 hover:text-white hover:bg-white/20'
          }`}
        >
          {item.icon}
        </button>
      ))}
      <span className="w-5 h-px bg-white/25" />
      <button
        type="button"
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Cài đặt: chuyển sang chế độ sáng' : 'Cài đặt: chuyển sang chế độ tối'}
        aria-label="Cài đặt giao diện sáng / tối"
        className="w-9 h-9 rounded-full grid place-items-center text-white/80 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
      >
        {theme === 'dark' ? <Settings className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        <span className="sr-only">{theme === 'dark' ? 'Dark' : 'Light'}</span>
      </button>
    </aside>
  );
};
