import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowRight,
  ArrowUp,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Scale,
  Search,
  SlidersHorizontal,
  UserCog,
  UserPlus,
} from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { BreedsDirectoryView } from './components/BreedsDirectoryView';
import { CompareModal } from './components/CompareModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FarmToolsView } from './components/FarmToolsView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ListingCard } from './components/ListingCard';
import { ListingDetailModal } from './components/ListingDetailModal';
import { PostListingModal } from './components/PostListingModal';
import {
  BD_DIVISIONS,
  CATEGORIES,
  CATEGORY_MAP,
  PURPOSE_LABELS,
  SAMPLE_STARTER_LISTINGS,
} from './data/catalog';
import { auth, googleProvider } from './firebase';
import {
  ensureUserProfile,
  fetchActiveListings,
  fetchUserFavorites,
  fetchUserListings,
  removeListing,
  toggleFavorite,
  updateListingStatus,
} from './services/listings';
import {
  AnimalCategoryId,
  AppView,
  Listing,
  ListingPurpose,
  UserProfile,
} from './types';

type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'qty_desc';

const LOCAL_SAVED_KEY = 'khamarhat_saved_ids';

function buildStarterListings(): Listing[] {
  const now = Date.now();
  return SAMPLE_STARTER_LISTINGS.map((item, idx) => ({
    ...item,
    id: `sample_${item.category}_${idx + 1}`,
    ownerId: 'sample_owner',
    createdAtMs: now - (idx + 1) * 3600 * 1000,
    updatedAtMs: now - (idx + 1) * 3600 * 1000,
  }));
}

function KhamarHatApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [activeView, setActiveView] = useState<AppView>('market');
  const [liveListings, setLiveListings] = useState<Listing[]>([]);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_SAVED_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((x): x is string => typeof x === 'string' && /^[a-zA-Z0-9_\-]{1,128}$/.test(x))
        .slice(0, 100);
    } catch {
      return [];
    }
  });

  // Marketplace Filters
  const [selectedCategory, setSelectedCategory] = useState<AnimalCategoryId | 'all'>('all');
  const [selectedBreed, setSelectedBreed] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDivision, setSelectedDivision] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedPurpose, setSelectedPurpose] = useState<ListingPurpose | 'all'>('all');
  const [onlyVaccinated, setOnlyVaccinated] = useState(false);
  const [onlyDelivery, setOnlyDelivery] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Modals & Interactive States
  const [postOpen, setPostOpen] = useState(false);
  const [postInitCategory, setPostInitCategory] = useState<AnimalCategoryId>('cow');
  const [postInitBreed, setPostInitBreed] = useState<string>('');
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [detailListing, setDetailListing] = useState<Listing | null>(null);
  const [compareItems, setCompareItems] = useState<Listing[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<'signup' | 'login'>('signup');
  const [toast, setToast] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const deferredSearch = useDeferredValue(searchQuery);
  const totalBreedCount = useMemo(
    () => CATEGORIES.reduce((sum, c) => sum + c.breeds.length, 0),
    []
  );
  const starterListings = useMemo(() => buildStarterListings(), []);

  // Lock body scroll & support Escape key when any modal is open
  const anyModalOpen = postOpen || Boolean(detailListing) || compareOpen || accountOpen;
  useEffect(() => {
    if (!anyModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (compareOpen) setCompareOpen(false);
        else if (accountOpen) setAccountOpen(false);
        else if (detailListing) setDetailListing(null);
        else if (postOpen) {
          setPostOpen(false);
          setEditingListing(null);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [anyModalOpen, compareOpen, accountOpen, detailListing, postOpen]);

  // Show subtle scroll-to-top button after scrolling down
  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 520);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        try {
          const [prof, favs, mine] = await Promise.all([
            ensureUserProfile(u),
            fetchUserFavorites(u.uid),
            fetchUserListings(u.uid),
          ]);
          setProfile(prof);
          setSavedIds((prev) => Array.from(new Set([...favs, ...prev.filter((id) => id.startsWith('sample_'))])));
          setMyListings(mine);
        } catch (err) {
          console.error('Failed loading user state', err);
        }
      } else {
        setProfile(null);
        setMyListings([]);
      }
    });
    return unsub;
  }, []);

  // Initial public listings fetch
  useEffect(() => {
    let active = true;
    setLoadingListings(true);
    fetchActiveListings(60)
      .then((items) => {
        if (active) setLiveListings(items);
      })
      .catch(() => {
        // Keep starter listings visible on offline/initial load
      })
      .finally(() => {
        if (active) setLoadingListings(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist sample favorites for guests
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore storage errors
    }
  }, [savedIds]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('সফলভাবে সাইন ইন হয়েছে!');
    } catch {
      showToast('সাইন ইন বাতিল হয়েছে বা সম্পন্ন করা যায়নি।');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('সাইন আউট সম্পন্ন হয়েছে।');
    } catch {
      showToast('সাইন আউট করা যায়নি।');
    }
  };

  // Merge live Firestore listings first, then sample preview cards if fewer live ads exist
  const allDisplayListings = useMemo(() => {
    if (liveListings.length >= 6) return liveListings;
    return [...liveListings, ...starterListings];
  }, [liveListings, starterListings]);

  const districtsForSelectedDiv = useMemo(
    () => (selectedDivision === 'all' ? [] : BD_DIVISIONS[selectedDivision] || []),
    [selectedDivision]
  );

  const currentCategoryBreeds = useMemo(
    () => (selectedCategory === 'all' ? [] : CATEGORY_MAP[selectedCategory].breeds),
    [selectedCategory]
  );

  const filteredListings = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const list = allDisplayListings.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedBreed !== 'all' && item.breed !== selectedBreed) return false;
      if (selectedDivision !== 'all' && item.division !== selectedDivision) return false;
      if (selectedDistrict !== 'all' && item.district !== selectedDistrict) return false;
      if (selectedPurpose !== 'all' && item.purpose !== selectedPurpose) return false;
      if (onlyVaccinated && !item.vaccinated) return false;
      if (onlyDelivery && !item.deliveryAvailable) return false;
      if (q) {
        const hay = `${item.title} ${item.breed} ${CATEGORY_MAP[item.category].bn} ${CATEGORY_MAP[item.category].en} ${item.district} ${item.upazila} ${item.farmName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      // Keep live ads ahead of sample ads when sorting by newest
      if (sortBy === 'newest') {
        if (Boolean(a.isSample) !== Boolean(b.isSample)) {
          return a.isSample ? 1 : -1;
        }
        return b.createdAtMs - a.createdAtMs;
      }
      if (sortBy === 'price_asc') {
        const pa = a.priceType === 'negotiable' || a.priceAmount <= 0 ? Number.MAX_SAFE_INTEGER : a.priceAmount;
        const pb = b.priceType === 'negotiable' || b.priceAmount <= 0 ? Number.MAX_SAFE_INTEGER : b.priceAmount;
        return pa - pb;
      }
      if (sortBy === 'price_desc') {
        return b.priceAmount - a.priceAmount;
      }
      if (sortBy === 'qty_desc') {
        return b.quantity - a.quantity;
      }
      return 0;
    });
  }, [
    allDisplayListings,
    selectedCategory,
    selectedBreed,
    selectedDivision,
    selectedDistrict,
    selectedPurpose,
    onlyVaccinated,
    onlyDelivery,
    deferredSearch,
    sortBy,
  ]);

  const savedListings = useMemo(
    () => allDisplayListings.filter((item) => savedIds.includes(item.id)),
    [allDisplayListings, savedIds]
  );

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedBreed !== 'all' ||
    selectedDivision !== 'all' ||
    selectedDistrict !== 'all' ||
    selectedPurpose !== 'all' ||
    onlyVaccinated ||
    onlyDelivery ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedBreed('all');
    setSelectedDivision('all');
    setSelectedDistrict('all');
    setSelectedPurpose('all');
    setOnlyVaccinated(false);
    setOnlyDelivery(false);
    setSearchQuery('');
    setSortBy('newest');
  };

  const handleSelectCategory = (cat: AnimalCategoryId | 'all') => {
    setSelectedCategory(cat);
    setSelectedBreed('all');
  };

  const handleToggleSave = useCallback(
    async (listingId: string) => {
      let currentlySaved = false;
      setSavedIds((prev) => {
        currentlySaved = prev.includes(listingId);
        return currentlySaved
          ? prev.filter((id) => id !== listingId)
          : [...prev, listingId];
      });
      showToast(
        currentlySaved
          ? 'সংরক্ষিত তালিকা থেকে সরানো হয়েছে'
          : 'বিজ্ঞাপনটি সংরক্ষণ করা হয়েছে'
      );

      if (user && !listingId.startsWith('sample_')) {
        try {
          await toggleFavorite(user.uid, listingId, currentlySaved);
        } catch {
          setSavedIds((prev) =>
            currentlySaved
              ? [...prev, listingId]
              : prev.filter((id) => id !== listingId)
          );
          showToast('সংরক্ষণ আপডেট করা যায়নি।');
        }
      }
    },
    [user, showToast]
  );

  const handleToggleCompare = useCallback(
    (listing: Listing) => {
      setCompareItems((prev) => {
        const exists = prev.some((i) => i.id === listing.id);
        if (exists) return prev.filter((i) => i.id !== listing.id);
        if (prev.length >= 3) {
          showToast('সর্বোচ্চ ৩টি বিজ্ঞাপন একসাথে তুলনা করা যাবে।');
          return prev;
        }
        return [...prev, listing];
      });
    },
    [showToast]
  );

  const openPostModal = (cat?: AnimalCategoryId, breed = '', editItem: Listing | null = null) => {
    setEditingListing(editItem);
    setPostInitCategory(cat || (selectedCategory !== 'all' ? selectedCategory : 'cow'));
    setPostInitBreed(breed);
    setPostOpen(true);
  };

  const handleListingSaved = (saved: Listing, isEdit: boolean) => {
    if (isEdit) {
      setLiveListings((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
      setMyListings((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
      if (detailListing?.id === saved.id) setDetailListing(saved);
      showToast('বিজ্ঞাপনটি সফলভাবে আপডেট হয়েছে!');
    } else {
      setLiveListings((prev) => [saved, ...prev]);
      setMyListings((prev) => [saved, ...prev]);
      setActiveView('market');
      setSelectedCategory('all');
      setSelectedBreed('all');
      showToast('আপনার বিজ্ঞাপন সফলভাবে প্রকাশিত হয়েছে!');
    }
  };

  const handleMarkSold = async (listing: Listing) => {
    try {
      await updateListingStatus(listing.id, 'sold');
      setLiveListings((prev) => prev.filter((i) => i.id !== listing.id));
      setMyListings((prev) =>
        prev.map((i) => (i.id === listing.id ? { ...i, status: 'sold' } : i))
      );
      setDetailListing((prev) =>
        prev && prev.id === listing.id ? { ...prev, status: 'sold' } : prev
      );
      showToast('বিজ্ঞাপনটি বিক্রিত হিসেবে চিহ্নিত হয়েছে।');
    } catch {
      showToast('স্ট্যাটাস আপডেট করা যায়নি।');
    }
  };

  const handleDeleteListing = async (listing: Listing) => {
    try {
      await removeListing(listing.id);
      setLiveListings((prev) => prev.filter((i) => i.id !== listing.id));
      setMyListings((prev) => prev.filter((i) => i.id !== listing.id));
      setDetailListing(null);
      showToast('বিজ্ঞাপনটি মুছে ফেলা হয়েছে।');
    } catch {
      showToast('বিজ্ঞাপনটি মুছে ফেলা যায়নি।');
    }
  };

  const scrollToFeed = () => {
    const el = document.getElementById('market-feed');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F5] text-[#112217]">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenPost={() => openPostModal()}
      />

      <main className="flex-1">
        {/* ================= MARKETPLACE VIEW ================= */}
        {activeView === 'market' && (
          <>
            {/* Storefront Hero (Balanced 2-column split with items-stretch) */}
            <section className="bg-gradient-to-b from-[#EDF5EC] via-white to-white border-b border-[#DCE4DA]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-6 lg:pt-11 lg:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                {/* Left Column: Dominant Headline + Integrated Search */}
                <div className="lg:col-span-6 flex flex-col justify-center">
                  <div className="text-[13px] font-semibold text-[#0F7A2E] mb-2">
                    বাংলাদেশের সরাসরি ডিজিটাল পশু ও পোল্ট্রি হাট
                  </div>
                  <h1 className="text-[clamp(2rem,3.6vw,3.1rem)] font-bold text-[#112217] leading-[1.15] tracking-tight mb-4 max-w-xl">
                    খামারের সেরা পশু ও পাখি কিনুন সরাসরি খামারির কাছ থেকে
                  </h1>
                  <p className="text-[15.5px] text-[#4A5F52] leading-relaxed mb-6 max-w-lg">
                    গরু, ছাগল, হাঁস, মুরগি, কবুতর ও কোয়েল পাখির সব দেশি-বিদেশি জাত,
                    নিজের ছবি ও পাইকারি ওজনের হিসাবসহ সম্পূর্ণ কমিশনমুক্ত কেনাবেচা।
                  </p>

                  {/* Integrated Search Control */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      scrollToFeed();
                    }}
                    className="flex flex-col sm:flex-row gap-2 bg-[#F6F8F5] p-2 rounded-xl border border-[#DCE4DA] max-w-xl"
                  >
                    <div className="relative flex-1 min-w-0">
                      <Search className="w-4 h-4 text-[#5F7366] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="জাত, জেলা বা শিরোনাম লিখুন (যেমন: শাহীওয়াল, সোনালি)"
                        className="w-full h-11 pl-9 pr-3 bg-white rounded-lg border border-[#DCE4DA] text-sm outline-none focus:border-[#0F7A2E]"
                      />
                    </div>
                    <select
                      aria-label="পশুর বিভাগ নির্বাচন"
                      value={selectedCategory}
                      onChange={(e) => handleSelectCategory(e.target.value as AnimalCategoryId | 'all')}
                      className="h-11 px-3 bg-white rounded-lg border border-[#DCE4DA] text-sm text-[#112217] outline-none focus:border-[#0F7A2E] sm:w-36 shrink-0"
                    >
                      <option value="all">সব বিভাগ</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.bn}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="h-11 px-5 rounded-lg bg-[#0F7A2E] hover:bg-[#0A5820] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      খুঁজুন
                    </button>
                  </form>

                  {/* Secondary Quiet Links */}
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-5 text-sm font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('breeds');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 text-[#0F7A2E] hover:underline cursor-pointer"
                    >
                      <span>সব জাতের তালিকা দেখুন</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveView('tools');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="text-[#4A5F52] hover:text-[#112217] transition-colors cursor-pointer"
                    >
                      গরুর ওজন ও লাভ ক্যালকুলেটর
                    </button>
                    {!user && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountTab('signup');
                          setAccountOpen(true);
                        }}
                        className="inline-flex items-center gap-1 text-[#E8590C] hover:underline cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>অ্যাকাউন্ট খুলুন</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Column: 6-Category Photo Showcase Grid */}
                <div className="lg:col-span-6 grid grid-cols-3 gap-2.5 sm:gap-3">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        handleSelectCategory(cat.id);
                        scrollToFeed();
                      }}
                      className="group relative aspect-[4/3] lg:aspect-auto lg:min-h-[145px] rounded-xl overflow-hidden bg-[#E9EFE7] text-left cursor-pointer"
                    >
                      <img
                        src={cat.image}
                        alt={cat.bn}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                      <div className="absolute bottom-2.5 left-3 right-2 text-white">
                        <div className="text-[15px] font-bold leading-tight">{cat.bn}</div>
                        <div className="text-[11.5px] text-white/85 tabular-nums">
                          {cat.breeds.length}টি জাত
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Full-width 4-Column Market Summary Strip */}
              <div className="border-t border-[#E2EAE0] bg-[#FAFBF9]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x divide-[#DCE4DA]">
                  <div className="lg:pr-6">
                    <div className="text-[17px] font-bold text-[#0F7A2E] tabular-nums">৬টি বিভাগ</div>
                    <div className="text-[12.5px] text-[#4A5F52]">গরু, ছাগল, হাঁস, মুরগি, কবুতর ও কোয়েল</div>
                  </div>
                  <div className="lg:px-6">
                    <div className="text-[17px] font-bold text-[#0F7A2E] tabular-nums">{totalBreedCount}+ জাত</div>
                    <div className="text-[12.5px] text-[#4A5F52]">বাংলাদেশের সব দেশি ও বিদেশি জাত</div>
                  </div>
                  <div className="lg:px-6">
                    <div className="text-[17px] font-bold text-[#112217]">সরাসরি যোগাযোগ</div>
                    <div className="text-[12.5px] text-[#4A5F52]">এক ক্লিকে কল, WhatsApp ও দাম প্রস্তাব</div>
                  </div>
                  <div className="lg:pl-6">
                    <div className="text-[17px] font-bold text-[#E8590C]">০% কমিশন</div>
                    <div className="text-[12.5px] text-[#4A5F52]">বিনামূল্যে ছবি দিয়ে বিজ্ঞাপন পোস্ট</div>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Category Strip + Breed Selector + Feed */}
            <section id="market-feed" className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-4">
              {/* Category Tabs */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => handleSelectCategory('all')}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'bg-[#0F7A2E] text-white'
                        : 'bg-white border border-[#DCE4DA] text-[#112217] hover:bg-[#EEF5EE]'
                    }`}
                  >
                    সবগুলো
                  </button>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selectedCategory === cat.id
                          ? 'bg-[#0F7A2E] text-white'
                          : 'bg-white border border-[#DCE4DA] text-[#112217] hover:bg-[#EEF5EE]'
                      }`}
                    >
                      {cat.bn}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((p) => !p)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      showAdvancedFilters
                        ? 'border-[#0F7A2E] bg-[#EEF5EE] text-[#0F7A2E]'
                        : 'border-[#DCE4DA] bg-white text-[#112217] hover:bg-[#F6F8F5]'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>এলাকা ও ফিল্টার</span>
                  </button>
                  <select
                    aria-label="সাজানোর ধরন"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="h-10 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm text-[#112217] outline-none focus:border-[#0F7A2E]"
                  >
                    <option value="newest">সর্বশেষ পোস্ট</option>
                    <option value="price_asc">দাম: কম থেকে বেশি</option>
                    <option value="price_desc">দাম: বেশি থেকে কম</option>
                    <option value="qty_desc">বেশি সংখ্যা</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Breed Filter Bar when a specific animal is selected */}
              {selectedCategory !== 'all' && (
                <div className="mb-5 p-3.5 rounded-xl bg-white border border-[#DCE4DA]">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="text-xs font-bold text-[#112217]">
                      {CATEGORY_MAP[selectedCategory].bn}-এর জাত নির্বাচন করুন ({currentCategoryBreeds.length}টি)
                    </div>
                    <button
                      type="button"
                      onClick={() => openPostModal(selectedCategory, selectedBreed === 'all' ? '' : selectedBreed)}
                      className="text-xs font-semibold text-[#E8590C] hover:underline cursor-pointer"
                    >
                      + {CATEGORY_MAP[selectedCategory].bn}-এর বিজ্ঞাপন দিন
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    <button
                      type="button"
                      onClick={() => setSelectedBreed('all')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selectedBreed === 'all'
                          ? 'bg-[#112217] text-white'
                          : 'bg-[#F6F8F5] text-[#4A5F52] hover:bg-[#E7EDE6] hover:text-[#112217]'
                      }`}
                    >
                      সব জাত
                    </button>
                    {currentCategoryBreeds.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setSelectedBreed(b.bn)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          selectedBreed === b.bn
                            ? 'bg-[#112217] text-white'
                            : 'bg-[#F6F8F5] text-[#4A5F52] hover:bg-[#E7EDE6] hover:text-[#112217]'
                        }`}
                      >
                        {b.bn}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Advanced Area & Attribute Filter Panel */}
              {showAdvancedFilters && (
                <div className="mb-6 p-4 rounded-xl bg-white border border-[#DCE4DA] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 items-end">
                  <div>
                    <label htmlFor="f-div" className="block text-xs font-semibold text-[#4A5F52] mb-1">
                      বিভাগ
                    </label>
                    <select
                      id="f-div"
                      value={selectedDivision}
                      onChange={(e) => {
                        setSelectedDivision(e.target.value);
                        setSelectedDistrict('all');
                      }}
                      className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm outline-none focus:border-[#0F7A2E]"
                    >
                      <option value="all">সারা বাংলাদেশ</option>
                      {Object.keys(BD_DIVISIONS).map((div) => (
                        <option key={div} value={div}>
                          {div}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="f-dist" className="block text-xs font-semibold text-[#4A5F52] mb-1">
                      জেলা
                    </label>
                    <select
                      id="f-dist"
                      disabled={selectedDivision === 'all'}
                      value={selectedDistrict}
                      onChange={(e) => setSelectedDistrict(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm outline-none focus:border-[#0F7A2E] disabled:opacity-50"
                    >
                      <option value="all">সব জেলা</option>
                      {districtsForSelectedDiv.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="f-purpose" className="block text-xs font-semibold text-[#4A5F52] mb-1">
                      উদ্দেশ্য
                    </label>
                    <select
                      id="f-purpose"
                      value={selectedPurpose}
                      onChange={(e) => setSelectedPurpose(e.target.value as ListingPurpose | 'all')}
                      className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm outline-none focus:border-[#0F7A2E]"
                    >
                      <option value="all">সব ধরন</option>
                      {(Object.keys(PURPOSE_LABELS) as ListingPurpose[]).map((p) => (
                        <option key={p} value={p}>
                          {PURPOSE_LABELS[p]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5 text-sm">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlyVaccinated}
                        onChange={(e) => setOnlyVaccinated(e.target.checked)}
                        className="w-4 h-4 accent-[#0F7A2E]"
                      />
                      <span>শুধু ভ্যাকসিনযুক্ত</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={onlyDelivery}
                        onChange={(e) => setOnlyDelivery(e.target.checked)}
                        className="w-4 h-4 accent-[#0F7A2E]"
                      />
                      <span>ডেলিভারি সুবিধাসহ</span>
                    </label>
                  </div>

                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DCE4DA] text-sm font-medium text-[#112217] hover:bg-[#F6F8F5] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>রিসেট</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Feed Section Header */}
              <div className="flex items-baseline justify-between gap-4 mb-5">
                <div className="flex items-baseline gap-3">
                  <h2 className="text-xl font-bold text-[#112217]">বিজ্ঞাপন সমূহ</h2>
                  <span className="text-sm text-[#5F7366] tabular-nums">
                    {filteredListings.length}টি ফলাফল
                  </span>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-semibold text-[#0F7A2E] hover:underline cursor-pointer"
                  >
                    সব ফিল্টার মুছুন
                  </button>
                )}
              </div>

              {/* Listings Grid */}
              {loadingListings && liveListings.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="bg-white border border-[#DCE4DA] rounded-xl overflow-hidden animate-pulse"
                    >
                      <div className="aspect-[4/3] bg-[#E6ECE5]" />
                      <div className="p-4 space-y-3">
                        <div className="h-3.5 bg-[#E6ECE5] rounded w-1/2" />
                        <div className="h-5 bg-[#E6ECE5] rounded w-4/5" />
                        <div className="h-10 bg-[#F0F4EF] rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredListings.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      isSaved={savedIds.includes(listing.id)}
                      isCompared={compareItems.some((c) => c.id === listing.id)}
                      onOpen={setDetailListing}
                      onToggleSave={handleToggleSave}
                      onToggleCompare={handleToggleCompare}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-[#DCE4DA] rounded-2xl p-12 text-center">
                  <h3 className="text-lg font-bold text-[#112217] mb-2">
                    এই ফিল্টারে এখনো কোনো বিজ্ঞাপন নেই
                  </h3>
                  <p className="text-sm text-[#4A5F52] mb-6 max-w-md mx-auto">
                    আপনার খামারের পশু বা পাখি এই বিভাগে প্রথম বিজ্ঞাপন হিসেবে যুক্ত করতে পারেন
                    অথবা ফিল্টার পরিবর্তন করে দেখুন।
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        openPostModal(
                          selectedCategory === 'all' ? 'cow' : selectedCategory,
                          selectedBreed === 'all' ? '' : selectedBreed
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#E8590C] hover:bg-[#C64606] text-white text-sm font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>প্রথম বিজ্ঞাপন দিন</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-5 py-2.5 rounded-lg border border-[#DCE4DA] text-sm font-semibold text-[#112217] hover:bg-[#F6F8F5] cursor-pointer"
                    >
                      সব বিজ্ঞাপন দেখুন
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* ================= BREEDS DIRECTORY VIEW ================= */}
        {activeView === 'breeds' && (
          <BreedsDirectoryView
            onBrowseBreed={(cat, breedName) => {
              setSelectedCategory(cat);
              setSelectedBreed(breedName);
              setActiveView('market');
              setTimeout(scrollToFeed, 80);
            }}
            onPostWithBreed={(cat, breedName) => openPostModal(cat, breedName)}
          />
        )}

        {/* ================= FARM CALCULATORS & RATES VIEW ================= */}
        {activeView === 'tools' && <FarmToolsView />}

        {/* ================= ACCOUNT & MY ADS VIEW ================= */}
        {activeView === 'my-ads' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            {!authReady ? (
              <div className="py-16 text-center text-sm text-[#4A5F52]">লোড হচ্ছে...</div>
            ) : !user ? (
              <div className="max-w-xl mx-auto bg-white border border-[#DCE4DA] rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-gradient-to-r from-[#094C1D] to-[#0F722B] text-white px-6 py-6 border-b-[3px] border-[#E8590C] text-center">
                  <h1 className="text-2xl font-bold mb-1">
                    খামার হাটে অ্যাকাউন্ট খুলুন
                  </h1>
                  <p className="text-sm text-[#DCEEE0]">
                    নিবন্ধিত অ্যাকাউন্ট ছাড়া কেউ বিজ্ঞাপন পোস্ট করতে পারবেন না
                  </p>
                </div>
                <div className="p-8 text-center space-y-5">
                  <p className="text-sm text-[#4A5F52] leading-relaxed max-w-md mx-auto">
                    মাত্র এক ক্লিকে Google দিয়ে বিনামূল্যে অ্যাকাউন্ট তৈরি করে আপনার খামারের
                    তথ্য সংরক্ষণ করুন এবং গরু, ছাগল, হাঁস, মুরগি, কবুতর ও কোয়েল পাখির
                    বিজ্ঞাপন প্রকাশ করুন।
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountTab('signup');
                        setAccountOpen(true);
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E8590C] hover:bg-[#FF6B1A] text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>নতুন অ্যাকাউন্ট খুলুন</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountTab('login');
                        setAccountOpen(true);
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#0F7A2E] text-[#0F7A2E] hover:bg-[#EEF5EE] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>লগইন করুন</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {/* Account Profile Card */}
                <div className="bg-white border border-[#DCE4DA] rounded-2xl p-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div>
                    <div className="text-xs font-semibold text-[#0F7A2E] mb-1">
                      নিবন্ধিত খামারি অ্যাকাউন্ট
                    </div>
                    <h1 className="text-2xl font-bold text-[#112217]">
                      {profile?.displayName || user.displayName}
                      {profile?.farmName && (
                        <span className="text-base font-medium text-[#4A5F52]"> · {profile.farmName}</span>
                      )}
                    </h1>
                    <p className="text-sm text-[#4A5F52] mt-1">
                      {user.email}
                      {profile?.phone && ` · ${profile.phone}`}
                      {profile?.district && ` · ${profile.upazila ? `${profile.upazila}, ` : ''}${profile.district}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAccountOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DCE4DA] bg-[#F6F8F5] hover:bg-[#EEF5EE] text-sm font-semibold text-[#112217] cursor-pointer"
                    >
                      <UserCog className="w-4 h-4 text-[#0F7A2E]" />
                      <span>প্রোফাইল সম্পাদনা</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openPostModal()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E8590C] hover:bg-[#FF6B1A] text-white text-sm font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>নতুন বিজ্ঞাপন</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DCE4DA] bg-white text-sm font-medium text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>সাইন আউট</span>
                    </button>
                  </div>
                </div>

                {/* Friendly Profile Completion Prompt */}
                {(!profile?.phone || !profile?.upazila) && (
                  <div className="mb-6 px-5 py-3.5 rounded-xl bg-[#EEF5EE] border border-[#CFE3D1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                    <span className="text-[#112217]">
                      দ্রুত বিজ্ঞাপন পোস্ট করতে আপনার মোবাইল নম্বর ও এলাকার তথ্য যুক্ত করে প্রোফাইল সম্পূর্ণ করুন।
                    </span>
                    <button
                      type="button"
                      onClick={() => setAccountOpen(true)}
                      className="text-[#0F7A2E] font-bold hover:underline whitespace-nowrap shrink-0 cursor-pointer text-left"
                    >
                      প্রোফাইল সম্পূর্ণ করুন →
                    </button>
                  </div>
                )}

                {/* Quick Account Summary Row */}
                <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-8">
                  <div className="bg-white border border-[#DCE4DA] rounded-xl p-4">
                    <div className="text-xs text-[#5F7366]">মোট বিজ্ঞাপন</div>
                    <div className="text-2xl font-bold text-[#112217] tabular-nums mt-0.5">
                      {myListings.length}
                    </div>
                  </div>
                  <div className="bg-white border border-[#DCE4DA] rounded-xl p-4">
                    <div className="text-xs text-[#5F7366]">সক্রিয় বিজ্ঞাপন</div>
                    <div className="text-2xl font-bold text-[#0F7A2E] tabular-nums mt-0.5">
                      {myListings.filter((l) => l.status === 'active').length}
                    </div>
                  </div>
                  <div className="bg-white border border-[#DCE4DA] rounded-xl p-4">
                    <div className="text-xs text-[#5F7366]">বিক্রিত</div>
                    <div className="text-2xl font-bold text-[#E8590C] tabular-nums mt-0.5">
                      {myListings.filter((l) => l.status === 'sold').length}
                    </div>
                  </div>
                </div>

                <h2 className="text-xl font-bold text-[#112217] mb-4">আমার বিজ্ঞাপন সমূহ</h2>

                {myListings.length === 0 ? (
                  <div className="bg-white border border-[#DCE4DA] rounded-2xl p-12 text-center">
                    <h2 className="text-lg font-bold text-[#112217] mb-2">
                      আপনি এখনো কোনো বিজ্ঞাপন পোস্ট করেননি
                    </h2>
                    <p className="text-sm text-[#4A5F52] mb-6">
                      গরু, ছাগল, হাঁস, মুরগি, কবুতর বা কোয়েল পাখির ছবি দিয়ে বিনামূল্যে
                      বিজ্ঞাপন প্রকাশ করুন।
                    </p>
                    <button
                      type="button"
                      onClick={() => openPostModal()}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#E8590C] hover:bg-[#C64606] text-white text-sm font-semibold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>প্রথম বিজ্ঞাপন দিন</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {myListings.map((listing) => (
                      <ListingCard
                        key={listing.id}
                        listing={listing}
                        isSaved={savedIds.includes(listing.id)}
                        isCompared={compareItems.some((c) => c.id === listing.id)}
                        onOpen={setDetailListing}
                        onToggleSave={handleToggleSave}
                        onToggleCompare={handleToggleCompare}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ================= SAVED VIEW ================= */}
        {activeView === 'saved' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
            <div className="pb-6 border-b border-[#DCE4DA] mb-6">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#112217]">
                সংরক্ষিত বিজ্ঞাপন
              </h1>
              <p className="text-sm text-[#4A5F52] mt-1 tabular-nums">
                মোট {savedListings.length}টি বিজ্ঞাপন সংরক্ষিত আছে
              </p>
            </div>
            {savedListings.length === 0 ? (
              <div className="bg-white border border-[#DCE4DA] rounded-2xl p-12 text-center">
                <h2 className="text-lg font-bold text-[#112217] mb-2">
                  কোনো বিজ্ঞাপন সংরক্ষণ করা নেই
                </h2>
                <p className="text-sm text-[#4A5F52] mb-6">
                  পছন্দের বিজ্ঞাপনের হার্ট আইকনে ক্লিক করে এখানে সংরক্ষণ করে রাখুন।
                </p>
                <button
                  type="button"
                  onClick={() => setActiveView('market')}
                  className="px-5 py-2.5 rounded-lg bg-[#0F7A2E] text-white text-sm font-semibold hover:bg-[#0A5820] cursor-pointer"
                >
                  বাজার দেখুন
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    isSaved={true}
                    isCompared={compareItems.some((c) => c.id === listing.id)}
                    onOpen={setDetailListing}
                    onToggleSave={handleToggleSave}
                    onToggleCompare={handleToggleCompare}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <Footer
        onSelectCategory={(cat) => handleSelectCategory(cat)}
        onChangeView={setActiveView}
        onOpenPost={() => openPostModal()}
      />

      {/* Floating Compare Tray (only appears when user selects items) */}
      {compareItems.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 bg-[#0A4A1C] text-white rounded-xl px-4 py-2.5 shadow-xl border border-[#E8590C]/60 flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm font-medium tabular-nums whitespace-nowrap">
            <Scale className="w-4 h-4 text-[#FFAD73]" />
            <span>{compareItems.length}টি তুলনার জন্য নির্বাচিত</span>
          </div>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="px-3.5 py-1.5 rounded-lg bg-[#E8590C] hover:bg-[#FF6B1A] text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            তুলনা করুন
          </button>
          <button
            type="button"
            onClick={() => setCompareItems([])}
            className="text-xs text-white/80 hover:text-white whitespace-nowrap cursor-pointer"
          >
            মুছুন
          </button>
        </div>
      )}

      {/* Subtle Scroll to Top Button */}
      {showScrollTop && compareItems.length === 0 && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="উপরে যান"
          title="উপরে যান"
          className="fixed bottom-5 right-5 z-30 w-11 h-11 rounded-full bg-[#0F7A2E] hover:bg-[#0A5820] text-white shadow-lg flex items-center justify-center transition-colors cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {/* Toast Notice */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-50 bg-[#093E18] text-white border border-[#E8590C] px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium"
        >
          {toast}
        </div>
      )}

      {/* Modals */}
      <PostListingModal
        open={postOpen}
        onClose={() => {
          setPostOpen(false);
          setEditingListing(null);
        }}
        userUid={user?.uid || null}
        userEmailVerified={Boolean(user?.emailVerified)}
        profile={profile}
        onSignIn={handleSignIn}
        onSaved={handleListingSaved}
        initialCategory={postInitCategory}
        initialBreed={postInitBreed}
        editingListing={editingListing}
      />

      <ListingDetailModal
        listing={detailListing}
        onClose={() => setDetailListing(null)}
        userUid={user?.uid || null}
        userName={profile?.displayName || user?.displayName || 'ক্রেতা'}
        isSaved={detailListing ? savedIds.includes(detailListing.id) : false}
        onToggleSave={handleToggleSave}
        onSignIn={handleSignIn}
        onEdit={(item) => {
          setDetailListing(null);
          openPostModal(item.category, item.breed, item);
        }}
        onMarkSold={handleMarkSold}
        onDelete={handleDeleteListing}
      />

      <CompareModal
        open={compareOpen}
        items={compareItems}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareItems((prev) => prev.filter((i) => i.id !== id))}
        onOpenListing={setDetailListing}
      />

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        userUid={user?.uid || null}
        profile={profile}
        initialTab={accountTab}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onProfileUpdated={(next) => {
          setProfile(next);
          showToast('প্রোফাইল তথ্য সফলভাবে আপডেট হয়েছে!');
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KhamarHatApp />
    </ErrorBoundary>
  );
}
