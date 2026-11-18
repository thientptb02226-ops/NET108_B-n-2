import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { DarkGreenHeader } from '../common/DarkGreenHeader';
import { UserProfile } from '../../types';

export interface LibraryBook {
  id: string;
  slug: string;
  title: string;
  author: string;
  coverImage: string;
  hasFreeSample: boolean;
  category: string;
}

const LIBRARY_BOOKS_FIXTURE: LibraryBook[] = [
  {
    id: 'lib-01',
    slug: 'rung-va-con-nguoi',
    title: 'Rừng và Con Người',
    author: 'Lê An',
    coverImage: '/assets/reading/cover_rung_con_nguoi_hires.jpg',
    hasFreeSample: true,
    category: 'Văn học',
  },
  {
    id: 'lib-02',
    slug: 'nhung-dem-trong-rung',
    title: 'Những Đêm Trong Rừng',
    author: 'Lê An',
    coverImage: '/assets/reading/cover_nhung_dem_trong_rung_hires.jpg',
    hasFreeSample: true,
    category: 'Văn học',
  },
  {
    id: 'lib-03',
    slug: 'hanh-trinh-y-tuong',
    title: 'Hành Trình Của Một Ý Tưởng',
    author: 'Minh Đăng',
    coverImage: '/assets/reading/cover_hanh_trinh_y_tuong_hires.jpg',
    hasFreeSample: true,
    category: 'Phi hư cấu',
  },
  {
    id: 'lib-04',
    slug: 'song-cham',
    title: 'Sống Chậm',
    author: 'Thảo Nguyên',
    coverImage: '/assets/reading/cover_song_cham_hires.jpg',
    hasFreeSample: false,
    category: 'Kỹ năng sống',
  },
  {
    id: 'lib-05',
    slug: 'tri-tue-thien-nhien',
    title: 'Trí Tuệ Thiên Nhiên',
    author: 'Hoàng Nam',
    coverImage: '/assets/reading/cover_tri_tue_thien_nhien_hires.jpg',
    hasFreeSample: true,
    category: 'Khoa học',
  },
  {
    id: 'lib-06',
    slug: 'viet-de-hieu-minh',
    title: 'Viết Để Hiểu Mình',
    author: 'An Nhiên',
    coverImage: '/assets/reading/cover_viet_de_hieu_minh_hires.jpg',
    hasFreeSample: false,
    category: 'Kỹ năng sống',
  },
];

interface ReadingLibraryViewProps {
  onOpenBook: (slug: string) => void;
  onNavigate: (path: string) => void;
  currentUser: UserProfile | null;
  onOpenAuth: () => void;
}

export const ReadingLibraryView: React.FC<ReadingLibraryViewProps> = ({
  onOpenBook,
  onNavigate,
  currentUser,
  onOpenAuth,
}) => {
  const [filterSort, setFilterSort] = useState<'latest' | 'popular' | 'favorite'>('latest');
  const filteredBooks = LIBRARY_BOOKS_FIXTURE;

  return (
    <div className="min-h-screen bg-[#071C12] text-white flex flex-col font-sans select-none">
      {/* Dark Green Signature Header */}
      <DarkGreenHeader
        activeNav="library"
        onNavigate={onNavigate}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
      />

      {/* Hero Atmosphere Section (Matching Ảnh 4) */}
      <section className="relative w-full max-w-5xl mx-auto px-4 sm:px-6 pt-3 pb-2">
        <div className="relative w-full rounded-3xl overflow-hidden shadow-2xl border border-emerald-900/40 bg-[#082417]">
          <img
            src="/assets/reading/library_hero_hires.png"
            alt="Thư viện đọc Net108Khai - Một thế giới đọc đắm chìm"
            className="w-full h-auto object-contain block"
          />
        </div>
      </section>

      {/* Main Library Book Grid Section (Matching Ảnh 4) */}
      <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-4 flex-1">
        {/* Section Heading & Sort Filter */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-emerald-950/80 pb-3 mb-5">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-white tracking-tight">
            Sách trong thư viện
          </h2>

          <div className="flex items-center gap-5 text-xs font-medium text-white/70">
            <button
              onClick={() => setFilterSort('latest')}
              className={`pb-1 transition-colors cursor-pointer relative ${
                filterSort === 'latest'
                  ? 'text-white font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-emerald-400'
                  : 'hover:text-white'
              }`}
            >
              Mới cập nhật
            </button>
            <button
              onClick={() => setFilterSort('popular')}
              className={`pb-1 transition-colors cursor-pointer relative ${
                filterSort === 'popular'
                  ? 'text-white font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-emerald-400'
                  : 'hover:text-white'
              }`}
            >
              Được đọc nhiều
            </button>
            <button
              onClick={() => setFilterSort('favorite')}
              className={`pb-1 flex items-center gap-1 transition-colors cursor-pointer relative ${
                filterSort === 'favorite'
                  ? 'text-white font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-emerald-400'
                  : 'hover:text-white'
              }`}
            >
              <span>Yêu thích</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* 6 Book Cards Grid (Matching Ảnh 4 exactly) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
          {filteredBooks.map((book) => (
            <div
              key={book.id}
              onClick={() => onOpenBook(book.slug)}
              className="group flex flex-col cursor-pointer transition-all duration-200 hover:-translate-y-1.5"
            >
              {/* Cover Card with Authentic Artwork */}
              <div className="relative aspect-[70/110] w-full rounded-2xl overflow-hidden shadow-lg border border-white/10 bg-[#0B2A1B] group-hover:border-emerald-400/50 group-hover:shadow-emerald-900/50">
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};
