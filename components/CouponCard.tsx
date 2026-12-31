import React, { useState } from 'react';
import { Ticket, Copy, Check, Sparkles } from 'lucide-react';

interface CouponCardProps {
  legs: number[][];
  city: string;
}

export const CouponCard: React.FC<CouponCardProps> = ({ legs, city }) => {
  const [copied, setCopied] = useState(false);

  const combinationCount = legs.reduce((acc, leg) => acc * (leg.length || 1), 1);
  const unitPrice = 0.5;
  const totalCostFormatted = (combinationCount * unitPrice).toFixed(2).replace('.', ',');
  const allSingle = legs.every((leg) => leg.length === 1);

  const summarySentence = allSingle
    ? `${legs.length} Ayak Tekli Kupon — Toplam ${totalCostFormatted} TL`
    : `${legs.length} Ayaklı Sistem Kuponu — Toplam ${totalCostFormatted} TL`;

  const handleCopyCoupon = async () => {
    const formatted = legs
      .map((leg, idx) => `${idx + 1}. Ayak: ${leg.join('-')}`)
      .join('\n');
    const text = `TJK AI Hazır Kupon (${city})\n${formatted}\n${summarySentence} (${combinationCount} kombinasyon)`;

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Kopyalama izin verilmezse yoksay
    }
  };

  return (
    <section
      aria-label="Günün Hazır Kuponu"
      className="m3-card-lift animate-m3-enter rounded-[30px] bg-[#E3F4EA] dark:bg-[#172821] border-2 border-[#0B6B46]/35 dark:border-[#66E3AA]/40 p-5 shadow-md"
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919] text-xs font-extrabold tracking-wide mb-2">
            <Sparkles size={13} />
            <span>GÜNÜN HAZIR KUPONU</span>
          </div>
          <h2 className="text-xl font-extrabold text-[#0B2318] dark:text-[#F2FBF6] flex items-center gap-2 leading-tight">
            <Ticket className="text-[#0B6B46] dark:text-[#66E3AA] shrink-0" size={22} />
            <span className="truncate">{city}</span>
          </h2>
          <p className="text-sm font-bold text-[#1B4A35] dark:text-[#BCE6D1] mt-1.5">
            {summarySentence}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {legs.map((leg, index) => {
          const isBankoLeg = leg.length === 1;
          return (
            <div
              key={index}
              style={{ animationDelay: `${index * 55}ms` }}
              className="animate-m3-pop flex flex-col items-center"
            >
              <div className="text-xs font-extrabold text-[#1E4735] dark:text-[#A9CEBC] mb-1.5">
                {index + 1}. AYAK
              </div>
              <div
                className={`w-full py-3 px-2 rounded-[22px] flex flex-col items-center justify-center gap-1 min-h-[96px] border-2 ${
                  isBankoLeg
                    ? 'bg-[#FFFFFF] dark:bg-[#0F2019] border-[#0B6B46] dark:border-[#66E3AA]'
                    : 'bg-[#F5FBF7] dark:bg-[#1E3229] border-[#B6D4C4] dark:border-[#344F43]'
                }`}
              >
                {leg.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {leg.map((horseNo) => (
                      <span
                        key={horseNo}
                        className={`font-mono font-extrabold leading-none ${
                          isBankoLeg
                            ? 'text-[#0B6B46] dark:text-[#66E3AA] text-2xl'
                            : 'text-[#0D2118] dark:text-[#F0F7F3] text-lg'
                        }`}
                      >
                        {horseNo}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm font-bold opacity-50">-</span>
                )}
                {isBankoLeg && (
                  <span className="mt-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919]">
                    TEK
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 pt-4 border-t-2 border-dashed border-[#0B6B46]/20 dark:border-[#66E3AA]/25 space-y-3">
        <p className="text-xs font-bold text-[#214B38] dark:text-[#B3D6C5] text-center">
          {combinationCount} kombinasyon · Birim fiyat 0,50 TL · Kalan yarışlara göre otomatik hazırlandı
        </p>

        <button
          type="button"
          onClick={handleCopyCoupon}
          className={`m3-pill-press w-full min-h-[56px] px-5 py-3.5 rounded-full text-base font-extrabold flex items-center justify-center gap-2.5 shadow-md ${
            copied
              ? 'bg-[#0B6B46] dark:bg-[#66E3AA] text-white dark:text-[#052919]'
              : 'bg-[#10261C] dark:bg-[#E7F5EE] text-white dark:text-[#082418]'
          }`}
        >
          {copied ? <Check size={20} /> : <Copy size={20} />}
          <span>{copied ? 'Kupon Kopyalandı!' : 'Kuponu Kopyala'}</span>
        </button>
      </div>
    </section>
  );
};
