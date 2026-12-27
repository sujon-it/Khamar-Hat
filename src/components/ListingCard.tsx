import { memo } from 'react';
import { Heart, Phone, Scale } from 'lucide-react';
import {
  CATEGORY_IMAGES,
  CATEGORY_MAP,
  formatRelativeTimeBn,
  formatWeight,
  getListingPriceDisplay,
  UNIT_LABELS,
} from '../data/catalog';
import { Listing } from '../types';
import { getSafeImageUrl } from '../utils/image';

interface ListingCardProps {
  listing: Listing;
  isSaved: boolean;
  isCompared: boolean;
  onOpen: (listing: Listing) => void;
  onToggleSave: (listingId: string) => void;
  onToggleCompare: (listing: Listing) => void;
}

export const ListingCard = memo(function ListingCard({
  listing,
  isSaved,
  isCompared,
  onOpen,
  onToggleSave,
  onToggleCompare,
}: ListingCardProps) {
  const cat = CATEGORY_MAP[listing.category];
  const price = getListingPriceDisplay(listing);
  const coverImage = getSafeImageUrl(listing.images[0], CATEGORY_IMAGES[listing.category]);

  return (
    <article className="group bg-white border border-[#DCE4DA] hover:border-[#0F7A2E]/45 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-14px_rgba(15,122,46,0.2)]">
      {/* Image Frame (Uniform 4:3) */}
      <div className="relative aspect-[4/3] w-full bg-[#E9EFE7] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpen(listing)}
          className="w-full h-full block text-left cursor-pointer"
        >
          <img
            src={coverImage}
            alt={listing.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src !== CATEGORY_IMAGES[listing.category]) {
                target.src = CATEGORY_IMAGES[listing.category];
              }
            }}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {listing.status === 'sold' && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center pointer-events-none">
            <span className="text-white text-sm font-bold tracking-wide px-4 py-1.5 bg-black/70 rounded-md">
              বিক্রিত
            </span>
          </div>
        )}

        {/* Interactive Utility Affordances (Fav & Compare) */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleCompare(listing);
            }}
            aria-label={isCompared ? 'তুলনা থেকে সরান' : 'তুলনায় যুক্ত করুন'}
            title={isCompared ? 'তুলনা থেকে সরান' : 'তুলনায় যুক্ত করুন'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
              isCompared
                ? 'bg-[#0F7A2E] text-white'
                : 'bg-white/95 text-[#112217] hover:bg-white'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(listing.id);
            }}
            aria-label={isSaved ? 'সংরক্ষিত তালিকা থেকে সরান' : 'সংরক্ষণ করুন'}
            title={isSaved ? 'সংরক্ষিত তালিকা থেকে সরান' : 'সংরক্ষণ করুন'}
            className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
              isSaved
                ? 'bg-[#E8590C] text-white'
                : 'bg-white/95 text-[#112217] hover:bg-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {listing.images.length > 1 && (
          <div className="absolute bottom-2.5 right-2.5 bg-black/65 text-white text-[12px] font-medium px-2 py-0.5 rounded tabular-nums pointer-events-none">
            {listing.images.length} ছবি
          </div>
        )}
      </div>

      {/* Content Body */}
      <div className="p-4 flex-1 flex flex-col">
        {/* Quiet unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-[12.5px] text-[#4A5F52] mb-1.5 min-w-0">
          <div className="truncate">
            <span className="font-semibold text-[#0F7A2E]">{cat.bn}</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{listing.breed}</span>
          </div>
          <span className="shrink-0 tabular-nums">
            {listing.isSample ? 'নমুনা' : formatRelativeTimeBn(listing.createdAtMs)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpen(listing)}
          className="text-left cursor-pointer"
        >
          <h3 className="text-[16px] font-semibold text-[#112217] leading-snug line-clamp-2 group-hover:text-[#0F7A2E] transition-colors mb-2.5">
            {listing.title}
          </h3>
        </button>

        {/* Structured Batch Data */}
        <dl className="grid grid-cols-3 gap-2 py-2.5 border-y border-[#EDF1EC] text-[12.5px] mb-3">
          <div>
            <dt className="text-[#5F7366]">সংখ্যা</dt>
            <dd className="font-semibold text-[#112217] tabular-nums mt-0.5 truncate">
              {listing.quantity.toLocaleString('en-US')} {UNIT_LABELS[listing.unit]}
            </dd>
          </div>
          <div>
            <dt className="text-[#5F7366]">গড় ওজন</dt>
            <dd className="font-semibold text-[#112217] tabular-nums mt-0.5 truncate">
              {formatWeight(listing.avgWeightKg)}
            </dd>
          </div>
          <div>
            <dt className="text-[#5F7366]">মোট ওজন</dt>
            <dd className="font-semibold text-[#112217] tabular-nums mt-0.5 truncate">
              {formatWeight(listing.totalWeightKg)}
            </dd>
          </div>
        </dl>

        {/* Location & Trust Info */}
        <div className="text-[13px] text-[#4A5F52] truncate mb-4">
          {listing.upazila}, {listing.district}
          {listing.vaccinated && (
            <>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span className="text-[#0F7A2E] font-medium">ভ্যাকসিনযুক্ত</span>
            </>
          )}
          {listing.deliveryAvailable && (
            <>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>ডেলিভারি</span>
            </>
          )}
        </div>

        {/* Baseline Price + Primary Action */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-1">
          <div className="min-w-0">
            <div className="text-[18px] font-bold text-[#112217] tabular-nums leading-tight truncate">
              {price.main}
            </div>
            <div className="text-[12px] text-[#5F7366]">{price.sub}</div>
          </div>

          <button
            type="button"
            onClick={() => onOpen(listing)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EEF5EE] hover:bg-[#0F7A2E] text-[#0F7A2E] hover:text-white text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>বিস্তারিত</span>
          </button>
        </div>
      </div>
    </article>
  );
});
