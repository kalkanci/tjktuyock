import React, { useState } from 'react';
import { Ticket, Info, Copy, Check, Sparkles } from 'lucide-react';

interface CouponCardProps {
  legs: number[][];
  city: string;
}

export const CouponCard: React.FC<CouponCardProps> = ({ legs, city }) => {
  const [copied, setCopied] = useState(false);
  const combinationCount = legs.reduce((acc, leg) => acc * (leg.length || 1), 1);
  const unitPrice = 0.5;
  const totalCost = (combinationCount * unitPrice).toFixed(2);

  const handleCopyCoupon = async () => {
    const formatted = legs.map((leg, idx) => `${idx + 1}. Ayak: ${leg.join('-')}`).join('\n');
    const text = `TJK AI Sistem Kuponu (${city})\n${formatted}\nTahmini Tutar: ₺${totalCost} (${combinationCount} kombinasyon)`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {}
  };

  return (
    <div className="m3-card-lift animate-m3-enter rounded-[28px] bg-gradient-to-br from-[#D7F7E7] via-[#E9FBF2] to-[#FFFFFF] dark:from-[#122920] dark:via-[#162720] dark:to-[#0F1B16] border border-emerald-500/25 dark:border-emerald-300/20 p-5 shadow-[0_18px_48px_rgba(0,0,0,0.14)] dark:shadow-[0_20px_54px_rgba(0,0,0,0.55)] relative overflow-hidden">
      <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-emerald-400/20 blur-3xl animate-m3-blob" />
      <div className="flex justify-between items-start gap-2 mb-4 relative z-10">
        <div>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider mb-1.5">
            <Sparkles size={10} />
            Sistem Kuponu
          </div>
          <h2 className="text-base font-extrabold text-emerald-950 dark:text-[#ECF8F1] flex items-center gap-1.5 tracking-tight">
            <Ticket className="text-emerald-600 dark:text-emerald-400 shrink-0" size={18} />
            <span>{city}</span>
          </h2>
        </div>
        <div className="text-right shrink-0 bg-white/75 dark:bg-[#0B1410]/75 px-3 py-1.5 rounded-[18px] border border-emerald-500/20">
          <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 tracking-tight font-mono">₺{totalCost}</div>
          <div className="text-[10px] font-semibold text-emerald-900/60 dark:text-[#8FB09E]">{combinationCount} Komb.</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 relative z-10">
        {legs.map((leg, index) => {
          const isBankoLeg = leg.length === 1;
          return (
            <div key={index} style={{ animationDelay: `${index * 60}ms` }} className="animate-m3-pop flex flex-col items-center">
              <div className="text-[10px] text-emerald-900/60 dark:text-[#8FB09E] font-extrabold tracking-wider mb-1">{index + 1}. AYAK</div>
              <div className={`w-full py-2.5 px-1 rounded-[18px] flex flex-col items-center justify-center gap-1 min-h-[82px] border ${isBankoLeg ? 'bg-emerald-500/20 dark:bg-emerald-400/20 border-emerald-500/50 shadow-[0_0_20px_rgba(16,185,129,0.25)]' : 'bg-white/70 dark:bg-[#0E1814]/80 border-emerald-950/10 dark:border-emerald-200/10'}`}>
                {leg.length > 0 ? leg.map((horseNo) => (
                  <span key={horseNo} className={`font-mono font-extrabold leading-none ${isBankoLeg ? 'text-emerald-800 dark:text-emerald-300 text-lg' : 'text-emerald-950 dark:text-[#E2EFE8] text-sm'}`}>
                    {horseNo}
                  </span>
                )) : <span className="text-emerald-900/40 text-xs">-</span>}
                {isBankoLeg && <span className="mt-0.5 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824]">TEK</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 pt-3 border-t border-dashed border-emerald-950/15 dark:border-emerald-200/15 flex items-center justify-between gap-2 relative z-10">
        <div className="flex items-center gap-1.5 text-[10px] text-emerald-900/65 dark:text-[#96B0A2]">
          <Info size={12} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>Birim ₺0,50</span>
        </div>
        <button
          type="button"
          onClick={handleCopyCoupon}
          className={`m3-pill-press inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold ${copied ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-[#003824]' : 'bg-emerald-950 dark:bg-[#23362D] text-white dark:text-[#E2EFE8]'}`}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Kopyalandı' : 'Kuponu Kopyala'}
        </button>
      </div>
    </div>
  );
};
