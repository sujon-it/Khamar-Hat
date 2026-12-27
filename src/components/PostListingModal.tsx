import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ImagePlus, Loader2, LogIn, Star, Trash2, Upload, X } from 'lucide-react';
import {
  BD_DIVISIONS,
  CATEGORIES,
  CATEGORY_IMAGES,
  CATEGORY_MAP,
  PRICE_TYPE_LABELS,
  PURPOSE_LABELS,
  UNIT_LABELS,
} from '../data/catalog';
import { createListing, ListingInput, updateListing } from '../services/listings';
import {
  AnimalCategoryId,
  Listing,
  ListingPurpose,
  ListingUnit,
  PriceType,
  UserProfile,
} from '../types';
import { compressImageFile } from '../utils/image';

interface PostListingModalProps {
  open: boolean;
  onClose: () => void;
  userUid: string | null;
  userEmailVerified: boolean;
  profile: UserProfile | null;
  onSignIn: () => Promise<void>;
  onSaved: (listing: Listing, isEdit: boolean) => void;
  initialCategory?: AnimalCategoryId;
  initialBreed?: string;
  editingListing?: Listing | null;
}

export function PostListingModal({
  open,
  onClose,
  userUid,
  userEmailVerified,
  profile,
  onSignIn,
  onSaved,
  initialCategory = 'cow',
  initialBreed = '',
  editingListing = null,
}: PostListingModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [category, setCategory] = useState<AnimalCategoryId>(initialCategory);
  const [breed, setBreed] = useState<string>('');
  const [customBreed, setCustomBreed] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState<ListingUnit>('head');
  const [avgWeightKg, setAvgWeightKg] = useState('');
  const [ageText, setAgeText] = useState('');
  const [priceType, setPriceType] = useState<PriceType>('total');
  const [priceAmount, setPriceAmount] = useState('');
  const [purpose, setPurpose] = useState<ListingPurpose>('sale');
  const [division, setDivision] = useState('ঢাকা');
  const [district, setDistrict] = useState('ঢাকা');
  const [upazila, setUpazila] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [farmName, setFarmName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [vaccinated, setVaccinated] = useState(true);
  const [deliveryAvailable, setDeliveryAvailable] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const catMeta = CATEGORY_MAP[category];
  const districtsForDivision = useMemo(() => BD_DIVISIONS[division] || [], [division]);

  const totalWeightKg = useMemo(() => {
    const q = Number(quantity) || 0;
    const w = Number(avgWeightKg) || 0;
    return q > 0 && w > 0 ? Number((q * w).toFixed(2)) : 0;
  }, [quantity, avgWeightKg]);

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');

    if (editingListing) {
      setCategory(editingListing.category);
      const known = CATEGORY_MAP[editingListing.category].breeds.some(
        (b) => b.bn === editingListing.breed
      );
      if (known) {
        setBreed(editingListing.breed);
        setCustomBreed('');
      } else {
        setBreed('__custom__');
        setCustomBreed(editingListing.breed);
      }
      setTitle(editingListing.title);
      setDescription(editingListing.description || '');
      setQuantity(String(editingListing.quantity));
      setUnit(editingListing.unit);
      setAvgWeightKg(editingListing.avgWeightKg > 0 ? String(editingListing.avgWeightKg) : '');
      setAgeText(editingListing.ageText || '');
      setPriceType(editingListing.priceType);
      setPriceAmount(editingListing.priceAmount > 0 ? String(editingListing.priceAmount) : '');
      setPurpose(editingListing.purpose);
      setDivision(editingListing.division || 'ঢাকা');
      setDistrict(editingListing.district || 'ঢাকা');
      setUpazila(editingListing.upazila || '');
      setSellerName(editingListing.sellerName || '');
      setFarmName(editingListing.farmName || '');
      setSellerPhone(editingListing.sellerPhone || '');
      setVaccinated(editingListing.vaccinated);
      setDeliveryAvailable(editingListing.deliveryAvailable);
      setImages(editingListing.images.length > 0 ? editingListing.images : []);
    } else {
      const targetCat = initialCategory || 'cow';
      setCategory(targetCat);
      const meta = CATEGORY_MAP[targetCat];
      setUnit(meta.defaultUnit);
      setBreed(initialBreed || meta.breeds[0].bn);
      setCustomBreed('');
      setTitle('');
      setDescription('');
      setQuantity(targetCat === 'chicken' || targetCat === 'duck' || targetCat === 'quail' ? '100' : '1');
      setAvgWeightKg('');
      setAgeText('');
      setPriceType(targetCat === 'chicken' ? 'per_kg' : targetCat === 'pigeon' ? 'per_pair' : 'total');
      setPriceAmount('');
      setPurpose(targetCat === 'cow' ? 'qurbani' : targetCat === 'pigeon' ? 'fancy' : 'sale');
      setDivision(profile?.division && BD_DIVISIONS[profile.division] ? profile.division : 'ঢাকা');
      setDistrict(profile?.district || 'ঢাকা');
      setUpazila(profile?.upazila || '');
      setSellerName(profile?.displayName || '');
      setFarmName(profile?.farmName || '');
      setSellerPhone(profile?.phone || '');
      setVaccinated(true);
      setDeliveryAvailable(false);
      setImages([]);
    }
  }, [open, editingListing, initialCategory, initialBreed, profile]);

  const handleCategoryChange = (nextCat: AnimalCategoryId) => {
    setCategory(nextCat);
    const meta = CATEGORY_MAP[nextCat];
    setBreed(meta.breeds[0].bn);
    setCustomBreed('');
    setUnit(meta.defaultUnit);
    if (!editingListing) {
      setPriceType(nextCat === 'chicken' ? 'per_kg' : nextCat === 'pigeon' ? 'per_pair' : 'total');
      setPurpose(nextCat === 'cow' ? 'qurbani' : nextCat === 'pigeon' ? 'fancy' : 'sale');
    }
  };

  const handleDivisionChange = (nextDiv: string) => {
    setDivision(nextDiv);
    const list = BD_DIVISIONS[nextDiv] || [];
    setDistrict(list[0] || '');
  };

  const processFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (!files.length) return;
    const remaining = 4 - images.length;
    if (remaining <= 0) {
      setErrorMsg('সর্বোচ্চ ৪টি ছবি যুক্ত করা যাবে।');
      return;
    }
    setUploadingImg(true);
    setErrorMsg('');
    try {
      const selected = files.slice(0, remaining);
      const compressed: string[] = [];
      for (const file of selected) {
        const url = await compressImageFile(file);
        compressed.push(url);
      }
      setImages((prev) => [...prev, ...compressed].slice(0, 4));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ছবি আপলোড করা যায়নি।');
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processFiles(e.dataTransfer.files);
    }
  };

  const setAsCover = (idx: number) => {
    if (idx === 0) return;
    setImages((prev) => {
      const next = [...prev];
      const [picked] = next.splice(idx, 1);
      next.unshift(picked);
      return next;
    });
  };

  const removeImage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    setErrorMsg('');

    const finalBreed = breed === '__custom__' ? customBreed.trim() : breed.trim();
    if (!finalBreed) {
      setErrorMsg('অনুগ্রহ করে জাত নির্বাচন করুন বা জাতের নাম লিখুন।');
      return;
    }
    if (title.trim().length < 3) {
      setErrorMsg('বিজ্ঞাপনের একটি স্পষ্ট শিরোনাম লিখুন (কমপক্ষে ৩ অক্ষর)।');
      return;
    }
    if (!/^[0-9+\-\s]{7,20}$/.test(sellerPhone.trim())) {
      setErrorMsg('সঠিক মোবাইল নম্বর লিখুন (যেমন: 01711-123456)।');
      return;
    }
    if (!sellerName.trim()) {
      setErrorMsg('বিক্রেতা / খামারির নাম লিখুন।');
      return;
    }
    if (!upazila.trim()) {
      setErrorMsg('উপজেলা বা এলাকার নাম লিখুন।');
      return;
    }
    if (priceType !== 'negotiable' && (Number(priceAmount) || 0) <= 0) {
      setErrorMsg('মূল্য লিখুন অথবা "আলোচনা সাপেক্ষে" নির্বাচন করুন।');
      return;
    }

    const finalImages =
      images.length > 0 ? images : [CATEGORY_IMAGES[category]];

    const input: ListingInput = {
      sellerName: sellerName.trim(),
      farmName: farmName.trim(),
      sellerPhone: sellerPhone.trim(),
      category,
      breed: finalBreed,
      title: title.trim(),
      description: description.trim(),
      quantity: Math.max(1, Number(quantity) || 1),
      unit,
      avgWeightKg: Math.max(0, Number(avgWeightKg) || 0),
      totalWeightKg,
      ageText: ageText.trim(),
      priceType,
      priceAmount: priceType === 'negotiable' ? 0 : Number(priceAmount) || 0,
      purpose,
      division,
      district,
      upazila: upazila.trim(),
      images: finalImages,
      vaccinated,
      deliveryAvailable,
      status: editingListing?.status || 'active',
    };

    setSubmitting(true);
    try {
      if (editingListing) {
        await updateListing(editingListing.id, input);
        onSaved(
          {
            ...editingListing,
            ...input,
            updatedAtMs: Date.now(),
          },
          true
        );
      } else {
        const created = await createListing(userUid, input);
        onSaved(created, false);
      }
      onClose();
    } catch (err) {
      console.error(err);
      setErrorMsg('বিজ্ঞাপন সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-modal-title"
    >
      <div className="bg-white rounded-2xl border border-[#DCE4DA] w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#DCE4DA] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="post-modal-title" className="text-lg font-bold text-[#112217]">
              {editingListing ? 'বিজ্ঞাপন সম্পাদনা করুন' : 'নতুন বিজ্ঞাপন দিন'}
            </h2>
            <p className="text-xs text-[#5F7366] mt-0.5">
              সঠিক পশু/পাখি, জাত ও নিজের খামারের ছবি যুক্ত করে সরাসরি বিক্রি করুন
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4A5F52] hover:bg-[#F6F8F5] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
          {!userUid || !userEmailVerified || !profile ? (
            <div className="py-12 px-4 text-center max-w-md mx-auto">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#EEF5EE] flex items-center justify-center text-[#0F7A2E]">
                <LogIn className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#112217] mb-2">
                {userUid && !userEmailVerified
                  ? 'ইমেইল ভেরিফিকেশন প্রয়োজন'
                  : 'বিজ্ঞাপন পোস্ট করতে অ্যাকাউন্টে সাইন ইন করুন'}
              </h3>
              <p className="text-sm text-[#4A5F52] leading-relaxed mb-6">
                {userUid && !userEmailVerified
                  ? 'নিরাপত্তার স্বার্থে শুধুমাত্র ভেরিফাইড Google অ্যাকাউন্ট থেকে বিজ্ঞাপন পোস্ট করা যাবে।'
                  : 'নিরাপত্তার জন্য শুধুমাত্র নিবন্ধিত অ্যাকাউন্টধারীরাই বিজ্ঞাপন পোস্ট, সম্পাদনা বা পরিচালনা করতে পারবেন।'}
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0F7A2E] hover:bg-[#0A5820] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Google দিয়ে সাইন ইন করুন</span>
              </button>
            </div>
          ) : (
            <form id="post-listing-form" onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="px-4 py-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm font-medium">
                  {errorMsg}
                </div>
              )}

              {/* Step 1: Select Animal Category */}
              <div>
                <label className="block text-sm font-bold text-[#112217] mb-2.5">
                  ১. কোন পশু বা পাখি বিক্রি করবেন?
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {CATEGORIES.map((cat) => {
                    const selected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        disabled={Boolean(editingListing)}
                        onClick={() => handleCategoryChange(cat.id)}
                        className={`relative rounded-xl overflow-hidden border text-center transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                          selected
                            ? 'border-[#0F7A2E] ring-2 ring-[#0F7A2E]/25 bg-[#EEF5EE]'
                            : 'border-[#DCE4DA] bg-white hover:border-[#0F7A2E]/50'
                        }`}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#E9EFE7]">
                          <img
                            src={cat.image}
                            alt={cat.bn}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div
                          className={`py-1.5 text-[13px] font-semibold truncate px-1 ${
                            selected ? 'text-[#0F7A2E]' : 'text-[#112217]'
                          }`}
                        >
                          {cat.bn}
                        </div>
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#0F7A2E] text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Breed Selection (All BD breeds) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="breed-select"
                    className="block text-sm font-bold text-[#112217] mb-1.5"
                  >
                    ২. জাত নির্বাচন করুন ({catMeta.bn}-এর সব জাত)
                  </label>
                  <select
                    id="breed-select"
                    value={breed}
                    onChange={(e) => setBreed(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm text-[#112217] focus:border-[#0F7A2E] outline-none"
                  >
                    {catMeta.breeds.map((b) => (
                      <option key={b.id} value={b.bn}>
                        {b.bn} ({b.en})
                      </option>
                    ))}
                    <option value="__custom__">+ নিজের মতো জাতের নাম লিখুন</option>
                  </select>
                </div>

                {breed === '__custom__' ? (
                  <div>
                    <label
                      htmlFor="custom-breed"
                      className="block text-sm font-bold text-[#112217] mb-1.5"
                    >
                      কাস্টম জাতের নাম
                    </label>
                    <input
                      id="custom-breed"
                      type="text"
                      value={customBreed}
                      onChange={(e) => setCustomBreed(e.target.value)}
                      placeholder="যেমন: অস্ট্রেলিয়ান ক্রস / ভিয়েতনামি হাঁস"
                      maxLength={80}
                      className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm text-[#112217] focus:border-[#0F7A2E] outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="purpose-select"
                      className="block text-sm font-bold text-[#112217] mb-1.5"
                    >
                      বিক্রির উদ্দেশ্য
                    </label>
                    <select
                      id="purpose-select"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value as ListingPurpose)}
                      className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm text-[#112217] focus:border-[#0F7A2E] outline-none"
                    >
                      {(Object.keys(PURPOSE_LABELS) as ListingPurpose[]).map((p) => (
                        <option key={p} value={p}>
                          {PURPOSE_LABELS[p]}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Step 3: Custom Image Upload (Drag & Drop + Picker) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <label className="text-sm font-bold text-[#112217]">
                    ৩. নিজের ছবি যুক্ত করুন (সর্বোচ্চ ৪টি)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (images.length < 4 && !images.includes(CATEGORY_IMAGES[category])) {
                        setImages((prev) => [...prev, CATEGORY_IMAGES[category]]);
                      }
                    }}
                    className="text-xs font-semibold text-[#0F7A2E] hover:underline cursor-pointer"
                  >
                    + ডিফল্ট নমুনা ছবি যোগ করুন
                  </button>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors cursor-pointer ${
                    isDragging
                      ? 'border-[#0F7A2E] bg-[#EEF5EE]'
                      : 'border-[#DCE4DA] bg-[#F6F8F5] hover:border-[#0F7A2E]/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => e.target.files && processFiles(e.target.files)}
                    className="hidden"
                  />
                  {uploadingImg ? (
                    <div className="flex items-center justify-center gap-2 text-sm text-[#0F7A2E] font-medium py-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>ছবি অপ্টিমাইজ ও যুক্ত হচ্ছে...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="w-10 h-10 rounded-full bg-white border border-[#DCE4DA] flex items-center justify-center text-[#0F7A2E]">
                        <Upload className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-semibold text-[#112217]">
                        ফোন বা কম্পিউটার থেকে ছবি আপলোড করুন
                      </p>
                      <p className="text-xs text-[#5F7366]">
                        JPG, PNG বা WebP · ড্র্যাগ করে ছেড়ে দিন অথবা ক্লিক করুন ({images.length}/4)
                      </p>
                    </div>
                  )}
                </div>

                {images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                    {images.map((src, idx) => (
                      <div
                        key={idx}
                        className="relative group aspect-[4/3] rounded-lg overflow-hidden border border-[#DCE4DA] bg-[#E9EFE7]"
                      >
                        <img
                          src={src}
                          alt={`আপলোড করা ছবি ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute bottom-1.5 left-1.5 bg-[#0F7A2E] text-white text-[11px] font-semibold px-2 py-0.5 rounded">
                            প্রধান ছবি
                          </span>
                        )}
                        <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                          {idx !== 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAsCover(idx);
                              }}
                              title="প্রধান ছবি করুন"
                              className="w-7 h-7 rounded bg-white/95 text-[#112217] hover:text-[#0F7A2E] flex items-center justify-center cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeImage(idx);
                            }}
                            title="ছবি সরান"
                            className="w-7 h-7 rounded bg-white/95 text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 4: Title & Description */}
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="ad-title"
                    className="block text-sm font-bold text-[#112217] mb-1.5"
                  >
                    ৪. বিজ্ঞাপনের শিরোনাম *
                  </label>
                  <input
                    id="ad-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={`যেমন: সুস্থ সবল ${breed === '__custom__' ? customBreed || catMeta.bn : breed} বিক্রয় হবে`}
                    maxLength={120}
                    className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm text-[#112217] focus:border-[#0F7A2E] outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ad-desc"
                    className="block text-sm font-bold text-[#112217] mb-1.5"
                  >
                    বিস্তারিত বিবরণ (ঐচ্ছিক)
                  </label>
                  <textarea
                    id="ad-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="খাবারের ধরন, স্বাস্থ্য, ডিম/দুধের পরিমাণ বা ডেলিভারি সম্পর্কে লিখুন..."
                    maxLength={1500}
                    className="w-full p-3 rounded-lg border border-[#DCE4DA] bg-white text-sm text-[#112217] focus:border-[#0F7A2E] outline-none resize-none"
                  />
                </div>
              </div>

              {/* Step 5: Quantity, Weight & Age */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div>
                  <label htmlFor="ad-qty" className="block text-xs font-bold text-[#112217] mb-1">
                    সংখ্যা *
                  </label>
                  <input
                    id="ad-qty"
                    type="number"
                    min="1"
                    max="1000000"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums focus:border-[#0F7A2E] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ad-unit" className="block text-xs font-bold text-[#112217] mb-1">
                    একক
                  </label>
                  <select
                    id="ad-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as ListingUnit)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm focus:border-[#0F7A2E] outline-none"
                  >
                    {(Object.keys(UNIT_LABELS) as ListingUnit[]).map((u) => (
                      <option key={u} value={u}>
                        {UNIT_LABELS[u]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ad-weight" className="block text-xs font-bold text-[#112217] mb-1">
                    গড় ওজন (কেজি)
                  </label>
                  <input
                    id="ad-weight"
                    type="number"
                    step="0.01"
                    min="0"
                    max="5000"
                    value={avgWeightKg}
                    onChange={(e) => setAvgWeightKg(e.target.value)}
                    placeholder="যেমন: 1.5"
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums focus:border-[#0F7A2E] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ad-age" className="block text-xs font-bold text-[#112217] mb-1">
                    বয়স
                  </label>
                  <input
                    id="ad-age"
                    type="text"
                    value={ageText}
                    onChange={(e) => setAgeText(e.target.value)}
                    placeholder="যেমন: ৬৫ দিন"
                    maxLength={60}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm focus:border-[#0F7A2E] outline-none"
                  />
                </div>
              </div>

              {totalWeightKg > 0 && (
                <div className="px-3.5 py-2 rounded-lg bg-[#EEF5EE] text-xs font-medium text-[#0F7A2E] tabular-nums">
                  স্বয়ংক্রিয় হিসাব: মোট আনুমানিক ওজন{' '}
                  <strong className="font-bold">
                    {totalWeightKg.toLocaleString('en-US')} কেজি
                  </strong>
                </div>
              )}

              {/* Step 6: Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="ad-pricetype" className="block text-xs font-bold text-[#112217] mb-1">
                    মূল্যের ধরন
                  </label>
                  <select
                    id="ad-pricetype"
                    value={priceType}
                    onChange={(e) => setPriceType(e.target.value as PriceType)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm focus:border-[#0F7A2E] outline-none"
                  >
                    {(Object.keys(PRICE_TYPE_LABELS) as PriceType[]).map((pt) => (
                      <option key={pt} value={pt}>
                        {PRICE_TYPE_LABELS[pt]}
                      </option>
                    ))}
                  </select>
                </div>

                {priceType !== 'negotiable' && (
                  <div>
                    <label htmlFor="ad-price" className="block text-xs font-bold text-[#112217] mb-1">
                      দাম (টাকা ৳) *
                    </label>
                    <input
                      id="ad-price"
                      type="number"
                      min="1"
                      max="500000000"
                      required
                      value={priceAmount}
                      onChange={(e) => setPriceAmount(e.target.value)}
                      placeholder="যেমন: 280"
                      className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums focus:border-[#0F7A2E] outline-none"
                    />
                  </div>
                )}
              </div>

              {/* Step 7: Location */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="ad-div" className="block text-xs font-bold text-[#112217] mb-1">
                    বিভাগ *
                  </label>
                  <select
                    id="ad-div"
                    value={division}
                    onChange={(e) => handleDivisionChange(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm focus:border-[#0F7A2E] outline-none"
                  >
                    {Object.keys(BD_DIVISIONS).map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ad-dist" className="block text-xs font-bold text-[#112217] mb-1">
                    জেলা *
                  </label>
                  <select
                    id="ad-dist"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] bg-white text-sm focus:border-[#0F7A2E] outline-none"
                  >
                    {districtsForDivision.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ad-upz" className="block text-xs font-bold text-[#112217] mb-1">
                    উপজেলা / এলাকা *
                  </label>
                  <input
                    id="ad-upz"
                    type="text"
                    required
                    value={upazila}
                    onChange={(e) => setUpazila(e.target.value)}
                    placeholder="যেমন: সাভার / শেরপুর"
                    maxLength={80}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm focus:border-[#0F7A2E] outline-none"
                  />
                </div>
              </div>

              {/* Step 8: Seller Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label htmlFor="ad-seller" className="block text-xs font-bold text-[#112217] mb-1">
                    আপনার নাম *
                  </label>
                  <input
                    id="ad-seller"
                    type="text"
                    required
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    maxLength={80}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm focus:border-[#0F7A2E] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ad-farm" className="block text-xs font-bold text-[#112217] mb-1">
                    খামারের নাম (ঐচ্ছিক)
                  </label>
                  <input
                    id="ad-farm"
                    type="text"
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    maxLength={100}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm focus:border-[#0F7A2E] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="ad-phone" className="block text-xs font-bold text-[#112217] mb-1">
                    মোবাইল নম্বর (বিজ্ঞাপনে দেখাবে) *
                  </label>
                  <input
                    id="ad-phone"
                    type="tel"
                    required
                    value={sellerPhone}
                    onChange={(e) => setSellerPhone(e.target.value)}
                    placeholder="017XX-XXXXXX"
                    maxLength={20}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums focus:border-[#0F7A2E] outline-none"
                  />
                </div>
              </div>

              {/* Extra Toggles */}
              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-[#112217] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vaccinated}
                    onChange={(e) => setVaccinated(e.target.checked)}
                    className="w-4 h-4 accent-[#0F7A2E]"
                  />
                  <span>ভ্যাকসিন / কৃমিনাশক সম্পন্ন</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-[#112217] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deliveryAvailable}
                    onChange={(e) => setDeliveryAvailable(e.target.checked)}
                    className="w-4 h-4 accent-[#0F7A2E]"
                  />
                  <span>পরিবহন / ডেলিভারি সুবিধা আছে</span>
                </label>
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        {userUid && userEmailVerified && profile && (
          <div className="px-5 sm:px-6 py-4 border-t border-[#DCE4DA] bg-[#F6F8F5] flex items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-[#5F7366] hidden sm:flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4" />
              <span>ছবি না দিলে নির্বাচিত পশুর ডিফল্ট ছবি ব্যবহৃত হবে</span>
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-[#DCE4DA] bg-white text-sm font-semibold text-[#112217] hover:bg-[#EDF1EC] transition-colors cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                form="post-listing-form"
                disabled={submitting || uploadingImg}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#E8590C] hover:bg-[#C64606] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{editingListing ? 'পরিবর্তন সেভ করুন' : 'বিজ্ঞাপন প্রকাশ করুন'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
