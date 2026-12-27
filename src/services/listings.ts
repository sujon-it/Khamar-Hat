import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CATEGORY_IMAGES } from '../data/catalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { isSafeImageUrl } from '../utils/image';
import {
  AnimalCategoryId,
  Inquiry,
  Listing,
  ListingPurpose,
  ListingStatus,
  ListingUnit,
  PriceType,
  UserProfile,
} from '../types';

export interface ListingInput {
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
}

function makeDocId(prefix: string): string {
  const bytes = new Uint32Array(2);
  crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (b) => b.toString(36)).join('');
  return `${prefix}_${Date.now()}_${rand}`.slice(0, 64);
}

function sanitizeListingImages(images: string[], category: AnimalCategoryId): string[] {
  const safe = images.filter(isSafeImageUrl).slice(0, 4);
  return safe.length > 0 ? safe : [CATEGORY_IMAGES[category]];
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'seconds' in val) {
    const s = (val as { seconds: number }).seconds;
    if (typeof s === 'number') return s * 1000;
  }
  return Date.now();
}

function mapDocToListing(id: string, data: Record<string, unknown>): Listing {
  return {
    id,
    ownerId: String(data.ownerId || ''),
    sellerName: String(data.sellerName || ''),
    farmName: data.farmName ? String(data.farmName) : '',
    sellerPhone: String(data.sellerPhone || ''),
    category: (data.category as AnimalCategoryId) || 'cow',
    breed: String(data.breed || ''),
    title: String(data.title || ''),
    description: data.description ? String(data.description) : '',
    quantity: Number(data.quantity || 1),
    unit: (data.unit as ListingUnit) || 'piece',
    avgWeightKg: Number(data.avgWeightKg || 0),
    totalWeightKg: Number(data.totalWeightKg || 0),
    ageText: data.ageText ? String(data.ageText) : '',
    priceType: (data.priceType as PriceType) || 'negotiable',
    priceAmount: Number(data.priceAmount || 0),
    purpose: (data.purpose as ListingPurpose) || 'sale',
    division: String(data.division || ''),
    district: String(data.district || ''),
    upazila: String(data.upazila || ''),
    images: sanitizeListingImages(
      Array.isArray(data.images) ? data.images.map(String) : [],
      (data.category as AnimalCategoryId) || 'cow'
    ),
    vaccinated: Boolean(data.vaccinated),
    deliveryAvailable: Boolean(data.deliveryAvailable),
    status: (data.status as ListingStatus) || 'active',
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function fetchActiveListings(maxItems = 60): Promise<Listing[]> {
  const path = 'listings';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'active'),
      orderBy('createdAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToListing(d.id, d.data()));
  } catch (error) {
    // Fallback query without composite index requirement if index is still building
    try {
      const q2 = query(
        collection(db, path),
        where('status', '==', 'active'),
        limit(maxItems)
      );
      const snap2 = await getDocs(q2);
      const items = snap2.docs.map((d) => mapDocToListing(d.id, d.data()));
      return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, path);
    }
  }
}

