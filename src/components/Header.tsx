import { useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import { LOGO_URL } from '../data/catalog';
import { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onOpenPost: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'market', label: 'বাজার' },
  { id: 'breeds', label: 'জাতসমূহ' },
  { id: 'tools', label: 'ক্যালকুলেটর' },
  { id: 'my-ads', label: 'অ্যাকাউন্ট' },
  { id: 'saved', label: 'সংরক্ষিত' },
];

export function Header({ activeView, onChangeView, onOpenPost }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppView) => {
    onChangeView(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-[#094C1D] via-[#0F722B] to-[#0B5A21] border-b-[3px] border-[#E8590C] shadow-[0_6px_20px_-8px_rgba(9,62,24,0.45)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Title with Logo */}
        <button
          type="button"
          onClick={() => handleNav('market')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
        >
          <span className="w-10 h-10 rounded-full bg-white p-0.5 shadow-sm shrink-0 overflow-hidden flex items-center justify-center">
            <img
              src={LOGO_URL}
              alt="Khamar Hat"
              className="w-full h-full rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          </span>
          <span className="text-[19px] font-bold tracking-tight text-white group-hover:text-[#FFE3CF] transition-colors whitespace-nowrap shrink-0">
            Khamar Hat
          </span>
        </button>

        {/* Zone 2: Clean single-line typography nav links */}
        <nav
          aria-label="প্রধান মেনু"
          className="hidden md:flex items-center gap-7 text-[15px] font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-white font-semibold'
                    : 'text-[#E1F2E4] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[19px] h-[3px] bg-[#FF9248]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPost}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E8590C] hover:bg-[#FF6B1A] text-white text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>বিজ্ঞাপন দিন</span>
          </button>
          <button
            type="button"
            aria-label={mobileOpen ? 'মেনু বন্ধ করুন' : 'মেনু খুলুন'}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-white hover:bg-white/15 transition-colors shrink-0 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="মোবাইল মেনু"
          className="md:hidden bg-[#083F18] border-t border-white/15 px-4 py-3 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-left px-3 py-2.5 rounded-lg text-[15px] transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#E8590C] text-white font-semibold'
                    : 'text-[#E5F4E8] hover:bg-white/10 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
