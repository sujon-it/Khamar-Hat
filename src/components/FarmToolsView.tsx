import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { CATEGORIES, formatBDT } from '../data/catalog';

export function FarmToolsView() {
  // Cattle Live Weight Estimator (Schaeffer's Formula)
  const [girthInch, setGirthInch] = useState('68');
  const [lengthInch, setLengthInch] = useState('56');
  const [cowRatePerKg, setCowRatePerKg] = useState('540');

  const g = Math.max(0, Number(girthInch) || 0);
  const l = Math.max(0, Number(lengthInch) || 0);
  const cowRate = Math.max(0, Number(cowRatePerKg) || 0);
  // Standard formula: (Girth^2 * Length) / 300 in lbs -> / 2.20462 in kg
  const estWeightLbs = (g * g * l) / 300;
  const estWeightKg = estWeightLbs / 2.20462;
  const estMaund = estWeightKg / 40;
  const estMeatKg = estWeightKg * 0.55; // ~55% dressing yield
  const estCowValue = estWeightKg * cowRate;

  // Poultry / Flock Batch Profit Calculator
  const [birdCount, setBirdCount] = useState('1000');
  const [avgBirdKg, setAvgBirdKg] = useState('1.4');
  const [sellRateKg, setSellRateKg] = useState('210');
  const [totalCost, setTotalCost] = useState('250000');

  const count = Math.max(0, Number(birdCount) || 0);
  const bKg = Math.max(0, Number(avgBirdKg) || 0);
  const sRate = Math.max(0, Number(sellRateKg) || 0);
  const cost = Math.max(0, Number(totalCost) || 0);

  const totalLiveKg = count * bKg;
  const grossRevenue = totalLiveKg * sRate;
  const netProfit = grossRevenue - cost;
  const profitPerBird = count > 0 ? netProfit / count : 0;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="max-w-3xl mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#112217] tracking-tight mb-2">
          স্মার্ট খামার ক্যালকুলেটর ও বাজার দর
        </h1>
        <p className="text-[15px] text-[#4A5F52] leading-relaxed">
          কেনাবেচার আগে গরুর আনুমানিক ওজন, মাংসের পরিমাণ এবং পোল্ট্রি ব্যাচের মোট মূল্য ও লাভ
          হিসাব করুন।
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch mb-12">
        {/* Calculator 1: Cattle Live Weight */}
        <div className="bg-white border border-[#DCE4DA] rounded-2xl p-6 flex flex-col">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-10 h-10 rounded-lg bg-[#EEF5EE] text-[#0F7A2E] flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#112217]">
                গরুর লাইভ ওজন ক্যালকুলেটর
              </h2>
              <p className="text-xs text-[#5F7366]">ফিতার মাপ (ইঞ্চিতে) থেকে আনুমানিক ওজন</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div>
              <label htmlFor="c-girth" className="block text-xs font-bold text-[#112217] mb-1">
                বুকের বেড় (ইঞ্চি)
              </label>
              <input
                id="c-girth"
                type="number"
                min="10"
                max="150"
                value={girthInch}
                onChange={(e) => setGirthInch(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
              />
            </div>
            <div>
              <label htmlFor="c-len" className="block text-xs font-bold text-[#112217] mb-1">
                শরীরের দৈর্ঘ্য (ইঞ্চি)
              </label>
              <input
                id="c-len"
                type="number"
                min="10"
                max="150"
                value={lengthInch}
                onChange={(e) => setLengthInch(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
              />
            </div>
            <div>
              <label htmlFor="c-rate" className="block text-xs font-bold text-[#112217] mb-1">
                লাইভ দর (৳/কেজি)
              </label>
              <input
                id="c-rate"
                type="number"
                min="0"
                value={cowRatePerKg}
                onChange={(e) => setCowRatePerKg(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
              />
            </div>
          </div>

          <div className="mt-auto grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#EDF1EC]">
            <div className="p-3 rounded-xl bg-[#F6F8F5]">
              <div className="text-xs text-[#5F7366]">লাইভ ওজন</div>
              <div className="text-lg font-bold text-[#112217] tabular-nums mt-0.5">
                {estWeightKg.toFixed(0)} কেজি
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F6F8F5]">
              <div className="text-xs text-[#5F7366]">মণের হিসাবে</div>
              <div className="text-lg font-bold text-[#112217] tabular-nums mt-0.5">
                {estMaund.toFixed(2)} মণ
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F6F8F5]">
              <div className="text-xs text-[#5F7366]">আনুমানিক মাংস</div>
              <div className="text-lg font-bold text-[#112217] tabular-nums mt-0.5">
                {estMeatKg.toFixed(0)} কেজি
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#EEF5EE]">
              <div className="text-xs text-[#0F7A2E]">আনুমানিক দাম</div>
              <div className="text-lg font-bold text-[#0F7A2E] tabular-nums mt-0.5">
                {formatBDT(estCowValue)}
              </div>
            </div>
          </div>
        </div>

        {/* Calculator 2: Poultry / Flock Profit */}
        <div className="bg-white border border-[#DCE4DA] rounded-2xl p-6 flex flex-col">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-10 h-10 rounded-lg bg-[#FFF4EE] text-[#E8590C] flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#112217]">
                পোল্ট্রি ও হাঁস ব্যাচ লাভ ক্যালকুলেটর
              </h2>
              <p className="text-xs text-[#5F7366]">মুরগি, হাঁস বা কোয়েল ব্যাচের মোট হিসাব</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label htmlFor="p-count" className="block text-xs font-bold text-[#112217] mb-1">
                মোট সংখ্যা (পিস)
              </label>
              <input
                id="p-count"
                type="number"
                min="1"
                value={birdCount}
                onChange={(e) => setBirdCount(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
              />
            </div>
            <div>
              <label htmlFor="p-avg" className="block text-xs font-bold text-[#112217] mb-1">
                গড় ওজন (কেজি)
              </label>
              <input
                id="p-avg"
                type="number"
                step="0.05"
                min="0"
                value={avgBirdKg}
                onChange={(e) => setAvgBirdKg(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
              />
            </div>
            <div>
              <label htmlFor="p-rate" className="block text-xs font-bold text-[#112217] mb-1">
                বিক্রয় দর (৳/কেজি)
              </label>
              <input
                id="p-rate"
                type="number"
                min="0"
                value={sellRateKg}
                onChange={(e) => setSellRateKg(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
              />
            </div>
            <div>
              <label htmlFor="p-cost" className="block text-xs font-bold text-[#112217] mb-1">
                মোট খরচ (বাচ্চা+খাদ্য+ওষুধ ৳)
              </label>
              <input
                id="p-cost"
                type="number"
                min="0"
                value={totalCost}
                onChange={(e) => setTotalCost(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-[#DCE4DA] text-sm tabular-nums outline-none focus:border-[#0F7A2E]"
              />
            </div>
          </div>

          <div className="mt-auto grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#EDF1EC]">
            <div className="p-3 rounded-xl bg-[#F6F8F5]">
              <div className="text-xs text-[#5F7366]">মোট ওজন</div>
              <div className="text-lg font-bold text-[#112217] tabular-nums mt-0.5">
                {totalLiveKg.toFixed(0)} কেজি
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F6F8F5]">
              <div className="text-xs text-[#5F7366]">মোট বিক্রি</div>
              <div className="text-lg font-bold text-[#112217] tabular-nums mt-0.5">
                {formatBDT(grossRevenue)}
              </div>
            </div>
            <div className={`p-3 rounded-xl ${netProfit >= 0 ? 'bg-[#EEF5EE]' : 'bg-[#FEF2F2]'}`}>
              <div className={`text-xs ${netProfit >= 0 ? 'text-[#0F7A2E]' : 'text-[#B91C1C]'}`}>
                {netProfit >= 0 ? 'মোট লাভ' : 'মোট লোকসান'}
              </div>
              <div className={`text-lg font-bold tabular-nums mt-0.5 ${netProfit >= 0 ? 'text-[#0F7A2E]' : 'text-[#B91C1C]'}`}>
                {formatBDT(Math.abs(netProfit))}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F6F8F5]">
              <div className="text-xs text-[#5F7366]">প্রতি পিস লাভ</div>
              <div className="text-lg font-bold text-[#112217] tabular-nums mt-0.5">
                ৳ {profitPerBird.toFixed(1)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Market Rate Reference Table */}
      <div className="bg-white border border-[#DCE4DA] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE4DA]">
          <h2 className="text-lg font-bold text-[#112217]">
            আনুমানিক বাজার দর নির্দেশিকা (রেফারেন্স)
          </h2>
          <p className="text-xs text-[#5F7366] mt-0.5">
            এলাকা ও জাত ভেদে প্রকৃত পাইকারি দর কমবেশি হতে পারে।
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-sm">
            <thead>
              <tr className="bg-[#F6F8F5] text-left text-xs font-semibold text-[#5F7366] border-b border-[#DCE4DA]">
                <th className="py-3 px-6">বিভাগ</th>
                <th className="py-3 px-6">মোট নিবন্ধিত জাত</th>
                <th className="py-3 px-6">গড় বাজার দর</th>
                <th className="py-3 px-6">একক</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1EC]">
              {CATEGORIES.map((cat) => (
                <tr key={cat.id} className="hover:bg-[#F9FBF8]">
                  <td className="py-3.5 px-6 font-semibold text-[#112217]">
                    {cat.bn} · <span className="font-normal text-[#5F7366]">{cat.en}</span>
                  </td>
                  <td className="py-3.5 px-6 tabular-nums text-[#4A5F52]">
                    {cat.breeds.length}টি জাত
                  </td>
                  <td className="py-3.5 px-6 font-bold text-[#0F7A2E] tabular-nums">
                    {cat.marketRateRange}
                  </td>
                  <td className="py-3.5 px-6 text-[#5F7366]">{cat.rateUnit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