export async function fetchUserListings(uid: string): Promise<Listing[]> {
  const path = 'listings';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapDocToListing(d.id, d.data()));
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createListing(
  uid: string,
  input: ListingInput
): Promise<Listing> {
  const id = makeDocId('ad');
  const path = `listings/${id}`;
  const cleanPhone = input.sellerPhone.trim().slice(0, 20);
  const qty = Math.max(1, Math.min(1000000, Math.round(input.quantity)));
  const avgW = Math.max(0, Math.min(5000, Number(input.avgWeightKg) || 0));
  const totalW = Math.max(0, Math.min(50000000, Number((avgW * qty).toFixed(2))));

  const payload = {
    ownerId: uid,
    sellerName: input.sellerName.trim().slice(0, 80),
    farmName: (input.farmName || '').trim().slice(0, 100),
    sellerPhone: cleanPhone,
    category: input.category,
    breed: input.breed.trim().slice(0, 80),
    title: input.title.trim().slice(0, 120),
    description: (input.description || '').trim().slice(0, 1500),
    quantity: qty,
    unit: input.unit,
    avgWeightKg: avgW,
    totalWeightKg: totalW,
    ageText: (input.ageText || '').trim().slice(0, 60),
    priceType: input.priceType,
    priceAmount:
      input.priceType === 'negotiable'
        ? 0
        : Math.max(1, Math.min(500000000, Number(input.priceAmount) || 1)),
    purpose: input.purpose,
    division: input.division.trim().slice(0, 40),
    district: input.district.trim().slice(0, 60),
    upazila: input.upazila.trim().slice(0, 80),
    images: sanitizeListingImages(input.images, input.category),
    vaccinated: Boolean(input.vaccinated),
    deliveryAvailable: Boolean(input.deliveryAvailable),
    status: 'active' as ListingStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'listings', id), payload);
    return {
      ...payload,
      id,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateListingStatus(
  id: string,
  status: ListingStatus
): Promise<void> {
  const path = `listings/${id}`;
  try {
    await updateDoc(doc(db, 'listings', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateListing(
  id: string,
  input: ListingInput
): Promise<void> {
  const path = `listings/${id}`;
  const qty = Math.max(1, Math.min(1000000, Math.round(input.quantity)));
  const avgW = Math.max(0, Math.min(5000, Number(input.avgWeightKg) || 0));
  const totalW = Math.max(0, Math.min(50000000, Number((avgW * qty).toFixed(2))));

  try {
    await updateDoc(doc(db, 'listings', id), {
      sellerName: input.sellerName.trim().slice(0, 80),
      farmName: (input.farmName || '').trim().slice(0, 100),
      sellerPhone: input.sellerPhone.trim().slice(0, 20),
      breed: input.breed.trim().slice(0, 80),
      title: input.title.trim().slice(0, 120),
      description: (input.description || '').trim().slice(0, 1500),
      quantity: qty,
      unit: input.unit,
      avgWeightKg: avgW,
      totalWeightKg: totalW,
      ageText: (input.ageText || '').trim().slice(0, 60),
      priceType: input.priceType,
      priceAmount:
        input.priceType === 'negotiable'
          ? 0
          : Math.max(1, Math.min(500000000, Number(input.priceAmount) || 1)),
      purpose: input.purpose,
      division: input.division.trim().slice(0, 40),
      district: input.district.trim().slice(0, 60),
      upazila: input.upazila.trim().slice(0, 80),
      images: sanitizeListingImages(input.images, input.category),
      vaccinated: Boolean(input.vaccinated),
      deliveryAvailable: Boolean(input.deliveryAvailable),
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeListing(id: string): Promise<void> {
  const path = `listings/${id}`;
  try {
    await deleteDoc(doc(db, 'listings', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserFavorites(uid: string): Promise<string[]> {
  const path = `users/${uid}/favorites`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleFavorite(
  uid: string,
  listingId: string,
  currentlySaved: boolean
): Promise<boolean> {
  const path = `users/${uid}/favorites/${listingId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'users', uid, 'favorites', listingId));
      return false;
    } else {
      await setDoc(doc(db, 'users', uid, 'favorites', listingId), {
        ownerId: uid,
        listingId,
        createdAt: serverTimestamp(),
      });
      return true;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<UserProfile | null> {
  if (!user.email) return null;
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid),
        displayName: String(data.displayName || user.displayName || 'খামারি'),
        email: String(data.email || user.email),
        farmName: data.farmName ? String(data.farmName) : '',
        phone: data.phone ? String(data.phone) : '',
        division: data.division ? String(data.division) : '',
        district: data.district ? String(data.district) : '',
        upazila: data.upazila ? String(data.upazila) : '',
      };
    }
    const profile: UserProfile = {
      uid: user.uid,
      displayName: (user.displayName || 'খামারি').slice(0, 80),
      email: user.email.slice(0, 160),
      farmName: '',
      phone: '',
      division: '',
      district: '',
      upazila: '',
    };
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: {
    displayName: string;
    farmName?: string;
    phone?: string;
    division?: string;
    district?: string;
    upazila?: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  const cleanName = updates.displayName.trim().slice(0, 80);
  const cleanPhone = (updates.phone || '').trim().slice(0, 20);
  if (!cleanName) {
    throw new Error('আপনার নাম লিখুন।');
  }
  if (cleanPhone && !/^[0-9+\-\s]*$/.test(cleanPhone)) {
    throw new Error('সঠিক মোবাইল নম্বর লিখুন।');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      farmName: (updates.farmName || '').trim().slice(0, 100),
      phone: cleanPhone,
      division: (updates.division || '').trim().slice(0, 40),
      district: (updates.district || '').trim().slice(0, 60),
      upazila: (updates.upazila || '').trim().slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createInquiry(params: {
  listingId: string;
  listingOwnerId: string;
  senderId: string;
  senderName: string;
  senderPhone?: string;
  offerPrice: number;
  message: string;
}): Promise<Inquiry> {
  const id = makeDocId('inq');
  const path = `listings/${params.listingId}/inquiries/${id}`;
  const cleanPhone = (params.senderPhone || '').trim().slice(0, 20);
  const payload: Record<string, unknown> = {
    listingId: params.listingId,
    listingOwnerId: params.listingOwnerId,
    senderId: params.senderId,
    senderName: params.senderName.trim().slice(0, 80),
    offerPrice: Math.max(0, Math.min(500000000, Number(params.offerPrice) || 0)),
    message: params.message.trim().slice(0, 500),
    createdAt: serverTimestamp(),
  };
  if (cleanPhone && /^[0-9+\-\s]*$/.test(cleanPhone)) {
    payload.senderPhone = cleanPhone;
  }
  try {
    await setDoc(doc(db, 'listings', params.listingId, 'inquiries', id), payload);
    return {
      id,
      listingId: params.listingId,
      listingOwnerId: params.listingOwnerId,
      senderId: params.senderId,
      senderName: String(payload.senderName),
      senderPhone: cleanPhone || undefined,
      offerPrice: Number(payload.offerPrice),
      message: String(payload.message),
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchListingInquiries(
  listingId: string,
  uid: string,
  isOwner: boolean
): Promise<Inquiry[]> {
  const path = `listings/${listingId}/inquiries`;
  try {
    const q = isOwner
      ? query(
          collection(db, path),
          where('listingOwnerId', '==', uid),
          limit(50)
        )
      : query(
          collection(db, path),
          where('senderId', '==', uid),
          limit(50)
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          listingId: String(data.listingId),
          listingOwnerId: String(data.listingOwnerId),
          senderId: String(data.senderId),
          senderName: String(data.senderName || ''),
          senderPhone: data.senderPhone ? String(data.senderPhone) : undefined,
          offerPrice: Number(data.offerPrice || 0),
          message: String(data.message || ''),
          createdAtMs: toMillis(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
