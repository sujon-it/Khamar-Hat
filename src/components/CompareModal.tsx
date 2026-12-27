import { Phone, X } from 'lucide-react';
import {
  CATEGORY_IMAGES,
  CATEGORY_MAP,
  formatWeight,
  getListingPriceDisplay,
  PURPOSE_LABELS,
  UNIT_LABELS,
} from '../data/catalog';
import { Listing } from '../types';
import { getSafeImageUrl } from '../utils/image';

interface CompareModalProps {
  open: boolean;
  items: Listing[];
  onClose: () => void;
  onRemove: (id: string) => void;
  onOpenListing: (listing: Listing) => void;
}

export function CompareModal({
  open,
  items,
  onClose,
  onRemove,
  onOpenListing,
}: CompareModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-[#DCE4DA] w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[#DCE4DA] flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[#112217]">
            বিজ্ঞাপন তুলনা ({items.length}/3)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4A5F52] hover:bg-[#F6F8F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5">
          {items.length === 0 ? (
            <p className="text-sm text-[#4A5F52] text-center py-10">
              তুলনা করার জন্য তালিকা থেকে স্কেল আইকনে ক্লিক করে সর্বোচ্চ ৩টি বিজ্ঞাপন নির্বাচন করুন।
            </p>
          ) : (
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE4DA]">
                  <th className="text-left py-3 pr-4 text-xs font-semibold text-[#5F7366] w-32 align-top">
                    বিবরণ
                  </th>
                  {items.map((item) => (
                    <th key={item.id} className="text-left p-2 align-top">
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#E9EFE7] mb-2">
                        <img
                          src={getSafeImageUrl(item.images[0], CATEGORY_IMAGES[item.category])}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => onRemove(item.id)}
                          aria-label="সরান"
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded bg-white/95 text-[#112217] flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="font-bold text-[#112217] line-clamp-2 text-[14px]">
                        {item.title}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EC]">
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">বিভাগ ও জাত</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2 font-medium text-[#112217]">
                      {CATEGORY_MAP[item.category].bn} · {item.breed}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">দাম</td>
                  {items.map((item) => {
                    const p = getListingPriceDisplay(item);
                    return (
                      <td key={item.id} className="p-2 font-bold text-[#0F7A2E] tabular-nums">
                        {p.main}{' '}
                        <span className="text-xs font-normal text-[#5F7366]">{p.sub}</span>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">সংখ্যা</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2 tabular-nums">
                      {item.quantity.toLocaleString('en-US')} {UNIT_LABELS[item.unit]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">গড় ওজন</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2 tabular-nums">
                      {formatWeight(item.avgWeightKg)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">মোট ওজন</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2 tabular-nums">
                      {formatWeight(item.totalWeightKg)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">উদ্দেশ্য</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2">
                      {PURPOSE_LABELS[item.purpose]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">অবস্থান</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2">
                      {item.upazila}, {item.district}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">ভ্যাকসিন ও ডেলিভারি</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2 text-xs text-[#4A5F52]">
                      {item.vaccinated ? 'ভ্যাকসিনযুক্ত' : 'অজানা'} ·{' '}
                      {item.deliveryAvailable ? 'ডেলিভারি আছে' : 'খামার থেকে সংগ্রহ'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 text-[#5F7366]">যোগাযোগ</td>
                  {items.map((item) => (
                    <td key={item.id} className="p-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenListing(item);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F7A2E] text-white text-xs font-semibold hover:bg-[#0A5820] cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>বিস্তারিত ও কল</span>
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
