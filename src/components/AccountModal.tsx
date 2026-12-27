import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { BD_DIVISIONS, LOGO_URL } from '../data/catalog';
import { updateUserProfile } from '../services/listings';
import { UserProfile } from '../types';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  userUid: string | null;
  profile: UserProfile | null;
  initialTab?: 'signup' | 'login';
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onProfileUpdated: (next: UserProfile) => void;
}

export function AccountModal({
  open,
  onClose,
  userUid,
  profile,
  initialTab = 'signup',
  onSignIn,
  onSignOut,
  onProfileUpdated,
}: AccountModalProps) {
  const [tab, setTab] = useState<'signup' | 'login'>(initialTab);
  const [displayName, setDisplayName] = useState('');
  const [farmName, setFarmName] = useState('');
  const [phone, setPhone] = useState('');
  const [division, setDivision] = useState('ঢাকা');
  const [district, setDistrict] = useState('ঢাকা');
  const [upazila, setUpazila] = useState('');
  const [busyAuth, setBusyAuth] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const districts = useMemo(() => BD_DIVISIONS[division] || [], [division]);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setErrorMsg('');
    setSuccessMsg('');
    if (profile) {
      setDisplayName(profile.displayName || '');
      setFarmName(profile.farmName || '');
      setPhone(profile.phone || '');
      const div = profile.division && BD_DIVISIONS[profile.division] ? profile.division : 'ঢাকা';
      setDivision(div);
      setDistrict(profile.district || BD_DIVISIONS[div][0] || '');
      setUpazila(profile.upazila || '');
    }
  }, [open, initialTab, profile]);

  if (!open) return null;

  const handleGoogleAction = async () => {
    setBusyAuth(true);
    setErrorMsg('');
    try {
      await onSignIn();
    } catch {
      setErrorMsg('অ্যাকাউন্টে প্রবেশ করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setBusyAuth(false);
    }
  };

  const handleDivisionChange = (nextDiv: string) => {
    setDivision(nextDiv);
    setDistrict((BD_DIVISIONS[nextDiv] || [])[0] || '');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userUid || !profile) return;
    setErrorMsg('');
    setSuccessMsg('');
    if (!displayName.trim()) {
      setErrorMsg('আপনার পুরো নাম লিখুন।');
      return;
    }
    if (phone.trim() && !/^[0-9+\-\s]{7,20}$/.test(phone.trim())) {
      setErrorMsg('সঠিক মোবাইল নম্বর লিখুন (যেমন: 01711-123456)।');
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile(userUid, {
        displayName: displayName.trim(),
        farmName: farmName.trim(),
        phone: phone.trim(),
        division,
        district,
        upazila: upazila.trim(),
      });
      onProfileUpdated({
        ...profile,
        displayName: displayName.trim(),
        farmName: farmName.trim(),
        phone: phone.trim(),
        division,
        district,
        upazila: upazila.trim(),
      });
      setSuccessMsg('আপনার খামারি অ্যাকাউন্ট তথ্য সফলভাবে সংরক্ষণ হয়েছে!');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.includes('{')
          ? err.message
          : 'তথ্য সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="bg-white rounded-2xl border border-[#DCE4DA] w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Branded Modal Header */}
        <div className="bg-gradient-to-r from-[#094C1D] to-[#0F722B] text-white px-5 py-4 border-b-[3px] border-[#E8590C] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-white p-0.5 shrink-0 overflow-hidden flex items-center justify-center">
              <img
                src={LOGO_URL}
                alt="Khamar Hat"
                className="w-full h-full rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            </span>
            <div>
              <h2 id="account-modal-title" className="text-base font-bold leading-tight">
                {userUid
                  ? 'আমার অ্যাকাউন্ট ও খামারের তথ্য'
                  : tab === 'signup'
                    ? 'নতুন অ্যাকাউন্ট খুলুন'
                    : 'অ্যাকাউন্টে লগইন করুন'}
              </h2>
              <p className="text-[11.5px] text-[#DCEEE0]">Khamar Hat · খামার হাট</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-white/90 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {!userUid ? (
            <div className="space-y-5">
              {/* Sign Up / Login Tabs */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F1F5F0] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setTab('signup');
                    setErrorMsg('');
                  }}
                  className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                    tab === 'signup'
                      ? 'bg-white text-[#0F7A2E] shadow-sm'
                      : 'text-[#4A5F52] hover:text-[#112217]'
                  }`}
                >
                  নতুন অ্যাকাউন্ট
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setErrorMsg('');
                  }}
                  className={`py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                    tab === 'login'
                      ? 'bg-white text-[#0F7A2E] shadow-sm'
                      : 'text-[#4A5F52] hover:text-[#112217]'
                  }`}
                >
                  লগইন করুন
                </button>
              </div>

              {errorMsg && (
                <div className="px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-3">
                <h3 className="text-lg font-bold text-[#112217]">
                  {tab === 'signup'
                    ? 'মাত্র এক ক্লিকে বিনামূল্যে অ্যাকাউন্ট খুলুন'
                    : 'আপনার খামার হাট অ্যাকাউন্টে প্রবেশ করুন'}
                </h3>
                <p className="text-sm text-[#4A5F52] leading-relaxed">
                  {tab === 'signup'
                    ? 'অ্যাকাউন্ট খুললেই গরু, ছাগল, হাঁস, মুরগি, কবুতর ও কোয়েল পাখির ছবি দিয়ে বিনামূল্যে বিজ্ঞাপন পোস্ট করতে পারবেন।'
                    : 'আপনার প্রকাশিত বিজ্ঞাপন পরিচালনা, সম্পাদনা এবং ক্রেতাদের দাম প্রস্তাব দেখার জন্য লগইন করুন।'}
                </p>
              </div>

              {/* Benefits List */}
              <ul className="space-y-2.5 text-sm text-[#112217] bg-[#F6F8F5] border border-[#DCE4DA] rounded-xl p-4">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0F7A2E] shrink-0 mt-0.5" />
                  <span>নিজের খামারের ছবি আপলোড করে সরাসরি বিজ্ঞাপন পোস্ট</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0F7A2E] shrink-0 mt-0.5" />
                  <span>ক্রেতাদের পাঠানো দাম প্রস্তাব (Offer) নিরাপদে দেখা</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0F7A2E] shrink-0 mt-0.5" />
                  <span>যেকোনো সময় বিজ্ঞাপন সম্পাদনা বা বিক্রিত চিহ্নিত করা</span>
                </li>
              </ul>

              {/* Primary Google Auth Button */}
              <button
                type="button"
                disabled={busyAuth}
                onClick={handleGoogleAction}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#E8590C] hover:bg-[#FF6B1A] disabled:opacity-60 text-white text-[15px] font-semibold shadow-sm transition-colors cursor-pointer"
              >
                {busyAuth ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : tab === 'signup' ? (
                  <UserPlus className="w-5 h-5" />
                ) : (
                  <LogIn className="w-5 h-5" />
                )}
                <span>
                  {tab === 'signup'
                    ? 'Google দিয়ে অ্যাকাউন্ট খুলুন'
                    : 'Google দিয়ে লগইন করুন'}
                </span>
              </button>

              <div className="flex items-center gap-2 text-xs text-[#5F7366] justify-center">
                <ShieldCheck className="w-4 h-4 text-[#0F7A2E]" />
                <span>ভেরিফাইড অ্যাকাউন্ট ছাড়া কেউ বিজ্ঞাপন পোস্ট করতে পারবে না</span>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="px-4 py-3 rounded-xl bg-[#EEF5EE] border border-[#CFE3D1] text-sm">
                <div className="font-semibold text-[#0F7A2E]">সাইন-ইন ইমেইল</div>
                <div className="text-[#112217] truncate mt-0.5">{profile?.email}</div>
              </div>

              {errorMsg && (
                <div className="px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="px-3.5 py-2.5 rounded-lg bg-[#EEF5EE] border border-[#B9DFBD] text-[#0F7A2E] text-sm font-medium">
                  {successMsg}
                </div>
              )}

              <p className="text-xs text-[#4A5F52]">
                নিচের তথ্যগুলো একবার সংরক্ষণ করলে বিজ্ঞাপন পোস্ট করার সময় স্বয়ংক্রিয়ভাবে বসে
                যাবে।
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="acc-name" className="block text-xs font-bold text-[#112217] mb-1">
                    আপনার পুরো নাম *
                  </label>
                  <input
                    id="acc-name"
                    type="text"
                    required
                    maxLength={80}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm outline-none focus:border-[#0F7A2E]"
                  />
                </div>
                <div>
                  <label htmlFor="acc-phone" className="block text-xs font-bold text-[#112217] mb-1">
                    মোবাইল নম্বর
                  </label>
                  <input
                    id="acc-phone"
                    type="tel"
                    maxLength={20}
                    placeholder="017XX-XXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="acc-farm" className="block text-xs font-bold text-[#112217] mb-1">
                  খামারের নাম (ঐচ্ছিক)
                </label>
                <input
                  id="acc-farm"
                  type="text"
                  maxLength={100}
                  placeholder="যেমন: সবুজ বাংলা এগ্রো ফার্ম"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm outline-none focus:border-[#0F7A2E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="acc-div" className="block text-xs font-bold text-[#112217] mb-1">
                    বিভাগ
                  </label>
                  <select
                    id="acc-div"
                    value={division}
                    onChange={(e) => handleDivisionChange(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#DCE4DA] bg-white text-sm outline-none focus:border-[#0F7A2E]"
                  >
                    {Object.keys(BD_DIVISIONS).map((div) => (
                      <option key={div} value={div}>
                        {div}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="acc-dist" className="block text-xs font-bold text-[#112217] mb-1">
                    জেলা
                  </label>
                  <select
                    id="acc-dist"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg border border-[#DCE4DA] bg-white text-sm outline-none focus:border-[#0F7A2E]"
                  >
                    {districts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="acc-upz" className="block text-xs font-bold text-[#112217] mb-1">
                    উপজেলা / এলাকা
                  </label>
                  <input
                    id="acc-upz"
                    type="text"
                    maxLength={80}
                    placeholder="যেমন: সাভার"
                    value={upazila}
                    onChange={(e) => setUpazila(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#DCE4DA] text-sm outline-none focus:border-[#0F7A2E]"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-between gap-3 border-t border-[#EDF1EC]">
                <button
                  type="button"
                  onClick={async () => {
                    await onSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>সাইন আউট</span>
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F7A2E] hover:bg-[#0A5820] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>তথ্য সংরক্ষণ করুন</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
