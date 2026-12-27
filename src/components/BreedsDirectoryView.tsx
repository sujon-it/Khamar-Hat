import { useMemo, useState } from 'react';
import { ArrowRight, Plus, Search } from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { AnimalCategoryId } from '../types';

interface BreedsDirectoryViewProps {
  onBrowseBreed: (category: AnimalCategoryId, breed: string) => void;
  onPostWithBreed: (category: AnimalCategoryId, breed: string) => void;
}

export function BreedsDirectoryView({
  onBrowseBreed,
  onPostWithBreed,
}: BreedsDirectoryViewProps) {
  const [selectedCat, setSelectedCat] = useState<AnimalCategoryId | 'all'>('all');
  const [query, setQuery] = useState('');

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATEGORIES.filter((cat) => selectedCat === 'all' || cat.id === selectedCat).map(
      (cat) => ({
        ...cat,
        breeds: cat.breeds.filter((b) => {
          if (!q) return true;
          return (
            b.bn.toLowerCase().includes(q) ||
            b.en.toLowerCase().includes(q) ||
            b.origin.toLowerCase().includes(q) ||
            b.purpose.toLowerCase().includes(q)
          );
        }),
      })
    ).filter((cat) => cat.breeds.length > 0);
  }, [selectedCat, query]);

  const totalBreedCount = useMemo(
    () => CATEGORIES.reduce((sum, c) => sum + c.breeds.length, 0),
    []
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="max-w-3xl mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#112217] tracking-tight mb-2">
          বাংলাদেশের পশু ও পোল্ট্রি জাতসমূহ
        </h1>
        <p className="text-[15px] text-[#4A5F52] leading-relaxed">
          গরু, ছাগল, হাঁস, মুরগি, কবুতর ও কোয়েল পাখির মোট{' '}
          <strong className="text-[#0F7A2E] tabular-nums">{totalBreedCount}টি</strong>{' '}
          জনপ্রিয় দেশি ও বিদেশি জাতের তালিকা। যেকোনো জাতে ক্লিক করে সরাসরি বিজ্ঞাপন দেখুন বা
          পোস্ট করুন।
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat('all')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCat === 'all'
                ? 'bg-[#0F7A2E] text-white'
                : 'bg-white border border-[#DCE4DA] text-[#112217] hover:bg-[#EEF5EE]'
            }`}
          >
            সব বিভাগ
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCat(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCat === cat.id
                  ? 'bg-[#0F7A2E] text-white'
                  : 'bg-white border border-[#DCE4DA] text-[#112217] hover:bg-[#EEF5EE]'
              }`}
            >
              {cat.bn}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80 shrink-0">
          <Search className="w-4 h-4 text-[#5F7366] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="জাতের নাম খুঁজুন (যেমন: শাহীওয়াল, সোনালি)..."
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#DCE4DA] bg-white text-sm outline-none focus:border-[#0F7A2E]"
          />
        </div>
      </div>

      {/* Categories & Breed Tables */}
      <div className="space-y-12">
        {filteredCategories.map((cat) => (
          <div key={cat.id}>
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#DCE4DA] mb-5">
              <div className="flex items-center gap-3.5">
                <img
                  src={cat.image}
                  alt={cat.bn}
                  referrerPolicy="no-referrer"
                  className="w-14 h-11 rounded-lg object-cover border border-[#DCE4DA] shrink-0"
                />
                <div>
                  <h2 className="text-xl font-bold text-[#112217]">
                    {cat.bn} · {cat.en}
                  </h2>
                  <p className="text-xs text-[#4A5F52]">
                    {cat.shortDesc} · মোট {cat.breeds.length}টি জাত
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onPostWithBreed(cat.id, cat.breeds[0].bn)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E8590C] hover:bg-[#C64606] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{cat.bn} বিক্রি করুন</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {cat.breeds.map((b) => (
                <div
                  key={b.id}
                  className="bg-white border border-[#DCE4DA] rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-[#0F7A2E]/60 transition-colors"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-[15px] font-bold text-[#112217]">{b.bn}</h3>
                    </div>
                    <div className="text-xs text-[#5F7366] mt-0.5">{b.en}</div>
                    <div className="text-[13px] text-[#4A5F52] mt-2">
                      উৎপত্তি: {b.origin} · ব্যবহার: {b.purpose}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-2 border-t border-[#EDF1EC] text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => onBrowseBreed(cat.id, b.bn)}
                      className="inline-flex items-center gap-1 text-[#0F7A2E] hover:underline cursor-pointer"
                    >
                      <span>বিজ্ঞাপন দেখুন</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onPostWithBreed(cat.id, b.bn)}
                      className="text-[#E8590C] hover:underline ml-auto cursor-pointer"
                    >
                      পোস্ট করুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {filteredCategories.length === 0 && (
          <div className="text-center py-16 text-sm text-[#4A5F52]">
            আপনার খোঁজা নামের সাথে কোনো জাত মেলেনি। অন্য নামে চেষ্টা করুন।
          </div>
        )}
      </div>
    </section>
  );
}
