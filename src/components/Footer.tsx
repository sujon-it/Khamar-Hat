import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import { CATEGORIES, LOGO_URL } from '../data/catalog';
import { AnimalCategoryId, AppView } from '../types';

const HELP_EMAIL = 'sm@khamarhat.com';

interface FooterProps {
  onSelectCategory: (cat: AnimalCategoryId) => void;
  onChangeView: (view: AppView) => void;
  onOpenPost: () => void;
}

export function Footer({ onSelectCategory, onChangeView, onOpenPost }: FooterProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(HELP_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <footer className="bg-gradient-to-b from-[#0A4A1C] to-[#073413] text-white border-t-[4px] border-[#E8590C] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand Summary */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-3.5">
            <span className="w-12 h-12 rounded-full bg-white p-0.5 shadow-md shrink-0 overflow-hidden flex items-center justify-center">
              <img
                src={LOGO_URL}
                alt="Khamar Hat"
                className="w-full h-full rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            </span>
            <div>
              <div className="text-xl font-bold text-white tracking-tight">
                Khamar Hat · খামার হাট
              </div>
              <div className="text-xs text-[#BFE2C6]">
                বাংলাদেশের সরাসরি খামারি ও পাইকারি বাজার
              </div>
            </div>
          </div>

          <p className="text-sm text-[#D6EBDA] leading-relaxed max-w-sm">
            কোনো মধ্যস্বত্বভোগী বা কমিশন ছাড়াই সরাসরি খামারির কাছ থেকে গরু, ছাগল, হাঁস,
            মুরগি, কবুতর ও কোয়েল পাখি কেনাবেচার আধুনিক ডিজিটাল হাট।
          </p>

          <button
            type="button"
            onClick={onOpenPost}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#E8590C] hover:bg-[#FF6B1A] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>বিনামূল্যে বিজ্ঞাপন পোস্ট করুন</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {/* Categories */}
        <div className="lg:col-span-2">
          <h4 className="text-sm font-bold text-[#FFAD73] mb-3.5">পশু ও পাখির বিভাগ</h4>
          <ul className="space-y-2.5 text-sm text-[#DCEEE0]">
            {CATEGORIES.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    onChangeView('market');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#FFAD73] transition-colors cursor-pointer"
                >
                  {cat.bn} <span className="text-[#A8CFB0] tabular-nums">({cat.breeds.length}টি)</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Quick Links */}
        <div className="lg:col-span-3">
          <h4 className="text-sm font-bold text-[#FFAD73] mb-3.5">প্রয়োজনীয় লিংক</h4>
          <ul className="space-y-2.5 text-sm text-[#DCEEE0]">
            <li>
              <button
                type="button"
                onClick={() => {
                  onChangeView('market');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#FFAD73] transition-colors cursor-pointer"
              >
                সর্বশেষ বিজ্ঞাপন সমূহ
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onChangeView('breeds');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#FFAD73] transition-colors cursor-pointer"
              >
                বাংলাদেশের সব জাতের তালিকা
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onChangeView('tools');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#FFAD73] transition-colors cursor-pointer"
              >
                লাইভ ওজন ও খামার ক্যালকুলেটর
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onChangeView('saved');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#FFAD73] transition-colors cursor-pointer"
              >
                সংরক্ষিত তালিকা
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  onChangeView('my-ads');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#FFAD73] transition-colors cursor-pointer"
              >
                অ্যাকাউন্ট খুলুন / লগইন
              </button>
            </li>
          </ul>
        </div>

        {/* Help Center */}
        <div className="lg:col-span-3 space-y-3">
          <h4 className="text-sm font-bold text-[#FFAD73]">হেল্প সেন্টার (Help Center)</h4>
          <p className="text-sm text-[#DCEEE0] leading-relaxed">
            বিজ্ঞাপন, অ্যাকাউন্ট বা যেকোনো সহায়তার জন্য সরাসরি আমাদের ইমেইলে যোগাযোগ করুন:
          </p>
          <div className="flex items-center gap-2">
            <a
              href={`mailto:${HELP_EMAIL}`}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium text-white transition-colors min-w-0 truncate"
            >
              <Mail className="w-4 h-4 text-[#FFAD73] shrink-0" />
              <span className="truncate">{HELP_EMAIL}</span>
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="ইমেইল কপি করুন"
              title={copiedEmail ? 'কপি হয়েছে' : 'ইমেইল কপি করুন'}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors shrink-0 cursor-pointer"
            >
              {copiedEmail ? (
                <Check className="w-4 h-4 text-[#6BE186]" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          {copiedEmail && (
            <p className="text-xs text-[#A8E6B5]">ইমেইল কপি করা হয়েছে</p>
          )}
          <p className="text-xs text-[#A8CFB0] pt-1 leading-relaxed">
            নিরাপদ লেনদেনের পরামর্শ: টাকা পাঠানোর আগে সরাসরি খামারে গিয়ে পশুর স্বাস্থ্য, ওজন ও
            কাগজপত্র যাচাই করে নিন।
          </p>
        </div>
      </div>

      <div className="bg-[#05260E] border-t border-white/10 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#B9DABF]">
          <span>© ২০২৬ Khamar Hat (খামার হাট)। সর্বস্বত্ব সংরক্ষিত।</span>
          <span>সরাসরি খামারি যোগাযোগ · কমিশনমুক্ত কেনাবেচা</span>
        </div>
      </div>
    </footer>
  );
}
