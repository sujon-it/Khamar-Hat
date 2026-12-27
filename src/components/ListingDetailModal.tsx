import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Heart,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_IMAGES,
  CATEGORY_MAP,
  formatBDT,
  formatRelativeTimeBn,
  formatWeight,
  getListingPriceDisplay,
  PURPOSE_LABELS,
  UNIT_LABELS,
} from '../data/catalog';
import { createInquiry, fetchListingInquiries } from '../services/listings';
import { Inquiry, Listing } from '../types';
import { getSafeImageUrl } from '../utils/image';

interface ListingDetailModalProps {
  listing: Listing | null;
  onClose: () => void;
  userUid: string | null;
  userName: string;
  isSaved: boolean;
  onToggleSave: (listingId: string) => void;
  onSignIn: () => Promise<void>;
  onEdit: (listing: Listing) => void;
  onMarkSold: (listing: Listing) => void;
  onDelete: (listing: Listing) => void;
}

export function ListingDetailModal({
  listing,
  onClose,
  userUid,
  userName,
  isSaved,
  onToggleSave,
  onSignIn,
  onEdit,
  onMarkSold,
  onDelete,
}: ListingDetailModalProps) {
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMsg, setOfferMsg] = useState('');
  const [offerPhone, setOfferPhone] = useState('');
  const [sendingOffer, setSendingOffer] = useState(false);
  const [offerNotice, setOfferNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!listing) return;
    setActiveImgIdx(0);
    setCopied(false);
    setOfferNotice('');
    setConfirmDelete(false);
    setOfferPrice(listing.priceAmount > 0 ? String(listing.priceAmount) : '');
    setOfferMsg('');
    setInquiries([]);

    if (userUid && !listing.isSample) {
      fetchListingInquiries(listing.id, userUid, listing.ownerId === userUid)
        .then(setInquiries)
        .catch(() => {});
    }
  }, [listing, userUid]);

  if (!listing) return null;

  const cat = CATEGORY_MAP[listing.category];
  const price = getListingPriceDisplay(listing);
  const fallbackImg = CATEGORY_IMAGES[listing.category];
  const images =
    listing.images.length > 0
      ? listing.images.map((src) => getSafeImageUrl(src, fallbackImg))
      : [fallbackImg];
  const isOwner = Boolean(userUid && listing.ownerId === userUid && !listing.isSample);

  const digitsOnly = listing.sellerPhone.replace(/\D/g, '');
  const cleanPhoneForTel = listing.sellerPhone.trim().startsWith('+')
    ? `+${digitsOnly}`
    : digitsOnly;
  const waPhone = digitsOnly.startsWith('0')
    ? `88${digitsOnly}`
    : digitsOnly;
  const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
    `আসসালামু আলাইকুম, আমি খামার হাট থেকে আপনার "${listing.title}" (${listing.breed}) বিজ্ঞাপনটি সম্পর্কে জানতে চাই।`
  )}`;

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(listing.sellerPhone);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userUid) {
      await onSignIn();
      return;
    }
    if (listing.isSample) {
      setOfferNotice('এটি একটি নমুনা বিজ্ঞাপন। প্রকৃত বিজ্ঞাপনে সরাসরি অফার পাঠানো যাবে।');
      return;
    }
    if (listing.status !== 'active' || listing.ownerId === userUid) {
      setOfferNotice('এই বিজ্ঞাপনে বর্তমানে অফার পাঠানো যাচ্ছে না।');
      return;
    }
    if (!offerMsg.trim()) return;
    setSendingOffer(true);
    setOfferNotice('');
    try {
      const created = await createInquiry({
        listingId: listing.id,
        listingOwnerId: listing.ownerId,
        senderId: userUid,
        senderName: userName || 'ক্রেতা',
        senderPhone: offerPhone,
        offerPrice: Number(offerPrice) || 0,
        message: offerMsg.trim(),
      });
      setInquiries((prev) => [created, ...prev]);
      setOfferMsg('');
      setOfferNotice('আপনার প্রস্তাব ও বার্তা বিক্রেতার কাছে পাঠানো হয়েছে।');
    } catch {
      setOfferNotice('বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSendingOffer(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-[#DCE4DA] w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-[#DCE4DA] flex items-center justify-between gap-4 shrink-0">
          <div className="text-sm text-[#4A5F52] truncate">
            <span className="font-semibold text-[#0F7A2E]">{cat.bn}</span>
            <span className="mx-1.5">·</span>
            <span>{listing.breed}</span>
            {listing.isSample && (
              <>
                <span className="mx-1.5">·</span>
                <span>নমুনা তালিকা</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(listing.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                isSaved
                  ? 'border-[#E8590C] bg-[#FFF4EE] text-[#E8590C]'
                  : 'border-[#DCE4DA] bg-white text-[#112217] hover:bg-[#F6F8F5]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'সংরক্ষিত' : 'সংরক্ষণ'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4A5F52] hover:bg-[#F6F8F5] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Gallery */}
            <div className="lg:col-span-6 space-y-3">
              <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#E9EFE7] border border-[#DCE4DA]">
                <img
                  src={images[activeImgIdx] || images[0]}
                  alt={listing.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              {images.length > 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {images.map((src, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImgIdx(i)}
                      className={`aspect-[4/3] rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        activeImgIdx === i
                          ? 'border-[#0F7A2E] ring-2 ring-[#0F7A2E]/25'
                          : 'border-[#DCE4DA] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={src}
                        alt={`${listing.title} ${i + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Details & Actions */}
            <div className="lg:col-span-6 space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#112217] leading-snug mb-2">
                  {listing.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#4A5F52]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-[#0F7A2E]" />
                    {listing.upazila}, {listing.district}, {listing.division}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {listing.isSample ? 'নমুনা বিজ্ঞাপন' : formatRelativeTimeBn(listing.createdAtMs)}
                  </span>
                </div>
              </div>

              {/* Price Block */}
              <div className="p-4 rounded-xl bg-[#F6F8F5] border border-[#DCE4DA] flex items-center justify-between gap-4">
                <div>
                  <div className="text-2xl font-bold text-[#0F7A2E] tabular-nums">
                    {price.main}
                  </div>
                  <div className="text-xs text-[#4A5F52] mt-0.5">{price.sub}</div>
                </div>
                <div className="text-right text-xs text-[#4A5F52]">
                  <div className="font-semibold text-[#112217]">
                    {PURPOSE_LABELS[listing.purpose]}
                  </div>
                  <div>{listing.vaccinated ? 'ভ্যাকসিনযুক্ত' : 'যাচাই করুন'}</div>
                </div>
              </div>

              {/* Direct Call / WhatsApp Contact */}
              <div className="space-y-2.5">
                <div className="text-sm text-[#112217]">
                  <span className="font-bold">{listing.sellerName}</span>
                  {listing.farmName && (
                    <span className="text-[#4A5F52]"> · {listing.farmName}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href={`tel:${cleanPhoneForTel}`}
                    className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F7A2E] hover:bg-[#0A5820] text-white text-sm font-semibold transition-colors tabular-nums"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{listing.sellerPhone}</span>
                  </a>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#0F7A2E] text-[#0F7A2E] hover:bg-[#EEF5EE] text-sm font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyPhone}
                    aria-label="নম্বর কপি করুন"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#DCE4DA] text-[#112217] hover:bg-[#F6F8F5] text-sm font-medium transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-[#0F7A2E]" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>
                  </button>
                </div>
              </div>

              {/* Specs Grid */}
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3 py-4 border-y border-[#EDF1EC] text-sm">
                <div>
                  <dt className="text-xs text-[#5F7366]">বিভাগ</dt>
                  <dd className="font-semibold text-[#112217] mt-0.5">{cat.bn}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5F7366]">জাত</dt>
                  <dd className="font-semibold text-[#112217] mt-0.5">{listing.breed}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5F7366]">সংখ্যা</dt>
                  <dd className="font-semibold text-[#112217] tabular-nums mt-0.5">
                    {listing.quantity.toLocaleString('en-US')} {UNIT_LABELS[listing.unit]}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5F7366]">গড় ওজন</dt>
                  <dd className="font-semibold text-[#112217] tabular-nums mt-0.5">
                    {formatWeight(listing.avgWeightKg)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5F7366]">মোট ওজন</dt>
                  <dd className="font-semibold text-[#112217] tabular-nums mt-0.5">
                    {formatWeight(listing.totalWeightKg)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5F7366]">বয়স</dt>
                  <dd className="font-semibold text-[#112217] mt-0.5">
                    {listing.ageText || 'উল্লেখ নেই'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5F7366]">ডেলিভারি</dt>
                  <dd className="font-semibold text-[#112217] mt-0.5">
                    {listing.deliveryAvailable ? 'উপলব্ধ' : 'খামার থেকে সংগ্রহ'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5F7366]">ভ্যাকসিন</dt>
                  <dd className="font-semibold text-[#112217] mt-0.5">
                    {listing.vaccinated ? 'সম্পন্ন' : 'জানা নেই'}
                  </dd>
                </div>
              </dl>

              {/* Description */}
              {listing.description && (
                <div>
                  <h3 className="text-sm font-bold text-[#112217] mb-1.5">বিবরণ</h3>
                  <p className="text-sm text-[#4A5F52] leading-relaxed whitespace-pre-line">
                    {listing.description}
                  </p>
                </div>
              )}

              {/* Owner Controls */}
              {isOwner && (
                <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-[#EDF1EC]">
                  <button
                    type="button"
                    onClick={() => onEdit(listing)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE4DA] text-xs font-semibold text-[#112217] hover:bg-[#F6F8F5] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>সম্পাদনা</span>
                  </button>
                  {listing.status !== 'sold' && (
                    <button
                      type="button"
                      onClick={() => onMarkSold(listing)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEF5EE] text-xs font-semibold text-[#0F7A2E] hover:bg-[#DCEBDD] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>বিক্রিত চিহ্নিত করুন</span>
                    </button>
                  )}
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছে ফেলুন</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => onDelete(listing)}
                        className="px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                      >
                        নিশ্চিত মুছুন
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2.5 py-1.5 rounded-lg text-xs text-[#4A5F52] hover:bg-[#F6F8F5] cursor-pointer"
                      >
                        না
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Buyer Price Offer / Inquiry Section */}
          <div className="mt-8 pt-6 border-t border-[#DCE4DA]">
            <h3 className="text-base font-bold text-[#112217] mb-3">
              সরাসরি দাম প্রস্তাব বা প্রশ্ন পাঠান
            </h3>
            {!isOwner && (
              <form onSubmit={handleSendOffer} className="grid grid-cols-1 sm:grid-cols-12 gap-3 mb-5">
                <input
                  type="number"
                  min="0"
                  placeholder="আপনার প্রস্তাবিত দাম (৳)"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="sm:col-span-3 h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
                />
                <input
                  type="tel"
                  placeholder="আপনার ফোন নম্বর (ঐচ্ছিক)"
                  value={offerPhone}
                  onChange={(e) => setOfferPhone(e.target.value)}
                  className="sm:col-span-3 h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
                />
                <input
                  type="text"
                  required
                  placeholder="সংক্ষিপ্ত বার্তা লিখুন..."
                  value={offerMsg}
                  onChange={(e) => setOfferMsg(e.target.value)}
                  maxLength={500}
                  className="sm:col-span-4 h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm outline-none focus:border-[#0F7A2E]"
                />
                <button
                  type="submit"
                  disabled={sendingOffer}
                  className="sm:col-span-2 h-10 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E8590C] hover:bg-[#C64606] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>পাঠান</span>
                </button>
              </form>
            )}

            {offerNotice && (
              <p className="text-xs font-medium text-[#0F7A2E] mb-4">{offerNotice}</p>
            )}

            {inquiries.length > 0 && (
              <div className="space-y-2.5">
                {inquiries.map((inq) => (
                  <div
                    key={inq.id}
                    className="p-3.5 rounded-lg bg-[#F6F8F5] border border-[#EDF1EC] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-[#112217]">{inq.senderName}</span>
                      {inq.senderPhone && (
                        <span className="text-xs text-[#4A5F52] ml-2 tabular-nums">
                          {inq.senderPhone}
                        </span>
                      )}
                      <p className="text-[#4A5F52] mt-0.5">{inq.message}</p>
                    </div>
                    {inq.offerPrice > 0 && (
                      <div className="font-bold text-[#0F7A2E] tabular-nums shrink-0">
                        প্রস্তাব: {formatBDT(inq.offerPrice)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
