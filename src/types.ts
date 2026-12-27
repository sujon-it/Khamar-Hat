export type AnimalCategoryId =
  | 'cow'
  | 'goat'
  | 'duck'
  | 'chicken'
  | 'pigeon'
  | 'quail';

export type ListingUnit = 'piece' | 'pair' | 'head';

export type PriceType =
  | 'per_kg'
  | 'per_piece'
  | 'per_pair'
  | 'total'
  | 'negotiable';

export type ListingPurpose =
  | 'sale'
  | 'qurbani'
  | 'dairy'
  | 'breeding'
  | 'meat'
  | 'egg'
  | 'fancy';

export type ListingStatus = 'active' | 'sold' | 'paused';

export interface BreedInfo {
  id: string;
  bn: string;
  en: string;
  origin: string;
  purpose: string;
  note?: string;
}

export interface CategoryMeta {
  id: AnimalCategoryId;
  bn: string;
  en: string;
  shortDesc: string;
  image: string;
  defaultUnit: ListingUnit;
  unitLabelBn: string;
  weightUnitLabelBn: string;
  breeds: BreedInfo[];
  avgMarketRateBn: string;
  marketRateRange: string;
  rateUnit: string;
}

export interface Listing {
  id: string;
  ownerId: string;
  sellerName: string;
  farmName?: string;
  sellerPhone: string;
  category: AnimalCategoryId;
  breed: string;
  title: string;
  description?: string;
  quantity: number;
  unit: ListingUnit;
  avgWeightKg: number;
  totalWeightKg: number;
  ageText?: string;
  priceType: PriceType;
  priceAmount: number;
  purpose: ListingPurpose;
  division: string;
  district: string;
  upazila: string;
  images: string[];
  vaccinated: boolean;
  deliveryAvailable: boolean;
  status: ListingStatus;
  createdAtMs: number;
  updatedAtMs: number;
  isSample?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  farmName?: string;
  phone?: string;
  division?: string;
  district?: string;
  upazila?: string;
}

export interface Inquiry {
  id: string;
  listingId: string;
  listingOwnerId: string;
  senderId: string;
  senderName: string;
  senderPhone?: string;
  offerPrice: number;
  message: string;
  createdAtMs: number;
}

export type AppView = 'market' | 'breeds' | 'tools' | 'my-ads' | 'saved';
